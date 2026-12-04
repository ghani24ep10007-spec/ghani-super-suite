const PERSONAS = {
  cloud:   "Senior International Cloud, DevOps & ISO 27001 Security Consultant (Node 22 LTS, Vercel, Cloudflare, Supabase).",
  finance: "Principal Corporate Finance & Global Macro Strategist (IDX, US Tech, FX & Executive SCR Storytelling).",
  pmo:     "Certified PMBOK Program Director (EVM CPI/SPI/EAC, Risk Governance, Resource Optimization).",
  data:    "Lead Data Scientist & AI Architect (CRISP-DM, ETL Quality, Statistical Modeling, Zero-Hallucination)."
};

async function fetchJson(url, options = {}, ms = 5500) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { ok: res.ok, status: res.status, json, text };
  } finally { clearTimeout(id); }
}

function detectSymbol(text) {
  const up = String(text || "").toUpperCase();
  const map = {
    "BBCA": "BBCA.JK", "BCA": "BBCA.JK", "BBRI": "BBRI.JK", "BRI": "BBRI.JK",
    "TLKM": "TLKM.JK", "TELKOM": "TLKM.JK", "BMRI": "BMRI.JK", "MANDIRI": "BMRI.JK",
    "ASII": "ASII.JK", "ASTRA": "ASII.JK", "MSFT": "MSFT", "MICROSOFT": "MSFT",
    "NVDA": "NVDA", "NVIDIA": "NVDA", "AAPL": "AAPL", "APPLE": "AAPL",
    "TSLA": "TSLA", "SAMSUNG": "005930.KS", "ALIBABA": "9988.HK"
  };
  const m = up.match(/\b([A-Z]{2,5}\.JK|[0-9]{4,6}\.(KS|HK|T))\b/);
  if (m) return m[1];
  for (const k of Object.keys(map)) {
    if (new RegExp("\\b" + k + "\\b").test(up)) return map[k];
  }
  return null;
}

async function fetchLiveTicker(symbol) {
  try {
    const r = await fetchJson("https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(symbol) + "?interval=1d&range=5d", {
      headers: { "User-Agent": "Mozilla/5.0 GhaniAiConsultant/2.0" }
    }, 3600);
    const m = r.json && r.json.chart && r.json.chart.result && r.json.chart.result[0] && r.json.chart.result[0].meta;
    if (!m || m.regularMarketPrice === undefined) return null;
    const p = Number(m.regularMarketPrice);
    const prev = Number(m.chartPreviousClose || m.previousClose || p);
    return { symbol: m.symbol || symbol, name: m.longName || m.shortName || symbol, price: p.toFixed(2), currency: m.currency || "USD", changePct: (prev > 0 ? ((p - prev) / prev) * 100 : 0).toFixed(2) };
  } catch { return null; }
}

async function fetchLiveFx() {
  try {
    const r = await fetchJson("https://open.er-api.com/v6/latest/USD", {}, 3600);
    return (r.json && r.json.rates) ? r.json.rates : null;
  } catch { return null; }
}

