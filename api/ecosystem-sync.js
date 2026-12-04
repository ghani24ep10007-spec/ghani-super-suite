const GH_USER = "ghani24ep10007-spec";
const SUPABASE_REF = "rcabjsojpqgljbefadpt";
const SUPABASE_URL = "https://" + SUPABASE_REF + ".supabase.co";

const EMAIL_IDENTITIES = [
  { id: "e1", email: "ghani.24ep10007@students.unugha.id", envKey: "GEMINI_KEY_UNUGHA", role: "GitHub Primary & Akademik UNUGHA",  platforms: ["GitHub", "AI Studio #1"] },
  { id: "e2", email: "maulanasahir895@gmail.com",          envKey: "GEMINI_KEY_SAHIR",  role: "Cloudflare, Domain & Operasional",  platforms: ["Cloudflare", "SumoPod", "AI Studio #2"] },
  { id: "e3", email: "ghanisyifanur@gmail.com",            envKey: "GEMINI_KEY_SYIFA",  role: "Vercel, Supabase & Produksi Cloud", platforms: ["Vercel", "Supabase", "AI Studio #3"] }
];

const CORE_SERVICES = [
  { kode: "super-suite", nama: "Ghani Super-Suite (Vercel)",      platform: "Vercel",           url: "https://ghani-super-suite.vercel.app/" },
  { kode: "barcode-pro", nama: "BarcodeInstansi Pro (CF Pages)",  platform: "Cloudflare Pages", url: "https://barcode-instansi-pro.pages.dev/" },
  { kode: "barcode-api", nama: "BarcodeInstansi Health API",      platform: "CF Functions",     url: "https://barcode-instansi-pro.pages.dev/api/health" },
  { kode: "supa-auth",   nama: "Supabase Auth Live (" + SUPABASE_REF + ")", platform: "Supabase", url: SUPABASE_URL + "/auth/v1/health" },
  { kode: "aset",        nama: "SIM-ASET UNUGHA (app.syifanur)",  platform: "Vercel + .my.id",  url: "https://app.syifanur.my.id/" },
  { kode: "selamanya",   nama: "Selamanya Syifa Nur Aeni v3.0",   platform: "CF Pages + .my.id",url: "https://selamanya.syifanur.my.id/" },
  { kode: "porto",       nama: "Portofolio Rizqi Ghani",          platform: "CF Pages + .my.id",url: "https://rizqighaniadinata.my.id/" }
];

async function fetchTimed(url, options = {}, ms = 4800) {
  const start = Date.now();
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
    const latencyMs = Date.now() - start;
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { ok: res.ok, status: res.status, latencyMs, json, text };
  } catch (err) {
    return { ok: false, status: 0, latencyMs: Date.now() - start, json: null, text: "", error: err.name === "AbortError" ? "Timeout" : err.message };
  } finally {
    clearTimeout(id);
  }
}

