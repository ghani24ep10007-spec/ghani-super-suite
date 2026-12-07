import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";

const ALLOWED_EMAILS = new Set([
  "ghani.adinata178@gmail.com",
  "maulanasahir895@gmail.com",
  "ghanisyifanur@gmail.com",
  "ghani.24ep10007@students.unugha.id"
]);

const EXTERNAL_LINKS = [
  { name: "GitHub Spec",     url: "https://github.com/ghani24ep10007-spec",                        category: "CI/CD" },
  { name: "Vercel Team",     url: "https://vercel.com/ghanisyifanur-6980",                         category: "Cloud" },
  { name: "Supabase Core",   url: "https://supabase.com/dashboard/project/rcabjsojpqgljbefadpt",   category: "Database" },
  { name: "Cloudflare Edge", url: "https://dash.cloudflare.com/",                                  category: "DNS/Pages" },
  { name: "AI Studio Apps",  url: "https://aistudio.google.com/u/3/apps",                          category: "AI" },
  { name: "MovaDB Product",  url: "https://halovina.com/products/movadb/",                         category: "Reference" },
  { name: "RuangAPI ID",     url: "http://ruangapi.id/",                                           category: "Reference" }
];

let cachedRegistry = null;
function loadRegistry() {
  if (cachedRegistry) return cachedRegistry;
  try {
    const p = path.join(process.cwd(), "public", "ecosystem-registry.json");
    cachedRegistry = JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    cachedRegistry = { host: "DESKTOP-9RQL6VQ", mainRoot: "E:\\Server\\Projects", apps: [], localProjects: [] };
  }
  return cachedRegistry;
}