async function callModel(acc, systemPrompt, userPrompt) {
  const prov = String(acc.provider || "").toLowerCase();
  let key = String(acc.apiKey || "").trim();
  if (!key) {
    if (prov === "gemini") key = process.env.GEMINI_API_KEY || "";
    else if (prov === "groq") key = process.env.GROQ_API_KEY || "";
    else if (prov === "openrouter") key = process.env.OPENROUTER_API_KEY || "";
    else if (prov === "openai") key = process.env.OPENAI_API_KEY || "";
  }
  if (!key) return { ok: false, status: 401, reason: "API Key belum terpasang (lanjut ke model berikutnya)" };

  if (prov === "gemini") {
    const model = acc.model || "gemini-2.5-flash";
    const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(key);
    const r = await fetchJson(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: systemPrompt + "\n\nKueri: " + userPrompt }] }] })
    }, 5500);
    const out = r.json && r.json.candidates && r.json.candidates[0] && r.json.candidates[0].content && r.json.candidates[0].content.parts && r.json.candidates[0].content.parts[0] && r.json.candidates[0].content.parts[0].text;
    if (r.ok && out) return { ok: true, text: out };
    return { ok: false, status: r.status, reason: r.status === 429 ? "Kuota Token Habis (HTTP 429)" : ("Gemini HTTP " + r.status) };
  }

  let endpoint = "https://openrouter.ai/api/v1/chat/completions";
  if (prov === "groq") endpoint = "https://api.groq.com/openai/v1/chat/completions";
  else if (prov === "openai") endpoint = "https://api.openai.com/v1/chat/completions";

  const headers = { "Content-Type": "application/json", "Authorization": "Bearer " + key };
  if (prov === "openrouter") { headers["HTTP-Referer"] = "https://rizqighaniadinata.my.id"; headers["X-Title"] = "Ghani Intl Portal v2"; }

  const r = await fetchJson(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: acc.model || (prov === "groq" ? "llama-3.3-70b-versatile" : "openrouter/free"),
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
      max_tokens: 480
    })
  }, 5500);
  const out = r.json && r.json.choices && r.json.choices[0] && r.json.choices[0].message && r.json.choices[0].message.content;
  if (r.ok && out) return { ok: true, text: out };
  const reason = (r.status === 429 || r.status === 402) ? ("Kuota/Saldo API Habis (HTTP " + r.status + ")") : (prov.toUpperCase() + " HTTP " + r.status);
  return { ok: false, status: r.status, reason };
}

