/* CEIBS Africa Flow · "Ask Flow": a chat assistant that answers from what you can already see in Flow */
"use strict";

const WHATS_NEW = [
  "2 Jan 2027: 'Give someone work' on My workspace and Team Progress: line managers and Prof paste a list of tasks, pick the person and the project or programme it comes under, and it lands on that person's to-do board marked 'From …'.",
  "2 Jan 2027: The Customer journey page opens on a Journey map: the five stages as connected cards, what happens at each, your team's part, KPIs on track and gaps, plus a chart of which team works in each stage.",
  "2 Jan 2027: Files now takes photos with your phone camera, receipts (photo, amount, paid to, date), and voice notes with an automatic transcript, summary and actions. You can share a file or a whole folder with chosen colleagues; look under 'Shared with me'.",
  "2 Jan 2027: New Files page (upload documents by folder, share with your department, the whole office or a project; Ask Flow can find them) and a fresh look for My workspace: trend cards, a completed-vs-due chart and a team workload donut.",
  "1 Jan 2027: Agree KPIs (line managers and Prof sign off each person's draft KPIs), quarterly Reviews with self-assessment and evidence from Flow, early warnings for tasks that could become emergencies, Mini Projects with members from any team, and a Capacity view.",
  "1 Jan 2027: Performance page: Prof's scorecard on the seven areas, incidents and queries (the person replies in Flow), and Recognition to thank colleagues. KPIs can be Role KPIs or Project (non-role) KPIs.",
  "1 Jan 2027: Nigeria office: Chigozirim and Dami's new responsibilities with back-ups, their workbook and draft KPIs. On the HR leave form, your back-up person is filled in as cover.",
  "31 Dec 2026: Ask Flow, this assistant. Ask about your tasks, KPIs, handoffs, reports, your department's workbook, templates or who looks after what.",
  "31 Dec 2026: Who's online on My team, with last seen and each person's local time (Accra or Lagos).",
  "31 Dec 2026: Reports are weekly and monthly, drafted for you every Friday at 12:00 and on the 1st of each month. Anna's programmes report goes to Daniel and her research report to Prof.",
  "31 Dec 2026: Team KPIs show your department; add another team when they're involved in your work.",
  "31 Dec 2026: Handoffs suggest who looks after it (catering to Celestine, fees to Nicholas, transport to Kofi and so on).",
  "30 Dec 2026: Customer journey: your department's workbook from the Mural, with your duties at each stage and the KPIs that measure them.",
  "30 Dec 2026: Special projects (CRM for corporate clients, partners and prospects, led by Dela for Prof).",
  "30 Dec 2026: Daily 7:30 am reminders from the 2027 calendar: overdue, today, tomorrow, approvals and colleagues waiting on you.",
  "30 Dec 2026: New programmes: CRM Development, Programme Preparation and Open Enrolment Programmes."
];
Object.assign(S, { askOpen: false, askLog: [], askBusy: false });

