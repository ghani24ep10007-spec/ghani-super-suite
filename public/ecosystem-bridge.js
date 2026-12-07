(function () {
  if (window.__GHANI_ECOSYSTEM_BRIDGE__) return;
  window.__GHANI_ECOSYSTEM_BRIDGE__ = true;

  const ORIGIN = 'https://ghani-super-suite.vercel.app';
  let appsCache = null;

  const style = document.createElement('style');
  style.textContent = `
    #ghani-eco-fab {
      position: fixed; right: 16px; bottom: 16px; z-index: 99998;
      background: #1E3A5F; color: #fff; border: none; border-radius: 999px;
      padding: 8px 14px; font: 600 12px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      box-shadow: 0 4px 14px rgba(15,23,42,0.22); cursor: pointer;
    }
    #ghani-eco-fab:hover { background: #EA580C; }
    #ghani-eco-modal {
      position: fixed; inset: 0; z-index: 99999; background: rgba(15,23,42,0.55);
      display: none; align-items: flex-start; justify-content: center; padding-top: 8vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    #ghani-eco-box {
      width: min(680px, 92vw); background: #fff; border-radius: 8px;
      border: 2px solid #1E3A5F; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.25);
    }
    #ghani-eco-input {
      width: 100%; border: none; border-bottom: 1px solid #CBD5E1;
      padding: 14px 16px; font-size: 15px; outline: none;
    }
    #ghani-eco-list { max-height: 380px; overflow-y: auto; }
    .ghani-eco-item {
      display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;
      padding: 11px 16px; border-bottom: 1px solid #F1F5F9; text-decoration: none; color: #0F172A;
    }
    .ghani-eco-item:hover { background: #F8FAFC; }
    .ghani-eco-tag { font-size: 11px; padding: 2px 8px; border-radius: 4px; background: #1E3A5F; color: #fff; white-space: nowrap; }
    .ghani-eco-tag.err { background: #EA580C; }
  `;
  document.head.appendChild(style);

  const fab = document.createElement('button');
  fab.id = 'ghani-eco-fab';
  fab.type = 'button';
  fab.textContent = '34+ Apps (Ctrl+K)';

  const modal = document.createElement('div');
  modal.id = 'ghani-eco-modal';
  modal.innerHTML = `
    <div id="ghani-eco-box">
      <input id="ghani-eco-input" type="text" placeholder="Cari 34+ WebApp atau fitur (kasir, invoice, sinta, wa-ai, qr)...">
      <div id="ghani-eco-list"></div>
    </div>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(modal);

  const input = document.getElementById('ghani-eco-input');
  const list = document.getElementById('ghani-eco-list');

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function render(q) {
    if (!appsCache) {
      list.innerHTML = '<div style="padding:14px;color:#475569;font-size:13px;">Memuat katalog fitur 34+ WebApp...</div>';
      return;
    }
    const term = (q || '').toLowerCase().trim();
    const filtered = appsCache.filter(a =>
      !term ||
      a.name.toLowerCase().includes(term) ||
      a.id.toLowerCase().includes(term) ||
      a.cluster.toLowerCase().includes(term) ||
      (a.coreFeature || '').toLowerCase().includes(term) ||
      (a.integratedFeature || '').toLowerCase().includes(term)
    );
    list.innerHTML = filtered.map(a => `
      <a class="ghani-eco-item" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">
        <div>
          <div style="font-weight:700;font-size:13px;color:#1E3A5F;">${esc(a.name)} <span style="font-weight:400;color:#64748B;">(${esc(a.cluster)})</span></div>
          <div style="font-size:11.5px;color:#334155;margin-top:2px;"><strong>Eksisting:</strong> ${esc(a.coreFeature)}</div>
          <div style="font-size:11.5px;color:#EA580C;margin-top:1px;"><strong>Integrasi Baru:</strong> ${esc(a.integratedFeature)}</div>
        </div>
        <span class="ghani-eco-tag ${a.healthy ? '' : 'err'}">${esc(a.platform)}</span>
      </a>
    `).join('');
  }

  async function openModal() {
    modal.style.display = 'flex';
    input.value = '';
    input.focus();
    if (!appsCache) {
      try {
        const r = await fetch(ORIGIN + '/api/ecosystem/manifest');
        const d = await r.json();
        appsCache = d.apps || [];
      } catch {
        appsCache = [{ id: 'owner', name: 'Owner Command Center', url: ORIGIN + '/owner', cluster: 'Core', platform: 'Vercel', healthy: true, coreFeature: 'Pusat Kontrol', integratedFeature: 'Fail-Closed RBAC' }];
      }
    }
    render('');
  }

  fab.addEventListener('click', openModal);
  modal.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });
  input.addEventListener('input', e => render(e.target.value));
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      modal.style.display === 'flex' ? (modal.style.display = 'none') : openModal();
    } else if (e.key === 'Escape') {
      modal.style.display = 'none';
    }
  });
})();