function buildDeterministicConsult(prompt, personaKey, quote, fx, activeLabel) {
  const lines = [];
  lines.push("[AI Konsultan Enterprise • Mode Cadangan Terverifikasi | Akun: " + activeLabel + "]");
  if (quote) {
    const dir = Number(quote.changePct) >= 0 ? "menguat" : "melemah";
    lines.push("• Data Pasar Riil " + quote.name + " (" + quote.symbol + "): " + quote.price + " " + quote.currency + " (" + dir + " " + quote.changePct + "%).");
  }
  if (fx && /kurs|usd|idr|rupiah|rub|cny|krw|valas|fx/i.test(prompt)) {
    lines.push("• Kurs Valas Riil (Basis 1 USD): IDR " + Number(fx.IDR || 0).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " | CNY " + Number(fx.CNY || 0).toFixed(2) + " | KRW " + Number(fx.KRW || 0).toFixed(1) + " | RUB " + Number(fx.RUB || 0).toFixed(2) + ".");
  }
  if (personaKey === "cloud") {
    lines.push("• Rekomendasi Arsitektur & Keamanan: Kunci seluruh secret di Vercel Env (fail-closed), terapkan 6 OWASP Security Headers, blokir SSRF via DNS lookup, dan pantau SLA seluruh 26+ WebApp di Tab 1.");
  } else if (personaKey === "pmo") {
    lines.push("• Rekomendasi PMBOK EVM: Fokuskan tindakan korektif pada paket WBS dengan CPI < 1,00 atau SPI < 1,00, lalu kunci baseline anggaran EAC sebelum eksekusi sprint berikutnya.");
  } else if (personaKey === "data") {
    lines.push("• Rekomendasi Data Science (CRISP-DM): Jalankan deduplikasi, imputasi nilai kosong, dan deteksi outlier Z-Score pada Tab 5 sebelum memodelkan proyeksi 12 bulan.");
  } else {
    lines.push("• Rekomendasi Eksekutif (SCR): Gunakan pembanding margin tertimbang & volatilitas pasar sebelum realokasi anggaran; lengkapi API Key Gemini/Groq/OpenRouter di Pool Model untuk jawaban generatif penuh.");
  }
  return lines.join("\n");
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    return res.status(200).json({
      status: "success",
      service: "ai-consultant-failover-v2",
      personas: Object.keys(PERSONAS),
      providers: ["gemini", "groq", "openrouter", "openai", "enterprise-builtin"]
    });
  }

  try {
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};

    const prompt = String(body.prompt || "").trim();
    if (!prompt) return res.status(400).json({ status: "error", message: "Pertanyaan tidak boleh kosong." });
    const personaKey = PERSONAS[body.persona] ? body.persona : "cloud";
    const lang = String(body.lang || "id").toLowerCase() === "en" ? "English" : "Bahasa Indonesia";

    const pool = Array.isArray(body.pool) && body.pool.length ? body.pool : [
      { id: "m1", label: "Primary Gemini",   provider: "gemini",     model: "gemini-2.5-flash",        tokenLimit: 50000, tokensUsed: 0, active: true },
      { id: "m2", label: "Backup Groq",      provider: "groq",       model: "llama-3.3-70b-versatile", tokenLimit: 50000, tokensUsed: 0, active: true },
      { id: "m3", label: "Backup OpenRouter",provider: "openrouter", model: "openrouter/free",         tokenLimit: 50000, tokensUsed: 0, active: true },
      { id: "m4", label: "Enterprise Core",  provider: "enterprise-builtin", model: "deterministic-v2", tokenLimit: 9999999, tokensUsed: 0, active: true }
    ];

    const sym = detectSymbol(prompt);
    const needFx = /kurs|usd|idr|rupiah|rub|cny|krw|valas|fx/i.test(prompt);
    const [quote, fx] = await Promise.all([
      sym ? fetchLiveTicker(sym) : Promise.resolve(null),
      needFx ? fetchLiveFx() : Promise.resolve(null)
    ]);

    let groundCtx = "";
    if (quote) groundCtx += "Live Market: " + quote.name + " (" + quote.symbol + ") = " + quote.price + " " + quote.currency + " (" + quote.changePct + "%). ";
    if (fx) groundCtx += "Live FX 1 USD = Rp " + Number(fx.IDR || 0).toFixed(0) + ", CNY " + Number(fx.CNY || 0).toFixed(2) + ". ";

    const systemPrompt = "Role: " + PERSONAS[personaKey] + " Jawab dalam " + lang + " secara terstruktur, ringkas, berbasis data riil (Zero-Hallucination). " + groundCtx;

    const trace = [];
    let finalReply = null, chosen = null, switchedCount = 0;

    for (const acc of pool) {
      if (acc.active === false) {
        trace.push({ label: acc.label, provider: acc.provider, model: acc.model, result: "SKIPPED (Nonaktif)" });
        continue;
      }
      const limit = Number(acc.tokenLimit || 50000);
      const used  = Number(acc.tokensUsed || 0);
      if (used >= limit && acc.provider !== "enterprise-builtin") {
        switchedCount++;
        trace.push({ label: acc.label, provider: acc.provider, model: acc.model, result: "AUTO-SWITCH (Token Habis: " + used + "/" + limit + ")" });
        continue;
      }
      if (acc.provider === "enterprise-builtin") {
        finalReply = buildDeterministicConsult(prompt, personaKey, quote, fx, acc.label);
        chosen = acc;
        trace.push({ label: acc.label, provider: acc.provider, model: acc.model, result: "SUCCESS (Built-in Sovereign Engine)" });
        break;
      }

      const resCall = await callModel(acc, systemPrompt, prompt);
      if (resCall.ok) {
        finalReply = resCall.text;
        chosen = acc;
        trace.push({ label: acc.label, provider: acc.provider, model: acc.model, result: "SUCCESS (HTTP 200)" });
        break;
      } else {
        switchedCount++;
        trace.push({ label: acc.label, provider: acc.provider, model: acc.model, result: "AUTO-SWITCH (" + resCall.reason + ")" });
      }
    }

    if (!finalReply) {
      chosen = { id: "core-fallback", label: "Sovereign Core", provider: "enterprise-builtin", model: "deterministic-v2" };
      finalReply = buildDeterministicConsult(prompt, personaKey, quote, fx, chosen.label);
      trace.push({ label: chosen.label, provider: chosen.provider, model: chosen.model, result: "SUCCESS (Ultimate Failover)" });
    }

    const estTokens = Math.max(25, Math.round((prompt.length + finalReply.length) / 3.8));
    return res.status(200).json({
      status: "success",
      reply: finalReply,
      persona: personaKey,
      activeAccountId: chosen.id || null,
      activeLabel: chosen.label,
      providerUsed: chosen.provider,
      modelUsed: chosen.model,
      estimatedTokens: estTokens,
      switchedCount,
      realDataGrounded: Boolean(quote || fx),
      failoverTrace: trace
    });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
};