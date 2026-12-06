import { firstValueDeep, normalizeAmount, readBody, reportTikTokPurchase, send } from "./common.js";

const API_BASE = "https://pagamento-processador.org.ua";
const PAID_STATUSES = new Set(["PAID", "APPROVED", "COMPLETED", "CONFIRMED", "SUCCESS", "SUCCEEDED", "SETTLED", "RECEIVED"]);

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return send(res, 405, { success: false, message: "Método não permitido." });
  }

  const apiKey = process.env.PINGUPAG_API_KEY;
  if (!apiKey) return send(res, 500, { success: false, message: "Configure PINGUPAG_API_KEY na Vercel." });

  const body = readBody(req);
  const id = String(req.method === "POST"
    ? (body.paymentId || body.payment_id || body.transactionId || body.transaction_id || body.id || "")
    : (req.query?.paymentId || req.query?.payment_id || req.query?.id || "")).trim();
  if (!id) return send(res, 400, { success: false, message: "Identificador da transação ausente." });

  try {
    const url = new URL(API_BASE + "/gateway/v1/query");
    url.searchParams.set("action", "get_transaction");
    url.searchParams.set("id", id);
    const upstream = await fetch(url, {
      method: "GET",
      headers: { "X-API-Key": apiKey },
      cache: "no-store"
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok || data.success === false || data.error) {
      console.error("PinguPag status lookup failed.", { paymentId: id, httpStatus: upstream.status });
      return send(res, upstream.status >= 400 ? upstream.status : 502, {
        success: false,
        message: data.message || data.error || "Não foi possível consultar o pagamento na PinguPag."
      });
    }

    const status = String(firstValueDeep(data, ["status", "payment_status", "paymentStatus"]) || "").toUpperCase();
    const paidValue = firstValueDeep(data, ["paid", "is_paid", "isPaid"]);
    const paid = paidValue === true || String(paidValue).toLowerCase() === "true" || PAID_STATUSES.has(status);

    let purchaseEventSent = false;
    if (paid && req.method === "POST") {
      const email = String(body.email || firstValueDeep(data, ["email", "customer_email", "customerEmail"]) || "").trim().toLowerCase();
      const amountInput = body.amount ?? firstValueDeep(data, ["amount_in_reais", "amountInReais", "total", "value", "amount", "amount_cents", "amountCents"]);
      const amount = normalizeAmount(amountInput);
      purchaseEventSent = await reportTikTokPurchase({
        req: { headers: req.headers, query: req.query || {}, body },
        paymentId: id,
        email,
        amount
      });
      if (!purchaseEventSent) {
        console.error("Approved PinguPag payment did not produce a TikTok Purchase.", { paymentId: id, hasEmail: Boolean(email), amount });
      }
    }

    return send(res, 200, { ...data, status, paid, purchaseEventSent });
  } catch (error) {
    console.error("PinguPag status request failed.", error);
    return send(res, 502, { success: false, message: "Falha ao consultar a PinguPag." });
  }
}
