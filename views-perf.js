/* CEIBS Africa Flow · Performance: the 2027 KPI-driven work process.
   Scorecard on Prof's seven areas, incidents and queries (per the handbook), recognition, and role vs project (non-role) KPIs. */
"use strict";

const P_AREAS = ["Productivity", "Excellence", "Financial efficiency", "Value chain connection", "Proactiveness", "Timeliness", "Customer service"];
const IMPACT = { emergency: "Last-minute emergency", customer: "Customer dissatisfaction", cost: "Extra cost", delay: "Delay", quality: "Quality", other: "Other" };
Object.assign(S, { incidents: [], kudos: [], perfTab: null, incNew: false, kudNew: false });
ICON.perf = '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>';

async function perfLoad() {
  const [i, k] = await Promise.all([sb.from("hub_incidents").select("*").order("happened_on", { ascending: false }).limit(400), sb.from("hub_kudos").select("*").order("at", { ascending: false }).limit(200)]);
  S.incidents = i.data || []; S.kudos = k.data || [];
}
const _loadAllPerf = loadAll; loadAll = async function () { await _loadAllPerf(); try { await perfLoad(); } catch (_) { } };
const myOpenQueries = () => S.incidents.filter(x => x.person === S.me && x.kind === "query" && x.status === "open");
const canRaise = () => isAdmin() || S.people.some(p => p.manager === S.me || p.manager2 === S.me);

const _NAVPerf = NAV;
NAV = function () { const L = _NAVPerf(), n = myOpenQueries().length, i = L.findIndex(x => x[0] === "kpiboard"); L.splice(i >= 0 ? i + 1 : 2, 0, ["perf", "Performance" + (n ? `<span class="n">${n}</span>` : "")]); return L; };
const _vOverviewPerf = vOverview;
vOverview = function () { return S.view === "perf" ? vPerf() : _vOverviewPerf(); };

const perfCss = document.createElement("style");
perfCss.textContent = `.sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-bottom:18px}
.sc{border:1px solid var(--line);border-radius:16px;background:#fff;padding:14px 16px}.sc b{display:block;font-size:13.5px;margin-bottom:8px}.sc .big{font-size:28px;font-weight:800;line-height:1}
.sc .bar{height:8px;border-radius:999px;background:var(--line-2);overflow:hidden;display:flex;margin:10px 0 6px}.sc .bar i{display:block;height:100%}
.sc small{color:var(--mute);font-size:12px}.sc-hero{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:18px}
.sc-hero .sc{padding:16px}.sc-hero .big{font-size:32px}
.inc{border:1px solid var(--line);border-radius:14px;background:#fff;padding:14px 16px;margin-bottom:10px}.inc h3{font-size:15px;margin:0}.inc .meta{color:var(--mute);font-size:12.5px;margin:4px 0 8px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.inc .resp{background:#F7F8FB;border-radius:10px;padding:10px 12px;font-size:13.5px;margin-top:8px}
.kud{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line);border-radius:14px;background:#fff;padding:14px 16px;margin-bottom:10px}.kud .msg{font-size:14px}.kud small{color:var(--mute);font-size:12px}
.kud .rw{display:inline-block;margin-top:6px;background:#FEF3C7;color:#92400E;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700}
.pf-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.pf-f .full{grid-column:1/-1}.pf-f label{display:block;font-size:12.5px;font-weight:650;margin-bottom:4px}
@media (max-width:900px){.sc-hero{grid-template-columns:repeat(2,minmax(0,1fr))}.pf-f{grid-template-columns:1fr}}`;
document.head.appendChild(perfCss);

