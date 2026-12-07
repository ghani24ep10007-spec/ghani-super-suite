import crypto from 'node:crypto';

export const APP_VERSION = '15.0.0';
// PERTAHANKAN prefix cookie & secret v14 agar 100% ZERO-COLLISION dengan sesi Brave yg sudah login!
export const COOKIE_PREFIX = 'gss_v14_';
export const ROLE_SLUGS = ['owner', 'ceo', 'cfo', 'pmo', 'devops', 'ds', 'client'];
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function envClean(key, fallback) {
  const v = process.env[key];
  if (typeof v !== 'string') return fallback;
  const t = v.replace(/[\r\n]+/g, '').trim();
  return t.length > 0 ? t : fallback;
}

const HMAC_SECRET = envClean('GSS_V14_HMAC_SECRET', 'ghani-super-suite-v14-concurrent-rbac-hmac-2026-key');

export const ROLE_META = {
  owner:  { slug: 'owner',  tier: 'ADMIN', roleId: 'owner_super_admin', label: 'Owner Super Admin',     workspaceTitle: 'Sovereign Execution Command Deck (18 WebApp + Live Probe)', loginPath: '/login/owner',  dashboardPath: '/owner',  accent: '#10b981' },
  ceo:    { slug: 'ceo',    tier: 'ADMIN', roleId: 'exec_ceo',          label: 'Executive CEO',         workspaceTitle: 'Executive Strategy Room & Sector Radar',                    loginPath: '/login/ceo',    dashboardPath: '/ceo',    accent: '#f59e0b' },
  cfo:    { slug: 'cfo',    tier: 'ADMIN', roleId: 'finance_cfo',       label: 'Finance CFO',           workspaceTitle: 'Treasury, FX Stress-Test & Unit Economics Desk',            loginPath: '/login/cfo',    dashboardPath: '/cfo',    accent: '#eab308' },
  pmo:    { slug: 'pmo',    tier: 'ADMIN', roleId: 'pm_operations',     label: 'PM & Operations',       workspaceTitle: 'PMO & SIM-ASET Delivery Control Hub',                       loginPath: '/login/pmo',    dashboardPath: '/pmo',    accent: '#38bdf8' },
  devops: { slug: 'devops', tier: 'ADMIN', roleId: 'engineer_devops',   label: 'Engineer DevOps / SRE', workspaceTitle: 'Hybrid-Cloud SRE, Live Probe & CLI Console',                loginPath: '/login/devops', dashboardPath: '/devops', accent: '#06b6d4' },
  ds:     { slug: 'ds',     tier: 'ADMIN', roleId: 'data_scientist',    label: 'Data Scientist',        workspaceTitle: 'Quantitative Research & IDX Analytics Lab',                 loginPath: '/login/ds',     dashboardPath: '/ds',     accent: '#a78bfa' },
  client: { slug: 'client', tier: 'USER',  roleId: 'client_guest',      label: 'Client & User Portal',  workspaceTitle: 'Portal Layanan Resmi & Estimator Paket Klien',              loginPath: '/login/client', dashboardPath: '/client', accent: '#0d9488' }
};

