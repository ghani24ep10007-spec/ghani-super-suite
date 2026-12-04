const crypto = require("crypto");

function requireSecret(envName) {
  const val = String(process.env[envName] || "").trim();
  if (!val || val.length < 24) throw new Error("AUTH_CONFIG_ERROR");
  return val;
}

function sha256Hex(text) {
  return crypto.createHash("sha256").update(String(text || "")).digest("hex");
}

function safeEqualHex(aHex, bHex) {
  const a = Buffer.from(String(aHex || "").trim(), "utf8");
  const b = Buffer.from(String(bHex || "").trim(), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signSession(payload, secret) {
  const b64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(b64).digest("base64url");
  return b64 + "." + sig;
}

function verifySession(token, secret) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const expected = crypto.createHmac("sha256", secret).update(parts[0]).digest("base64url");
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch { return null; }
}

function parseCookies(cookieHeader) {
  const out = {};
  String(cookieHeader || "").split(";").forEach(pair => {
    const idx = pair.indexOf("=");
    if (idx > 0) out[pair.slice(0, idx).trim()] = decodeURIComponent(pair.slice(idx + 1).trim());
  });
  return out;
}

module.exports = { requireSecret, sha256Hex, safeEqualHex, signSession, verifySession, parseCookies };