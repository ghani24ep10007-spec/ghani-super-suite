const dns = require("dns").promises;
const net = require("net");

function isBlockedIpv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some(n => isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedIpv6(ip) {
  const low = ip.toLowerCase();
  if (low === "::1" || low === "::" || low.startsWith("fc") || low.startsWith("fd") || low.startsWith("fe80")) return true;
  if (low.startsWith("::ffff:")) return isBlockedIpv4(low.slice(7));
  return false;
}

async function assertSafePublicUrl(rawUrl) {
  let u;
  try { u = new URL(String(rawUrl || "").trim()); } catch { throw new Error("SSRF_BLOCK: URL tidak valid"); }
  if (u.protocol !== "https:") throw new Error("SSRF_BLOCK: Wajib protokol HTTPS");
  if (u.username || u.password) throw new Error("SSRF_BLOCK: Kredensial inline pada URL dilarang");

  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("SSRF_BLOCK: Hostname internal diblokir");
  }
  if (net.isIP(host)) {
    const blocked = net.isIPv4(host) ? isBlockedIpv4(host) : isBlockedIpv6(host);
    if (blocked) throw new Error("SSRF_BLOCK: Alamat IP internal/metadata/CGNAT diblokir");
    return u.toString();
  }
  const records = await dns.lookup(host, { all: true });
  if (!records || !records.length) throw new Error("SSRF_BLOCK: DNS gagal diresolusi");
  for (const r of records) {
    const blocked = r.family === 4 ? isBlockedIpv4(r.address) : isBlockedIpv6(r.address);
    if (blocked) throw new Error("SSRF_BLOCK: DNS mengarah ke alamat internal");
  }
  return u.toString();
}

async function safeFetchHttps(rawUrl, options = {}, maxRedirects = 2) {
  let current = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertSafePublicUrl(current);
    const res = await fetch(current, Object.assign({}, options, { redirect: "manual" }));
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return res;
      current = new URL(loc, current).toString();
      continue;
    }
    return res;
  }
  throw new Error("SSRF_BLOCK: Jumlah redirect melebihi batas");
}

module.exports = { assertSafePublicUrl, safeFetchHttps };