// 14 Akun v14/v15 tetap identik & stabil (8 Admin + 6 User)
export const USER_ACCOUNTS = [
  { id: 'ADM-01', tier: 'ADMIN', slug: 'owner',  allowedWorkspaces: ['owner','ceo','cfo','pmo','devops','ds','client'], name: 'Rizqi Ghani Adinata (Owner Utama)',    email: 'rizqi.ghani.adinata.owner.superadmin@rizqighaniadinata.my.id', password: envClean('GSS_V14_PASS_ADM01', 'Owner#SuperAdmin2026!'), dept: 'Sovereign Owner' },
  { id: 'ADM-02', tier: 'ADMIN', slug: 'owner',  allowedWorkspaces: ['owner','ceo','cfo','pmo','devops','ds','client'], name: 'Syifa Nur Aeni (Co-Owner Admin)',      email: 'syifa.nur.aeni.coowner.superadmin@syifanur.my.id',             password: envClean('GSS_V14_PASS_ADM02', 'Owner#SyifaAdmin2026!'), dept: 'Sovereign Co-Owner' },
  { id: 'ADM-03', tier: 'ADMIN', slug: 'ceo',    allowedWorkspaces: ['ceo','cfo','ds'],                                 name: 'Direktur Strategi Eksekutif',          email: 'direktur.strategi.eksekutif.ceo@rizqighaniadinata.my.id',      password: envClean('GSS_V14_PASS_ADM03', 'Ceo#ExecutiveIdx2026!'), dept: 'Executive Board' },
  { id: 'ADM-04', tier: 'ADMIN', slug: 'cfo',    allowedWorkspaces: ['cfo','ceo','pmo'],                                name: 'Kepala Keuangan & Treasury',           email: 'kepala.keuangan.treasury.cfo@syifanur.my.id',                  password: envClean('GSS_V14_PASS_ADM04', 'Cfo#TreasuryFx2026!'),    dept: 'Finance & Treasury' },
  { id: 'ADM-05', tier: 'ADMIN', slug: 'pmo',    allowedWorkspaces: ['pmo','devops'],                                   name: 'Manajer Proyek SIM-ASET UNUGHA',       email: 'manajer.proyek.operasional.pmo@rizqighaniadinata.my.id',       password: envClean('GSS_V14_PASS_ADM05', 'Pmo#SimAsetUnugha2026!'), dept: 'PMO & Operations' },
  { id: 'ADM-06', tier: 'ADMIN', slug: 'devops', allowedWorkspaces: ['devops','pmo','ds'],                              name: 'Lead SRE Hybrid Cloud Infrastructure', email: 'lead.sre.infrastruktur.devops@ghanisyifa.my.id',               password: envClean('GSS_V14_PASS_ADM06', 'Devops#HybridSre2026!'),  dept: 'Cloud & SRE' },
  { id: 'ADM-07', tier: 'ADMIN', slug: 'devops', allowedWorkspaces: ['devops','pmo'],                                   name: 'Security & Network Operations Admin',  email: 'keamanan.jaringan.server.devops@ghanisyifa.my.id',             password: envClean('GSS_V14_PASS_ADM07', 'Devops#SecNetOps2026!'),  dept: 'SecOps & Network' },
  { id: 'ADM-08', tier: 'ADMIN', slug: 'ds',     allowedWorkspaces: ['ds','ceo'],                                       name: 'Lead Quantitative Data Scientist',     email: 'peneliti.kuantitatif.datascience.ds@rizqighaniadinata.my.id',  password: envClean('GSS_V14_PASS_ADM08', 'DataSci#CrispDm2026!'),   dept: 'Data Science Lab' },
  { id: 'USR-01', tier: 'USER',  slug: 'client', allowedWorkspaces: ['client','ds'],                                    name: 'Klien Korporasi Prioritas 01 (VIP)',   email: 'klien.korporasi.prioritas.satu@syifanur.my.id',                password: envClean('GSS_V14_PASS_USR01', 'Client#Korporasi01!'),    dept: 'Corporate VIP Client' },
  { id: 'USR-02', tier: 'USER',  slug: 'client', allowedWorkspaces: ['client'],                                         name: 'Mitra UMKM Digital Cilacap',           email: 'mitra.umkm.digital.cilacap.user@syifanur.my.id',               password: envClean('GSS_V14_PASS_USR02', 'Client#UmkmDigital02!'),  dept: 'UMKM Partner' },
  { id: 'USR-03', tier: 'USER',  slug: 'client', allowedWorkspaces: ['client'],                                         name: 'Pengguna Portal Akademik UNUGHA',      email: 'pengguna.portal.akademik.unugha@rizqighaniadinata.my.id',      password: envClean('GSS_V14_PASS_USR03', 'Client#Akademik03!'),     dept: 'Academic User' },
  { id: 'USR-04', tier: 'USER',  slug: 'client', allowedWorkspaces: ['client'],                                         name: 'Tim Evaluasi Proyek Klien',            email: 'tim.evaluasi.proyek.klien.eksternal@syifanur.my.id',           password: envClean('GSS_V14_PASS_USR04', 'Client#Evaluasi04!'),     dept: 'External Reviewer' },
  { id: 'USR-05', tier: 'USER',  slug: 'client', allowedWorkspaces: ['client'],                                         name: 'Pengunjung Katalog Layanan Resmi',     email: 'pengunjung.katalog.layanan.resmi@ghanisyifa.my.id',            password: envClean('GSS_V14_PASS_USR05', 'Client#Katalog05!'),      dept: 'Public Guest' },
  { id: 'USR-06', tier: 'USER',  slug: 'client', allowedWorkspaces: ['client'],                                         name: 'Akun Demo Klien Cepat',                email: 'client@syifanur.my.id',                                        password: envClean('GSS_V14_PASS_USR06', 'Client#Demo2026!'),       dept: 'Quick Demo Client' }
];

