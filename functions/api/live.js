async function probeEdge(rawUrl, timeoutMs = 2400) {
  const start = Date.now();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(rawUrl, { method: "HEAD", redirect: "follow", signal: ctrl.signal });
    const latencyMs = Date.now() - start;
    const ok = res.status >= 200 && res.status < 400;
    let owasp = ok ? 40 : 0;
    if (ok) {
      if (res.headers.get("strict-transport-security")) owasp += 15;
      if (res.headers.get("x-content-type-options")) owasp += 15;
      if (res.headers.get("x-frame-options") || res.headers.get("content-security-policy")) owasp += 15;
      if (res.headers.get("referrer-policy")) owasp += 15;
    }
    return { ok, httpCode: res.status, latencyMs, owasp, note: ok ? ("OK " + res.status) : ("HTTP " + res.status) };
  } catch {
    return { ok: false, httpCode: 0, latencyMs: Date.now() - start, owasp: 0, note: "Timeout/Cek" };
  } finally { clearTimeout(t); }
}

export async function onRequest(context) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, s-maxage=45" };
  const origin = new URL(context.request.url).origin;
  const apps = await (await context.env.ASSETS.fetch(new Request(origin + "/all-34-webapps.json"))).json();
  const probed = await Promise.all(apps.map(async (a) => Object.assign({}, a, await probeEdge(a.url, 2400))));
  const online = probed.filter(x => x.ok).length;
  const avgMs = online > 0 ? Math.round(probed.filter(x => x.ok).reduce((s, x) => s + x.latencyMs, 0) / online) : 0;
  const avgOwasp = probed.length > 0 ? Math.round(probed.reduce((s, x) => s + x.owasp, 0) / probed.length) : 0;
  return new Response(JSON.stringify({
    status: "success",
    cloud: "Cloudflare Edge",
    syncedAt: new Date().toISOString(),
    summary: { total: probed.length, online, issue: probed.length - online, slaPct: probed.length ? Number(((online / probed.length) * 100).toFixed(1)) : 0, avgMs, avgOwasp },
    apps: probed
  }), { status: 200, headers });
}