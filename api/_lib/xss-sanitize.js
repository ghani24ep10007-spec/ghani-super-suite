function escapeHtml(val) {
  return String(val === null || val === undefined ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/`/g, "&#96;");
}

function safeHref(rawUrl) {
  try {
    const u = new URL(String(rawUrl || "").trim());
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    return "#";
  } catch {
    return "#";
  }
}

module.exports = { escapeHtml, safeHref };