// [FAKTA] 18 WebApp Produksi Cloud Terverifikasi dari Ekosistem Rizqi Ghani Adinata
export const ALL_WEBAPPS = [
  { id: 'prompt-hub',    name: 'Prompt Engineer Hub',           url: 'https://prompt-engineer-hub.vercel.app/', cat: 'AI & Prompt',     platform: 'Vercel Serverless', desc: 'Studio prompt anti-halusinasi lintas AI + analitik IDX & 166 mata uang.', roles: ['owner','ceo','devops','ds'] },
  { id: 'app-syifanur',  name: 'Agency OS & SIM-ASET (Utama)',  url: 'https://app.syifanur.my.id/',             cat: 'Bisnis & Aset',   platform: 'Vercel / CF Edge',  desc: 'SIM-ASET UNUGHA (QR, Stock Opname, RLS) + Ghani Jasa Secsion bilingual.', roles: ['owner','ceo','cfo','pmo','client'] },
  { id: 'jasa-secsion',  name: 'Ghani Jasa Secsion Enterprise', url: 'https://ghani-jasa-secsion.vercel.app/',  cat: 'Bisnis & Aset',   platform: 'Vercel Serverless', desc: 'Agency OS: Kanban 5-Milestone ISO 29148, AES-256 Vault, E-Sign BAST.',    roles: ['owner','ceo','pmo','client'] },
  { id: 'promo-ind',     name: 'Promo Industri Landing',        url: 'https://promo-industri.pages.dev/',       cat: 'Bisnis & Aset',   platform: 'Cloudflare Pages',  desc: 'Halaman promosi paket jasa skala industri siap sebar ke calon klien.',    roles: ['owner','ceo','client'] },
  { id: 'syifanur-root', name: 'Portal SyifaNur Utama',         url: 'https://syifanur.my.id/',                 cat: 'Bisnis & Aset',   platform: 'Cloudflare Pages',  desc: 'Gerbang root domain utama ekosistem syifanur.my.id.',                     roles: ['owner','ceo','client'] },
  { id: 'invoice-pro',   name: 'Invoice Pro (PDF Otomatis)',    url: 'https://invoice.syifanur.my.id/',         cat: 'Keuangan',        platform: 'Cloudflare Pages',  desc: 'Generator invoice IDR/USD, split DP 50%, PPN 11%, cetak PDF instan.',     roles: ['owner','cfo'] },
  { id: 'kasir-umkm',    name: 'Kasir UMKM (POS)',              url: 'https://kasir.syifanur.my.id/',           cat: 'Keuangan',        platform: 'Cloudflare Pages',  desc: 'Point-of-Sale kasir UMKM ringan dengan keranjang & riwayat transaksi.',   roles: ['owner','cfo'] },
  { id: 'buku-pms',      name: 'Buku Ajar 3D MK PMS',           url: 'https://buku-pms.pages.dev/',             cat: 'Akademik & DS',   platform: 'Cloudflare Pages',  desc: 'Referensi Project Management System, WBS, Gantt & Earned Value.',         roles: ['owner','pmo','ds','client'] },
  { id: 'ds-kaggle',     name: 'DS Kaggle Hub 24/7',            url: 'https://ds-kaggle.pages.dev/',            cat: 'Akademik & DS',   platform: 'Cloudflare Edge',   desc: 'Pencarian dataset Kaggle, Train/Test 80/20 & grafik EDA SVG real-time.',  roles: ['owner','ds'] },
  { id: 'riset-sinta',   name: 'Riset SINTA 1-3 Studio',        url: 'https://riset-sinta.pages.dev/',          cat: 'Akademik & DS',   platform: 'Cloudflare Pages',  desc: 'Template struktur penulisan jurnal terakreditasi SINTA 1-3.',             roles: ['owner','ds'] },
  { id: 'portfolio-si',  name: 'Portofolio Akademik SI',        url: 'https://rizqighaniadinata.my.id/',        cat: 'Akademik & DS',   platform: 'Cloudflare Pages',  desc: 'Portofolio Pemrograman Web & katalog proyek akademik Rizqi Ghani.',       roles: ['owner','ceo','ds','client'] },
  { id: 'absen-ghani',   name: 'Absen Ghani (QR+Selfie+GPS)',   url: 'https://absen.syifanur.my.id/',           cat: 'Operasional',     platform: 'Node 22 + Tunnel',  desc: 'Absensi RBAC 3 role, QR HMAC-SHA256 60 detik, Selfie Watermark & GPS.',   roles: ['owner','pmo','devops'] },
  { id: 'dev-tools',     name: 'Dev Tools Workbench & QA',      url: 'https://tools.ghanisyifa.my.id/',         cat: 'Operasional',     platform: 'Cloudflare Pages',  desc: 'QA visual lab, SLA triage komplain WA, NDA generator & Webhook tester.',  roles: ['owner','devops'] },
  { id: 'wifi-guard',    name: 'Wi-Fi Guard 4-User Control',    url: 'https://wifi.ghanisyifa.my.id/',          cat: 'Operasional',     platform: 'CF Pages + WinRT',  desc: 'Panel kontrol hotspot Windows & aturan firewall khusus 4 user.',          roles: ['owner','devops'] },
  { id: 'hub-link',      name: 'Bio-Link Hub Resmi',            url: 'https://link.rizqighaniadinata.my.id/',   cat: 'Personal & Link', platform: 'Cloudflare Pages',  desc: 'Pengganti Linktree pribadi untuk CV, WhatsApp & direktori portofolio.',   roles: ['owner','ceo','client'] },
  { id: 'untuk-syifa',   name: 'WebApp Untuk Syifa',            url: 'https://selamanya.syifanur.my.id/',       cat: 'Personal & Link', platform: 'Cloudflare Pages',  desc: 'WebApp personal relaksasi Web Audio API & terapi napas 4-7-8.',           roles: ['owner'] },
  { id: 'demo-baru',     name: 'Sandbox React SPA (demo-baru)', url: 'https://demo-baru.pages.dev/',            cat: 'Sandbox Cloud',   platform: 'Cloudflare Pages',  desc: 'Sandbox pengujian cepat template React SPA & _redirects.',                roles: ['owner','devops'] },
  { id: 'web-pertama',   name: 'Sandbox HTML (web-pertama)',    url: 'https://web-pertama.pages.dev/',          cat: 'Sandbox Cloud',   platform: 'Cloudflare Pages',  desc: 'Sandbox pengujian cepat halaman statis HTML/CSS/JS murni.',               roles: ['owner','devops'] }
];

