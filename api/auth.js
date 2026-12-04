const { requireSecret, sha256Hex, safeEqualHex, signSession, verifySession, parseCookies } = require("./_lib/auth-guard.js");

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  let secret = "";
  try {
    secret = requireSecret("PORTAL_AUTH_SECRET");
  } catch {
    return res.status(503).json({
      status: "error",
      code: "AUTH_NOT_CONFIGURED",
      message: "Fail-Closed aktif: Setel PORTAL_AUTH_SECRET, PORTAL_ADMIN_HASH, dan PORTAL_ANALYST_HASH di Vercel Env."
    });
  }

  const action = (req.query && req.query.action) ? req.query.action : "status";

  if (req.method === "GET" && action === "status") {
    const cookies = parseCookies(req.headers.cookie);
    const h = req.headers.authorization || "";
    const tok = cookies.ghani_portal_session || (h.startsWith("Bearer ") ? h.slice(7).trim() : "");
    const user = verifySession(tok, secret);
    return res.status(200).json({
      status: "success",
      service: "international-portal-auth-v2",
      failClosed: true,
      authenticated: Boolean(user),
      user: user || null
    });
  }

  if (req.method === "POST" && action === "logout") {
    res.setHeader("Set-Cookie", "ghani_portal_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
    return res.status(200).json({ status: "success", loggedOut: true });
  }

  if (req.method === "POST" && action === "login") {
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};

    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const adminHash   = String(process.env.PORTAL_ADMIN_HASH || "").trim();
    const analystHash = String(process.env.PORTAL_ANALYST_HASH || "").trim();
    const inputHash   = sha256Hex(username + ":" + password);

    let matched = null;
    if (username === "admin" && adminHash && safeEqualHex(inputHash, adminHash)) {
      matched = { sub: "uid-admin-01", username: "admin", role: "ADMIN", name: "Rizqi Ghani Adinata (Chief Cloud & AI Architect)" };
    } else if (username === "analyst" && analystHash && safeEqualHex(inputHash, analystHash)) {
      matched = { sub: "uid-analyst-02", username: "analyst", role: "ANALYST", name: "Executive Reviewer (Read-Only)" };
    }

    if (!matched) {
      return res.status(401).json({ status: "error", message: "Username atau password tidak valid." });
    }

    const payload = Object.assign({}, matched, { iat: Date.now(), exp: Date.now() + (6 * 60 * 60 * 1000) });
    const token = signSession(payload, secret);
    res.setHeader("Set-Cookie", "ghani_portal_session=" + encodeURIComponent(token) + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=21600");
    return res.status(200).json({ status: "success", user: payload });
  }

  return res.status(400).json({ status: "error", message: "Action auth tidak valid." });
};