async function fetchGitHubLive() {
  const headers = { "User-Agent": "GhaniEcosystemSync/3.0", "Accept": "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers["Authorization"] = "Bearer " + process.env.GITHUB_TOKEN;

  const [profRes, reposRes] = await Promise.all([
    fetchTimed("https://api.github.com/users/" + GH_USER, { headers }, 4500),
    fetchTimed("https://api.github.com/users/" + GH_USER + "/repos?sort=updated&per_page=30", { headers }, 4800)
  ]);

  const repos = (reposRes.ok && Array.isArray(reposRes.json))
    ? reposRes.json.map(r => ({
        name: r.name,
        full_name: r.full_name,
        html_url: r.html_url,
        homepage: r.homepage || "",
        description: r.description || "-",
        language: r.language || "Web",
        stars: r.stargazers_count || 0,
        default_branch: r.default_branch || "main",
        updated_at: r.updated_at,
        private: Boolean(r.private)
      }))
    : [];

  return {
    ok: profRes.ok,
    username: GH_USER,
    profile_url: "https://github.com/" + GH_USER,
    public_repos: (profRes.json && profRes.json.public_repos) || repos.length,
    followers: (profRes.json && profRes.json.followers) || 0,
    repos
  };
}

async function runAiStudioDynamic(prompt, clientKeys, modelName) {
  const model = modelName || "gemini-2.5-flash";
  const trace = [];
  const slots = EMAIL_IDENTITIES.map((e, i) => ({
    email: e.email,
    key: (clientKeys && clientKeys[e.id] ? String(clientKeys[e.id]).trim() : "") || process.env[e.envKey] || (i === 0 ? (process.env.GEMINI_API_KEY || "") : "")
  }));

  for (const s of slots) {
    if (!s.key) {
      trace.push({ email: s.email, result: "SKIPPED (API Key AI Studio belum dipasang)" });
      continue;
    }
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(s.key);
    const r = await fetchTimed(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Anda adalah Asisten Arsitek Cloud & DevOps untuk ekosistem Rizqi Ghani Adinata (GitHub: ghani24ep10007-spec, Vercel: ghanisyifanur-6980, Supabase: rcabjsojpqgljbefadpt, Cloudflare Pages: barcode-instansi-pro.pages.dev). Jawab ringkas & akurat dalam Bahasa Indonesia:\n\n" + prompt }] }]
      })
    }, 6200);
    const out = r.json && r.json.candidates && r.json.candidates[0] && r.json.candidates[0].content && r.json.candidates[0].content.parts && r.json.candidates[0].content.parts[0] && r.json.candidates[0].content.parts[0].text;
    if (r.ok && out) {
      trace.push({ email: s.email, result: "SUCCESS (Google AI Studio HTTP 200)" });
      return { ok: true, emailUsed: s.email, modelUsed: model, reply: out, trace };
    }
    trace.push({ email: s.email, result: r.status === 429 ? "AUTO-SWITCH (Kuota AI Studio Habis HTTP 429)" : ("AUTO-SWITCH (HTTP " + r.status + ")") });
  }

  trace.push({ email: "deterministic-core@ghani-server", result: "SUCCESS (Built-in Dynamic Fallback)" });
  return {
    ok: true,
    emailUsed: "deterministic-core@ghani-server",
    modelUsed: "dynamic-ecosystem-core",
    reply: "[AI Studio Dynamic Fallback]\nKueri Anda diterima: \"" + prompt.slice(0, 140) + "\".\nUntuk mengaktifkan respons generatif penuh dari Google AI Studio (https://aistudio.google.com/u/3/apps), tempelkan API Key Gemini dari salah satu dari 3 email Anda di panel AI Studio atau setel GEMINI_KEY_UNUGHA / GEMINI_KEY_SAHIR / GEMINI_KEY_SYIFA di Vercel Environment Variables.",
    trace
  };
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "POST") {
    res.setHeader("Cache-Control", "no-store");
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    const prompt = String(body.prompt || "").trim();
    if (!prompt) return res.status(400).json({ status: "error", message: "Prompt kosong." });
    const ai = await runAiStudioDynamic(prompt, body.keys || {}, body.model || "gemini-2.5-flash");
    return res.status(200).json(Object.assign({ status: "success", timestamp: new Date().toISOString() }, ai));
  }

  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
  try {
    const [github, probes] = await Promise.all([
      fetchGitHubLive(),
      Promise.all(CORE_SERVICES.map(async (svc) => {
        const method = svc.platform === "Supabase" || svc.platform === "CF Functions" ? "GET" : "HEAD";
        const r = await fetchTimed(svc.url, { method, headers: { "User-Agent": "GhaniEcosystemSync/3.0" } }, 4200);
        const ok = r.status >= 200 && r.status < 400;
        return Object.assign({}, svc, { ok, httpCode: r.status, latencyMs: r.latencyMs, detail: ok ? "LIVE" : (r.error || ("HTTP " + r.status)) });
      }))
    ]);

    const online = probes.filter(p => p.ok).length;
    const avgLatencyMs = online > 0 ? Math.round(probes.filter(p => p.ok).reduce((s, p) => s + p.latencyMs, 0) / online) : 0;

    return res.status(200).json({
      status: "success",
      service: "ghani-dynamic-ecosystem-sync-v3",
      relay: process.env.VERCEL_REGION || "VERCEL-EDGE",
      synced_at: new Date().toISOString(),
      dashboards: {
        github: "https://github.com/" + GH_USER,
        vercel: "https://vercel.com/ghanisyifanur-6980",
        supabase: "https://supabase.com/dashboard/project/" + SUPABASE_REF,
        cloudflare: "https://dash.cloudflare.com/",
        ai_studio: "https://aistudio.google.com/u/3/apps",
        barcode_live: "https://barcode-instansi-pro.pages.dev/",
        super_suite_live: "https://ghani-super-suite.vercel.app/"
      },
      emails: EMAIL_IDENTITIES.map(e => ({
        id: e.id, email: e.email, role: e.role, platforms: e.platforms,
        serverKeyConfigured: Boolean(process.env[e.envKey])
      })),
      summary: {
        services_total: probes.length,
        services_online: online,
        sla_pct: probes.length ? Number(((online / probes.length) * 100).toFixed(1)) : 0,
        avg_latency_ms: avgLatencyMs,
        github_repos_count: github.repos.length
      },
      github,
      services: probes
    });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
};