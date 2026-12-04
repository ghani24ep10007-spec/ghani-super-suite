const MARKET_TARGETS = [
  { symbol: "MSFT",      stooq: "msft.us", name: "Microsoft Corporation",        scope: "Global", sector: "Cloud & AI" },
  { symbol: "NVDA",      stooq: "nvda.us", name: "NVIDIA Corporation",           scope: "Global", sector: "Semikonduktor" },
  { symbol: "AAPL",      stooq: "aapl.us", name: "Apple Inc.",                   scope: "Global", sector: "Teknologi" },
  { symbol: "BBCA.JK",   stooq: "",        name: "PT Bank Central Asia Tbk",     scope: "IDX",    sector: "Perbankan" },
  { symbol: "BBRI.JK",   stooq: "",        name: "PT Bank Rakyat Indonesia Tbk", scope: "IDX",    sector: "Perbankan" },
  { symbol: "TLKM.JK",   stooq: "",        name: "PT Telkom Indonesia Tbk",      scope: "IDX",    sector: "Telekomunikasi" },
  { symbol: "BMRI.JK",   stooq: "",        name: "PT Bank Mandiri Tbk",          scope: "IDX",    sector: "Perbankan" },
  { symbol: "ASII.JK",   stooq: "",        name: "PT Astra International Tbk",   scope: "IDX",    sector: "Otomotif & Ind" },
  { symbol: "005930.KS", stooq: "",        name: "Samsung Electronics",          scope: "Global", sector: "Elektronik" },
  { symbol: "9988.HK",   stooq: "",        name: "Alibaba Group",                scope: "Global", sector: "E-Commerce" }
];

const COUNTRIES_FB = {
  IDN: { cca3: "IDN", name: "Indonesia",      capital: "Jakarta",          region: "Asia",     population: 277534122,  flag: "https://flagcdn.com/w80/id.png" },
  USA: { cca3: "USA", name: "United States",  capital: "Washington, D.C.", region: "Americas", population: 334914895,  flag: "https://flagcdn.com/w80/us.png" },
  RUS: { cca3: "RUS", name: "Russia",         capital: "Moscow",           region: "Europe",   population: 144200000,  flag: "https://flagcdn.com/w80/ru.png" },
  CHN: { cca3: "CHN", name: "China",          capital: "Beijing",          region: "Asia",     population: 1410710000, flag: "https://flagcdn.com/w80/cn.png" },
  PRK: { cca3: "PRK", name: "North Korea",    capital: "Pyongyang",        region: "Asia",     population: 26160821,   flag: "https://flagcdn.com/w80/kp.png" },
  KOR: { cca3: "KOR", name: "South Korea",    capital: "Seoul",            region: "Asia",     population: 51712619,   flag: "https://flagcdn.com/w80/kr.png" },
  JPN: { cca3: "JPN", name: "Japan",          capital: "Tokyo",            region: "Asia",     population: 124500000,  flag: "https://flagcdn.com/w80/jp.png" },
  SGP: { cca3: "SGP", name: "Singapore",      capital: "Singapore",        region: "Asia",     population: 5917600,    flag: "https://flagcdn.com/w80/sg.png" }
};

async function fetchText(url, ms = 4000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 GhaniIntlPortal/2.0" }, signal: ctrl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.text();
  } finally { clearTimeout(id); }
}

async function getFx() {
  try {
    const d = JSON.parse(await fetchText("https://open.er-api.com/v6/latest/USD", 4000));
    const r = d.rates || {};
    const idr = Number(r.IDR || 0);
    const out = {};
    for (const c of ["USD","IDR","RUB","CNY","KRW","EUR","JPY","SGD"]) {
      if (r[c] !== undefined) out[c] = { per_usd: Number(r[c]), to_idr: (idr > 0 && r[c] > 0) ? Number((idr / r[c]).toFixed(2)) : null };
    }
    return { updated_utc: d.time_last_update_utc, idrPerUsd: idr, rates: out };
  } catch { return { updated_utc: null, idrPerUsd: 0, rates: {} }; }
}

async function fetchYahoo(symbol) {
  for (const h of ["query1.finance.yahoo.com", "query2.finance.yahoo.com"]) {
    try {
      const d = JSON.parse(await fetchText("https://" + h + "/v8/finance/chart/" + encodeURIComponent(symbol) + "?interval=1d&range=5d", 3500));
      const m = d && d.chart && d.chart.result && d.chart.result[0] && d.chart.result[0].meta;
      if (m && m.regularMarketPrice !== undefined && m.regularMarketPrice !== null) {
        const p = Number(m.regularMarketPrice);
        const prev = Number(m.chartPreviousClose || m.previousClose || p);
        return {
          live: true, dataSource: "Yahoo (" + h.split(".")[0] + ")",
          currency: m.currency || (symbol.endsWith(".JK") ? "IDR" : "USD"),
          price: Number(p.toFixed(2)),
          changePct: Number((prev > 0 ? ((p - prev) / prev) * 100 : 0).toFixed(2)),
          volume: Number(m.regularMarketVolume || 0)
        };
      }
    } catch {}
  }
  return null;
}

