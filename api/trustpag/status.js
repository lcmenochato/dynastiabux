import { API_BASE, getApiKey, readBody, send } from "./common.js";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return send(res, 405, { success: false, message: "Método não permitido." });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return send(res, 500, { success: false, message: "Configure TRUSTPAG_API_KEY na Vercel." });
  }

  const body = req.method === "POST" ? readBody(req) : {};
  const rawId =
    body.paymentId ||
    body.id ||
    body.externalId ||
    body.external_id ||
    req.query?.id ||
    req.query?.externalId ||
    req.query?.external_id ||
    "";

  const id = Array.isArray(rawId) ? String(rawId[0] || "").trim() : String(rawId).trim();
  if (!id) {
    return send(res, 400, {
      success: false,
      message: "Informe o ID da cobrança ou externalId."
    });
  }

  try {
    const upstream = await fetch(
      API_BASE + "/pix/charges/" + encodeURIComponent(id),
      {
        method: "GET",
        redirect: "manual",
        headers: {
          Authorization: "Bearer " + apiKey,
          Accept: "application/json"
        },
        cache: "no-store"
      }
    );

    const responseText = await upstream.text();
    let data = {};
    try { data = responseText ? JSON.parse(responseText) : {}; } catch {
      data = { message: responseText.slice(0, 500) };
    }

    if (!upstream.ok || data.success === false || data.error) {
      console.error("TrustPag status request error.", {
        apiKeyPresent: Boolean(apiKey),
        apiKeyLength: apiKey.length,
        requestHost: new URL(API_BASE).host,
        responseStatus: upstream.status,
        redirected: upstream.status >= 300 && upstream.status < 400
      });
      return send(res, upstream.status >= 400 ? upstream.status : 502, {
        success: false,
        message: data.message || data.error || "Não foi possível consultar a cobrança na TrustPag."
      });
    }

    return send(res, 200, {
      ...data,
      success: true,
      paymentId: id
    });
  } catch (error) {
    console.error("TrustPag status request failed.", error);
    return send(res, 502, {
      success: false,
      message: "Falha de comunicação ao consultar a cobrança na TrustPag."
    });
  }
}
