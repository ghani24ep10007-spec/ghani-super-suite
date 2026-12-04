function parseNum(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return isNaN(v) ? null : v;
  const n = Number(String(v).replace(/[^0-9.,\-]/g, "").replace(",", "."));
  return isNaN(n) ? null : n;
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(200).json({ status: "success", service: "intl-analytics-v2", modes: ["etl", "evm", "forecast"] });

  try {
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    const mode = String(body.mode || "etl").toLowerCase();

    if (mode === "forecast") {
      const base = Math.max(1, parseNum(body.baseRevenue) || 250);
      const growth = parseNum(body.monthlyGrowthPct) !== null ? parseNum(body.monthlyGrowthPct) : 6.5;
      const margin = parseNum(body.marginPct) !== null ? parseNum(body.marginPct) : 22.0;
      const months = [];
      let cur = base;
      for (let m = 1; m <= 12; m++) {
        cur = Number((cur * (1 + growth / 100)).toFixed(2));
        months.push({ month: "Bln " + m, revenue: cur, profit: Number(((cur * margin) / 100).toFixed(2)) });
      }
      return res.status(200).json({
        status: "success", mode: "forecast",
        total12mRevenue: Number(months.reduce((s, x) => s + x.revenue, 0).toFixed(1)),
        total12mProfit: Number(months.reduce((s, x) => s + x.profit, 0).toFixed(1)),
        months
      });
    }

    if (mode === "evm") {
      const raw = Array.isArray(body.items) ? body.items : [];
      if (!raw.length) return res.status(400).json({ status: "error", message: "WBS kosong." });
      const items = raw.map((r, i) => {
        const id = String(r.WBS_ID || r.id || ("WBS-0" + (i + 1))).trim();
        const name = String(r.Paket_Kerja || r.name || "Paket").trim();
        const bac = parseNum(r.BAC_RpJt !== undefined ? r.BAC_RpJt : r.bac) || 0;
        const pv  = parseNum(r.PV_RpJt !== undefined ? r.PV_RpJt : r.pv) || 0;
        const ev  = parseNum(r.EV_RpJt !== undefined ? r.EV_RpJt : r.ev) || 0;
        const ac  = parseNum(r.AC_RpJt !== undefined ? r.AC_RpJt : r.ac) || 0;
        const cpi = ac > 0 ? Number((ev / ac).toFixed(2)) : 1;
        const spi = pv > 0 ? Number((ev / pv).toFixed(2)) : 1;
        const eac = cpi > 0 ? Number((bac / cpi).toFixed(2)) : bac;
        const status = (cpi < 1 && spi < 1) ? "KRITIS" : (cpi < 1 ? "OVER-BUDGET" : (spi < 1 ? "TERLAMBAT" : "SEHAT"));
        return { id, name, bac, pv, ev, ac, cpi, spi, eac, status };
      }).sort((a, b) => a.cpi - b.cpi);

      const totBac = items.reduce((s, x) => s + x.bac, 0);
      const totPv  = items.reduce((s, x) => s + x.pv, 0);
      const totEv  = items.reduce((s, x) => s + x.ev, 0);
      const totAc  = items.reduce((s, x) => s + x.ac, 0);
      const cpi = totAc > 0 ? Number((totEv / totAc).toFixed(2)) : 1;
      const spi = totPv > 0 ? Number((totEv / totPv).toFixed(2)) : 1;
      return res.status(200).json({
        status: "success", mode: "evm",
        portfolio: { bac: totBac, ev: totEv, ac: totAc, cpi, spi, eac: cpi > 0 ? Number((totBac / cpi).toFixed(2)) : totBac },
        items
      });
    }

    // Default ETL
    const raw = Array.isArray(body.records) ? body.records : [];
    if (!raw.length) return res.status(400).json({ status: "error", message: "Records kosong." });
    const seen = new Set(); let dup = 0, fixed = 0; const norm = [];
    for (const r of raw) {
      const nama = String(r.Nama_PT || r.nama || "Tanpa Nama").trim();
      const kode = String(r.Kode || r.kode || nama.slice(0, 6)).trim().toUpperCase();
      const key = kode + "|" + nama.toLowerCase();
      if (seen.has(key)) { dup++; continue; }
      seen.add(key);
      norm.push({
        nama, kode, sektor: String(r.Sektor || r.sektor || "Industri").trim(),
        pendapatan: parseNum(r.Pendapatan_RpM !== undefined ? r.Pendapatan_RpM : r.pendapatan),
        margin: parseNum(r.Margin_Pct !== undefined ? r.Margin_Pct : r.margin)
      });
    }
    const vP = norm.map(x => x.pendapatan).filter(v => v !== null);
    const vM = norm.map(x => x.margin).filter(v => v !== null);
    const avgP = vP.length ? vP.reduce((a, b) => a + b, 0) / vP.length : 0;
    const avgM = vM.length ? vM.reduce((a, b) => a + b, 0) / vM.length : 0;
    const clean = norm.map(x => {
      let p = x.pendapatan, m = x.margin;
      if (p === null) { p = Number(avgP.toFixed(1)); fixed++; }
      if (m === null) { m = Number(avgM.toFixed(1)); fixed++; }
      return { nama: x.nama, kode: x.kode, sektor: x.sektor, pendapatan_rpm: p, margin_pct: m, laba_rpm: Number(((p * m) / 100).toFixed(1)) };
    });
    const mean = clean.reduce((s, x) => s + x.margin_pct, 0) / clean.length;
    const std  = Math.sqrt(clean.reduce((s, x) => s + Math.pow(x.margin_pct - mean, 2), 0) / clean.length);
    const records = clean.map(x => {
      const z = std > 0 ? Number(((x.margin_pct - mean) / std).toFixed(2)) : 0;
      return Object.assign({}, x, { z_score: z, status: x.margin_pct < 10 ? "PERINGATAN" : (z >= 1 ? "UNGGUL" : "SEHAT") });
    }).sort((a, b) => b.margin_pct - a.margin_pct);

    return res.status(200).json({
      status: "success", mode: "etl",
      summary: { raw_rows: raw.length, clean_rows: records.length, duplicates_removed: dup, nulls_repaired: fixed, alerts: records.filter(x => x.status === "PERINGATAN").length },
      records
    });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
};