/* ---------- scorecard ---------- */
const kOk = k => k.status === "on_track" || k.status === "achieved";
const kBad = k => k.status === "at_risk" || k.status === "off_track";
function scCard(title, K, sub) {
  const ok = K.filter(kOk).length, bad = K.filter(kBad).length, ns = K.length - ok - bad, pct = K.length ? Math.round(ok / K.length * 100) : 0;
  return `<div class="sc"><b>${esc(title)}</b><span class="big">${K.length ? pct + "%" : "—"}</span> <small>on track or achieved</small>
    <div class="bar">${K.length ? `<i style="width:${ok / K.length * 100}%;background:#16A34A"></i><i style="width:${bad / K.length * 100}%;background:#DC2626"></i><i style="width:${ns / K.length * 100}%;background:#CBD5E1"></i>` : ""}</div>
    <small>${plural(K.length, "KPI")} · ${ok} good · ${bad} at risk · ${ns} not updated${sub ? " · " + sub : ""}</small></div>`;
}
function vScore() {
  const K = S.kpis || [], month = TODAY.slice(0, 7), inc = S.incidents.filter(i => i.happened_on.slice(0, 7) === month), em = inc.filter(i => i.impact === "emergency").length;
  const cost = S.incidents.filter(i => i.happened_on.slice(0, 4) === TODAY.slice(0, 4)).reduce((a, i) => a + Number(i.cost || 0), 0), kud = S.kudos.filter(k => k.at.slice(0, 7) === month).length;
  const depts = [...new Set(S.people.filter(p => p.dept).map(p => p.dept))];
  const proj = K.filter(k => k.kind === "project");
  return `<div class="sc-hero">
    <div class="sc"><b>KPIs on track</b><span class="big">${K.length ? Math.round(K.filter(kOk).length / K.length * 100) : 0}%</span><small>${plural(K.length, "KPI")} across the team</small></div>
    <div class="sc"><b>Emergencies this month</b><span class="big" style="color:${em ? "#DC2626" : "#16A34A"}">${em}</span><small>${plural(inc.length, "incident")} recorded in ${MONTHS[pd(TODAY).getMonth()]}</small></div>
    <div class="sc"><b>Cost of incidents this year</b><span class="big">${cost ? "GHS " + cost.toLocaleString("en-GB") : "—"}</span><small>last-minute costs recorded</small></div>
    <div class="sc"><b>Recognition this month</b><span class="big" style="color:#B45309">${kud}</span><small>thank-yous and rewards given</small></div></div>
   <h2 class="ch" style="margin:4px 0 10px">By Prof's performance areas</h2>
   <div class="sc-grid">${P_AREAS.map(a => scCard(a, K.filter(k => (k.area || "") === a))).join("")}</div>
   <h2 class="ch" style="margin:4px 0 10px">By department</h2>
   <div class="sc-grid">${depts.map(d => { const ppl = S.people.filter(p => p.dept === d).map(p => p.key); return scCard(d, K.filter(k => ppl.includes(k.owner)), plural(S.incidents.filter(i => ppl.includes(i.person) && i.happened_on.slice(0, 7) === month).length, "incident")); }).join("")}</div>
   <h2 class="ch" style="margin:4px 0 10px">Role and project work</h2>
   <div class="sc-grid">${scCard("Role KPIs", K.filter(k => k.kind !== "project"), "each person's own job")}${scCard("Project (non-role) KPIs", proj, "tasks taken on in quieter periods")}</div>
   <p class="muted" style="font-size:12.5px">Figures come straight from each person's KPI updates, incidents and recognition in Flow. They are recorded with who and when, so they can be used as evidence in reviews.</p>`;
}