function sha256Hex(str) {
  return crypto.createHash("sha256").update(String(str || "")).digest("hex");
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || "").trim(), "utf8");
  const bb = Buffer.from(String(b || "").trim(), "utf8");
  if (ba.length === 0 || ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function getAuthSecret() {
  const s = String(process.env.OWNER_AUTH_SECRET || "").trim();
  return s.length >= 24 ? s : "";
}

function signToken(payload, secret) {
  const b64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(b64).digest("base64url");
  return b64 + "." + sig;
}

function verifyToken(token, secret) {
  if (!token || !secret || typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const expected = crypto.createHmac("sha256", secret).update(parts[0]).digest("base64url");
  if (!safeEqual(parts[1], expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    if (!ALLOWED_EMAILS.has(String(data.email || "").toLowerCase())) return null;
    return data;
  } catch { return null; }
}

function parseCookies(header) {
  const map = {};
  String(header || "").split(";").forEach(pair => {
    const idx = pair.indexOf("=");
    if (idx > 0) map[pair.slice(0, idx).trim()] = decodeURIComponent(pair.slice(idx + 1).trim());
  });
  return map;
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

function authenticateRequest(req) {
  const secret = getAuthSecret();
  if (!secret) return { ok: false, code: 503, error: "FAIL_CLOSED: OWNER_AUTH_SECRET belum disetel di Vercel Env." };

  // 1. Verifikasi via SHA-256 Probe Key (Header x-probe-key)
  const probeKey = String(req.headers["x-probe-key"] || "").trim();
  const probeHashEnv = String(process.env.OWNER_PROBE_HASH || "").trim();
  if (probeKey && probeHashEnv && safeEqual(sha256Hex(probeKey), probeHashEnv)) {
    return { ok: true, user: { email: "ghani.24ep10007@students.unugha.id", role: "OWNER_PROBE", authVia: "SHA256_PROBE_KEY" } };
  }

  // 2. Verifikasi via HttpOnly Cookie atau Bearer Token
  const cookies = parseCookies(req.headers.cookie);
  const authH = String(req.headers.authorization || "");
  const tok = cookies.ghani_owner_sess || (authH.startsWith("Bearer ") ? authH.slice(7).trim() : "");
  const session = verifyToken(tok, secret);
  if (session) return { ok: true, user: session };

  return { ok: false, code: 401, error: "UNAUTHORIZED: Login 4-Email Allowlist atau x-probe-key diperlukan." };
}

// Anti-SSRF Guard (Loopback, RFC1918, Metadata, Tailscale CGNAT, Manual Redirect + DNS Lookup)
function isBlockedIpv4(ip) {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some(n => isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedIpv6(ip) {
  const low = ip.toLowerCase();
  if (low === "::1" || low === "::" || low.startsWith("fc") || low.startsWith("fd") || low.startsWith("fe80")) return true;
  if (low.startsWith("::ffff:")) return isBlockedIpv4(low.slice(7));
  return false;
}

async function assertSafeHttps(rawUrl) {
  let u;
  try { u = new URL(String(rawUrl || "").trim()); } catch { throw new Error("SSRF_BLOCK: URL tidak valid"); }
  if (u.protocol !== "https:") throw new Error("SSRF_BLOCK: Wajib HTTPS");
  if (u.username || u.password) throw new Error("SSRF_BLOCK: Kredensial inline dilarang");
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) throw new Error("SSRF_BLOCK: Host internal diblokir");
  if (net.isIP(h)) {
    if (net.isIPv4(h) ? isBlockedIpv4(h) : isBlockedIpv6(h)) throw new Error("SSRF_BLOCK: IP internal/metadata/CGNAT diblokir");
    return u.toString();
  }
  const recs = await dns.lookup(h, { all: true });
  if (!recs || !recs.length) throw new Error("SSRF_BLOCK: DNS gagal");
  for (const r of recs) {
    if (r.family === 4 ? isBlockedIpv4(r.address) : isBlockedIpv6(r.address)) throw new Error("SSRF_BLOCK: DNS mengarah ke IP internal");
  }
  return u.toString();
}

async function probeSafeUrl(rawUrl, timeoutMs = 3200) {
  const start = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let cur = rawUrl;
    let res = null;
    for (let hop = 0; hop <= 2; hop++) {
      await assertSafeHttps(cur);
      res = await fetch(cur, { method: "HEAD", redirect: "manual", headers: { "User-Agent": "GhaniSingleFnAuditor/4.0" }, signal: ctrl.signal });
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
    const hsts    = Boolean(h && h.get("strict-transport-security"));
    const nosniff = Boolean(h && h.get("x-content-type-options"));
    const xfoCsp  = Boolean(h && (h.get("x-frame-options") || h.get("content-security-policy")));
    const refPol  = Boolean(h && h.get("referrer-policy"));

    let owasp = ok ? 40 : 0;
    if (ok && hsts) owasp += 15;
    if (ok && nosniff) owasp += 15;
    if (ok && xfoCsp) owasp += 15;
    if (ok && refPol) owasp += 15;

    let risk = "AMAN";
    let action = "Pertahankan SLA & monitor rutin";
    if (!ok) { risk = "KRITIS"; action = "Periksa DNS/SSL atau redeploy proyek terkait"; }
    else if (owasp < 70) { risk = "TINGGI"; action = "Pasang OWASP Security Headers (vercel.json / _headers)"; }
    else if (latencyMs > 800 || owasp < 85) { risk = "SEDANG"; action = "Optimasi edge cache & lengkapi header CSP/Referrer"; }

    return { ok, httpCode: code, latencyMs, owasp, risk, action, headers: { hsts, nosniff, xfoCsp, refPol } };
  } catch (err) {
    const msg = String(err && err.message ? err.message : "Error");
    const isSsrf = msg.startsWith("SSRF_BLOCK");
    return {
      ok: false, httpCode: isSsrf ? 400 : 0, latencyMs: Date.now() - start, owasp: 0,
      risk: isSsrf ? "BLOCKED_SSRF" : "KRITIS",
      action: isSsrf ? msg : (err.name === "AbortError" ? "Timeout (>3,2 dtk) - cek origin" : "Host/SSL tidak terjangkau"),
      headers: { hsts: false, nosniff: false, xfoCsp: false, refPol: false }
    };
  } finally {
    clearTimeout(timer);
  }
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(data));
}

function resolveRoute(req) {
  const full = new URL(req.url || "/", "https://localhost");
  const qPath = full.searchParams.get("__path");
  if (qPath) return qPath.replace(/^\/+|\/+$/g, "");
  return full.pathname.replace(/^\/api\/?/, "").replace(/^\/+|\/+$/g, "");
}

function parseNum(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return isNaN(v) ? null : v;
  const n = Number(String(v).replace(/[^0-9.,\-]/g, "").replace(",", "."));
  return isNaN(n) ? null : n;
}

export default async function handler(req, res) {
  const route = resolveRoute(req);
  const mem = process.memoryUsage();
  const heapUsedMb = Number((mem.heapUsed / 1048576).toFixed(2));
  const rssMb = Number((mem.rss / 1048576).toFixed(2));

  // 1. PUBLIC HEALTH CHECK
  if (route === "" || route === "health") {
    return sendJson(res, 200, {
      status: "success",
      service: "ghani-super-suite-single-fn-v4",
      architecture: "Single Serverless Function (1/12 Vercel Hobby Plan)",
      nodeVersion: process.version,
      memory: { heapUsedMb, rssMb },
      failClosedConfigured: Boolean(getAuthSecret()),
      allowlistCount: ALLOWED_EMAILS.size,
      routes: ["health", "auth/status", "auth/login", "auth/logout", "full-analysis", "cd-manifest", "ssrf-probe", "etl-evm", "prompt-compiler"],
      timestamp: new Date().toISOString()
    });
  }

  // 2. AUTH ROUTES (FAIL-CLOSED 4-EMAIL ALLOWLIST + SHA-256)
  if (route === "auth/status" && req.method === "GET") {
    const auth = authenticateRequest(req);
    if (auth.code === 503) return sendJson(res, 503, { status: "error", message: auth.error });
    return sendJson(res, 200, {
      status: "success",
      authenticated: auth.ok,
      user: auth.ok ? auth.user : null,
      allowlist: Array.from(ALLOWED_EMAILS)
    });
  }

  if (route === "auth/logout" && req.method === "POST") {
    res.setHeader("Set-Cookie", "ghani_owner_sess=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
    return sendJson(res, 200, { status: "success", loggedOut: true });
  }

  if (route === "auth/login" && req.method === "POST") {
    const secret = getAuthSecret();
    const passHashEnv = String(process.env.OWNER_PASS_HASH || "").trim();
    const probeHashEnv = String(process.env.OWNER_PROBE_HASH || "").trim();
    if (!secret || !passHashEnv) {
      return sendJson(res, 503, { status: "error", message: "FAIL_CLOSED: OWNER_AUTH_SECRET / OWNER_PASS_HASH belum dikonfigurasi." });
    }

    const body = await readJsonBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const probeKey = String(body.probeKey || "").trim();

    let valid = false;
    let role = "OWNER";

    if (probeKey && probeHashEnv && safeEqual(sha256Hex(probeKey), probeHashEnv)) {
      valid = true;
      role = "OWNER_PROBE";
    } else if (ALLOWED_EMAILS.has(email) && password) {
      if (safeEqual(sha256Hex(password), passHashEnv)) valid = true;
    }

    if (!valid) {
      return sendJson(res, 401, { status: "error", message: "Ditolak: Email tidak masuk 4-Email Allowlist atau Password/Probe Key salah." });
    }

    const activeEmail = ALLOWED_EMAILS.has(email) ? email : "ghani.24ep10007@students.unugha.id";
    const payload = { email: activeEmail, role, iat: Date.now(), exp: Date.now() + (6 * 60 * 60 * 1000) };
    const tok = signToken(payload, secret);
    res.setHeader("Set-Cookie", "ghani_owner_sess=" + encodeURIComponent(tok) + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=21600");
    return sendJson(res, 200, { status: "success", user: payload });
  }

  // GATE RBAC FAIL-CLOSED UNTUK SELURUH RUTE OWNER BERIKUTNYA
  const auth = authenticateRequest(req);
  if (!auth.ok) {
    return sendJson(res, auth.code, { status: "error", message: auth.error });
  }

  const reg = loadRegistry();

  // 3. RUTE BARU: FULL ANALYSIS SELURUH EKOSISTEM WEBAPP
  if (route === "full-analysis" && req.method === "GET") {
    const apps = Array.isArray(reg.apps) ? reg.apps.slice(0, 32) : [];
    const results = await Promise.all(apps.map(async (a) => {
      const p = await probeSafeUrl(a.url, 3200);
      return Object.assign({}, a, p, {
        cdCommand: 'Set-Location "' + (a.folder || ("E:\\Server\\Projects\\" + a.kode)) + '"'
      });
    }));

    const total = results.length;
    const online = results.filter(x => x.ok).length;
    const offline = total - online;
    const avgLatencyMs = online > 0 ? Math.round(results.filter(x => x.ok).reduce((s, x) => s + x.latencyMs, 0) / online) : 0;
    const avgOwasp = total > 0 ? Math.round(results.reduce((s, x) => s + x.owasp, 0) / total) : 0;
    const slaPct = total > 0 ? Number(((online / total) * 100).toFixed(1)) : 0;

    const byPlatform = {};
    const riskCounts = { KRITIS: 0, TINGGI: 0, SEDANG: 0, AMAN: 0 };
    for (const r of results) {
      const pl = r.platform || ".my.id";
      if (!byPlatform[pl]) byPlatform[pl] = { platform: pl, online: 0, issue: 0 };
      if (r.ok) byPlatform[pl].online++; else byPlatform[pl].issue++;
      if (riskCounts[r.risk] !== undefined) riskCounts[r.risk]++; else riskCounts.KRITIS++;
    }

    return sendJson(res, 200, {
      status: "success",
      analyzedAt: new Date().toISOString(),
      actor: auth.user.email,
      host: reg.host,
      memory: { heapUsedMb, rssMb },
      summary: { total, online, offline, slaPct, avgLatencyMs, avgOwasp, riskCounts },
      byPlatform: Object.values(byPlatform),
      apps: results.sort((a, b) => a.owasp - b.owasp)
    });
  }

  // 4. RUTE BARU: FULL CD MANIFEST & SEMUA PROYEK LOKAL DESKTOP-9RQL6VQ
  if (route === "cd-manifest" && req.method === "GET") {
    return sendJson(res, 200, {
      status: "success",
      host: reg.host || "DESKTOP-9RQL6VQ",
      mainRoot: reg.mainRoot || "E:\\Server\\Projects",
      backupRoot: reg.backupRoot || "D:\\Server",
      archiveRoot: reg.archiveRoot || "E:\\00_Arsip_Terstruktur",
      allowlist: Array.from(ALLOWED_EMAILS),
      externalLinks: EXTERNAL_LINKS,
      totalLocalProjects: (reg.localProjects || []).length,
      localProjects: reg.localProjects || []
    });
  }

  // 5. RUTE BARU: LIVE SSRF PROBE & NEGATIVE SECURITY TESTER
  if (route === "ssrf-probe" && req.method === "POST") {
    const body = await readJsonBody(req);
    const targetUrl = String(body.url || "").trim();
    if (!targetUrl) return sendJson(res, 400, { status: "error", message: "Parameter url wajib diisi." });
    const resProbe = await probeSafeUrl(targetUrl, 3500);
    const httpOut = resProbe.risk === "BLOCKED_SSRF" ? 400 : 200;
    return sendJson(res, httpOut, { status: httpOut === 200 ? "success" : "blocked", targetUrl, result: resProbe });
  }

  // 6. RUTE BARU: ETL DATA CLEANER & PMBOK EVM ENGINE
  if (route === "etl-evm" && req.method === "POST") {
    const body = await readJsonBody(req);
    const mode = String(body.mode || "evm").toLowerCase();

    if (mode === "etl") {
      const raw = Array.isArray(body.records) ? body.records : [];
      if (!raw.length) return sendJson(res, 400, { status: "error", message: "Records kosong." });
      const seen = new Set(); let dup = 0; let fixed = 0; const norm = [];
      for (const r of raw) {
        const nama = String(r.Nama_PT || r.nama || "Item").trim();
        const kode = String(r.Kode || r.kode || nama.slice(0, 6)).trim().toUpperCase();
        const key = kode + "|" + nama.toLowerCase();
        if (seen.has(key)) { dup++; continue; }
        seen.add(key);
        norm.push({ nama, kode, val: parseNum(r.Margin_Pct !== undefined ? r.Margin_Pct : (r.margin !== undefined ? r.margin : r.nilai)) });
      }
      const validVals = norm.map(x => x.val).filter(v => v !== null);
      const avg = validVals.length ? validVals.reduce((a, b) => a + b, 0) / validVals.length : 0;
      const clean = norm.map(x => {
        let v = x.val;
        if (v === null) { v = Number(avg.toFixed(1)); fixed++; }
        return { kode: x.kode, nama: x.nama, nilai: v, status: v < 10 ? "PERINGATAN" : "SEHAT" };
      }).sort((a, b) => b.nilai - a.nilai);
      return sendJson(res, 200, { status: "success", mode: "etl", summary: { raw: raw.length, clean: clean.length, dupRemoved: dup, nullFixed: fixed }, records: clean });
    }

    const items = (Array.isArray(body.items) && body.items.length ? body.items : [
      { id: "WBS-01", name: "Single-Fn Router (1/12)", bac: 120, pv: 120, ev: 120, ac: 105 },
      { id: "WBS-02", name: "Fail-Closed 4-Email RBAC", bac: 140, pv: 135, ev: 135, ac: 128 },
      { id: "WBS-03", name: "Migrasi RLS Supabase", bac: 180, pv: 150, ev: 118, ac: 160 }
    ]).map(x => {
      const bac = parseNum(x.bac) || 0, pv = parseNum(x.pv) || 0, ev = parseNum(x.ev) || 0, ac = parseNum(x.ac) || 0;
      const cpi = ac > 0 ? Number((ev / ac).toFixed(2)) : 1;
      const spi = pv > 0 ? Number((ev / pv).toFixed(2)) : 1;
      return { id: x.id, name: x.name, bac, pv, ev, ac, cpi, spi, eac: cpi > 0 ? Number((bac / cpi).toFixed(1)) : bac, status: cpi < 1 ? "OVER-BUDGET" : "EFISIEN" };
    }).sort((a, b) => a.cpi - b.cpi);

    const tBac = items.reduce((s, x) => s + x.bac, 0);
    const tPv  = items.reduce((s, x) => s + x.pv, 0);
    const tEv  = items.reduce((s, x) => s + x.ev, 0);
    const tAc  = items.reduce((s, x) => s + x.ac, 0);
    const pCpi = tAc > 0 ? Number((tEv / tAc).toFixed(2)) : 1;
    const pSpi = tPv > 0 ? Number((tEv / tPv).toFixed(2)) : 1;
    return sendJson(res, 200, { status: "success", mode: "evm", portfolio: { bac: tBac, ev: tEv, ac: tAc, cpi: pCpi, spi: pSpi, eac: pCpi > 0 ? Number((tBac / pCpi).toFixed(1)) : tBac }, items });
  }

  // 7. RUTE BARU: PROMPT COMPILER (/Prompenggener)
  if (route === "prompt-compiler" && req.method === "POST") {
    const body = await readJsonBody(req);
    const mods = Array.isArray(body.modifiers) && body.modifiers.length ? body.modifiers.join(" ") : "/expertmode /academic /TLDR /simplify /zero-hallucination";
    const role = String(body.role || "Senior Full-Stack Cloud Architect (Node 22.x LTS Native ESM)").trim();
    const obj  = String(body.objective || "").trim();
    const cons = String(body.constraints || "Single Serverless Function (1/12), Fail-Closed 4-Email RBAC, Inline SVG Knaflic, PowerShell 5.1 Idempoten.").trim();
    if (!obj) return sendJson(res, 400, { status: "error", message: "Objective wajib diisi." });

    const compiled = [
      mods,
      "[ROLE] " + role,
      "[CONTEXT] Host: DESKTOP-9RQL6VQ | Main: E:\\Server\\Projects\\ghani-super-suite | Backup: D:\\Server | 4-Email Allowlist Aktif",
      "[OBJECTIVE] " + obj,
      "[CONSTRAINTS & VERIFICATION] " + cons
    ].join("\n");
    const score = Math.min(100, 45 + (role.length > 20 ? 15 : 5) + (obj.length > 35 ? 20 : 10) + (cons.length > 30 ? 20 : 10));
    return sendJson(res, 200, { status: "success", score, tokens: Math.round(compiled.length / 3.8), compiled });
  }

  return sendJson(res, 404, { status: "error", message: "Rute API tidak ditemukan: /api/" + route });
}