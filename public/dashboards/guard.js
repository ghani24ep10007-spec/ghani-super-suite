export async function bootIsolatedDashboard(expectedSlug, onReady) {
  const res = await fetch('/api/workspace?role=' + encodeURIComponent(expectedSlug), { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    location.href = '/login/' + expectedSlug;
    return;
  }
  if (res.status === 403) {
    document.body.innerHTML =
      '<div style="max-width:540px;margin:72px auto;padding:24px;border-radius:14px;background:#1e1b2e;border:1px solid #ef4444;color:#f8fafc;font-family:Segoe UI,sans-serif">' +
      '<h2 style="margin-top:0;color:#fca5a5">HTTP 403 — Akses Lintas Peran Ditolak</h2>' +
      '<p style="color:#cbd5e1">' + String(data.message || 'Anda tidak memiliki otorisasi untuk dashboard ini.') + '</p>' +
      '<a href="' + String(data.authorizedDashboard || '/') + '" style="display:inline-block;padding:10px 16px;border-radius:8px;background:#38bdf8;color:#082f49;font-weight:700;text-decoration:none">Buka Dashboard Sah Anda</a>' +
      '</div>';
    return;
  }
  const btn = document.getElementById('btnLogout');
  if (btn) {
    btn.addEventListener('click', async () => {
      await fetch('/api/auth?action=logout', { method: 'POST', credentials: 'include' });
      location.href = '/login/' + expectedSlug;
    });
  }
  onReady(data.user, data.workspace);
}
export function fmtIdr(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 }); }
export function fmtPct(n) { const v = Number(n || 0); return (v >= 0 ? '+' : '') + v.toFixed(2).replace('.', ',') + '%'; }