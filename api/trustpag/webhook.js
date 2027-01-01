import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { API_BASE, getApiKey, send } from "./common.js";

export const config = { api: { bodyParser: false } };

const APPROVED = new Set(["PAID", "PAID_OUT"]);

async function readRawBody(req) {
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody;
  if (typeof req.rawBody === "string") return Buffer.from(req.rawBody);
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && timingSafeEqual(left, right);
}

function hashEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  return email ? createHash("sha256").update(email).digest("hex") : "";
}

function amountNumber(value) {
  const amount = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(amount) && amount > 0 ? Number(amount.toFixed(2)) : 0;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, req.method === "GET" ? 200 : 405, {
      success: req.method === "GET",
      message: req.method === "GET" ? "SummitPay webhook ativo." : "Método não permitido."
    });
  }

  const secret = String(process.env.SUMMITPAY_WEBHOOK_SECRET || "").trim();
  if (!secret) {
    console.error("SummitPay webhook: SUMMITPAY_WEBHOOK_SECRET não configurado.");
    return send(res, 500, { success: false, message: "Segredo de assinatura do webhook não configurado." });
  }

  try {
    const rawBody = await readRawBody(req);
    const timestamp = String(req.headers["x-novaera-timestamp"] || "").trim();
    const signature = String(req.headers["x-novaera-signature"] || "").trim();
    const timestampNumber = Number(timestamp);

    if (!timestamp || !Number.isFinite(timestampNumber) || Math.abs(Math.floor(Date.now() / 1000) - timestampNumber) > 300) {
      return send(res, 401, { success: false, message: "Timestamp do webhook inválido ou expirado." });
    }

    const expected = "sha256=" + createHmac("sha256", secret)
      .update(timestamp + "." + rawBody.toString("utf8"))
      .digest("hex");
    if (!safeEqual(expected, signature)) {
      return send(res, 401, { success: false, message: "Assinatura do webhook inválida." });
    }

    let body = {};
    try { body = JSON.parse(rawBody.toString("utf8")); }
    catch { return send(res, 400, { success: false, message: "JSON do webhook inválido." }); }

    // Avisos de sandbox não podem gerar Purchase de produção.
    if (body.sandbox === true || String(req.headers["x-novaera-event"] || "").startsWith("sandbox.")) {
      return send(res, 200, { success: true, ignored: true, sandbox: true });
    }

    const paymentId = String(body.idTransaction || body.transactionId || body.id || "").trim();
    if (!paymentId) {
      return send(res, 400, { success: false, message: "ID da transação ausente no webhook." });
    }

    const apiKey = getApiKey();
    if (!apiKey) return send(res, 500, { success: false, message: "SUMMITPAY_API_KEY não configurada." });

    // Confere o estado diretamente na SummitPay antes de disparar o Purchase.
    const providerResponse = await fetch(
      API_BASE + "/v1/transactions/?idTransaction=" + encodeURIComponent(paymentId),
      { method: "GET", headers: { "X-API-Key": apiKey, Accept: "application/json" }, cache: "no-store" }
    );
    const providerText = await providerResponse.text();
    let verified = {};
    try { verified = providerText ? JSON.parse(providerText) : {}; } catch { verified = {}; }

    if (!providerResponse.ok || verified.status === "error" || verified.success === false) {
      console.error("SummitPay webhook: falha ao validar transação.", {
        paymentId, responseStatus: providerResponse.status
      });
      return send(res, 502, { success: false, message: "Não foi possível validar a transação na SummitPay." });
    }

    const transaction = verified.data && typeof verified.data === "object" ? verified.data : verified;
    const status = String(transaction.status_raw || transaction.status || body.status || "").toUpperCase();
    if (!APPROVED.has(status)) {
      return send(res, 200, { success: true, ignored: true, status: status || "UNKNOWN" });
    }

    const accessToken = String(process.env.TIKTOK_ACCESS_TOKEN || "").trim();
    const pixelId = String(process.env.TIKTOK_PIXEL_ID || "DCIQ0OJC77U3A586CD00").trim();
    if (!accessToken) {
      console.error("TikTok Purchase: TIKTOK_ACCESS_TOKEN não configurado.");
      return send(res, 500, { success: false, message: "Token da Events API do TikTok não configurado." });
    }

    const email = String(transaction.customer?.email || transaction.email || "").trim().toLowerCase();
    const value = amountNumber(transaction.amount || body.amount);
    if (!email || !value) {
      console.error("TikTok Purchase: dados ausentes na cobrança aprovada.", {
        paymentId, hasEmail: Boolean(email), hasAmount: Boolean(value)
      });
      return send(res, 422, { success: false, message: "E-mail ou valor da transação aprovada não encontrado." });
    }

    const event = {
      event: "Purchase",
      event_time: Math.floor(Date.now() / 1000),
      event_id: "dynastia_purchase_" + paymentId,
      user: { email: hashEmail(email) },
      properties: {
        currency: "BRL",
        value,
        content_type: "product",
        description: String(transaction.description || "Robux - DynastiaBux"),
        order_id: paymentId
      },
      page: { url: "https://dynastiabux.vercel.app/" }
    };

    const tiktokResponse = await fetch(
      "https://business-api.tiktok.com/open_api/v1.3/event/track/",
      {
        method: "POST",
        headers: { "Access-Token": accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({ event_source: "web", event_source_id: pixelId, data: [event] }),
        cache: "no-store"
      }
    );
    const tiktokText = await tiktokResponse.text();
    let tiktokData = {};
    try { tiktokData = tiktokText ? JSON.parse(tiktokText) : {}; } catch { tiktokData = {}; }

    if (!tiktokResponse.ok || Number(tiktokData.code) !== 0) {
      console.error("TikTok Events API Purchase error.", {
        paymentId, responseStatus: tiktokResponse.status,
        code: tiktokData.code, message: tiktokData.message
      });
      return send(res, 502, { success: false, message: "TikTok não confirmou o recebimento do Purchase." });
    }

    return send(res, 200, {
      success: true,
      purchaseSent: true,
      event: "Purchase",
      eventId: event.event_id,
      deliveryId: req.headers["x-novaera-delivery"] || null
    });
  } catch (error) {
    console.error("SummitPay webhook processing failed.", error);
    return send(res, 502, { success: false, message: "Falha ao processar webhook da SummitPay." });
  }
}
