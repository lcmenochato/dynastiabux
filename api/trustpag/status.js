import { API_BASE, getApiKey, readBody, send } from "./common.js";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return send(res, 405, { success: false, message: "Método não permitido." });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return send(res, 500, { success: false, message: "Configure TRUSTPAG_API_KEY na Vercel com a chave da SummitPay." });
  }

  const body = req.method === "POST" ? readBody(req) : {};
  const rawId = body.paymentId || body.idTransaction || body.id ||
    body.external_reference || req.query?.id || req.query?.paymentId ||
    req.query?.idTransaction || req.query?.external_reference || "";
  const id = Array.isArray(rawId) ? String(rawId[0] || "").trim() : String(rawId).trim();

  if (!id) {
    return send(res, 400, { success: false, message: "Informe o ID da transação." });
  }

  const isExternalReference = Boolean(body.external_reference || req.query?.external_reference);
  const queryName = isExternalReference ? "external_reference" : "idTransaction";

  try {
    const upstream = await fetch(
      API_BASE + "/v1/transactions/?" + queryName + "=" + encodeURIComponent(id),
      {
        method: "GET",
        headers: { "X-API-Key": apiKey, Accept: "application/json" },
        cache: "no-store"
      }
    );

    const raw = await upstream.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { data = { message: raw.slice(0, 500) }; }

    if (!upstream.ok || data.status === "error" || data.success === false) {
      const message = data.message || "Não foi possível consultar a transação na SummitPay.";
      console.error("SummitPay status request error.", { responseStatus: upstream.status, message });
      return send(res, upstream.status >= 400 ? upstream.status : 502, {
        success: false,
        message: typeof message === "string" ? message : "Erro ao consultar pagamento."
      });
    }

    const transaction = data.data && typeof data.data === "object" ? data.data : data;
    const providerStatus = String(transaction.status_raw || transaction.status || "").toUpperCase();
    const paid = ["PAID", "PAID_OUT"].includes(providerStatus);

    return send(res, 200, {
      ...transaction,
      success: true,
      paymentId: String(transaction.idTransaction || id),
      status: providerStatus,
      paid
    });
  } catch (error) {
    console.error("SummitPay status request failed.", error);
    return send(res, 502, { success: false, message: "Falha de comunicação ao consultar a SummitPay." });
  }
}
