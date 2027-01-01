import {
  API_BASE,
  amountInBRL,
  getApiKey,
  readBody,
  send,
  makeExternalId
} from "./common.js";

function readCustomerConfig() {
  const raw = String(process.env.SUMMITPAY_CUSTOMER_DATA || "");
  const fields = Object.fromEntries(raw.split(";").map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? ["", ""] : [part.slice(0, index).trim().toUpperCase(), part.slice(index + 1).trim()];
  }).filter(([key]) => key));
  return fields;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, 405, { success: false, message: "Método não permitido." });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return send(res, 500, { success: false, message: "Configure SUMMITPAY_API_KEY na Vercel com a chave da SummitPay." });
  }

  const body = readBody(req);
  const amount = amountInBRL(body.amount);
  const config = readCustomerConfig();
  const clientFromBody = body.client && typeof body.client === "object" ? body.client : {};
  const customerFromBody = body.customer && typeof body.customer === "object" ? body.customer : {};

  // Mantém as variáveis já existentes na Vercel e aceita os dados do comprador
  // quando o mecanismo atual os disponibilizar no corpo da requisição.
  const name = String(
    clientFromBody.name || customerFromBody.name || body.customerName ||
    process.env.SUMMITPAY_CUSTOMER_NAME || config.NAME || ""
  ).trim();
  const document = String(
    clientFromBody.document || customerFromBody.document || body.document ||
    process.env.SUMMITPAY_CPF || process.env.SUMMITPAY_CUSTOMER_CPF || config.CPF || ""
  ).replace(/\\D/g, "");
  const email = String(
    clientFromBody.email || customerFromBody.email || body.email || ""
  ).trim().toLowerCase();
  const phone = String(
    clientFromBody.phone || customerFromBody.phone ||
    process.env.SUMMITPAY_CUSTOMER_PHONE || config.PHONE || ""
  ).replace(/\\D/g, "");

  if (!Number.isFinite(amount) || amount <= 0) {
    return send(res, 400, { success: false, message: "Valor inválido para gerar o Pix." });
  }
  if (!name || ![11, 14].includes(document.length) || !/^\\S+@\\S+\\.\\S+$/.test(email)) {
    return send(res, 400, {
      success: false,
      message: "Não foi possível obter os dados reais do pagador. Confira o nome, CPF/CNPJ e e-mail enviados à API."
    });
  }

  const externalReference = String(
    body.external_reference || body.externalId || body.external_id ||
    body.orderId || body.reference || makeExternalId()
  ).slice(0, 64);

  const notificationUrl = String(process.env.SUMMITPAY_CALLBACK_URL || "").trim();
  const payload = {
    "api-key": apiKey,
    amount,
    method: "pix",
    external_reference: externalReference,
    client: { name, document, email }
  };
  if (phone) payload.client.phone = phone;
  if (notificationUrl) payload.notification_url = notificationUrl;

  try {
    const upstream = await fetch(API_BASE + "/v1/gateway/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-API-Key": apiKey,
        "Idempotency-Key": externalReference
      },
      body: JSON.stringify(payload),
      cache: "no-store"
    });

    const raw = await upstream.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { data = { message: raw.slice(0, 500) }; }

    const transactionId = data.idTransaction || data.transactionId || data.id;
    const paymentCode = data.paymentCode || data.pix?.payment_code || data.pix?.paymentCode || "";
    const qrBase64 = data.paymentCodeBase64 || data.qrCodeBase64 || data.qr_code_base64 || "";
    if (!upstream.ok || !transactionId || !paymentCode) {
      const providerMessage = data.message || data.error || "A SummitPay não conseguiu criar a cobrança Pix.";
      console.error("SummitPay create charge error.", {
        responseStatus: upstream.status,
        code: data.code || null,
        message: providerMessage
      });
      return send(res, upstream.status >= 400 ? upstream.status : 502, {
        success: false,
        message: typeof providerMessage === "string" ? providerMessage : "Erro ao criar cobrança na SummitPay.",
        providerCode: data.code || null
      });
    }

    let qrcodeUrl = String(qrBase64 || "");
    if (qrcodeUrl && !/^data:image\\//i.test(qrcodeUrl) && !/^https?:\\/\\//i.test(qrcodeUrl)) {
      qrcodeUrl = "data:image/png;base64," + qrcodeUrl;
    }

    return send(res, 200, {
      success: true,
      paymentId: String(transactionId),
      transaction_id: String(transactionId),
      externalId: externalReference,
      copyPaste: String(paymentCode),
      qrcodeUrl,
      expiresAt: data.expiresAt || data.expires_at || null
    });
  } catch (error) {
    console.error("SummitPay create request failed.", error);
    return send(res, 502, { success: false, message: "Falha de comunicação com a SummitPay." });
  }
}
