import { randomUUID } from "node:crypto";

export const API_BASE = "https://trustpag.space/api/v1";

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

export function amountInCents(value) {
  const amount = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * 100);
}

export function makeExternalId() {
  return "dynastia_" + Date.now() + "_" + randomUUID().replace(/-/g, "").slice(0, 12);
}

export function getApiKey() {
  // Aceita a chave pura ou o formato "Bearer <chave>" caso o valor da
  // variável tenha sido colado com o prefixo. O header é montado abaixo.
  return String(process.env.TRUSTPAG_API_KEY || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}
