import crypto from "node:crypto";

// Tepat 1.000.000 data (Integer standar - 100% stabil di semua HP & Laptop)
export const TOTAL_RECORDS = 1000000;

export const MARKET_SNAPSHOT = {
  capturedUtc: "2026-12-06T01:37:58.581Z",
  usdIdr: 18413.09,
  currenciesTracked: 166,
  indices: [
    { symbol: "^JKSE",   name: "IHSG (IDX Composite)",        sector: "Indeks Acuan IDX",      price: 5410.69, chg: 0.30,  ccy: "IDR" },
    { symbol: "JSMR.JK", name: "PT Jasa Marga Tbk",           sector: "Infrastruktur & Telko", price: 2650,    chg: 6.00,  ccy: "IDR" },
    { symbol: "ADRO.JK", name: "PT Alamtri Resources Tbk",    sector: "Energi & Pertambangan", price: 2600,    chg: 5.26,  ccy: "IDR" },
    { symbol: "BBCA.JK", name: "PT Bank Central Asia Tbk",    sector: "Perbankan & Keuangan",  price: 6100,    chg: 2.52,  ccy: "IDR" },
    { symbol: "ISAT.JK", name: "PT Indosat Tbk",              sector: "Infrastruktur & Telko", price: 1430,    chg: 2.14,  ccy: "IDR" },
    { symbol: "TLKM.JK", name: "PT Telkom Indonesia Tbk",     sector: "Infrastruktur & Telko", price: 2120,    chg: 1.92,  ccy: "IDR" },
    { symbol: "ANTM.JK", name: "PT Aneka Tambang Tbk",        sector: "Energi & Pertambangan", price: 2770,    chg: 1.47,  ccy: "IDR" },
    { symbol: "BBRI.JK", name: "PT Bank Rakyat Indonesia",    sector: "Perbankan & Keuangan",  price: 3100,    chg: 0.98,  ccy: "IDR" },
    { symbol: "BBNI.JK", name: "PT Bank Negara Indonesia",    sector: "Perbankan & Keuangan",  price: 3640,    chg: -0.82, ccy: "IDR" },
    { symbol: "BMRI.JK", name: "PT Bank Mandiri Tbk",         sector: "Perbankan & Keuangan",  price: 4000,    chg: -3.15, ccy: "IDR" }
  ],
  sectorSummary: [
    { sector: "Energi & Pertambangan", count: 2, avgChg: 3.37, accent: "#f59e0b" },
    { sector: "Infrastruktur & Telko", count: 3, avgChg: 3.35, accent: "#06b6d4" },
    { sector: "Perbankan & Keuangan",  count: 4, avgChg: -0.12, accent: "#10b981" }
  ]
};