async function fetchStooq(stooqSym) {
  if (!stooqSym) return null;
  try {
    const csv = await fetchText("https://stooq.com/q/l/?s=" + encodeURIComponent(stooqSym) + "&f=sd2t2ohlcv&h&e=csv", 3500);
    const lines = csv.trim().split(/\r?\n/);
    if (lines.length < 2) return null;
    const cols = lines[1].split(",");
    const open = Number(cols[3]);
    const close = Number(cols[6]);
    if (!close || isNaN(close)) return null;
    return {
      live: true, dataSource: "Stooq Open CSV",
      currency: "USD", price: Number(close.toFixed(2)),
      changePct: Number((open > 0 ? ((close - open) / open) * 100 : 0).toFixed(2)),
      volume: Number(cols[7] || 0)
    };
  } catch { return null; }
}

async function getWb(iso3, ind) {
  try {
    const d = JSON.parse(await fetchText("https://api.worldbank.org/v2/country/" + iso3 + "/indicator/" + ind + "?format=json&per_page=8", 4000));
    if (!Array.isArray(d) || !Array.isArray(d[1])) return { latest: null, year: null };
    const hit = d[1].find(x => x && x.value !== null);
    return hit ? { latest: Number(hit.value), year: hit.date } : { latest: null, year: null };
  } catch { return { latest: null, year: null }; }
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=180, stale-while-revalidate=300");
  const action = (req.query && req.query.action) ? req.query.action : "markets";

  try {
    if (action === "country") {
      const code = String((req.query && req.query.code) || "IDN").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
      let rc = null;
      try {
        const arr = JSON.parse(await fetchText("https://restcountries.com/v3.1/alpha/" + code, 3800));
        rc = Array.isArray(arr) ? arr[0] : arr;
      } catch {}
      const fb = COUNTRIES_FB[code] || { cca3: code, name: code, capital: "-", region: "-", population: 0, flag: "" };
      const name = (rc && rc.name && rc.name.common) ? rc.name.common : fb.name;

      const [gdp, inf, net, newsRes] = await Promise.allSettled([
        getWb(code, "NY.GDP.MKTP.CD"),
        getWb(code, "FP.CPI.TOTL.ZG"),
        getWb(code, "IT.NET.USER.ZS"),
        fetchText("https://api.gdeltproject.org/api/v2/doc/doc?query=" + encodeURIComponent('"' + name + '"') + "&mode=ArtList&maxrecords=6&format=json&sort=DateDesc", 4000).then(t => JSON.parse(t))
      ]);

      return res.status(200).json({
        status: "success",
        relay: process.env.VERCEL_REGION || "VERCEL-EDGE",
        profile: {
          cca3: code, name,
          capital: (rc && Array.isArray(rc.capital) && rc.capital[0]) ? rc.capital[0] : fb.capital,
          region: (rc && rc.region) ? rc.region : fb.region,
          population: (rc && rc.population) ? rc.population : fb.population,
          flag: (rc && rc.flags && rc.flags.png) ? rc.flags.png : fb.flag
        },
        macro: {
          gdp: gdp.status === "fulfilled" ? gdp.value : { latest: null, year: null },
          inflation: inf.status === "fulfilled" ? inf.value : { latest: null, year: null },
          internet: net.status === "fulfilled" ? net.value : { latest: null, year: null }
        },
        news: (newsRes.status === "fulfilled" && newsRes.value && Array.isArray(newsRes.value.articles))
          ? newsRes.value.articles.map(a => ({ title: a.title, url: a.url, domain: a.domain }))
          : []
      });
    }

    const [fx, companies] = await Promise.all([
      getFx(),
      Promise.all(MARKET_TARGETS.map(async (t) => {
        let q = await fetchYahoo(t.symbol);
        if (!q && t.stooq) q = await fetchStooq(t.stooq);
        if (!q) {
          return Object.assign({}, t, {
            live: false, dataSource: "N/A (Zero-Hallucination)",
            currency: t.symbol.endsWith(".JK") ? "IDR" : "USD",
            price: null, priceIdr: null, changePct: null, volume: 0
          });
        }
        const priceIdr = q.currency === "IDR"
          ? Math.round(q.price)
          : (fx.idrPerUsd > 0 && q.currency === "USD" ? Math.round(q.price * fx.idrPerUsd) : null);
        return Object.assign({}, t, q, { priceIdr });
      }))
    ]);

    return res.status(200).json({
      status: "success",
      relay: process.env.VERCEL_REGION || "VERCEL-EDGE",
      fetched_at: new Date().toISOString(),
      forex: fx,
      live_count: companies.filter(c => c.live).length,
      companies
    });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
};