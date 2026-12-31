// CEIBS Africa Flow · "Ask Flow" assistant. Any signed-in staff member.
// Answers only from what this person can already see in Flow (sent by their own browser, already limited by their access).
// Nothing is saved. OpenAI models are never used.
export const config = { maxDuration: 60 };
const SB_URL = "https://skuijlscyqtbqresyhbx.supabase.co";
const SB_KEY = "sb_publishable_lkFD6vqwlhat83gt0k1tPQ_Rkk6-1I0";
const MODELS = ["anthropic/claude-haiku-5.5", "anthropic/claude-sonnet-5.5", "google/gemini-2.5-flash"];

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) { res.status(401).json({ error: "Please sign in again." }); return; }
    const me = await fetch(`${SB_URL}/rest/v1/rpc/hub_me`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: "{}" });
    if (!me.ok) { res.status(401).json({ error: "Please sign in again." }); return; }
    const who = await me.json();
    if (!who) { res.status(403).json({ error: "Your account isn't set up in Flow yet." }); return; }

    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const question = String(body.question || "").slice(0, 1500).trim();
    if (!question) { res.status(400).json({ error: "Ask a question." }); return; }
    const history = (Array.isArray(body.history) ? body.history : []).slice(-6).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 1500) }));
    const context = String(body.context || "").slice(0, 60000);

    const system = `You are "Ask Flow", the assistant inside CEIBS Africa Flow, the staff workflow and KPI system of CEIBS Africa (a business school in Accra, Ghana).
You answer the signed-in staff member's questions about their own work: tasks from the 2027 programme calendar, to-dos, KPIs, handoffs, reports, their department's workbook from the customer journey (Entice, Enter, Engage, Exit, Extend), templates, who looks after what, and what is new in Flow.
Rules:
- Use ONLY the information in the CONTEXT below. If the answer isn't there, say plainly that you can't see it in Flow and suggest who to ask (from "Who looks after what") or which Flow page to open.
- Never invent dates, people, numbers or documents.
- Be short, warm and practical. British English. Use the person's first name sparingly. Bullet points for lists.
- When you mention a page, use its Flow name (My workspace, My KPIs, Customer journey, My Work, Handoffs, Reports, Team KPIs, Special projects, 2027 Calendar, Programmes, Templates).
- You cannot change anything in Flow; tell the person where to click to do it.
- Leave, attendance and payroll live in CEIBS Africa HR, not Flow.`;
    const messages = [{ role: "system", content: system + "\n\nCONTEXT (what this person can see, today's date included):\n" + context }, ...history, { role: "user", content: question }];

    const key = req.headers["x-vercel-oidc-token"] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
    if (!key) { res.status(500).json({ error: "The assistant is not set up on the server." }); return; }
    let last = "";
    for (const model of MODELS) {
      try {
        const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
          method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({ model, max_tokens: 900, temperature: 0.2, messages })
        });
        if (!r.ok) { last = `${model}: ${r.status}`; continue; }
        const j = await r.json();
        const text = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (!text) { last = `${model}: empty`; continue; }
        res.status(200).json({ answer: String(text).trim(), model });
        return;
      } catch (e) { last = `${model}: ${e.message}`; }
    }
    res.status(502).json({ error: "The assistant couldn't answer just now. " + last.slice(0, 160) });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
