import { randomUUID } from "node:crypto";
import { firstValueDeep, getCustomerDefaults, readBody, send } from "./common.js";

const API_BASE = "https://pagamento-processador.org.ua";

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { success: false, message: "Método não permitido." });

  const apiKey = process.env.PINGUPAG_API_KEY;
  const { cpf, phone } = getCustomerDefaults();
  if (!apiKey) return send(res, 500, { success: false, message: "Configure PINGUPAG_API_KEY na Vercel." });
  if (!cpf || !phone) {
    return send(res, 500, { success: false, message: "Configure PINGUPAG_CPF e PINGUPAG_PHONE (ou PINGUPAG_CUSTOMER_DATA) na Vercel." });
  }

  const body = readBody(req);
  const amount = Math.round(Number(body.amount) * 100);
  const email = String(body.email || "").trim().toLowerCase();
  const username = String(body.username || "").trim();
  if (!Number.isFinite(amount) || amount < 100 || !/^\S+@\S+\.\S+$/.test(email) || !username) {
    return send(res, 400, { success: false, message: "Confira o e-mail, usuário Roblox e valor do pedido." });
  }

  const reference = "dynastia_" + Date.now() + "_" + randomUUID().replace(/-/g, "").slice(0, 12);
  const payload = {
    amount,
    description: String(body.product || "Compra de Robux - DynastiaBux").slice(0, 180),
    reference,
    source: "api_externa",
    customer: {
      document: String(cpf).replace(/\D/g, ""),
      phone: String(phone).replace(/\D/g, ""),
      name: username,
      email
    }
  };

  try {
    const upstream = await fetch(API_BASE + "/gateway/v1/transaction", {
      method: "POST",
      headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store"
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok || data.success === false || data.error) {
      console.error("PinguPag transaction error.", { httpStatus: upstream.status, message: data.message || data.error || "API error" });
      return send(res, upstream.status >= 400 ? upstream.status : 502, {
        success: false,
        message: data.message || data.error || "A PinguPag não conseguiu criar o Pix."
      });
    }

    const id = firstValueDeep(data, ["id", "transaction_id", "transactionId", "transaction_id_internal"]);
    const code = firstValueDeep(data, ["pix_copy_paste", "copy_paste", "copyPaste", "pix_code", "pixCode", "qr_code", "brcode", "emv", "payload"]);
    const qr = firstValueDeep(data, ["qr_code_url", "qrcode_url", "qrCodeUrl", "qr_url", "image_url", "qrCode"]) || (() => { const base64 = firstValueDeep(data, ["qr_code_base64"]); return base64 ? (String(base64).startsWith("data:") ? String(base64) : "data:image/png;base64," + String(base64)) : ""; })();
    if (!id || (!code && !qr)) {
      console.error("PinguPag create response missing transaction or Pix fields.", { reference, responseKeys: Object.keys(data || {}) });
      return send(res, 502, { success: false, message: "A PinguPag respondeu, mas não retornou o ID e os dados do Pix esperados. Confira o formato da resposta da API." });
    }

    return send(res, 200, {
      success: true,
      paymentId: String(id),
      transaction_id: String(id),
      reference,
      copyPaste: String(code || ""),
      qrcodeUrl: String(qr || "")
    });
  } catch (error) {
    console.error("PinguPag create request failed.", error);
    return send(res, 502, { success: false, message: "Falha de comunicação com a PinguPag." });
  }
}
