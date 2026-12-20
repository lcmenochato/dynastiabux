import {
  API_BASE,
  amountInCents,
  firstValueDeep,
  getApiKey,
  readBody,
  send,
  makeExternalId
} from "./common.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, 405, { success: false, message: "Método não permitido." });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return send(res, 500, { success: false, message: "Configure TRUSTPAG_API_KEY na Vercel." });
  }

  const body = readBody(req);
  const amount = amountInCents(body.amount);
  const customerData = String(process.env.TRUSTPAG_CUSTOMER_DATA || "");
  const fields = Object.fromEntries(customerData.split(";").map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? ["", ""] : [part.slice(0, index).trim().toUpperCase(), part.slice(index + 1).trim()];
  }).filter(([key]) => key));

  // O checkout solicita somente o usuário Roblox e o e-mail.
  // O CPF/CNPJ é fornecido exclusivamente pela configuração privada da Vercel.
  const username = String(body.username || body.robloxUsername || "").trim();
  const document = String(
    process.env.TRUSTPAG_CPF ||
    process.env.TRUSTPAG_CUSTOMER_CPF ||
    fields.CPF ||
    ""
  ).replace(/\D/g, "");
  const customerName = String(process.env.TRUSTPAG_CUSTOMER_NAME || fields.NAME || "").trim();
  const customerPhone = String(process.env.TRUSTPAG_CUSTOMER_PHONE || fields.PHONE || "").replace(/\D/g, "");
  const email = String(body.email || "").trim().toLowerCase();

  if (!Number.isSafeInteger(amount) || amount < 100) {
    return send(res, 400, { success: false, message: "Valor inválido. O mínimo da TrustPag é R$ 1,00." });
  }
  if (!username) {
    return send(res, 400, { success: false, message: "Informe seu nome de usuário do Roblox." });
  }
  if (!customerName) {
    return send(res, 500, {
      success: false,
      message: "Configure TRUSTPAG_CUSTOMER_NAME na Vercel com o nome completo do pagador."
    });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return send(res, 400, { success: false, message: "Informe um e-mail válido." });
  }
  if (![11, 14].includes(document.length)) {
    return send(res, 500, {
      success: false,
      message: "Configure TRUSTPAG_CPF na Vercel com o CPF ou CNPJ usado para as cobranças."
    });
  }
  if (customerPhone.length < 10 || customerPhone.length > 13) {
    return send(res, 500, {
      success: false,
      message: "Configure TRUSTPAG_CUSTOMER_PHONE na Vercel com um telefone válido."
    });
  }

  const externalId = String(
    body.externalId ||
    body.external_id ||
    body.orderId ||
    body.reference ||
    req.headers?.["idempotency-key"] ||
    makeExternalId()
  ).slice(0, 120);

  const payload = {
    amount,
    externalId,
    description: String(body.description || body.product || "Compra de Robux - DynastiaBux").slice(0, 140),
    customer: { name: customerName, document, email, phone: customerPhone }
  };

  const callbackUrl = String(process.env.TRUSTPAG_CALLBACK_URL || "").trim();
  if (callbackUrl) payload.callbackUrl = callbackUrl;
  if (body.metadata !== undefined) {
    let metadata = body.metadata;
    if (typeof metadata === "string") {
      try { metadata = JSON.parse(metadata); } catch { metadata = { note: metadata }; }
    }
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) metadata = {};
    const forwardedIp = String(req.headers?.["x-forwarded-for"] || "").split(",")[0].trim();
    const userAgent = String(req.headers?.["user-agent"] || "").trim();
    if (forwardedIp && !metadata.ip) metadata.ip = forwardedIp;
    if (userAgent && !metadata.userAgent) metadata.userAgent = userAgent;
    payload.metadata = JSON.stringify(metadata);
  }

  try {
    const upstream = await fetch(API_BASE + "/pix/charges", {
      method: "POST",
      redirect: "manual",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": externalId
      },
      body: JSON.stringify(payload),
      cache: "no-store"
    });

    const responseText = await upstream.text();
    let data = {};
    try { data = responseText ? JSON.parse(responseText) : {}; } catch {
      data = { message: responseText.slice(0, 500) };
    }

    const authDiagnostics = {
      apiKeyPresent: Boolean(apiKey),
      apiKeyLength: apiKey.length,
      apiKeyHasBearerPrefixInEnv: /^Bearer\s/i.test(String(process.env.TRUSTPAG_API_KEY || "").trim()),
      requestHost: new URL(API_BASE).host,
      responseStatus: upstream.status,
      redirected: upstream.status >= 300 && upstream.status < 400,
      redirectLocationHost: (() => {
        try {
          const location = upstream.headers.get("location");
          return location ? new URL(location, API_BASE).host : null;
        } catch { return "unavailable"; }
      })()
    };

    if (!upstream.ok || data.success === false || data.error) {
      const providerError = data.message || data.error || "A TrustPag não conseguiu criar o Pix.";
      const errorMessage = typeof providerError === "string"
        ? providerError
        : String(providerError.message || providerError.description || providerError.code || "A TrustPag não conseguiu processar a cobrança.");
      console.error("TrustPag create charge error.", {
        ...authDiagnostics,
        providerError
      });
      return send(res, upstream.status >= 400 ? upstream.status : 502, {
        success: false,
        message: errorMessage,
        providerCode: typeof providerError === "object" ? providerError.code || null : null
      });
    }

    const id = firstValueDeep(data, ["id", "chargeId", "charge_id", "transactionId", "transaction_id"]);
    const copyPaste = firstValueDeep(data, ["copyPaste", "copy_paste", "pixCopyPaste", "pix_copy_paste", "brcode", "brCode", "emv", "payload"]);
    let qrCode = firstValueDeep(data, ["qrCodeBase64", "qr_code_base64", "qrCode", "qr_code", "qrCodeUrl", "qr_code_url"]);
    if (qrCode && !/^data:image\//i.test(String(qrCode)) && !/^https?:\/\//i.test(String(qrCode))) {
      qrCode = "data:image/png;base64," + String(qrCode);
    }

    if (!id || (!copyPaste && !qrCode)) {
      console.error("TrustPag response missing expected Pix fields.", {
        externalId,
        responseKeys: Object.keys(data || {})
      });
      return send(res, 502, {
        success: false,
        message: "A TrustPag respondeu, mas não retornou o ID e os dados do Pix esperados."
      });
    }

    return send(res, 200, {
      success: true,
      paymentId: String(id),
      transaction_id: String(id),
      externalId,
      copyPaste: String(copyPaste || ""),
      qrcodeUrl: String(qrCode || "")
    });
  } catch (error) {
    console.error("TrustPag create request failed.", error);
    return send(res, 502, { success: false, message: "Falha de comunicação com a TrustPag." });
  }
}