export const ROLE_DEFINITIONS = [
  {
    id: "owner_super_admin", label: "Owner Super Admin", accent: "#06b6d4", level: 100,
    workspaceTitle: "Sovereign Ecosystem Command Deck",
    summary: "Kontrol penuh 16 WebApp ekosistem, Live HTTP Probe, ganti semua 7 role, simulator CFO & akses penuh 1.000.000 data.",
    rangeStart: 1, rangeEnd: 1000000, shardLabel: "Penuh (#1 - #1.000.000)",
    widgets: ["LIVE_PING", "MARKET_INTEL", "FINANCE_CF", "KPI_GAUGES", "DATA_1M"]
  },
  {
    id: "exec_ceo", label: "Executive Board (CEO)", accent: "#10b981", level: 90,
    workspaceTitle: "Executive Strategy & KPI Room",
    summary: "Ringkasan KPI Direksi (95%/85%/90%/98%), divergensi sektor IDX, dan partisi data strategis #1 - #150.000.",
    rangeStart: 1, rangeEnd: 150000, shardLabel: "Strategi Eksekutif (#1 - #150.000)",
    widgets: ["MARKET_INTEL", "KPI_GAUGES", "DATA_1M"]
  },
  {
    id: "finance_cfo", label: "Finance & Treasury (CFO)", accent: "#f59e0b", level: 80,
    workspaceTitle: "Treasury, Pricing & Cashflow Desk",
    summary: "Simulator Unit Economics & Cashflow 12 bulan, stres-tes kurs USD/IDR Rp 18.413,09, dan ledger finansial #150.001 - #300.000.",
    rangeStart: 150001, rangeEnd: 300000, shardLabel: "Keuangan & Treasury (#150.001 - #300.000)",
    widgets: ["FINANCE_CF", "MARKET_INTEL", "DATA_1M"]
  },
  {
    id: "pm_operations", label: "PMO & Operations Lead", accent: "#8b5cf6", level: 70,
    workspaceTitle: "PMO Lifecycle & Asset Operations Hub",
    summary: "Kontrol SIM-ASET UNUGHA 6 tahap, 5 milestone ISO/IEC/IEEE 29148, dan data operasional #300.001 - #450.000.",
    rangeStart: 300001, rangeEnd: 450000, shardLabel: "Operasional & Aset (#300.001 - #450.000)",
    widgets: ["KPI_GAUGES", "DATA_1M"]
  },
  {
    id: "engineer_devops", label: "Principal DevOps / SRE", accent: "#6366f1", level: 70,
    workspaceTitle: "Hybrid-Cloud SRE & Telemetry Console",
    summary: "Uji latensi HTTP live pada seluruh domain Vercel & Cloudflare Pages, serta telemetri infrastruktur #450.001 - #600.000.",
    rangeStart: 450001, rangeEnd: 600000, shardLabel: "Telemetri SRE & Cloud (#450.001 - #600.000)",
    widgets: ["LIVE_PING", "DATA_1M"]
  },
  {
    id: "data_scientist", label: "Lead Data Scientist", accent: "#0ea5e9", level: 65,
    workspaceTitle: "CRISP-DM & Quantitative Market Lab",
    summary: "Analitik komparasi emiten IDX, korelasi sektor vs kurs global, dan fitur kuantitatif #600.001 - #800.000.",
    rangeStart: 600001, rangeEnd: 800000, shardLabel: "Riset & Fitur ML (#600.001 - #800.000)",
    widgets: ["MARKET_INTEL", "DATA_1M"]
  },
  {
    id: "client_guest", label: "Client / External Showcase", accent: "#ec4899", level: 20,
    workspaceTitle: "Portal Katalog & Demo Klien",
    summary: "Akses katalog WebApp publik, demo UMKM, dan eskalasi proyek via WhatsApp (0895-6226-68417) pada #800.001 - #1.000.000.",
    rangeStart: 800001, rangeEnd: 1000000, shardLabel: "Katalog Publik (#800.001 - #1.000.000)",
    widgets: ["DATA_1M"]
  }
];