function askContext() {
  const me = P(S.me), wk = addDays(TODAY, 60), sid = id => SID[id] || {};
  const tl = (S.tasks || []).filter(t => (t.owner === S.me || t.co_owner === S.me || t.approver === S.me) && t.status !== "done" && t.status !== "na" && t.due && t.due <= wk).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 80)
    .map(t => `- ${t.due} · ${t.title} · ${sid(t.session_id).programme || ""} ${sid(t.session_id).short || ""} · ${t.owner === S.me ? "you own it" : t.approver === S.me ? "you approve it" : "you help"} · status ${t.status}`);
  const td = (S.todos || []).filter(t => t.owner === S.me && t.status !== "done").slice(0, 40).map(t => `- ${t.title}${t.due ? " · due " + t.due : ""}${t.project ? " · " + t.project : ""} · ${t.status}`);
  const kp = (S.kpis || []).filter(k => k.owner === S.me).map(k => `- ${k.title} · target ${k.target ?? k.target_text ?? "?"} ${k.unit || ""} · now ${k.current ?? "not updated"} · ${k.status} · stage ${k.stage || "office"}${k.project ? " · " + k.project : ""}`);
  const ho = (S.handoffs || []).filter(h => h.status === "open" && (h.waiting === S.me || h.on_whom === S.me)).map(h => `- ${h.waiting === S.me ? "You are waiting on " + P(h.on_whom).short : P(h.waiting).short + " is waiting on you"}: ${h.title}${h.due ? " (needed by " + h.due + ")" : ""}`);
  const rp = (S.reports || []).filter(r => r.owner === S.me).slice(0, 6).map(r => `- ${r.period || "week"} ${r.week_start}${r.stream && r.stream !== "main" ? " (" + r.stream + ")" : ""}: ${r.status}`);
  const team = typeof myTeam === "function" ? myTeam() : null;
  const wb = team ? STAGES.map(st => (team.duties[st.k] || []).length ? `- ${st.n}: ${team.duties[st.k].join("; ")}` : "").filter(Boolean) : [];
  const owners = (typeof OWNERS !== "undefined" ? OWNERS : []).map(o => `- ${o.t}: ${P(o.k).short}`);
  const progs = (S.sessions || []).filter(s => s.kind !== "holiday" && s.start_date && s.start_date >= TODAY && s.start_date <= addDays(TODAY, 120)).slice(0, 30).map(s => `- ${s.start_date}${s.end_date && s.end_date !== s.start_date ? " to " + s.end_date : ""} · ${s.programme} · ${s.title} · ${s.mode || ""} ${s.location || ""}`);
  const hol = (S.sessions || []).filter(s => s.kind === "holiday" && s.start_date >= TODAY).slice(0, 6).map(s => `- ${s.start_date} · ${s.title}`);
  const tpl = (typeof TPL !== "undefined" ? TPL : []).map(t => `- ${t.name}: ${t.sub}`);
  const pj = (typeof myProjects === "function" ? myProjects() : []).map(p => `- ${p.title} (led by ${P(p.owner).short}, reports to ${P(p.sponsor).short}): ${p.status}, ${p.progress || 0}%, next step: ${p.next_step || "none"}`);
  const adm = isAdmin() ? S.people.filter(p => p.dept).map(p => { const o = (S.tasks || []).filter(t => t.owner === p.key && t.status !== "done" && t.status !== "na" && t.due && t.due < TODAY).length, k = (S.kpis || []).filter(x => x.owner === p.key); return `- ${p.short} (${p.dept}): ${o} overdue tasks, ${k.length} KPIs, ${k.filter(x => x.status === "at_risk" || x.status === "off_track").length} at risk or off track`; }) : [];
  return [`TODAY: ${TODAY}`, `PERSON: ${me.name} (${me.short}), ${me.title}, ${me.dept || ""}. ${typeof reportsLine === "function" ? reportsLine(me) : ""}. ${isAdmin() ? "HR admin: sees every department." : ""}`,
    "MY OPEN TASKS (next 60 days and overdue):", ...tl, "MY TO-DOS:", ...td, "MY KPIS:", ...kp, "OPEN HANDOFFS:", ...ho, "MY REPORTS:", ...rp, "QUERIES AND INCIDENTS ABOUT ME:", ...(S.incidents || []).filter(x => x.person === S.me).slice(0, 10).map(x => `- ${x.kind} · ${x.happened_on} · ${x.title} · ${x.status}`), "RECOGNITION I RECEIVED:", ...(S.kudos || []).filter(x => x.to_person === S.me).slice(0, 10).map(x => `- ${x.message} (from ${P(x.from_person).short})`), "RESPONSIBILITIES AND BACK-UPS:", ...(S.areas || []).map(a => `- ${a.office}: ${a.area}: ${a.owner ? P(a.owner).short : "to be appointed"}, back-up ${a.backup ? P(a.backup).short : "none"}; ${a.tasks || ""}`),
    `MY DEPARTMENT'S WORKBOOK (${team ? team.n : "not set"}):`, ...wb, "WHO LOOKS AFTER WHAT:", ...owners, "SPECIAL PROJECTS I CAN SEE:", ...pj,
    "PROGRAMMES IN THE NEXT 4 MONTHS:", ...progs, "PUBLIC HOLIDAYS COMING UP:", ...hol, "TEMPLATES (Templates page):", ...tpl,
    ...(adm.length ? ["TEAM OVERVIEW (HR only):", ...adm] : []), "WHAT'S NEW IN FLOW:", ...WHATS_NEW.map(x => "- " + x)].join("\n");
}

