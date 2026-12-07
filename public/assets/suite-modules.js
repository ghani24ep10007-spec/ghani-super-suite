export function mountCommandPalette(apps = [], cliCommands = [], workspaces = []) {
  if (document.getElementById('gssCmdOverlay')) return;
  const ov = document.createElement('div');
  ov.id = 'gssCmdOverlay';
  ov.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.78);backdrop-filter:blur(6px);align-items:flex-start;justify-content:center;padding-top:9vh';
  ov.innerHTML =
    '<div style="width:92%;max-width:640px;background:#0f172a;border:1px solid #334155;border-radius:14px;padding:16px;color:#f8fafc;font-family:Segoe UI,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.6)">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><strong>Command Palette (Ctrl+K) - Eksekusi Cepat Rizqi Ghani</strong><button id="gssCmdClose" style="background:#334155;color:#fff;border:0;border-radius:6px;padding:4px 10px;cursor:pointer">ESC</button></div>' +
    '<input id="gssCmdInput" placeholder="Ketik nama WebApp (absen, invoice, sim-aset), bidang (cfo, devops), atau perintah CLI..." style="width:100%;padding:11px 12px;border-radius:10px;border:1px solid #475569;background:#020617;color:#fff;font-size:14px;box-sizing:border-box">' +
    '<div id="gssCmdList" style="max-height:340px;overflow-y:auto;margin-top:10px;display:grid;gap:6px"></div></div>';
  document.body.appendChild(ov);

  const items = [
    ...apps.map((a) => ({ kind: 'WEBAPP', label: a.name, sub: a.cat + ' | ' + a.url, url: a.url })),
    ...workspaces.map((w) => ({ kind: 'BIDANG', label: 'Buka Dashboard /' + w, sub: 'Akses serentak tanpa memutus sesi lain', url: '/' + w })),
    ...cliCommands.map((c) => ({ kind: 'CLI', label: c.title, sub: c.cmd, copy: c.cmd }))
  ];

  const inp = document.getElementById('gssCmdInput');
  const listEl = document.getElementById('gssCmdList');

  function render(q) {
    const k = String(q || '').trim().toLowerCase();
    const filtered = items.filter((it) => !k || it.label.toLowerCase().includes(k) || it.sub.toLowerCase().includes(k)).slice(0, 14);
    listEl.innerHTML = '';
    for (const it of filtered) {
      const btn = document.createElement('button');
      btn.style.cssText = 'text-align:left;padding:10px 12px;border-radius:9px;border:1px solid #1e293b;background:#1e293b;color:#f8fafc;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px';
      btn.innerHTML = '<div><strong style="font-size:13px">' + it.label + '</strong><div style="font-size:11px;color:#94a3b8;word-break:break-all">' + it.sub + '</div></div><span style="font-size:10px;padding:3px 7px;border-radius:99px;background:#0f172a;color:#38bdf8;font-weight:700">' + it.kind + '</span>';
      btn.addEventListener('click', async () => {
        if (it.copy) {
          try { await navigator.clipboard.writeText(it.copy); alert('Perintah PowerShell disalin ke clipboard:\n' + it.copy); } catch {}
        } else if (it.url) {
          window.open(it.url, '_blank');
        }
        ov.style.display = 'none';
      });
      listEl.appendChild(btn);
    }
  }

  function toggle(show) {
    ov.style.display = show ? 'flex' : 'none';
    if (show) { inp.value = ''; render(''); inp.focus(); }
  }

  document.getElementById('gssCmdClose').addEventListener('click', () => toggle(false));
  ov.addEventListener('click', (e) => { if (e.target === ov) toggle(false); });
  inp.addEventListener('input', () => render(inp.value));
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); toggle(ov.style.display !== 'flex'); }
    if (e.key === 'Escape' && ov.style.display === 'flex') toggle(false);
  });

  window.openGssPalette = () => toggle(true);
}

export function renderSectorSvgChart(containerEl, sectorAverages = []) {
  if (!containerEl || !sectorAverages.length) return;
  const maxAbs = Math.max(4, ...sectorAverages.map((s) => Math.abs(Number(s.avgChangePct || 0))));
  const rows = sectorAverages.map((s, idx) => {
    const v = Number(s.avgChangePct || 0);
    const w = Math.max(12, Math.round((Math.abs(v) / maxAbs) * 260));
    const y = 16 + idx * 42;
    const col = v >= 0 ? '#10b981' : '#ef4444';
    const lbl = (v >= 0 ? '+' : '') + v.toFixed(2).replace('.', ',') + '%';
    return `<g transform="translate(0,${y})">
      <text x="0" y="16" fill="#cbd5e1" font-size="12" font-family="Segoe UI,sans-serif">${s.sector}</text>
      <rect x="180" y="3" width="${w}" height="18" rx="6" fill="${col}"></rect>
      <text x="${188 + w}" y="16" fill="${col}" font-size="12" font-weight="700" font-family="Segoe UI,sans-serif">${lbl}</text>
    </g>`;
  }).join('');
  containerEl.innerHTML = `<svg viewBox="0 0 520 ${sectorAverages.length * 44 + 20}" style="width:100%;height:auto;display:block">${rows}</svg>`;
}

export function downloadCsvUtf8Bom(filename, headers, rows) {
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function mountExecutionQueue(containerEl, storageKey) {
  if (!containerEl) return;
  const defaults = [
    { text: 'Jalankan Live HTTP Probe seluruh 18 WebApp produksi', done: false },
    { text: 'Cek sinkronisasi Supabase Strict RLS & WORM audit_logs', done: false },
    { text: 'Pantau kurs USD/IDR & divergensi BBCA vs BMRI (567 bps)', done: false }
  ];
  let tasks = defaults;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (Array.isArray(saved) && saved.length) tasks = saved;
  } catch {}

  function save() { try { localStorage.setItem(storageKey, JSON.stringify(tasks)); } catch {} }

  function draw() {
    containerEl.innerHTML =
      '<div style="display:flex;gap:8px;margin-bottom:10px">' +
      '<input id="qInp" placeholder="Tambah tugas eksekusi cepat..." style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #334155;background:#020617;color:#fff;font-size:13px">' +
      '<button id="qAdd" style="padding:8px 12px;border-radius:8px;border:0;background:#10b981;color:#022c22;font-weight:700;cursor:pointer">+ Tambah</button></div>' +
      '<div id="qList" style="display:grid;gap:6px"></div>';
    const list = containerEl.querySelector('#qList');
    tasks.forEach((t, i) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.05);font-size:13px';
      row.innerHTML = `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;${t.done ? 'text-decoration:line-through;opacity:.6' : ''}"><input type="checkbox" ${t.done ? 'checked' : ''}><span>${t.text}</span></label><button style="background:transparent;border:0;color:#f87171;cursor:pointer;font-weight:700">x</button>`;
      row.querySelector('input').addEventListener('change', (e) => { tasks[i].done = e.target.checked; save(); draw(); });
      row.querySelector('button').addEventListener('click', () => { tasks.splice(i, 1); save(); draw(); });
      list.appendChild(row);
    });
    const addFn = () => {
      const val = containerEl.querySelector('#qInp').value.trim();
      if (!val) return;
      tasks.unshift({ text: val, done: false });
      save(); draw();
    };
    containerEl.querySelector('#qAdd').addEventListener('click', addFn);
    containerEl.querySelector('#qInp').addEventListener('keydown', (e) => { if (e.key === 'Enter') addFn(); });
  }
  draw();
}