export const LOCAL_HYBRID_NODES = [
  { node: 'Unified Nginx Hub',       endpoint: 'http://127.0.0.1:8090/', mode: 'Local Gateway Hub' },
  { node: 'Absen Ghani Native',      endpoint: 'http://127.0.0.1:8095/', mode: 'Node 22 + Tunnel' },
  { node: 'Super Suite Preview',     endpoint: 'http://127.0.0.1:8096/', mode: 'Local Preview v15' },
  { node: 'Notebook Auditor Node',   endpoint: 'http://127.0.0.1:8098/', mode: 'Data Science Auditor' },
  { node: 'Wi-Fi Guard Local Agent', endpoint: 'http://127.0.0.1:8787/', mode: 'Node WinRT Hotspot' },
  { node: 'VM Armbian Command Hub',  endpoint: 'http://127.0.0.1:8888/', mode: 'Linux NAT/Tailscale' }
];

export const CLI_COMMANDS = [
  { id: 'cmd-1', cat: 'Deploy',     title: 'Deploy Cepat Super Suite ke Vercel (vercel.cmd)', cmd: 'Set-Location E:\\Server\\Projects\\ghani-super-suite; E:\\Server\\Bin\\npm-global\\vercel.cmd --prod --yes' },
  { id: 'cmd-2', cat: 'Deploy',     title: 'Deploy SIM-ASET / Agency OS ke Vercel',           cmd: 'Set-Location E:\\Server\\Projects\\sim-aset-unugha; npm run build; E:\\Server\\Bin\\npm-global\\vercel.cmd --prod --yes' },
  { id: 'cmd-3', cat: 'Cloudflare', title: 'Verifikasi Status Multi-Cloud CLI',               cmd: 'cloud-verify' },
  { id: 'cmd-4', cat: 'Operasional',title: 'Cek Port Lokal Aktif (8090/8095/8096/8098/8888)',cmd: 'Get-NetTCPConnection -State Listen | Where-Object LocalPort -in @(80,4173,8090,8095,8096,8098,8787,8888) | Select-Object LocalAddress,LocalPort,OwningProcess | Sort-Object LocalPort | Format-Table -AutoSize' },
  { id: 'cmd-5', cat: 'Operasional',title: 'Cek Kesehatan RAM & Sisa Disk C:/D:/E:',          cmd: '$os=Get-CimInstance Win32_OperatingSystem; Write-Host ("RAM Free: {0} GB / {1} GB" -f [math]::Round($os.FreePhysicalMemory/1MB,2),[math]::Round($os.TotalVisibleMemorySize/1MB,2)); Get-PSDrive C,D,E -EA SilentlyContinue | Select-Object Name,@{N="FreeGB";E={[math]::Round($_.Free/1GB,2)}} | Format-Table -AutoSize' },
  { id: 'cmd-6', cat: 'Keamanan',   title: 'Audit Status Mesh Tailscale (ThinkPad/Asus/HP)',  cmd: 'tailscale status' },
  { id: 'cmd-7', cat: 'Keamanan',   title: 'Verifikasi SSL & HTTP Live ghani-super-suite',    cmd: 'Invoke-WebRequest -Uri "https://ghani-super-suite.vercel.app/api/health" -UseBasicParsing | Select-Object StatusCode,Content' }
];

