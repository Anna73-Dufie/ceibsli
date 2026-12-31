/* CEIBS Africa Flow · weekly reports: each person reports to their line manager; line managers report to Prof */
"use strict";

Object.assign(ICON, { reports: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>' });
Object.assign(S, { reports: [], repWeek: null, repTab: "mine", repOpen: null });
const repWeekStart = (d = TODAY) => { const x = pd(d), w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return iso(x); };
const REP_WEEK = repWeekStart();
const repFmtWeek = w => `Week of ${fmt(w, { day: "numeric", month: "short", year: "numeric" })}`;
const myReport = (w = S.repWeek || REP_WEEK) => S.reports.find(r => r.owner === S.me && r.week_start === w);
const repTeamOf = k => S.people.filter(p => p.manager === k);
const repDue = () => { if (!P(S.me).manager) return false; const dow = (pd(TODAY).getDay() + 6) % 7; const r = myReport(REP_WEEK); return dow >= 3 && (!r || r.status === "draft"); };
const toReview = () => S.reports.filter(r => r.owner !== S.me && r.status === "submitted" && P(r.owner).manager === S.me);
const REPF = [["did", "What I did this week", "The main things you finished or moved forward, including programme work"], ["kpis", "Progress on my KPIs", "Numbers where you have them, e.g. 18 of 25 participants confirmed"], ["blocked", "What is blocked, and who I'm waiting on", "Anything stuck, and who needs to act"], ["next_week", "My plan for next week", "The 3 to 5 things you will focus on"]];

const rcss = document.createElement("style");
rcss.textContent = `.rep-f{display:grid;gap:14px}.rep-f label{font-weight:650;font-size:13.5px}.rep-f small{display:block;color:var(--mute);font-weight:400;font-size:12.5px;margin-bottom:6px}
.rep-f textarea{min-height:84px}.rep-ctx{background:var(--bg);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--ink-2);margin-bottom:6px}
.rep-ctx b{color:var(--ink)}.rep-view h4{font-size:12.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--mute);margin:14px 0 4px}.rep-view p{white-space:pre-wrap}
.rep-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:12px 4px;border-top:1px solid var(--line-2);cursor:pointer;background:none;border-left:0;border-right:0;border-bottom:0;width:100%;text-align:left;font:inherit;color:inherit}
.rep-row:first-child{border-top:0}.rep-row:hover{background:var(--bg)}
.rep-chain{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px;color:var(--mute);margin-top:4px}`;
document.head.appendChild(rcss);

async function rLoad() { const { data } = await sb.from("hub_reports").select("*").order("week_start", { ascending: false }).limit(800); S.reports = data || []; }
const _loadAllR = loadAll; loadAll = async function () { await _loadAllR(); await rLoad(); };
const _subR = subscribe; subscribe = function () { _subR(); sb.channel("hub-rep").on("postgres_changes", { event: "*", schema: "public", table: "hub_reports" }, p => { upsert(S.reports, p); soon(); }).subscribe(); };
const repPill = r => !r ? `<span class="pill grey"><i></i>Not started</span>` : r.status === "draft" ? `<span class="pill amber"><i></i>Draft</span>` : r.status === "submitted" ? `<span class="pill blue"><i></i>Sent to ${esc(P(P(r.owner).manager).short || "manager")}</span>` : `<span class="pill green"><i></i>Reviewed</span>`;

function repContext() {
  const K = (typeof kpisOf === "function" ? kpisOf(S.me) : []), wait = (S.handoffs || []).filter(h => h.status === "open" && h.waiting === S.me), onme = (S.handoffs || []).filter(h => h.status === "open" && h.on_whom === S.me);
  const wk = addDays(REP_WEEK, 6), done = myTasks().filter(t => t.status === "done" && t.done_at && t.done_at.slice(0, 10) >= REP_WEEK && t.done_at.slice(0, 10) <= wk), due = myTasks().filter(t => isOpen(t) && t.due <= addDays(wk, 7));
  return { K, wait, onme, done, due };
}
function repDraftText(c) {
  return {
    did: c.done.length ? c.done.map(t => `• ${t.title}${SID[t.session_id] ? " (" + (SID[t.session_id].short || SID[t.session_id].programme) + ")" : ""}`).join("\n") : "",
    kpis: c.K.map(k => `• ${k.title}: ${k.current ?? "?"}${k.unit ? " " + k.unit : ""}${k.target !== null && k.target !== undefined ? " of " + k.target : ""} (${kStat(k.status)[1].toLowerCase()})`).join("\n"),
    blocked: c.wait.map(h => `• Waiting on ${P(h.on_whom).short}: ${h.title}`).join("\n"),
    next_week: c.due.filter(t => t.due > addDays(REP_WEEK, 6)).slice(0, 6).map(t => `• ${t.title} (by ${fmt(t.due)})`).join("\n")
  };
}
function repForm(r) {
  const c = repContext(), auto = repDraftText(c), mgr = P(S.me).manager, team = repTeamOf(S.me), w = S.repWeek || REP_WEEK;
  const val = f => esc(r ? (r[f] || "") : (auto[f] || ""));
  return `<section class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><div><h2 class="ch">${repFmtWeek(w)}</h2><div class="rep-chain">${who(S.me, "xs")} → ${mgr ? who(mgr, "xs") : "—"}${mgr && P(mgr).manager ? ` → ${who(P(mgr).manager, "xs")} <span>(via ${esc(P(mgr).short)}'s team summary)</span>` : ""}</div></div>${repPill(r)}</div>
   ${r && r.status !== "draft" ? repView(r, true) : `<div class="rep-f">
    ${!r ? `<div class="rep-ctx">I've started it for you from this week: <b>${plural(c.done.length, "task")} done</b>, <b>${plural(c.K.length, "KPI")}</b>, <b>${plural(c.wait.length, "handoff")}</b> you're waiting on${c.onme.length ? `, and <b>${c.onme.length}</b> waiting on you` : ""}. Edit it in your own words.</div>` : ""}
    ${REPF.map(([k, l, h]) => `<div><label for="rp-${k}">${l}<small>${h}</small></label><textarea class="textarea" id="rp-${k}">${val(k)}</textarea></div>`).join("")}
    ${team.length ? `<div><label for="rp-team_summary">Team summary for ${esc(P(mgr).short || "Prof")}<small>Your team's week in a few lines, from their reports below: progress, risks, and anything Prof should decide.</small></label><textarea class="textarea" id="rp-team_summary">${esc(r ? r.team_summary || "" : "")}</textarea></div>` : ""}
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn red" data-repsave="submitted">Send to ${esc(mgr ? P(mgr).short : "Prof")}${P(S.me).manager2 ? " and " + esc(P(P(S.me).manager2).short) : ""}</button><button class="btn" data-repsave="draft">Save draft</button></div>
    <p class="muted" style="font-size:12.5px">Only you and ${mgr ? esc(P(mgr).short) : "your line manager"} can read your report.${team.length ? ` Your team's reports come to you, and your team summary goes to ${esc(P(mgr).short || "Prof")}.` : ""}</p></div>`}</section>`;
}
function repView(r, own) {
  const f = (k, l) => r[k] ? `<h4>${l}</h4><p>${esc(r[k])}</p>` : "";
  return `<div class="rep-view">${REPF.map(([k, l]) => f(k, l)).join("")}${f("team_summary", "Team summary")}
   <div class="muted" style="font-size:12.5px;margin-top:10px">${r.submitted_at ? `Sent ${new Date(r.submitted_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}${r.reviewed_at ? ` · Reviewed by ${esc(P(r.reviewed_by).short)}` : ""}</div>
   ${r.manager_comment ? `<div class="callout blue" style="margin-top:10px"><b>${esc(P(r.reviewed_by || P(r.owner).manager).short)}:</b> ${esc(r.manager_comment)}</div>` : ""}
   ${own && r.status === "submitted" ? `<button class="more" style="margin-top:8px;font-size:13px" data-repunsend="${r.id}">Take it back to edit</button>` : ""}</div>`;
}
function vReports() {
  const team = repTeamOf(S.me), w = S.repWeek || REP_WEEK, tabs = [...(P(S.me).manager ? [["mine", "My report"]] : []), ...(team.length ? [["team", `My team · ${toReview().length} to review`]] : []), ...(P(S.me).manager ? [["past", "Past reports"]] : [])];
  if (!tabs.length) return `<div class="head"><div><h1>Weekly report</h1></div></div><section class="card"><p class="empty">Nobody reports to you yet.</p></section>`;
  if (!tabs.some(t => t[0] === S.repTab)) S.repTab = tabs[0][0];
  let body = "";
  if (S.repTab === "mine") body = repForm(myReport(w));
  if (S.repTab === "past") { const L = S.reports.filter(r => r.owner === S.me).sort((a, b) => b.week_start.localeCompare(a.week_start)); body = `<section class="card">${L.length ? L.map(r => `<button class="rep-row" data-repweek="${r.week_start}"><b>${repFmtWeek(r.week_start)}</b>${repPill(r)}<span class="muted">›</span></button>`).join("") : '<p class="empty">No reports yet.</p>'}</section>`; }
  if (S.repTab === "team") {
    const open = S.repOpen && S.reports.find(r => r.id === S.repOpen);
    if (open) body = `<section class="card"><button class="more" data-repclose="1" style="font-size:13px">← Back to my team</button><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px 0"><h2 class="ch">${esc(P(open.owner).name)} · ${repFmtWeek(open.week_start)}</h2>${repPill(open)}</div>${repView(open)}
      <div class="field" style="margin-top:14px"><label for="rp-cmt">Your comment (optional)</label><textarea class="textarea" id="rp-cmt" rows="2" placeholder="Feedback, a decision, or a next step">${esc(open.manager_comment || "")}</textarea></div>
      <div style="display:flex;gap:8px"><button class="btn red" data-repreview="${open.id}">${open.status === "reviewed" ? "Save comment" : "Mark reviewed"}</button></div></section>`;
    else {
      const weeks = [...new Set([REP_WEEK, addDays(REP_WEEK, -7), ...S.reports.filter(r => team.some(p => p.key === r.owner)).map(r => r.week_start)])].sort().reverse().slice(0, 6);
      body = weeks.map(wk => `<div class="k-group">${repFmtWeek(wk)}</div><section class="card" style="padding:4px 12px">${team.map(p => { const r = S.reports.find(x => x.owner === p.key && x.week_start === wk && x.status !== "draft"); return `<button class="rep-row" ${r ? `data-repopen="${r.id}"` : "disabled"}><span class="who" style="gap:10px">${av(p.key)}<span><b style="display:block">${esc(p.name)}</b><span class="muted" style="font-size:12.5px">${esc(p.title)}${repTeamOf(p.key).length ? " · includes team summary" : ""}</span></span></span>${repPill(r)}<span class="muted">${r ? "›" : ""}</span></button>`; }).join("")}</section>`).join("");
    }
  }
  return `<div class="head"><div><h1>Weekly report</h1><p>Each person reports to their line manager every Friday. Line managers review their team's reports and send a team summary to Prof.</p></div>
   ${S.repTab === "mine" ? `<div class="seg" role="group" aria-label="Week"><button data-repweek="${addDays(w, -7)}">‹</button><button aria-pressed="true">${w === REP_WEEK ? "This week" : fmt(w)}</button><button data-repweek="${addDays(w, 7)}" ${w >= REP_WEEK ? "disabled" : ""}>›</button></div>` : ""}</div>
  <div class="toolbar"><div class="seg" role="group" aria-label="Reports">${tabs.map(([k, l]) => `<button data-reptab="${k}" aria-pressed="${S.repTab === k}">${l}</button>`).join("")}</div></div>${body}`;
}

/* Home: a gentle nudge from Thursday, and reports to review */
const _vOverviewR = vOverview;
vOverview = function () {
  const html = _vOverviewR(), due = repDue(), rv = toReview().length; if (!due && !rv) return html;
  const strip = `<section class="card" style="margin:0 0 16px;display:flex;gap:18px;flex-wrap:wrap;align-items:center">${due ? `<div style="flex:1;min-width:220px"><b>Your weekly report is due on Friday</b><div class="muted" style="font-size:13px">It goes to ${esc(P(P(S.me).manager).short || "your line manager")}. I've started it from this week's tasks and KPIs.</div></div><button class="btn red sm" data-view="reports">Write it</button>` : ""}${rv ? `<div style="flex:1;min-width:220px"><b>${plural(rv, "report")} from your team to review</b></div><button class="btn sm" data-view="reports" data-reptab="team">Review</button>` : ""}</section>`;
  const i = html.indexOf("</div></div>"); return i > 0 ? html.slice(0, i + 12) + strip + html.slice(i + 12) : strip + html;
};

document.addEventListener("click", async e => {
  const t = e.target.closest("[data-reptab],[data-repweek],[data-repsave],[data-repopen],[data-repclose],[data-repreview],[data-repunsend]"); if (!t) return; const d = t.dataset;
  if (d.reptab && !d.view) { S.repTab = d.reptab; S.repOpen = null; render(); return; }
  if (d.reptab && d.view) { S.repTab = d.reptab; return; }
  if (d.repweek) { S.repWeek = d.repweek > REP_WEEK ? REP_WEEK : d.repweek; S.repTab = "mine"; render(); return; }
  if (d.repopen) { S.repOpen = d.repopen; render(); window.scrollTo(0, 0); return; }
  if (d.repclose) { S.repOpen = null; render(); return; }
  if (d.repsave) {
    const w = S.repWeek || REP_WEEK, row = { owner: S.me, week_start: w, status: d.repsave }; for (const [k] of [...REPF, ["team_summary"]]) { const el = $("#rp-" + k); if (el) row[k] = el.value.trim() || null; }
    if (d.repsave === "submitted" && !row.did) { toast("Add a line on what you did this week first."); $("#rp-did").focus(); return; }
    const ex = myReport(w); const q = ex ? sb.from("hub_reports").update(row).eq("id", ex.id) : sb.from("hub_reports").insert(row);
    const { data, error } = await q.select().single(); if (error) return toast(error.message);
    const i = S.reports.findIndex(x => x.id === data.id); if (i >= 0) S.reports[i] = data; else S.reports.unshift(data);
    render(); toast(d.repsave === "submitted" ? `Sent to ${P(P(S.me).manager).short || "your line manager"} ✅` : "Draft saved"); return;
  }
  if (d.repunsend) { const { data, error } = await sb.from("hub_reports").update({ status: "draft" }).eq("id", d.repunsend).select().single(); if (error) return toast(error.message); Object.assign(S.reports.find(x => x.id === data.id), data); render(); return; }
  if (d.repreview) { const c = $("#rp-cmt").value.trim() || null; const { data, error } = await sb.from("hub_reports").update({ status: "reviewed", manager_comment: c }).eq("id", d.repreview).select().single(); if (error) return toast(error.message); Object.assign(S.reports.find(x => x.id === data.id), data); S.repOpen = null; render(); toast("Marked reviewed ✅"); return; }
});
