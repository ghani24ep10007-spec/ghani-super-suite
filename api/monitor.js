const fs = require("fs");
const path = require("path");
const { safeFetchHttps } = require("./_lib/ssrf-guard.js");

async function auditOne(app) {
  const start = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3600);
  try {
    const res = await safeFetchHttps(app.url, {
      method: "HEAD",
      headers: { "User-Agent": "GhaniIntlAuditor/2.0" },
      signal: ctrl.signal
    }, 2);
    const latencyMs = Date.now() - start;
    const code = res.status;
    const ok = code >= 200 && code < 400;
    const hsts = Boolean(res.headers.get("strict-transport-security"));
    const nosniff = Boolean(res.headers.get("x-content-type-options"));
    const xfoCsp = Boolean(res.headers.get("x-frame-options") || res.headers.get("content-security-policy"));
    const refPol = Boolean(res.headers.get("referrer-policy"));

    let secScore = ok ? 40 : 0;
    if (ok && hsts) secScore += 15;
    if (ok && nosniff) secScore += 15;
    if (ok && xfoCsp) secScore += 15;
    if (ok && refPol) secScore += 15;

    let grade = "F";
    if (ok && secScore >= 85 && latencyMs <= 700) grade = "A (International)";
    else if (ok && secScore >= 70) grade = "B (Produksi)";
    else if (ok) grade = "C (Perlu Header)";

    return Object.assign({}, app, {
      ok, httpCode: code, latencyMs, secScore, grade,
      headers: { hsts, nosniff, xfoCsp, refPol },
      note: ok ? "Aktif & Terenkripsi HTTPS" : ("HTTP " + code)
    });
  } catch (err) {
    const msg = String(err && err.message ? err.message : "Error");
    const isSsrf = msg.startsWith("SSRF_BLOCK");
    return Object.assign({}, app, {
      ok: false, httpCode: isSsrf ? 400 : 0, latencyMs: Date.now() - start, secScore: 0,
      grade: isSsrf ? "BLOCKED (SSRF)" : "F (Offline/DNS)",
      headers: { hsts: false, nosniff: false, xfoCsp: false, refPol: false },
      note: isSsrf ? msg : (err.name === "AbortError" ? "Timeout (>3,6 dtk)" : "Host/SSL tidak terjangkau")
    });
  } finally { clearTimeout(timer); }
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=90, stale-while-revalidate=180");

  try {
    if (req.method === "POST") {
      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
      if (body && body.url) {
        const single = await auditOne({ kode: "probe", nama: "Custom Probe", tipe: "custom", url: String(body.url).trim() });
        const statusCode = single.note.startsWith("SSRF_BLOCK") ? 400 : 200;
        return res.status(statusCode).json({ status: statusCode === 200 ? "success" : "blocked", result: single });
      }
    }

    const seedPath = path.join(process.cwd(), "public", "webapps-registry.json");
    const apps = JSON.parse(fs.readFileSync(seedPath, "utf8"));
    const audited = await Promise.all(apps.map(auditOne));
    const total = audited.length;
    const online = audited.filter(a => a.ok).length;
    const avgLatencyMs = online > 0 ? Math.round(audited.filter(a => a.ok).reduce((s, x) => s + x.latencyMs, 0) / online) : 0;
    const avgSecScore = total > 0 ? Math.round(audited.reduce((s, x) => s + x.secScore, 0) / total) : 0;

    return res.status(200).json({
      status: "success",
      relay: process.env.VERCEL_REGION || "VERCEL-EDGE",
      audited_at: new Date().toISOString(),
      summary: {
        total, online, offline: total - online,
        slaPct: total > 0 ? Number(((online / total) * 100).toFixed(1)) : 0,
        avgLatencyMs, avgSecScore
      },
      apps: audited
    });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
};