// [FAKTA] Snapshot pasar riil terinjeksi (2026-12-06T08:48:59.648Z)
export const MARKET_SNAPSHOT = {
  timestamp: '2026-12-06T08:48:59.648Z',
  usdIdr: 18413.09,
  currenciesTracked: 166,
  benchmark: { ticker: '^JKSE', name: 'IHSG (IDX Composite)', price: 5410.69, changePct: 0.30 },
  equities: [
    { ticker: 'JSMR.JK', name: 'PT Jasa Marga Tbk',          sector: 'Infrastruktur & Telko', price: 2650, changePct: 6.00 },
    { ticker: 'ADRO.JK', name: 'PT Alamtri Resources Tbk',   sector: 'Energi & Pertambangan', price: 2600, changePct: 5.26 },
    { ticker: 'BBCA.JK', name: 'PT Bank Central Asia Tbk',   sector: 'Perbankan & Keuangan',  price: 6100, changePct: 2.52 },
    { ticker: 'ISAT.JK', name: 'PT Indosat Tbk',             sector: 'Infrastruktur & Telko', price: 1430, changePct: 2.14 },
    { ticker: 'TLKM.JK', name: 'PT Telkom Indonesia Tbk',    sector: 'Infrastruktur & Telko', price: 2120, changePct: 1.92 },
    { ticker: 'ANTM.JK', name: 'PT Aneka Tambang Tbk',       sector: 'Energi & Pertambangan', price: 2770, changePct: 1.47 },
    { ticker: 'BBRI.JK', name: 'PT Bank Rakyat Indonesia',   sector: 'Perbankan & Keuangan',  price: 3100, changePct: 0.98 },
    { ticker: 'BBNI.JK', name: 'PT Bank Negara Indonesia',   sector: 'Perbankan & Keuangan',  price: 3640, changePct: -0.82 },
    { ticker: 'BMRI.JK', name: 'PT Bank Mandiri Tbk',        sector: 'Perbankan & Keuangan',  price: 4000, changePct: -3.15 }
  ],
  sectorAverages: [
    { sector: 'Energi & Pertambangan', avgChangePct: 3.37, count: 2 },
    { sector: 'Infrastruktur & Telko', avgChangePct: 3.35, count: 3 },
    { sector: 'Perbankan & Keuangan',  avgChangePct: -0.12, count: 4 }
  ]
};