export const ECOSYSTEM_APPS = [
  { id: "super-suite",   name: "Ghani Super Suite",         url: "https://ghani-super-suite.vercel.app/",   platform: "Vercel Serverless", category: "Portal Utama",   accent: "#06b6d4", roles: ["owner_super_admin","exec_ceo","finance_cfo","pm_operations","engineer_devops","data_scientist","client_guest"], desc: "Portal induk seluruh WebApp ekosistem dengan 7 tampilan role RBAC & 1.000.000 data dinamis." },
  { id: "prompt-hub",    name: "Prompt Engineer Hub",       url: "https://prompt-engineer-hub.vercel.app/", platform: "Vercel Serverless", category: "AI & Prompt",    accent: "#8b5cf6", roles: ["owner_super_admin","exec_ceo","engineer_devops","data_scientist"], desc: "Studio /promptengineer anti-halusinasi untuk 8 AI dunia dengan injeksi data pasar riil." },
  { id: "app-syifanur",  name: "SIM-ASET & Agency OS",      url: "https://app.syifanur.my.id/",             platform: "Vercel / CF DNS",   category: "Enterprise SaaS",accent: "#10b981", roles: ["owner_super_admin","exec_ceo","finance_cfo","pm_operations","client_guest"], desc: "SIM-ASET UNUGHA 6 tahap siklus aset + Agency OS dengan KPI Canva & Supabase RLS." },
  { id: "jasa-vercel",   name: "Ghani Jasa Secsion",        url: "https://ghani-jasa-secsion.vercel.app/",  platform: "Vercel Serverless", category: "Enterprise SaaS",accent: "#14b8a6", roles: ["owner_super_admin","exec_ceo","finance_cfo","pm_operations","client_guest"], desc: "Portal layanan jasa WebApp, kalkulator DP 50%, Vault AES-256 & cetak invoice PDF." },
  { id: "portfolio",     name: "Portofolio Akademik",       url: "https://rizqighaniadinata.my.id/",        platform: "Cloudflare Pages",  category: "Portofolio",     accent: "#38bdf8", roles: ["owner_super_admin","exec_ceo","client_guest"], desc: "Portofolio akademik Pemrograman Web & katalog proyek Rizqi Ghani Adinata." },
  { id: "link-hub",      name: "Hub Bio-Link Resmi",        url: "https://link.rizqighaniadinata.my.id/",   platform: "Cloudflare Pages",  category: "Distribusi",     accent: "#6366f1", roles: ["owner_super_admin","exec_ceo","client_guest"], desc: "Halaman pusat bio-link seluruh layanan, portofolio & utilitas (hub-link.pages.dev)." },
  { id: "invoice-pro",   name: "Invoice Pro Generator",     url: "https://invoice.syifanur.my.id/",         platform: "Cloudflare Pages",  category: "Keuangan",       accent: "#f59e0b", roles: ["owner_super_admin","finance_cfo","pm_operations","client_guest"], desc: "Generator invoice & kwitansi Rupiah otomatis, split DP 50% & cetak PDF instan." },
  { id: "kasir-umkm",    name: "Kasir UMKM POS",            url: "https://kasir.syifanur.my.id/",           platform: "Cloudflare Pages",  category: "Keuangan",       accent: "#f97316", roles: ["owner_super_admin","finance_cfo","client_guest"], desc: "Aplikasi kasir POS UMKM ringan dengan keranjang, hitung kembalian & riwayat transaksi." },
  { id: "dev-tools",     name: "Dev-Tools QA Hub",          url: "https://tools.ghanisyifa.my.id/",         platform: "Cloudflare Pages",  category: "DevOps & QA",    accent: "#0ea5e9", roles: ["owner_super_admin","engineer_devops","pm_operations"], desc: "Utilitas developer client-side: JSON Formatter, Base64, Password Generator & QA." },
  { id: "wifi-portal",   name: "Wi-Fi Network Portal",      url: "https://wifi.ghanisyifa.my.id/",          platform: "Cloudflare Pages",  category: "DevOps & QA",    accent: "#6366f1", roles: ["owner_super_admin","engineer_devops"], desc: "Portal jaringan privat & manajemen akses server lokal." },
  { id: "ds-kaggle",     name: "Data Science Kaggle Lab",   url: "https://ds-kaggle.pages.dev/",            platform: "Cloudflare Edge",   category: "Data Science",   accent: "#06b6d4", roles: ["owner_super_admin","data_scientist","exec_ceo"], desc: "Pipeline CRISP-DM, Train/Test Split 80/20 & visualisasi SVG EDA real-time." },
  { id: "buku-pms",      name: "Buku PMS Reference",        url: "https://buku-pms.pages.dev/",             platform: "Cloudflare Pages",  category: "PMO & Akademik", accent: "#a855f7", roles: ["owner_super_admin","pm_operations","data_scientist"], desc: "Referensi dokumentasi Project Management System & standar rekayasa." },
  { id: "selamanya",     name: "Untuk Syifa Nur Aeni",      url: "https://selamanya.syifanur.my.id/",       platform: "Cloudflare Pages",  category: "Personal",       accent: "#ec4899", roles: ["owner_super_admin"], desc: "WebApp interaktif romantis dengan melodi Web Audio API & animasi khusus." },
  { id: "syifanur-root", name: "SyifaNur Root Hub",         url: "https://syifanur.my.id/",                 platform: "Cloudflare Pages",  category: "Portal Utama",   accent: "#f43f5e", roles: ["owner_super_admin","exec_ceo","client_guest"], desc: "Gerbang domain utama ekosistem syifanur.my.id." },
  { id: "demo-baru",     name: "Sandbox React SPA",         url: "https://demo-baru.pages.dev/",            platform: "Cloudflare Pages",  category: "Sandbox",        accent: "#84cc16", roles: ["owner_super_admin","engineer_devops"], desc: "Template produksi React SPA + _redirects di Cloudflare Pages." },
  { id: "web-pertama",   name: "Sandbox HTML Statis",       url: "https://web-pertama.pages.dev/",          platform: "Cloudflare Pages",  category: "Sandbox",        accent: "#22d3ee", roles: ["owner_super_admin","engineer_devops"], desc: "Template uji cepat HTML statis di Cloudflare Pages." }
];

export function envTrim(k) {
  return String(process.env[k] || "").replace(/[\r\n]/g, "").trim();
}

export function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