const acss = document.createElement("style");
acss.textContent = `.ask-fab{position:fixed;right:20px;bottom:20px;z-index:60;border:0;border-radius:999px;background:#C8102E;color:#fff;font:inherit;font-weight:700;padding:12px 18px;box-shadow:0 10px 28px rgba(200,16,46,.35);cursor:pointer;display:flex;gap:8px;align-items:center}
.ask-p{position:fixed;right:20px;bottom:20px;z-index:61;width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 40px));background:#fff;border:1px solid var(--line);border-radius:18px;box-shadow:0 18px 50px rgba(14,27,51,.22);display:flex;flex-direction:column;overflow:hidden}
.ask-h{background:#0E2240;color:#fff;padding:14px 16px;display:flex;justify-content:space-between;align-items:center}.ask-h b{font-size:15px}.ask-h button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
.ask-b{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#F7F8FB}
.ask-m{max-width:88%;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-wrap}.ask-m.u{align-self:flex-end;background:#1F5FAE;color:#fff;border-bottom-right-radius:4px}.ask-m.a{align-self:flex-start;background:#fff;border:1px solid var(--line);border-bottom-left-radius:4px}
.ask-s{display:flex;flex-wrap:wrap;gap:6px}.ask-s button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 10px;font:inherit;font-size:12.5px;cursor:pointer}
.ask-f{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line)}.ask-f textarea{flex:1;resize:none;height:42px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:14px}
@media print{.ask-fab,.ask-p{display:none}}`;
document.head.appendChild(acss);
const askRoot = document.createElement("div"); askRoot.id = "ask-root"; document.body.appendChild(askRoot);
const ASK_SUGG = ["What's new in Flow?", "What's due this week?", "Who is waiting on me?", "Which of my KPIs need updating?", "Who looks after catering?", "What does my department do at the Exit stage?"];
function askDraw() {
  if (!S.me || !sb) { askRoot.innerHTML = ""; return; }
  if (!S.askOpen) { askRoot.innerHTML = `<button class="ask-fab" data-askopen="1" aria-label="Ask Flow">💬 Ask Flow</button>`; return; }
  const log = S.askLog.map(m => `<div class="ask-m ${m.role === "user" ? "u" : "a"}">${esc(m.content)}</div>`).join("");
  askRoot.innerHTML = `<section class="ask-p" role="dialog" aria-label="Ask Flow"><div class="ask-h"><span><b>Ask Flow</b><br><span style="font-size:12px;opacity:.8">Answers from what you can see in Flow</span></span><button data-askclose="1" aria-label="Close">×</button></div>
   <div class="ask-b" id="ask-b">${log || `<div class="ask-m a">Hello ${esc(P(S.me).short)}. Ask me about your tasks, KPIs, handoffs, reports, your department's workbook, templates, or what's new.</div>`}${S.askBusy ? `<div class="ask-m a">Thinking…</div>` : ""}
    ${!S.askLog.length ? `<div class="ask-s">${ASK_SUGG.map(q => `<button data-askq="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : ""}</div>
   <div class="ask-f"><label class="sr" for="ask-in">Your question</label><textarea id="ask-in" placeholder="Ask a question…"></textarea><button class="btn red" data-asksend="1" ${S.askBusy ? "disabled" : ""}>Send</button></div></section>`;
  const b = $("#ask-b"); if (b) b.scrollTop = b.scrollHeight; const i = $("#ask-in"); if (i) i.focus();
}
async function askSend(q) {
  q = String(q || "").trim(); if (!q || S.askBusy) return;
  S.askLog.push({ role: "user", content: q }); S.askBusy = true; askDraw();
  try {
    const s = await sb.auth.getSession();
    const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.data.session.access_token }, body: JSON.stringify({ question: q, history: S.askLog.slice(0, -1), context: askContext() }) });
    const j = await r.json().catch(() => ({}));
    S.askLog.push({ role: "assistant", content: r.ok ? j.answer : (j.error || "Sorry, I couldn't answer just now.") });
  } catch (e) { S.askLog.push({ role: "assistant", content: "Sorry, I couldn't reach the assistant. Check your connection and try again." }); }
  S.askBusy = false; askDraw();
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-askopen],[data-askclose],[data-askq],[data-asksend]"); if (!t) return;
  if (t.dataset.askopen) { S.askOpen = true; askDraw(); return; }
  if (t.dataset.askclose) { S.askOpen = false; askDraw(); return; }
  if (t.dataset.askq) { askSend(t.dataset.askq); return; }
  if (t.dataset.asksend) { const i = $("#ask-in"); askSend(i && i.value); return; }
});
document.addEventListener("keydown", e => { if (e.target && e.target.id === "ask-in" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askSend(e.target.value); } });
const _renderAsk = render; render = function () { _renderAsk(); if (!S.askOpen || !askRoot.innerHTML) askDraw(); };
