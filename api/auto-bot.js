const aiConsultant = require("./ai-consultant.js");

const VERIFY_TOKEN = process.env.WA_VERIFY_TOKEN || "ghani-intl-bot-verify-2026";

async function runConsultant(prompt, persona, pool, lang) {
  let captured = null;
  const fakeReq = { method: "POST", body: { prompt, persona, pool, lang } };
  const fakeRes = { setHeader() {}, status() { return this; }, json(d) { captured = d; return this; } };
  await aiConsultant(fakeReq, fakeRes);
  return captured;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const mode = req.query && req.query["hub.mode"];
    const token = req.query && req.query["hub.verify_token"];
    const challenge = req.query && req.query["hub.challenge"];
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      res.setHeader("Content-Type", "text/plain");
      return res.status(200).send(String(challenge || "OK"));
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(200).json({
      status: "success",
      service: "auto-reply-bot-gateway-v2",
      channels: ["WhatsApp Cloud API", "Fonnte", "Wablas", "Telegram", "Web Simulator"]
    });
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  try {
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};

    let incoming = String(body.message || body.pesan || (body.message && body.message.text) || "").trim();
    let sender   = String(body.sender || body.pengirim || "Client-Omnichannel").trim();

    if (!incoming && body.entry && body.entry[0] && body.entry[0].changes && body.entry[0].changes[0]) {
      const val = body.entry[0].changes[0].value || {};
      const msg = val.messages && val.messages[0];
      if (msg && msg.text && msg.text.body) { incoming = msg.text.body; sender = msg.from || sender; }
    }
    if (!incoming) return res.status(200).json({ status: "ignored", message: "Pesan kosong." });

    const rules = Array.isArray(body.rules) ? body.rules : [
      { keyword: "menu", reply: "Menu Robot Auto-Reply Internasional:\n1. Ketik 'harga BBCA.JK' atau 'MSFT' (Bursa Riil)\n2. Ketik 'kurs USD' (Valas Global)\n3. Ketik pertanyaan konsultasi IT/Keuangan/PMBOK apa saja." }
    ];

    const low = incoming.toLowerCase();
    const hit = rules.find(r => r && r.keyword && low.includes(String(r.keyword).toLowerCase().trim()));
    if (hit) {
      return res.status(200).json({
        status: "success", source: "AUTO_RULE_0_TOKEN", sender,
        reply: hit.reply, matchedKeyword: hit.keyword,
        modelUsed: "Rule Engine (0 Token)", switchedCount: 0, estimatedTokens: 0, failoverTrace: []
      });
    }

    const ai = await runConsultant(incoming, body.persona || "finance", body.pool, body.lang || "id");
    return res.status(200).json({
      status: "success", source: "AI_AUTO_FAILOVER", sender,
      reply: ai ? ai.reply : "Bot sedang memproses.",
      activeAccountId: ai ? ai.activeAccountId : null,
      activeLabel: ai ? ai.activeLabel : "-",
      providerUsed: ai ? ai.providerUsed : "-",
      modelUsed: ai ? ai.modelUsed : "-",
      estimatedTokens: ai ? ai.estimatedTokens : 0,
      switchedCount: ai ? ai.switchedCount : 0,
      failoverTrace: ai ? ai.failoverTrace : []
    });
  } catch (err) {
    return res.status(500).json({ status: "error", message: err.message });
  }
};