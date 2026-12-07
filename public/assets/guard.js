const WORKSPACE_LABELS = {
  owner: 'Owner', ceo: 'CEO', cfo: 'CFO', pmo: 'PMO', devops: 'DevOps', ds: 'DataSci', client: 'Client'
};

export async function clearLegacySW() {
  if ('serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const r of regs) await r.unregister();
    } catch {}
  }
}

function injectQuickSwitcher(user, currentSlug) {
  if (!user || !Array.isArray(user.allowedWorkspaces) || user.allowedWorkspaces.length <= 1) return;
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0;padding:10px 14px;border-radius:10px;background:rgba(148,163,184,0.12);border:1px solid rgba(148,163,184,0.28);font-size:12px';
  const lbl = document.createElement('strong');
  lbl.textContent = 'Akses Serentak Bidang Sah Anda (Ctrl+K untuk Command Palette): ';
  bar.appendChild(lbl);
  for (const s of user.allowedWorkspaces) {
    const a = document.createElement('a');
    a.href = '/' + s;
    a.target = s === currentSlug ? '_self' : '_blank';
    a.textContent = (s === currentSlug ? '[AKTIF] ' : '') + (WORKSPACE_LABELS[s] || s.toUpperCase());
    a.style.cssText = 'padding:5px 10px;border-radius:7px;text-decoration:none;font-weight:700;' +
      (s === currentSlug ? 'background:#10b981;color:#022c22' : 'background:rgba(255,255,255,0.12);color:inherit;border:1px solid rgba(255,255,255,0.2)');
    bar.appendChild(a);
  }
  const topEl = document.querySelector('.top');
  if (topEl && topEl.parentNode) topEl.parentNode.insertBefore(bar, topEl.nextSibling);
}

export async function bootIsolatedDashboard(expectedSlug, onReady) {
  await clearLegacySW();
  const res = await fetch('/api/workspace?role=' + encodeURIComponent(expectedSlug), { credentials: 'include', cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    location.href = '/login/' + expectedSlug;
    return;
  }
  if (res.status === 403) {
    document.body.innerHTML =
      '<div style="max-width:580px;margin:64px auto;padding:26px;border-radius:14px;background:#1e1b2e;border:1px solid #ef4444;color:#f8fafc;font-family:Segoe UI,sans-serif">' +
      '<h2 style="margin-top:0;color:#fca5a5">HTTP 403 - Akses Lintas Peran Ditolak</h2>' +
      '<p style="color:#cbd5e1;line-height:1.6">' + String(data.message || 'Peran Anda tidak berhak membuka bidang ini.') + '</p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">' +
      '<a href="' + String(data.authorizedDashboard || '/') + '" style="display:inline-block;padding:10px 16px;border-radius:8px;background:#38bdf8;color:#082f49;font-weight:700;text-decoration:none">Buka Dashboard Sah Anda</a>' +
      '<a href="' + String(data.targetLoginPath || ('/login/' + expectedSlug)) + '" style="display:inline-block;padding:10px 16px;border-radius:8px;background:#10b981;color:#022c22;font-weight:700;text-decoration:none">Login Khusus Bidang ' + expectedSlug.toUpperCase() + '</a>' +
      '</div></div>';
    return;
  }

  injectQuickSwitcher(data.user, expectedSlug);

  const btn = document.getElementById('btnLogout');
  if (btn) {
    btn.addEventListener('click', async () => {
      await fetch('/api/auth?action=logout&role=' + encodeURIComponent(expectedSlug), { method: 'POST', credentials: 'include' });
      location.href = '/login/' + expectedSlug;
    });
  }
  onReady(data.user, data.workspace);
}

export function fmtIdr(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 }); }
export function fmtPct(n) { const v = Number(n || 0); return (v >= 0 ? '+' : '') + v.toFixed(2).replace('.', ',') + '%'; }