// FIX #2: Tahan Buffer, String, Object, dan Raw Stream di Vercel Node 22 & Lokal
export async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) {
      try { return JSON.parse(req.body.toString("utf8") || "{}"); } catch { return {}; }
    }
    if (typeof req.body === "string") {
      try { return JSON.parse(req.body || "{}"); } catch { return {}; }
    }
    if (typeof req.body === "object") return req.body;
  }
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 65536) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(raw || "{}")); } catch { resolve({}); } });
    req.on("error", () => resolve({}));
  });
}

export function hashScrypt(pwd, salt) {
  return crypto.scryptSync(String(pwd), String(salt), 32).toString("hex");
}

export function safeEq(a, b) {
  const sA = String(a || ""), sB = String(b || "");
  if (!sA || sA.length !== sB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sA), Buffer.from(sB));
}

export function signToken(payload) {
  const secret = envTrim("SUITE_SECRET");
  if (!secret) throw new Error("SUITE_SECRET belum dikonfigurasi.");
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyAuth(req) {
  const secret = envTrim("SUITE_SECRET");
  if (!secret) return { ok: false, status: 503, error: "Server belum memiliki SUITE_SECRET di Vercel Environment Variables." };
  const h = String(req.headers["authorization"] || "");
  const tok = h.startsWith("Bearer ") ? h.slice(7).trim() : String(req.headers["x-auth-token"] || "").trim();
  if (!tok || !tok.includes(".")) return { ok: false, status: 401, error: "Akses Ditolak (HTTP 401). Login pribadi Owner diperlukan." };
  const [data, sig] = tok.split(".");
  const expSig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  if (!safeEq(sig, expSig)) return { ok: false, status: 401, error: "Sesi tidak valid." };
  try {
    const user = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!user.exp || Date.now() > user.exp) return { ok: false, status: 401, error: "Sesi kedaluwarsa. Silakan login ulang." };
    const roleDef = ROLE_DEFINITIONS.find((r) => r.id === user.role) || ROLE_DEFINITIONS[ROLE_DEFINITIONS.length - 1];
    return { ok: true, user, roleDef };
  } catch {
    return { ok: false, status: 401, error: "Format token rusak." };
  }
}

// Mesin deterministik O(1) untuk 1.000.000 data (Integer 32-bit aman di semua HP & Laptop)
const ACCENTS = ["#10b981","#06b6d4","#6366f1","#f59e0b","#f43f5e","#8b5cf6","#14b8a6","#0ea5e9","#d946ef","#f97316","#84cc16","#ec4899"];
const STATUSES = ["TERVERIFIKASI", "PANTAU-AKTIF", "PRIORITAS", "SIAP-AUDIT", "LINDUNG-NILAI"];
const ACTIONS = [
  "Evaluasi Margin & Valuasi Emiten IDX",
  "Stres-Tes Kurs USD/IDR (Rp 18.413,09)",
  "Verifikasi Hak Akses RBAC ISO 27001",
  "Audit Uptime & Latensi WebApp Cloud",
  "Rekonsiliasi Siklus Aset QR UNUGHA",
  "Validasi Model CRISP-DM Train/Test 80/20",
  "Kontrol Split Invoice DP 50% & Cashflow",
  "Pantauan Divergensi Sektor Energi vs Bank"
];

export function hydrateRecord(id, roleId) {
  const h = ((id * 2654435761) >>> 0);
  const m = MARKET_SNAPSHOT.indices[h % MARKET_SNAPSHOT.indices.length];
  const appItem = ECOSYSTEM_APPS[(h >>> 4) % ECOSYSTEM_APPS.length];
  const status = STATUSES[(h >>> 8) % STATUSES.length];
  const action = ACTIONS[(h >>> 11) % ACTIONS.length];
  const accent = ACCENTS[(id - 1) % ACCENTS.length];
  const score = 72 + (h % 28);
  const notionalIdr = Math.round(((h % 450) + 15) * MARKET_SNAPSHOT.usdIdr);

  return {
    id: `DATA-${String(id).padStart(7, "0")}`,
    index: id,
    batch: `BATCH-${String(Math.floor((id - 1) / 10000) + 1).padStart(3, "0")}`,
    roleScope: roleId,
    portalNode: appItem.name,
    symbol: m.symbol,
    sector: m.sector,
    action,
    status,
    accent,
    score,
    notionalIdr,
    price: m.price,
    chg: m.chg
  };
}