/* ---------- incidents and queries ---------- */
function incCard(x) {
  const mg = manages(x.person), mine = x.person === S.me, q = x.kind === "query";
  const st = { open: [q ? "Awaiting reply" : "Open", "amber"], responded: ["Replied", "blue"], closed: ["Closed", "green"] }[x.status];
  return `<article class="inc"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><h3>${q ? "Query" : "Incident"}: ${esc(x.title)}</h3><span class="pill ${st[1]}"><i></i>${st[0]}</span></div>
   <div class="meta"><span class="who">${av(x.person, "sm")}${esc(P(x.person).short)}</span><span>${fmtY(x.happened_on)}</span>${x.impact ? `<span class="chip">${esc(IMPACT[x.impact] || x.impact)}</span>` : ""}${x.cost ? `<span>GHS ${Number(x.cost).toLocaleString("en-GB")}</span>` : ""}${x.reply_by && x.status === "open" ? `<span>Reply by ${fmt(x.reply_by)}</span>` : ""}<span>Raised by ${esc(P(x.raised_by).short)}</span></div>
   ${x.detail ? `<p style="margin:0;font-size:14px">${esc(x.detail)}</p>` : ""}
   ${x.response ? `<div class="resp"><b>${esc(P(x.person).short)}'s reply</b>${x.responded_at ? ` · ${new Date(x.responded_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}<br>${esc(x.response)}</div>` : ""}
   ${x.outcome ? `<div class="resp" style="background:#ECFDF5"><b>Outcome</b><br>${esc(x.outcome)}</div>` : ""}
   ${mine && x.status === "open" ? `<div style="margin-top:10px"><label class="sr" for="ir-${x.id}">Your reply</label><textarea class="textarea" id="ir-${x.id}" rows="3" placeholder="Explain what happened and what you will do to prevent it">${esc(x.response || "")}</textarea><button class="btn red" style="margin-top:6px" data-increply="${x.id}">Send reply</button></div>` : ""}
   ${mg && !mine && x.status !== "closed" ? `<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><label class="sr" for="io-${x.id}">Outcome</label><input class="input" id="io-${x.id}" placeholder="Outcome, e.g. Noted; new check added before each session" style="flex:1;min-width:220px"><button class="btn" data-incclose="${x.id}">Close</button></div>` : ""}</article>`;
}
function incForm() {
  const ppl = S.people.filter(p => p.dept && p.key !== S.me && manages(p.key));
  return `<section class="pj" style="border:1px solid var(--line);border-radius:18px;background:#fff;padding:18px 20px;margin-bottom:16px"><h2 class="ch" style="margin-bottom:10px">Record an incident or issue a query</h2><div class="pf-f">
   <div><label for="if-k">Type</label><select class="select" id="if-k"><option value="incident">Incident (a record)</option><option value="query">Query (the person must reply)</option></select></div>
   <div><label for="if-p">Who</label><select class="select" id="if-p">${ppl.map(p => `<option value="${p.key}">${esc(p.short)} · ${esc(p.title)}</option>`).join("")}</select></div>
   <div class="full"><label for="if-t">What happened</label><input class="input" id="if-t" placeholder="e.g. Faculty letter sent 2 days before the module"></div>
   <div class="full"><label for="if-d">Details</label><textarea class="textarea" id="if-d" rows="3" placeholder="Facts only: what, when, the effect on participants, colleagues or cost"></textarea></div>
   <div><label for="if-i">Impact</label><select class="select" id="if-i">${Object.entries(IMPACT).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></div>
   <div><label for="if-dt">Date it happened</label><input class="input" id="if-dt" type="date" value="${TODAY}"></div>
   <div><label for="if-c">Extra cost in GHS (optional)</label><input class="input" id="if-c" type="number" min="0"></div>
   <div><label for="if-r">Reply by (for a query)</label><input class="input" id="if-r" type="date" value="${addDays(TODAY, 3)}"></div>
   <div class="full err" id="if-err"></div>
   <div class="full" style="display:flex;gap:8px"><button class="btn red" data-incadd="1">Save</button><button class="btn" data-incnew="0">Cancel</button></div>
   <p class="full muted" style="font-size:12.5px;margin:0">Follow the staff handbook. The person sees it straight away and can reply; only you, their line manager, Prof and HR can see it.</p></div></section>`;
}
function vInc() {
  const L = S.incidents.filter(x => isAdmin() || x.person === S.me || manages(x.person));
  const mine = L.filter(x => x.person === S.me), team = L.filter(x => x.person !== S.me);
  return `${canRaise() ? `<div style="margin-bottom:14px">${S.incNew ? incForm() : `<button class="btn red" data-incnew="1">Record an incident or issue a query</button>`}</div>` : ""}
   ${mine.length ? `<h2 class="ch" style="margin:6px 0 10px">About you</h2>${mine.map(incCard).join("")}` : ""}
   ${canRaise() ? `<h2 class="ch" style="margin:14px 0 10px">${isAdmin() ? "Everyone" : "Your team"}</h2>${team.length ? team.map(incCard).join("") : `<section class="card"><p class="empty">No incidents or queries recorded.</p></section>`}` : mine.length ? "" : `<section class="card"><p class="empty">Nothing recorded about you. Keep it up.</p></section>`}`;
}

/* ---------- recognition ---------- */
function vKudos() {
  const ppl = S.people.filter(p => p.dept && p.key !== S.me);
  return `<div style="margin-bottom:14px">${S.kudNew ? `<section style="border:1px solid var(--line);border-radius:18px;background:#fff;padding:18px 20px;margin-bottom:16px"><h2 class="ch" style="margin-bottom:10px">Recognise a colleague</h2><div class="pf-f">
     <div><label for="kd-p">Who</label><select class="select" id="kd-p">${ppl.map(p => `<option value="${p.key}">${esc(p.short)}</option>`).join("")}</select></div>
     <div><label for="kd-a">For</label><select class="select" id="kd-a"><option value="">Choose an area (optional)</option>${P_AREAS.map(a => `<option>${a}</option>`).join("")}<option>Helping another team</option></select></div>
     <div class="full"><label for="kd-m">What they did</label><textarea class="textarea" id="kd-m" rows="2" placeholder="e.g. Stayed late to get the WELA packs printed so the class started on time"></textarea></div>
     ${isAdmin() ? `<div class="full"><label for="kd-r">Reward (HR only, optional)</label><input class="input" id="kd-r" placeholder="e.g. Staff member of the month, per the handbook"></div>` : ""}
     <div class="full err" id="kd-err"></div><div class="full" style="display:flex;gap:8px"><button class="btn red" data-kudadd="1">Post</button><button class="btn" data-kudnew="0">Cancel</button></div></div></section>`
    : `<button class="btn red" data-kudnew="1">Recognise a colleague</button>`}</div>
   ${S.kudos.length ? S.kudos.slice(0, 60).map(k => `<div class="kud">${av(k.to_person)}<div><div class="msg"><b>${esc(P(k.to_person).short)}</b>${k.area ? ` · ${esc(k.area)}` : ""}</div><div class="msg">${esc(k.message)}</div>${k.reward ? `<span class="rw">🏆 ${esc(k.reward)}</span><br>` : ""}<small>From ${esc(P(k.from_person).short)} · ${new Date(k.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small></div></div>`).join("")
    : `<section class="card"><p class="empty">No recognition yet. Be the first to thank a colleague.</p></section>`}`;
}

function vPerf() {
  const extra = [...(teamOfMe().length ? [["signoff", "Agree KPIs"]] : []), ...(P(S.me).manager || teamOfMe().length ? [["reviews", `Reviews${myReviewOpen() ? " · yours due" : ""}`]] : []), ...(isAdmin() ? [["capacity", "Capacity"]] : [])];
  const tabs = [...(isAdmin() ? [["score", "Scorecard"]] : []), ["inc", `Incidents and queries${myOpenQueries().length ? " · " + myOpenQueries().length + " to answer" : ""}`], ["kudos", "Recognition"], ...extra];
  if (!tabs.some(t => t[0] === S.perfTab)) S.perfTab = myOpenQueries().length ? "inc" : tabs[0][0];
  const B = { score: vScore, inc: vInc, kudos: vKudos, signoff: vSignoff, reviews: vReviews, capacity: vCapacity };
  return `<div class="head"><div><h1>Performance</h1><p>Our 2027 KPI-driven way of working: each person's KPIs on Prof's seven areas, agreed with their line manager, reviewed every quarter, incidents and queries recorded fairly, and good work recognised, all according to the handbook.</p></div></div>
   <div class="toolbar"><div class="seg" role="group" aria-label="Performance" style="flex-wrap:wrap">${tabs.map(([k, l]) => `<button data-perftab="${k}" aria-pressed="${S.perfTab === k}">${l}</button>`).join("")}</div></div>${B[S.perfTab]()}`;
}

document.addEventListener("click", async e => {
  const t = e.target.closest("[data-perftab],[data-incnew],[data-incadd],[data-increply],[data-incclose],[data-kudnew],[data-kudadd]"); if (!t) return; const d = t.dataset;
  if (d.perftab) { S.perfTab = d.perftab; render(); return; }
  if (d.incnew !== undefined) { S.incNew = d.incnew === "1"; render(); return; }
  if (d.kudnew !== undefined) { S.kudNew = d.kudnew === "1"; render(); return; }
  if (d.incadd) {
    const g = id => $("#" + id).value.trim(), k = g("if-k"), row = { kind: k, person: g("if-p"), title: g("if-t"), detail: g("if-d") || null, impact: g("if-i"), happened_on: g("if-dt") || TODAY, cost: g("if-c") ? Number(g("if-c")) : null, reply_by: k === "query" ? (g("if-r") || null) : null };
    if (!row.person || !row.title) return $("#if-err").textContent = "Choose who, and say what happened.";
    const { data, error } = await sb.from("hub_incidents").insert(row).select().single(); if (error) return toast(error.message);
    S.incidents.unshift(data); S.incNew = false; render(); toast(k === "query" ? "Query issued" : "Incident recorded"); return;
  }
  if (d.increply) { const id = d.increply, v = $("#ir-" + id).value.trim(); if (!v) return toast("Write your reply first.");
    const { data, error } = await sb.from("hub_incidents").update({ response: v }).eq("id", id).select().single(); if (error) return toast(error.message);
    Object.assign(S.incidents.find(x => x.id === id), data); render(); toast("Reply sent"); return; }
  if (d.incclose) { const id = d.incclose, v = $("#io-" + id).value.trim();
    const { data, error } = await sb.from("hub_incidents").update({ status: "closed", outcome: v || null }).eq("id", id).select().single(); if (error) return toast(error.message);
    Object.assign(S.incidents.find(x => x.id === id), data); render(); toast("Closed"); return; }
  if (d.kudadd) { const g = id => ($("#" + id) ? $("#" + id).value.trim() : ""), row = { to_person: g("kd-p"), area: g("kd-a") || null, message: g("kd-m"), reward: g("kd-r") || null };
    if (!row.message) return $("#kd-err").textContent = "Say what they did.";
    const { data, error } = await sb.from("hub_kudos").insert(row).select().single(); if (error) return toast(error.message);
    S.kudos.unshift(data); S.kudNew = false; render(); toast("Posted. Thank you for recognising a colleague."); return; }
});

/* ---------- KPI sign-off, quarterly reviews, early warning, capacity ---------- */
Object.assign(S, { reviews: [], revOpen: null });
const Q_NOW = (() => { const d = pd(TODAY); return `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`; })();
const _perfLoad2 = perfLoad;
perfLoad = async function () { await _perfLoad2(); const { data } = await sb.from("hub_reviews").select("*"); S.reviews = data || []; };
const teamOfMe = () => S.people.filter(p => p.dept && p.key !== S.me && (isAdmin() || p.manager === S.me || p.manager2 === S.me));
const myReviewOpen = () => { const r = S.reviews.find(x => x.person === S.me && x.period === Q_NOW); return !!P(S.me).manager && (!r || r.status === "open"); };

/* tasks that could turn into "emergencies": not started and due within 3 days, or overdue */
const atRiskTasks = keys => (S.tasks || []).filter(t => keys.includes(t.owner) && t.status === "todo" && t.due && diff(t.due, TODAY) <= 3).sort((a, b) => a.due.localeCompare(b.due));
function earlyWarn(keys) {
  const L = atRiskTasks(keys); if (!L.length) return "";
  return `<section class="card" style="border-left:4px solid #DC2626;margin-bottom:18px"><h2 class="ch" style="color:#B91C1C">Could become an emergency · ${plural(L.length, "task")}</h2><p class="muted" style="font-size:13px;margin:0 0 8px">Not started yet and due within 3 days, or already late. A quick check now avoids last-minute costs.</p>
   ${L.slice(0, 12).map(t => `<div class="on-row">${av(t.owner, "sm")}<span><b>${esc(t.title)}</b><br><span class="muted" style="font-size:12.5px">${esc((SID[t.session_id] || {}).programme || "")} ${esc((SID[t.session_id] || {}).short || "")}</span></span><span class="st"><b style="color:${t.due < TODAY ? "#B91C1C" : "#B45309"}">${t.due < TODAY ? "Late · " : ""}${fmt(t.due)}</b><br>${esc(P(t.owner).short)}</span></div>`).join("")}${L.length > 12 ? `<p class="muted" style="font-size:12.5px">and ${L.length - 12} more</p>` : ""}</section>`;
}
const _vScore2 = vScore;
vScore = function () { return earlyWarn(S.people.map(p => p.key)) + _vScore2(); };

function vSignoff() {
  const T = teamOfMe();
  return `<section class="card"><h2 class="ch">Agree KPIs with your team</h2><p class="muted" style="font-size:13px;margin:0 0 10px">Check each person's draft KPIs, change any targets, then agree them. Once agreed, the KPIs are the basis for ${Q_NOW} reviews.</p>
   ${T.map(p => { const K = (S.kpis || []).filter(k => k.owner === p.key), d = K.filter(k => k.source === "draft").length, a = K.filter(k => k.source === "agreed").length;
     return `<div class="on-row">${av(p.key, "sm")}<span><b>${esc(p.short)}</b> <span class="muted">${esc(p.title || "")}</span><br><span class="muted" style="font-size:12.5px">${plural(K.length, "KPI")} · <b style="color:#15803D">${a} agreed</b> · ${d} draft</span></span><span class="st" style="display:flex;gap:6px;justify-content:flex-end"><button class="btn sm" data-kfor="${p.key}">Check KPIs</button>${d ? `<button class="btn sm red" data-kagreeall="${p.key}">Agree all ${d}</button>` : ""}</span></div>`; }).join("") || `<p class="empty">Nobody reports to you.</p>`}</section>`;
}

function revEvidence(k) {
  const K = (S.kpis || []).filter(x => x.owner === k), I = S.incidents.filter(x => x.person === k), Ku = S.kudos.filter(x => x.to_person === k), R = (S.reports || []).filter(x => x.owner === k && x.status !== "draft");
  return `<div class="sc-grid" style="margin:10px 0">${scCard("KPIs", K)}<div class="sc"><b>Reports sent</b><span class="big">${R.length}</span> <small>weekly and monthly</small></div><div class="sc"><b>Incidents and queries</b><span class="big" style="color:${I.length ? "#B91C1C" : "#15803D"}">${I.length}</span> <small>${I.filter(x => x.kind === "query").length} queries</small></div><div class="sc"><b>Recognition</b><span class="big" style="color:#B45309">${Ku.length}</span> <small>thank-yous received</small></div></div>`;
}
function revForm(k) {
  const r = S.reviews.find(x => x.person === k && x.period === Q_NOW) || {}, me = k === S.me, mg = manages(k) && !me, v = f => esc(r[f] || "");
  const stars = [1, 2, 3, 4, 5].map(n => `<option value="${n}" ${r.rating === n ? "selected" : ""}>${n} · ${["Below expectations", "Partly meets", "Meets expectations", "Exceeds", "Outstanding"][n - 1]}</option>`).join("");
  return `<section class="card">${!me ? `<button class="more" data-revclose="1" style="font-size:13px">← Back</button>` : ""}<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;margin:6px 0"><h2 class="ch">${esc(P(k).name)} · ${Q_NOW} review</h2><span class="pill ${r.status === "reviewed" || r.status === "signed" ? "green" : r.status === "self_done" ? "blue" : "amber"}"><i></i>${{ open: "Self-assessment due", self_done: "With the manager", reviewed: "Reviewed", signed: "Signed off" }[r.status || "open"]}</span></div>
   <p class="muted" style="font-size:13px;margin:0">Evidence from Flow for this quarter:</p>${revEvidence(k)}
   <div class="pf-f">
    <div class="full"><label for="rv-w">What went well this quarter (${me ? "you" : esc(P(k).short)})</label><textarea class="textarea" id="rv-w" rows="3" ${me && r.status !== "reviewed" ? "" : "readonly"}>${v("self_went_well")}</textarea></div>
    <div class="full"><label for="rv-i">What could have gone better</label><textarea class="textarea" id="rv-i" rows="3" ${me && r.status !== "reviewed" ? "" : "readonly"}>${v("self_improve")}</textarea></div>
    <div class="full"><label for="rv-s">Support needed</label><textarea class="textarea" id="rv-s" rows="2" ${me && r.status !== "reviewed" ? "" : "readonly"}>${v("self_support")}</textarea></div>
    ${mg || r.status === "reviewed" || r.status === "signed" ? `
    <div><label for="rv-r">Overall rating</label><select class="select" id="rv-r" ${mg ? "" : "disabled"}><option value="">Choose</option>${stars}</select></div><div></div>
    <div class="full"><label for="rv-st">Strengths</label><textarea class="textarea" id="rv-st" rows="2" ${mg ? "" : "readonly"}>${v("strengths")}</textarea></div>
    <div class="full"><label for="rv-d">To develop next quarter</label><textarea class="textarea" id="rv-d" rows="2" ${mg ? "" : "readonly"}>${v("develop")}</textarea></div>
    <div class="full"><label for="rv-c">Comment</label><textarea class="textarea" id="rv-c" rows="2" ${mg ? "" : "readonly"}>${v("manager_comment")}</textarea></div>` : ""}
    <div class="full" style="display:flex;gap:8px;flex-wrap:wrap">
     ${me && r.status !== "reviewed" && r.status !== "signed" ? `<button class="btn red" data-revsave="self">Send to my line manager</button><button class="btn" data-revsave="draft">Save</button>` : ""}
     ${mg && r.status !== "signed" ? `<button class="btn red" data-revsave="review">Complete review</button>` : ""}
     ${me && r.status === "reviewed" ? `<button class="btn red" data-revsave="sign">I've read my review</button>` : ""}</div>
    <p class="full muted" style="font-size:12.5px;margin:0">Only ${me ? "you" : esc(P(k).short)}, the line manager, Prof and HR can see this review.</p></div></section>`;
}
function vReviews() {
  if (S.revOpen) return revForm(S.revOpen);
  const T = teamOfMe();
  return `${P(S.me).manager ? revForm(S.me) : ""}${T.length ? `<section class="card" style="margin-top:16px"><h2 class="ch">${isAdmin() ? "Everyone's" : "Your team's"} ${Q_NOW} reviews</h2>
   ${T.map(p => { const r = S.reviews.find(x => x.person === p.key && x.period === Q_NOW); return `<button class="rep-row" data-revopen="${p.key}"><span class="who" style="gap:10px">${av(p.key)}<span><b style="display:block">${esc(p.name)}</b><span class="muted" style="font-size:12.5px">${esc(p.title || "")}</span></span></span><span class="pill ${!r || r.status === "open" ? "grey" : r.status === "self_done" ? "blue" : "green"}"><i></i>${!r || r.status === "open" ? "Not started" : r.status === "self_done" ? "Ready for you" : r.status === "reviewed" ? "Reviewed" + (r.rating ? " · " + r.rating + "/5" : "") : "Signed off"}</span><span class="muted">›</span></button>`; }).join("")}</section>` : ""}`;
}

function vCapacity() {
  const to = addDays(TODAY, 30), L = S.people.filter(p => p.dept).map(p => {
    const t = (S.tasks || []).filter(x => (x.owner === p.key || x.co_owner === p.key) && x.status !== "done" && x.status !== "na" && x.due && x.due <= to).length;
    const d = (S.todos || []).filter(x => x.owner === p.key && x.status !== "done" && x.due && x.due <= to).length;
    const pj = S.projects.filter(x => x.status === "active" && (x.owner === p.key || (x.members || []).includes(p.key))).length;
    return { p, n: t + d + pj * 3, t, d, pj };
  }).sort((a, b) => a.n - b.n);
  const lvl = n => n <= 3 ? ["Has capacity", "#15803D", "#DCFCE7"] : n <= 10 ? ["Normal", "#1F5FAE", "#EAF2FC"] : ["Busy", "#B91C1C", "#FEE2E2"];
  return `<section class="card"><h2 class="ch">Who has capacity in the next 30 days</h2><p class="muted" style="font-size:13px;margin:0 0 10px">Open tasks from the 2027 calendar, to-dos and active projects. People at the top have the most room for a Mini Project or a task from another team.</p>
   ${L.map(x => { const [l, c, bg] = lvl(x.n); return `<div class="on-row">${av(x.p.key, "sm")}<span><b>${esc(x.p.short)}</b> <span class="muted">${esc(x.p.dept)}</span><br><span class="muted" style="font-size:12.5px">${plural(x.t, "task")} · ${plural(x.d, "to-do")} · ${plural(x.pj, "project")}</span></span><span class="st"><span class="chip" style="background:${bg};color:${c};font-weight:700">${l}</span></span></div>`; }).join("")}</section>`;
}

document.addEventListener("click", async e => {
  const t = e.target.closest("[data-kagree],[data-kagreeall],[data-revopen],[data-revclose],[data-revsave]"); if (!t) return; const d = t.dataset;
  if (d.kagree) { const { data, error } = await sb.from("hub_kpis").update({ source: "agreed" }).eq("id", d.kagree).select().single(); if (error) return toast(error.message); Object.assign(S.kpis.find(k => k.id === d.kagree), data); render(); toast("KPI agreed"); return; }
  if (d.kagreeall) { const ids = S.kpis.filter(k => k.owner === d.kagreeall && k.source === "draft").map(k => k.id); const { data, error } = await sb.from("hub_kpis").update({ source: "agreed" }).in("id", ids).select(); if (error) return toast(error.message); (data || []).forEach(x => Object.assign(S.kpis.find(k => k.id === x.id), x)); render(); toast(`${ids.length} KPIs agreed with ${P(d.kagreeall).short}`); return; }
  if (d.revopen) { S.revOpen = d.revopen; render(); return; }
  if (d.revclose) { S.revOpen = null; render(); return; }
  if (d.revsave) {
    const k = S.revOpen || S.me, ex = S.reviews.find(x => x.person === k && x.period === Q_NOW), g = id => $("#" + id) ? $("#" + id).value.trim() : null;
    let row = { person: k, period: Q_NOW };
    if (d.revsave === "self" || d.revsave === "draft") Object.assign(row, { self_went_well: g("rv-w"), self_improve: g("rv-i"), self_support: g("rv-s") }, d.revsave === "self" ? { status: "self_done", self_done_at: new Date().toISOString() } : {});
    if (d.revsave === "review") { if (!g("rv-r")) return toast("Choose a rating first."); Object.assign(row, { rating: Number(g("rv-r")), strengths: g("rv-st"), develop: g("rv-d"), manager_comment: g("rv-c"), status: "reviewed" }); }
    if (d.revsave === "sign") Object.assign(row, { status: "signed", person_ack_at: new Date().toISOString() });
    const q = ex ? sb.from("hub_reviews").update(row).eq("id", ex.id) : sb.from("hub_reviews").insert(row);
    const { data, error } = await q.select().single(); if (error) return toast(error.message);
    if (ex) Object.assign(ex, data); else S.reviews.push(data);
    render(); toast({ self: "Sent to your line manager", draft: "Saved", review: "Review completed", sign: "Thank you. Your review is signed off." }[d.revsave]); return;
  }
});