export function cookieNameForRole(slug) { return `${COOKIE_PREFIX}${slug}`; }

export function safeEqualStr(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function signSession(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', HMAC_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', HMAC_SECRET).update(encoded).digest('base64url');
  if (!safeEqualStr(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) return null;
    if (!ROLE_META[payload.slug] || !Array.isArray(payload.allowedWorkspaces)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
    }
  }
  return out;
}

export function getAllActiveSessions(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const active = {};
  for (const slug of ROLE_SLUGS) {
    const sess = verifySessionToken(cookies[cookieNameForRole(slug)]);
    if (sess) active[slug] = sess;
  }
  return active;
}

export function resolveSessionForWorkspace(req, targetSlug) {
  const activeMap = getAllActiveSessions(req);
  const allValid = Object.values(activeMap);
  if (allValid.length === 0) {
    return { ok: false, status: 401, error: 'UNAUTHORIZED', message: 'Belum ada sesi aktif. Silakan login lewat pintu bidang Anda.' };
  }
  const exact = activeMap[targetSlug];
  if (exact && exact.allowedWorkspaces.includes(targetSlug)) {
    return { ok: true, status: 200, session: exact, activeSessions: allValid };
  }
  const ownerSess = activeMap.owner;
  if (ownerSess && ownerSess.allowedWorkspaces.includes(targetSlug)) {
    return { ok: true, status: 200, session: ownerSess, activeSessions: allValid };
  }
  const crossAllowed = allValid.find((s) => s.allowedWorkspaces.includes(targetSlug));
  if (crossAllowed) {
    return { ok: true, status: 200, session: crossAllowed, activeSessions: allValid };
  }
  const primary = allValid[0];
  return {
    ok: false,
    status: 403,
    error: 'CROSS_ROLE_ACCESS_DENIED',
    message: `Akses ditolak: akun ${primary.name} (${primary.roleId}) hanya berhak membuka [${primary.allowedWorkspaces.join(', ')}] dan tidak berhak atas bidang '${targetSlug}'.`,
    authorizedDashboard: primary.dashboardPath,
    targetLoginPath: ROLE_META[targetSlug]?.loginPath || '/',
    activeSessions: allValid
  };
}

