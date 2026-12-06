import { createHash } from "node:crypto";

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export function readBody(req) {
  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  return body && typeof body === "object" && !Array.isArray(body) ? body : {};
}

export function firstValueDeep(value, keys, depth = 0) {
  if (!value || typeof value !== "object" || depth > 10) return "";
  const wanted = new Set(keys.map((key) => key.toLowerCase()));
  for (const [key, candidate] of Object.entries(value)) {
    if (wanted.has(key.toLowerCase()) && candidate !== undefined && candidate !== null && candidate !== "") {
      if (typeof candidate !== "object") return candidate;
    }
  }
  for (const child of Object.values(value)) {
    const found = firstValueDeep(child, keys, depth + 1);
    if (found !== "") return found;
  }
  return "";
}

export function normalizeAmount(value) {
  if (typeof value === "string") value = value.replace(",", ".");
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return amount > 500 ? amount / 100 : amount;
}

export function getCustomerDefaults() {
  const combined = process.env.PINGUPAG_CUSTOMER_DATA || "";
  const fields = Object.fromEntries(combined.split(";").map((part) => {
    const index = part.indexOf("=");
    if (index < 0) return ["", ""];
    return [part.slice(0, index).trim().toUpperCase(), part.slice(index + 1).trim()];
  }).filter(([key]) => key));

  return {
    cpf: process.env.PINGUPAG_CPF || process.env.PINGUPAG_CUSTOMER_CPF || fields.CPF || "",
    phone: process.env.PINGUPAG_PHONE || process.env.PINGUPAG_NUMERO || process.env.PINGUPAG_CUSTOMER_PHONE || fields.PHONE || fields.NUMERO || ""
  };
}

function sha256(value) {
  return createHash("sha256").update(String(value).trim().toLowerCase()).digest("hex");
}

function getCookie(req, name) {
  const cookieHeader = String(req.headers?.cookie || "");
  const pair = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(name + "="));
  if (!pair) return "";
  try { return decodeURIComponent(pair.slice(name.length + 1)); } catch { return pair.slice(name.length + 1); }
}

const sentPurchaseEvents = new Set();
const pendingPurchaseEvents = new Map();

export async function reportTikTokPurchase({ req, paymentId, email, amount }) {
  const accessToken = process.env.TIKTOK_ACCESS_TOKEN;
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const numericAmount = normalizeAmount(amount);
  if (!accessToken || !paymentId || !/^\\S+@\\S+\\.\\S+$/.test(normalizedEmail) || numericAmount <= 0) {
    console.error("TikTok Purchase not sent: missing or invalid payment data/configuration.", {
      hasToken: Boolean(accessToken), hasPaymentId: Boolean(paymentId), hasEmail: Boolean(normalizedEmail), amount: numericAmount
    });
    return false;
  }

  const eventId = "dynastia_purchase_" + String(paymentId);
  if (sentPurchaseEvents.has(eventId)) return true;
  if (pendingPurchaseEvents.has(eventId)) return pendingPurchaseEvents.get(eventId);

  const task = (async () => {
  const forwardedFor = String(req.headers?.["x-forwarded-for"] || "");
  const ip = forwardedFor.split(",")[0].trim() || String(req.headers?.["x-real-ip"] || "");
  const userAgent = String(req.headers?.["user-agent"] || "");
  const ttp = getCookie(req, "_ttp");
  const ttclid = String(req.query?.ttclid || req.body?.ttclid || "");
  const pageUrl = String(req.headers?.referer || "https://kingdombuxs.shop/");

  const payload = {
    event_source: "web",
    event_source_id: "DC509VRC77U0A5LSPVS0",
    data: [{
      event: "Purchase",
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId,
      user: {
        email: sha256(normalizedEmail),
        ...(ip ? { ip } : {}),
        ...(userAgent ? { user_agent: userAgent } : {}),
        ...(ttp ? { ttp } : {}),
        ...(ttclid ? { ttclid } : {})
      },
      properties: { currency: "BRL", value: Number(numericAmount.toFixed(2)), order_id: String(paymentId) },
      page: { url: pageUrl }
    }]
  };

  try {
    const response = await fetch("https://business-api.tiktok.com/open_api/v1.3/event/track/", {
      method: "POST",
      headers: { "Access-Token": accessToken, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.code !== 0) {
      console.error("TikTok Events API Purchase rejected.", { httpStatus: response.status, code: result.code, message: result.message, paymentId });
      return false;
    }
    sentPurchaseEvents.add(eventId);
    console.log("TikTok Purchase accepted.", { paymentId, eventId, value: Number(numericAmount.toFixed(2)), requestId: result.request_id });
    return true;
  } catch (error) {
    console.error("TikTok Events API Purchase network error.", { paymentId, message: error instanceof Error ? error.message : String(error) });
    return false;
  }
  })();

  pendingPurchaseEvents.set(eventId, task);
  try { return await task; }
  finally { pendingPurchaseEvents.delete(eventId); }
}
