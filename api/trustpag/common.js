import { randomUUID } from "node:crypto";

// Host oficial da API SummitPay (documentação: usesummitpay.com/api).
export const API_BASE = "https://usesummitpay.com/api";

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

export function amountInBRL(value) {
  const amount = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Number(amount.toFixed(2));
}

export function makeExternalId() {
  return "dynastia_" + Date.now() + "_" + randomUUID().replace(/-/g, "").slice(0, 12);
}

// Mantém o nome SUMMITPAY_API_KEY na Vercel; o valor agora é a chave SummitPay.
export function getApiKey() {
  return String(process.env.SUMMITPAY_API_KEY || "")
    .trim()
    .replace(/^Bearer\\s+/i, "")
    .replace(/^[\\"']|[\\"']$/g, "")
    .trim();
}