export function resolveAuthorizedForRoles(req, permittedSlugs) {
  const activeMap = getAllActiveSessions(req);
  const allValid = Object.values(activeMap);
  if (allValid.length === 0) {
    return { ok: false, status: 401, error: 'UNAUTHORIZED', message: 'Login wajib untuk mengakses endpoint dinamis ini.' };
  }
  if (activeMap.owner) return { ok: true, status: 200, session: activeMap.owner };
  for (const s of allValid) {
    if (permittedSlugs.includes(s.slug) || s.allowedWorkspaces.some((w) => permittedSlugs.includes(w))) {
      return { ok: true, status: 200, session: s };
    }
  }
  return {
    ok: false,
    status: 403,
    error: 'FORBIDDEN_ENDPOINT',
    message: `Peran aktif (${allValid[0].roleId}) tidak memiliki otorisasi untuk endpoint ini.`
  };
}

export function buildScopedCookie(cookieName, token, req, maxAgeSeconds) {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = proto === 'https' || Boolean(process.env.VERCEL);
  const parts = [`${cookieName}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSeconds}`];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function authenticateUser(email, password, portalSlug) {
  const cleanPortal = String(portalSlug || '').trim().toLowerCase();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  if (cleanPortal && !ROLE_META[cleanPortal]) {
    return { ok: false, status: 400, code: 'UNKNOWN_ROLE_PORTAL', message: 'Pintu peran tidak valid.' };
  }
  const acc = USER_ACCOUNTS.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!acc || !safeEqualStr(cleanPass, acc.password)) {
    return { ok: false, status: 401, code: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi salah. Periksa huruf besar/kecil.' };
  }
  const meta = ROLE_META[acc.slug];
  if (cleanPortal && !acc.allowedWorkspaces.includes(cleanPortal)) {
    return {
      ok: false,
      status: 403,
      code: 'ROLE_PORTAL_MISMATCH',
      message: `Akun ${acc.name} (${meta.label}) hanya berhak masuk melalui bidang [${acc.allowedWorkspaces.join(', ')}]. Gunakan pintu ${meta.loginPath}.`,
      correctLoginPath: meta.loginPath
    };
  }
  const targetSlot = cleanPortal || acc.slug;
  const sessionPayload = {
    uid: acc.id, name: acc.name, dept: acc.dept, tier: acc.tier,
    slug: acc.slug, activeSlot: targetSlot, roleId: meta.roleId, label: meta.label,
    email: acc.email, allowedWorkspaces: acc.allowedWorkspaces,
    dashboardPath: ROLE_META[targetSlot].dashboardPath,
    iat: Date.now(), exp: Date.now() + SESSION_TTL_MS
  };
  return { ok: true, status: 200, cookieName: cookieNameForRole(targetSlot), session: sessionPayload, token: signSession(sessionPayload) };
}

export function getRoleWorkspaceData(slug) {
  const meta = ROLE_META[slug];
  if (!meta) return null;
  const authorizedApps = ALL_WEBAPPS.filter((a) => a.roles.includes(slug));

  if (slug === 'owner') {
    return {
      role: meta,
      apps: authorizedApps,
      localNodes: LOCAL_HYBRID_NODES,
      cliCommands: CLI_COMMANDS,
      metrics: {
        totalCloudWebApps: ALL_WEBAPPS.length,
        totalLocalNodes: LOCAL_HYBRID_NODES.length,
        totalAccounts: USER_ACCOUNTS.length,
        adminAccounts: USER_ACCOUNTS.filter((u) => u.tier === 'ADMIN').length,
        userAccounts: USER_ACCOUNTS.filter((u) => u.tier === 'USER').length,
        usdIdr: MARKET_SNAPSHOT.usdIdr,
        ihsg: MARKET_SNAPSHOT.benchmark.price,
        ihsgChangePct: MARKET_SNAPSHOT.benchmark.changePct
      },
      accountDirectory: USER_ACCOUNTS.map((u) => ({
        id: u.id, tier: u.tier, name: u.name, email: u.email, dept: u.dept, allowed: u.allowedWorkspaces.join(', ')
      }))
    };
  }

  if (slug === 'ceo') {
    return {
      role: meta, apps: authorizedApps,
      benchmark: MARKET_SNAPSHOT.benchmark,
      sectorAverages: MARKET_SNAPSHOT.sectorAverages,
      topMovers: MARKET_SNAPSHOT.equities.slice(0, 4),
      laggards: MARKET_SNAPSHOT.equities.slice(-2),
      roadmap: [
        { q: 'Q1', goal: 'Aktifkan v15.0 (Ctrl+K, Live Probe 18 WebApp, Market SVG, CLI Commander) tanpa ganggu login v14' },
        { q: 'Q2', goal: 'Sinkronisasi Execution Queue & WORM audit_logs ke Supabase Strict RLS' },
        { q: 'Q3', goal: 'Webhook otomatis saat WebApp != 200 atau spread bank > 300 bps / USD/IDR > Rp 18.000' },
        { q: 'Q4', goal: 'Audit efisiensi OPEX Rp 4,42-11,05 juta/tahun & Cloudflare Zero Trust pintu Owner' }
      ]
    };
  }

  if (slug === 'cfo') {
    return {
      role: meta, apps: authorizedApps,
      usdIdr: MARKET_SNAPSHOT.usdIdr,
      bankingSector: MARKET_SNAPSHOT.equities.filter((e) => e.sector === 'Perbankan & Keuangan')
    };
  }

  if (slug === 'pmo') {
    return {
      role: meta, apps: authorizedApps, cliCommands: CLI_COMMANDS.filter((c) => c.cat !== 'Keamanan'),
      assetLifecycleStages: [
        { step: 1, name: 'Perencanaan Kebutuhan Unit', status: 'AKTIF' },
        { step: 2, name: 'Pengadaan & Verifikasi BAST', status: 'AKTIF' },
        { step: 3, name: 'Registrasi Kode Permanen QR (UGH-...)', status: 'AKTIF' },
        { step: 4, name: 'Peminjaman & Mutasi Lokasi', status: 'AKTIF' },
        { step: 5, name: 'Pemeliharaan & Stock Opname', status: 'AKTIF' },
        { step: 6, name: 'Penghapusan Soft-Delete (Anti Hard-Delete)', status: 'TERKUNCI RLS' }
      ]
    };
  }

  if (slug === 'devops') {
    return { role: meta, apps: authorizedApps, nodes: LOCAL_HYBRID_NODES, cliCommands: CLI_COMMANDS };
  }

  if (slug === 'ds') {
    return {
      role: meta, apps: authorizedApps,
      quantSummary: { sampleSize: 9, equalWeightedMeanPct: 1.81, advancers: 7, decliners: 2, breadthPct: 77.78, bankIntraSpreadBps: 567 },
      equities: MARKET_SNAPSHOT.equities
    };
  }

  return {
    role: meta, apps: authorizedApps,
    packages: [
      { id: 'lp',   name: 'Landing Page Bisnis Profesional', priceIdr: 1500000, eta: '3-5 hari kerja' },
      { id: 'cms',  name: 'Company Profile + CMS',           priceIdr: 3200000, eta: '7-10 hari kerja' },
      { id: 'app',  name: 'WebApp Custom Sistem Informasi',  priceIdr: 6500000, eta: '14-21 hari kerja' },
      { id: 'ecom', name: 'E-Commerce & Payment Gateway',    priceIdr: 8500000, eta: '21-30 hari kerja' }
    ],
    addons: [
      { id: 'seo',  name: 'Google Search SEO + Sitemap Pack', priceIdr: 450000 },
      { id: 'supa', name: 'Database Supabase Strict RLS',     priceIdr: 950000 },
      { id: 'dom',  name: 'Custom Domain .my.id + SSL 1 Thn', priceIdr: 150000 }
    ],
    whatsapp: 'https://wa.me/62895622668417'
  };
}