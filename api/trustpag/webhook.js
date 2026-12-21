import { createHash, timingSafeEqual } from "node:crypto";
import {
  API_BASE,
  firstValueDeep,
  getApiKey,
  readBody,
  send
} from "./common.js";

const APPROVED = new Set(["APPROVED", "PAID", "COMPLETED", "CONFIRMED", "SUCCESS", "SUCCEEDED"]);

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && timingSafeEqual(left, right);
}

function findMetadataDeep(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 10) return null;
  for (const [key, candidate] of Object.entries(value)) {
    if (key.toLowerCase() === "metadata" && candidate && typeof candidate === "object" && !Array.isArray(candidate)) return candidate;
  }
  for (const child of Object.values(value)) {
    const found = findMetadataDeep(child, depth + 1);
    if (found) return found;
  }
  return null;
}

function parseMetadata(value) {
  if (!value) return {};
  if (typeof value === "object" && !Array.isArray(value)) return value;
  if (typeof value !== "string") return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function asMoney(value, isCents = false) {
  const amount = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  // O checkout envia o valor em BRL no metadata; a TrustPag trabalha em centavos.
  return Number((isCents ? amount / 100 : amount).toFixed(2));
}

// O envelope do webhook pode ter id próprio (evt_...) e o ID da cobrança
// dentro de data.object.id (pix_...). Nunca consultar a API com o ID do evento.
function extractChargeId(body) {
  const parseObject = (value) => {
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
      } catch { return null; }
    }
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  };
  const root = parseObject(body) || {};
  const data = parseObject(root.data);
  const dataObject = parseObject(data?.object);
  const nested = [
    dataObject,
    parseObject(data?.charge),
    parseObject(data?.payment),
    data,
    parseObject(root.charge),
    parseObject(root.payment),
    parseObject(root.object?.charge),
    root
  ].filter(Boolean);
  const explicitKeys = [
    "chargeId", "charge_id", "paymentId", "payment_id",
    "transactionId", "transaction_id", "pixId", "pix_id"
  ];
  for (const source of nested) {
    for (const key of explicitKeys) {
      const value = source[key];
      if (typeof value === "string" && value.trim() && !/^evt[_-]/i.test(value.trim())) {
        return value.trim();
      }
    }
  }
  // Prefere IDs encontrados no objeto de cobrança/dados, não o id do envelope.
  for (const source of nested) {
    const value = source.id;
    if (typeof value === "string" && value.trim() && !/^evt[_-]/i.test(value.trim())) {
      return value.trim();
    }
  }
  return "";
}

function hashEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  return email ? createHash("sha256").update(email).digest("hex") : "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, req.method === "GET" ? 200 : 405, {
      success: req.method === "GET",
      message: req.method === "GET" ? "TrustPag webhook ativo." : "Método não permitido."
    });
  }

  const secret = String(process.env.TRUSTPAG_WEBHOOK_SECRET || "");
  const body = readBody(req);
  const suppliedSecret =
    req.query?.secret ||
    req.headers?.["x-webhook-secret"] ||
    req.headers?.["x-trustpag-secret"] ||
    body.secret ||
    "";

  if (!secret) {
    console.error("TrustPag webhook: TRUSTPAG_WEBHOOK_SECRET não configurado.");
    return send(res, 500, { success: false, message: "Webhook não configurado." });
  }
  if (!safeEqual(secret, suppliedSecret)) {
    return send(res, 401, { success: false, message: "Webhook não autorizado." });
  }

  const eventId = String(firstValueDeep(body, ["eventId", "event_id"]) || (typeof body.id === "string" && /^evt[_-]/i.test(body.id) ? body.id : "")).trim();
  const eventType = String(firstValueDeep(body, ["event", "type", "eventType", "event_type"]) || "").trim().toLowerCase();

  // A TrustPag test notification may contain only evt_test and no charge ID.
  // Authenticate it above, then acknowledge it without querying a real charge.
  const testId = String(firstValueDeep(body, ["id", "eventId", "event_id"]) || "").trim().toLowerCase();
  if (testId === "evt_test" || eventId.toLowerCase() === "evt_test") {
    return send(res, 200, { success: true, test: true, message: "Webhook de teste recebido." });
  }

  const paymentId = extractChargeId(body);

  if (!paymentId) {
    console.error("TrustPag webhook: ID da cobrança ausente no evento.", {
      eventId: eventId || null,
      eventType: eventType || null,
      rootKeys: Object.keys(body).slice(0, 30),
      dataKeys: body.data && typeof body.data === "object" ? Object.keys(body.data).slice(0, 30) : []
    });
    return send(res, 400, { success: false, message: "ID da cobrança ausente no evento." });
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return send(res, 500, { success: false, message: "TrustPag API key não configurada." });
  }

  try {
    // Nunca confiamos no status enviado pelo webhook: consultamos a cobrança na TrustPag.
    const providerResponse = await fetch(
      API_BASE + "/pix/charges/" + encodeURIComponent(paymentId),
      {
        method: "GET",
        redirect: "manual",
        headers: { Authorization: "Bearer " + apiKey, Accept: "application/json" },
        cache: "no-store"
      }
    );

    const raw = await providerResponse.text();
    let verified = {};
    try { verified = raw ? JSON.parse(raw) : {}; }
    catch { verified = {}; }

    if (!providerResponse.ok || verified.success === false || verified.error) {
      console.error("TrustPag webhook: falha ao validar cobrança.", {
        paymentId,
        responseStatus: providerResponse.status
      });
      return send(res, 502, { success: false, message: "Não foi possível validar a cobrança na TrustPag." });
    }

    const status = String(firstValueDeep(verified, [
      "status", "paymentStatus", "payment_status", "state"
    ]) || "").toUpperCase();

    if (!APPROVED.has(status)) {
      return send(res, 200, { success: true, ignored: true, status: status || "UNKNOWN" });
    }

    const accessToken = String(process.env.TIKTOK_ACCESS_TOKEN || "").trim();
    const pixelId = String(process.env.TIKTOK_PIXEL_ID || "DCIQ0OJC77U3A586CD00").trim();
    if (!accessToken) {
      console.error("TikTok Purchase: TIKTOK_ACCESS_TOKEN não configurado.");
      return send(res, 500, { success: false, message: "Token da Events API do TikTok não configurado." });
    }

    const verifiedMetadata = parseMetadata(findMetadataDeep(verified) || firstValueDeep(verified, ["metadata"]));
    const webhookMetadata = parseMetadata(findMetadataDeep(body) || firstValueDeep(body, ["metadata"]));
    const metadata = { ...webhookMetadata, ...verifiedMetadata };
    const email = String(
      firstValueDeep(verified, ["email", "customerEmail", "customer_email"]) ||
      metadata.email ||
      metadata.buyerEmail ||
      firstValueDeep(body, ["email", "customerEmail", "customer_email"]) ||
      ""
    ).trim().toLowerCase();

    if (!email) {
      console.error("TikTok Purchase: cobrança aprovada sem e-mail disponível.", { paymentId });
      return send(res, 422, { success: false, message: "E-mail do comprador não encontrado na cobrança aprovada." });
    }

    const providerAmount = firstValueDeep(verified, ["amountInCents", "amount_in_cents"]);
    const rawAmount = firstValueDeep(verified, ["amount", "value", "total"]);
    const value = metadata.amount
      ? asMoney(metadata.amount)
      : asMoney(providerAmount || rawAmount, true);
    if (!value) {
      console.error("TikTok Purchase: valor ausente na cobrança aprovada.", { paymentId });
      return send(res, 422, { success: false, message: "Valor da cobrança aprovada não encontrado." });
    }

    const ttclid = String(metadata.ttclid || "").trim();
    const ttp = String(metadata.ttp || "").trim();
    const pageUrl = String(metadata.pageUrl || metadata.page_url || "https://dynastiabux.vercel.app/").trim();
    const referrer = String(metadata.referrer || "").trim();
    const product = String(
      metadata.product ||
      firstValueDeep(verified, ["description", "productName", "product_name"]) ||
      "Robux - DynastiaBux"
    ).trim();

    const user = { email: hashEmail(email) };
    if (ttp) user.ttp = ttp;
    if (ttclid) user.ttclid = ttclid;
    if (metadata.ip) user.ip = String(metadata.ip).trim();
    if (metadata.userAgent || metadata.user_agent) user.user_agent = String(metadata.userAgent || metadata.user_agent).trim();
    const event = {
      event: "Purchase",
      event_time: Math.floor(Date.now() / 1000),
      event_id: "dynastia_purchase_" + paymentId,
      user,
      properties: {
        currency: "BRL",
        value,
        content_type: "product",
        description: product,
        order_id: paymentId
      },
      page: { url: pageUrl }
    };
    if (referrer) event.page.referrer = referrer;

    const tiktokResponse = await fetch(
      "https://business-api.tiktok.com/open_api/v1.3/event/track/",
      {
        method: "POST",
        headers: {
          "Access-Token": accessToken,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          event_source: "web",
          event_source_id: pixelId,
          data: [event]
        }),
        cache: "no-store"
      }
    );

    const tiktokText = await tiktokResponse.text();
    let tiktokData = {};
    try { tiktokData = tiktokText ? JSON.parse(tiktokText) : {}; }
    catch { tiktokData = {}; }

    if (!tiktokResponse.ok || Number(tiktokData.code) !== 0) {
      console.error("TikTok Events API Purchase error.", {
        paymentId,
        responseStatus: tiktokResponse.status,
        code: tiktokData.code,
        message: tiktokData.message
      });
      return send(res, 502, { success: false, message: "TikTok não confirmou o recebimento do Purchase." });
    }

    return send(res, 200, {
      success: true,
      purchaseSent: true,
      event: "Purchase",
      eventId: event.event_id
    });
  } catch (error) {
    console.error("TrustPag webhook processing failed.", error);
    return send(res, 502, { success: false, message: "Falha ao processar webhook." });
  }
}
