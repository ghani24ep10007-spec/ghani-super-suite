import dns from "node:dns/promises";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";

let cached = null;
function getApps() {
  if (cached) return cached;
  try { cached = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "all-34-webapps.json"), "utf8")); }
  catch { cached = []; }
  return cached;
}

function isBlockedIpv4(ip) {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some(n => isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return a >= 224;
}

async function assertSafeHttps(rawUrl) {
  let u;
  try { u = new URL(String(rawUrl || "").trim()); } catch { throw new Error("SSRF_BLOCK: URL tidak valid"); }
  if (u.protocol !== "https:") throw new Error("SSRF_BLOCK: Wajib protokol HTTPS");
  if (u.username || u.password) throw new Error("SSRF_BLOCK: Kredensial URL dilarang");
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) throw new Error("SSRF_BLOCK: Host internal diblokir");
  if (net.isIP(h)) {
    if (net.isIPv4(h) ? isBlockedIpv4(h) : true) throw new Error("SSRF_BLOCK: IP internal diblokir");
    return u.toString();
  }
  const recs = await dns.lookup(h, { all: true });
  for (const r of recs) {
    if (r.family === 4 && isBlockedIpv4(r.address)) throw new Error("SSRF_BLOCK: DNS mengarah ke IP internal");
  }
  return u.toString();
}

async function probeUrl(rawUrl, timeoutMs = 2400) {
  const start = Date.now();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let cur = rawUrl;
    let res = null;
    for (let hop = 0; hop <= 2; hop++) {
      await assertSafeHttps(cur);
      res = await fetch(cur, { method: "HEAD", redirect: "manual", headers: { "User-Agent": "GhaniPortal/5.1" }, signal: ctrl.signal });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) break;
        cur = new URL(loc, cur).toString();
        continue;
      }
      break;
    }
    const latencyMs = Date.now() - start;
    const code = res ? res.status : 0;
    const ok = code >= 200 && code < 400;
    const h = res ? res.headers : null;
    let owasp = ok ? 40 : 0;
    if (ok && h) {
      if (h.get("strict-transport-security")) owasp += 15;
      if (h.get("x-content-type-options")) owasp += 15;
      if (h.get("x-frame-options") || h.get("content-security-policy")) owasp += 15;
      if (h.get("referrer-policy")) owasp += 15;
    }
    return { ok, httpCode: code, latencyMs, owasp, note: ok ? ("OK " + code) : ("HTTP " + code) };
  } catch (err) {
    const msg = String(err && err.message ? err.message : "Error");
    const isSsrf = msg.startsWith("SSRF_BLOCK");
    return { ok: false, httpCode: isSsrf ? 400 : 0, latencyMs: Date.now() - start, owasp: 0, note: isSsrf ? msg : (err.name === "AbortError" ? "Timeout" : "Offline") };
  } finally { clearTimeout(t); }
}

function sendJson(res, status, data, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(data));
}

export default async function handler(req, res) {
  const full = new URL(req.url || "/", "https://localhost");
  const route = (full.searchParams.get("__path") || full.pathname.replace(/^\/api\/?/, "")).replace(/^\/+|\/+$/g, "");
  const heapMb = Number((process.memoryUsage().heapUsed / 1048576).toFixed(2));

  if (route === "" || route === "health") {
    return sendJson(res, 200, {
      status: "success",
      service: "ghani-portal-34-webapps-v5.1",
      nodeVersion: process.version,
      heapMb,
      totalApps: getApps().length,
      timestamp: new Date().toISOString()
    });
  }

  if (route === "live") {
    const apps = getApps();
    const probed = await Promise.all(apps.map(async (a) => Object.assign({}, a, await probeUrl(a.url, 2400))));
    const online = probed.filter(x => x.ok).length;
    const avgMs = online > 0 ? Math.round(probed.filter(x => x.ok).reduce((s, x) => s + x.latencyMs, 0) / online) : 0;
    const avgOwasp = probed.length > 0 ? Math.round(probed.reduce((s, x) => s + x.owasp, 0) / probed.length) : 0;
    return sendJson(res, 200, {
      status: "success",
      cloud: "Vercel (" + (process.env.VERCEL_REGION || "GLOBAL") + ")",
      heapMb,
      syncedAt: new Date().toISOString(),
      summary: { total: probed.length, online, issue: probed.length - online, slaPct: probed.length ? Number(((online / probed.length) * 100).toFixed(1)) : 0, avgMs, avgOwasp },
      apps: probed
    }, "s-maxage=45, stale-while-revalidate=90");
  }

  return sendJson(res, 404, { status: "error", message: "Route not found" });
}