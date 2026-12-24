// CEIBS Africa Flow · AI KPI generator. Admins only (Prof and Anna).
// Drafts KPIs per person across Prof's performance areas, plus the handoffs between people.
// Nothing is saved here: the Hub shows the draft for review first. OpenAI models are never used.
export const config = { maxDuration: 120 };
const SB_URL = "https://skuijlscyqtbqresyhbx.supabase.co";
const SB_KEY = "sb_publishable_lkFD6vqwlhat83gt0k1tPQ_Rkk6-1I0";
const MODELS = ["anthropic/claude-sonnet-5.5", "anthropic/claude-haiku-5.5", "google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"];
export const AREAS = ["Productivity", "Customer service", "Excellence", "Financial efficiency", "Value chain connection", "Proactiveness", "Timeliness"];

function jsonFrom(text) {
  const t = String(text || "").replace(/```(?:json)?/g, "").trim();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("no JSON in the answer");
  return JSON.parse(t.slice(a, b + 1));
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) { res.status(401).json({ error: "Please sign in again." }); return; }
    const adm = await fetch(`${SB_URL}/rest/v1/rpc/hub_is_admin`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: "{}" });
    if (!adm.ok) { res.status(401).json({ error: "Please sign in again." }); return; }
    if ((await adm.json()) !== true) { res.status(403).json({ error: "Only Prof and Anna can generate KPIs." }); return; }

    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const people = (Array.isArray(body.people) ? body.people : []).slice(0, 40).map(p => ({
      key: String(p.key || ""), name: String(p.name || ""), title: String(p.title || ""), department: String(p.dept || ""),
      reports_to: String(p.manager_name || ""), duties: String(p.does || "").slice(0, 600), job_description: String(p.job_description || "").slice(0, 4000)
    })).filter(p => p.key);
    if (!people.length) { res.status(400).json({ error: "Choose at least one department." }); return; }
    const focus = String(body.focus || "Day-to-day work").slice(0, 1500);
    const period = String(body.period || "Q1 2027").slice(0, 60);
    const perPerson = Math.min(7, Math.max(3, Number(body.per_person) || 5));
    const notes = String(body.notes || "").slice(0, 6000);

    const system = "You are an HR and performance-management adviser for CEIBS Africa, a business school in Accra, Ghana (about 12 staff). You design fair, measurable KPIs that staff can update themselves in a few minutes a week. British English. Never invent facts about individuals: base each KPI on the title, duties and job description given. Reply with JSON only.";
    const prompt = `Draft KPIs for the people below.

FOCUS: ${focus}
PERIOD: ${period}

Use Prof's performance areas, and spread each person's KPIs across the areas that genuinely fit their role:
${AREAS.map(a => "- " + a + (a === "Value chain connection" ? " (enabling another person's work: delivering what colleagues depend on, on time)" : a === "Excellence" ? " (quality and accuracy of work)" : "")).join("\n")}

PEOPLE (JSON):
${JSON.stringify(people)}
${notes ? "\nNOTES FROM PROF AND ANNA:\n" + notes + "\n" : ""}
Rules:
- ${perPerson} KPIs per person, each measurable with a number the person can report weekly or monthly.
- Line managers also get 1 KPI for their team's results.
- Targets are realistic suggestions for Prof to adjust. Use a number in "target" and put the unit in "unit" (%, days, count, GHS, participants, hours).
- "direction" is "up" when higher is better, "down" when lower is better (e.g. days late, errors).
- Also list the handoffs between people: who must deliver what to whom so the other can do their work (value chain).

Reply with this JSON and nothing else:
{"kpis":[{"owner":"<key>","area":"<one of the areas>","title":"...","measure":"how it is measured","target":95,"unit":"%","direction":"up"}],
 "handoffs":[{"waiting":"<key>","on":"<key>","needs":"what is needed, and by when in the cycle"}]}`;

    const key = req.headers["x-vercel-oidc-token"] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
    if (!key) { res.status(500).json({ error: "The AI is not set up on the server." }); return; }
    let last = "";
    for (const model of MODELS) {
      try {
        const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
          method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({ model, max_tokens: 8000, temperature: 0.3, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] })
        });
        if (!r.ok) { last = `${model}: ${r.status}`; continue; }
        const j = await r.json();
        const text = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        const out = jsonFrom(text);
        const keys = new Set(people.map(p => p.key));
        const kpis = (out.kpis || []).filter(k => keys.has(k.owner) && k.title).map(k => ({
          owner: k.owner, area: AREAS.find(a => a.toLowerCase() === String(k.area || "").toLowerCase()) || String(k.area || "").slice(0, 40),
          title: String(k.title).slice(0, 200), measure: String(k.measure || "").slice(0, 300),
          target: Number.isFinite(Number(k.target)) ? Number(k.target) : null, unit: String(k.unit || "").slice(0, 20),
          direction: k.direction === "down" ? "down" : "up"
        }));
        const handoffs = (out.handoffs || []).filter(h => keys.has(h.waiting) && keys.has(h.on) && h.waiting !== h.on && h.needs)
          .map(h => ({ waiting: h.waiting, on: h.on, needs: String(h.needs).slice(0, 200) }));
        if (!kpis.length) { last = `${model}: no usable KPIs`; continue; }
        res.status(200).json({ kpis, handoffs, model });
        return;
      } catch (e) { last = `${model}: ${e.message}`; }
    }
    res.status(502).json({ error: "The AI could not draft KPIs just now. " + last.slice(0, 200) });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
