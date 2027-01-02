/* CEIBS Africa Flow · Customer journey (from the staff's Mural map) and Special projects */
"use strict";

/* ---------- the journey, as the team mapped it on the Mural ---------- */
const JOURNEY = [
  { k: "entice", n: "Entice", c: "#E05A78", soft: "#FDECEF", q: "Through a digital marketing funnel, information sessions and online adverts",
    exp: ["Search on Google", "Seek a referral", "Look through our channels", "Contact us by email or phone", "Call people to gauge interest", "Watch alumni videos", "Attend an info session or sales event"],
    inter: ["Online ads on Google and other search engines", "Applicant gives a referee's name and contact", "The most effective marketing channels for each prospect", "Contact form on the CEIBS website", "Compelling alumni videos", "Education fairs"],
    behind: ["Marketing team, research assistant, communications", "IT support, web hosting, Google Forms", "Database with comparative MBA information", "Survey tools"], gaps: [] },
  { k: "enter", n: "Enter", c: "#0F8A6E", soft: "#E6F5F0", q: "What people experience as they begin to use the service",
    exp: ["Ask to visit, take a campus tour", "Collect information and contacts of alumni", "Call back to discuss the fees", "Apply online or on paper", "Send documents by email or WhatsApp", "Receive and acknowledge the admission notice", "Make payment and send proof of payment"],
    inter: ["Guided campus tour with staff or a student ambassador", "Financial guide", "Programme page with tuition, class size and dates", "Check that submitted documents are complete", "Admissions reviews applications and issues the letter", "Applicant confirms acceptance and pays the fees"],
    behind: ["Admissions officer", "Finance officer and accountant", "IT specialist and web developer", "Alumni relations officer", "Website, Google Forms, accounting system, email automation"], gaps: [] },
  { k: "engage", n: "Engage", c: "#1F5FAE", soft: "#EAF2FC", q: "In the core moments of the service, what might happen?",
    exp: ["Come for the first module", "Expect quality teaching", "Social network and peer introductions", "CEIBS impression: welcome pack, introductions, coordinator, food", "Reflect on the module: self-reflection, teamwork, assignment", "Pay the remainder of the fees", "Collect impact stories per module"],
    inter: ["Orientation on programme structure and expectations", "Interactive, engaging teaching", "Networking sessions", "Admission letter and documents for visa applications", "Students send proof of payment to Finance", "Class composition shared, class size limited", "Detailed email with the module overview"],
    behind: ["Programme coordinator, faculty, IT support", "Academic affairs officer, admin assistant", "LMS, shared calendar, email automation", "Finance officer, admissions officer"],
    gaps: ["Capture the components of the transcript properly", "Finance shares payment information with Programmes, so reminders go out and no student misses a module"] },
  { k: "exit", n: "Exit", c: "#0E7490", soft: "#E3F3F7", q: "What people typically experience as the process finishes",
    exp: ["Attend the last module", "Attend the induction and graduation", "Receive forms and RSVP", "Arrive and take the oath", "Walk up to receive the certificate", "Take group pictures", "Leave the programme"],
    inter: ["Detailed email with the final module overview", "Digital forms and RSVP", "Welcome students and guests", "Facilitators guide groups through each activity", "Ushers guide students to their seats", "Set up for photos and an orderly departure"],
    behind: ["Event coordinator and volunteers", "Programme coordinator and graphic designer", "Alumni reps and committee", "Google Forms and Sheets, WhatsApp, Zoom"],
    gaps: ["Graduation committee meets first, 4 months before graduation", "A booklet for the immersion: early check-in, food, who to call", "Reminders about graduation during the modules, with class leaders", "Invitations to the diplomatic corps go out earlier (include the Nigerian ambassador)", "Student names shared on the class WhatsApp for students to check", "Set-up starts on time"] },
  { k: "extend", n: "Extend", c: "#B45309", soft: "#FEF4E4", q: "What might happen after the core experience is over?",
    exp: ["Graduates added to the alumni platform", "Graduate profiles in the newsletter", "Alumni activity across Africa", "China immersion: sign the contract and T&Cs", "Book flights, picked up from the airport", "Visit specific companies", "In-person and online engagements in between"],
    inter: ["Final list of graduates collected, alumni platform updated", "Profile information gathered", "Nomination guidelines for graduates", "Marketing material for the immersion", "Info sessions and the immersion timeline", "Alumni engaged to support programmes"],
    behind: ["Registrar's office and student information system", "Programme coordinator, marketing, alumni relations", "Travel coordinator and hotel liaison", "Google Drive, alumni database, LinkedIn, messaging"], gaps: [] }
];
const OFFICE = { k: "office", n: "Running the office", c: "#64748B", soft: "#F1F5F9", q: "The work behind every stage: finance, facilities, Prof's office and research" };
const STAGES = [...JOURNEY, OFFICE];
const stageOf = k => STAGES.find(s => s.k === k);

ICON.journey = '<path d="M3 17c3 0 3-10 6-10s3 10 6 10 3-10 6-10"/><circle cx="3" cy="17" r="1.2"/><circle cx="21" cy="7" r="1.2"/>';
ICON.projects = '<path d="M12 3 3 8l9 5 9-5zM3 13l9 5 9-5M3 18l9 5 9-5"/>';

S.jStage = "all"; S.projects = []; S.pnotes = []; S.pOpen = null; S.pNew = false;

/* ---------- data ---------- */
async function pLoad() {
  const [p, n] = await Promise.all([sb.from("hub_projects").select("*").order("created_at"), sb.from("hub_project_notes").select("*").order("at", { ascending: false }).limit(500)]);
  S.projects = p.data || []; S.pnotes = n.data || [];
}
const _loadAllJ = loadAll; loadAll = async function () { await _loadAllJ(); try { await pLoad(); } catch (_) { } };
const myProjects = () => S.projects.filter(p => isAdmin() || p.owner === S.me || p.sponsor === S.me || (p.members || []).includes(S.me));

/* ---------- navigation ---------- */
const _NAVJ = NAV;
NAV = function () {
  const L = _NAVJ(), i = L.findIndex(x => x[0] === "kpis");
  L.splice(i + 1, 0, ["journey", "Customer journey"]);
  if (myProjects().length || isAdmin() || S.people.some(p => p.manager === S.me)) { const j = L.findIndex(x => x[0] === "reports"); L.splice(j + 1, 0, ["projects", "Projects"]); }
  return L;
};
const _vOverviewJ = vOverview;
vOverview = function () { if (S.view === "journey") return vJourney(); if (S.view === "projects") return vProjects(); return _vOverviewJ(); };

/* ---------- weekly report: also count to-dos finished this week ---------- */
const _repContextJ = repContext;
repContext = function () {
  const c = _repContextJ(), wk = addDays(REP_WEEK, 6);
  const td = (S.todos || []).filter(t => t.owner === S.me && t.status === "done" && t.done_at && t.done_at.slice(0, 10) >= REP_WEEK && t.done_at.slice(0, 10) <= wk).map(t => ({ title: t.title + (t.project ? " · " + t.project : ""), session_id: null }));
  const ku = (S.kpis || []).filter(k => k.owner === S.me && k.updated_at && k.updated_at.slice(0, 10) >= REP_WEEK);
  c.done = [...c.done, ...td]; c.kUpdated = ku; return c;
};

/* ---------- styles ---------- */
const jcss = document.createElement("style");
jcss.textContent = `
.j-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:18px}
.j-st{border:1px solid var(--line);border-radius:16px;background:#fff;padding:14px;text-align:left;cursor:pointer;font:inherit;position:relative;overflow:hidden;transition:transform .15s,box-shadow .15s}
.j-st:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(14,27,51,.08)}
.j-st[aria-pressed=true]{outline:2px solid var(--c);outline-offset:-2px}
.j-st:before{content:"";position:absolute;left:0;top:0;right:0;height:5px;background:var(--c)}
.j-st b{display:block;font-size:17px;margin:4px 0 2px;color:var(--c)}
.j-st .n{font-size:12px;color:var(--mute)}
.j-st .row{display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:6px}
.j-st .gap{font-size:11.5px;font-weight:700;color:#9A3412;background:#FFEDD5;border-radius:999px;padding:2px 8px}
.j-arrow{display:flex;align-items:center;gap:8px;color:var(--mute);font-size:12.5px;margin:-6px 0 14px}
.j-stage{border:1px solid var(--line);border-radius:18px;background:#fff;margin-bottom:18px;overflow:hidden}
.j-hd{background:var(--soft);padding:16px 20px;display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--line)}
.j-hd h2{font-size:22px;color:var(--c)}.j-hd p{margin:2px 0 0;color:var(--ink-2);font-size:13.5px}
.j-grid{display:grid;grid-template-columns:150px minmax(0,1fr);border-bottom:1px solid var(--line-2)}
.j-lab{padding:12px 14px;font-weight:700;font-size:12.5px;display:flex;align-items:center}
.j-lab.e{background:#FFF8D6;color:#7A5B00}.j-lab.i{background:#F1EAFE;color:#5B21B6}.j-lab.b{background:#FDE8F1;color:#9D174D}.j-lab.k{background:var(--blue-soft);color:var(--blue)}.j-lab.g{background:#FFEDD5;color:#9A3412}
.j-row{display:flex;flex-wrap:wrap;gap:8px;padding:12px 14px}
.j-n{font-size:12.5px;line-height:1.35;border-radius:8px;padding:7px 10px;max-width:220px;box-shadow:0 1px 0 rgba(0,0,0,.05)}
.j-n.e{background:#FFF3B0}.j-n.i{background:#E9DDFE}.j-n.b{background:#FBCFE3}.j-n.g{background:#FDBA74;color:#431407;font-weight:600}
.j-k{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:#fff;min-width:260px;flex:1 1 300px;max-width:440px;cursor:pointer;text-align:left;font:inherit}
.j-k:hover{border-color:var(--c)}.j-k .t{flex:1;min-width:0}.j-k .t b{display:block;font-size:13px;font-weight:650}.j-k .t span{font-size:12px;color:var(--mute)}
.j-k.mine{background:#F8FBFF;border-color:#BFD6F6}
.j-who{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.j-empty{font-size:13px;color:var(--mute);padding:4px 0}
.pj{border:1px solid var(--line);border-radius:18px;background:#fff;padding:18px 20px;margin-bottom:16px}
.pj h2{font-size:18px}.pj .meta{display:flex;gap:14px;flex-wrap:wrap;align-items:center;color:var(--mute);font-size:13px;margin:6px 0 12px}
.pj .bar{height:8px;border-radius:999px;background:var(--line-2);overflow:hidden;margin:6px 0 4px}.pj .bar i{display:block;height:100%;background:var(--blue);border-radius:999px}
.pj .nx{background:var(--blue-soft);border-radius:12px;padding:10px 12px;font-size:13.5px;margin:10px 0}
.pj .notes{border-top:1px solid var(--line-2);margin-top:12px;padding-top:10px}
.pj .note{display:flex;gap:10px;padding:8px 0;font-size:13.5px}.pj .note small{color:var(--mute);display:block;font-size:12px}
.pj-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.pj-f .full{grid-column:1/-1}
.pj-f label{display:block;font-size:12.5px;font-weight:650;margin-bottom:4px}
@media (max-width:900px){.j-strip{grid-template-columns:repeat(2,minmax(0,1fr))}.j-grid{grid-template-columns:1fr}.pj-f{grid-template-columns:1fr}}
`;
document.head.appendChild(jcss);

/* ---------- Customer journey ---------- */
function jKpis(st) { return (S.kpis || []).filter(k => (k.stage || "office") === st); }
function jKpi(k) {
  const [, l, c] = kStat(k.status);
  return `<button class="j-k ${k.owner === S.me ? "mine" : ""}" data-jkpi="${k.owner}" style="--c:var(--blue)">${av(k.owner, "sm")}<span class="t"><b>${esc(k.title)}</b><span>${esc(P(k.owner).short)}${k.area ? " · " + esc(k.area) : ""}${k.source === "draft" ? " · draft" : ""}</span></span><span class="pill ${c}"><i></i>${l}</span></button>`;
}
function jStage(s) {
  const K = jKpis(s.k), people = [...new Set(K.map(k => k.owner))], mine = K.filter(k => k.owner === S.me);
  const notes = (arr, cls) => arr.map(x => `<span class="j-n ${cls}">${esc(x)}</span>`).join("");
  return `<section class="j-stage" style="--c:${s.c};--soft:${s.soft}" id="j-${s.k}"><div class="j-hd"><div><h2>${esc(s.n)}</h2><p>${esc(s.q)}</p></div>
    <div class="j-who">${people.map(k => av(k, "sm")).join("") || '<span class="muted" style="font-size:13px">No KPIs linked yet</span>'}<span class="muted" style="font-size:12.5px;margin-left:4px">${plural(K.length, "KPI")}${mine.length ? ` · <b style="color:var(--blue)">${mine.length} yours</b>` : ""}</span></div></div>
   ${s.exp ? `<div class="j-grid"><div class="j-lab e">Experience</div><div class="j-row">${notes(s.exp, "e")}</div></div>
   <div class="j-grid"><div class="j-lab i">Interactions</div><div class="j-row">${notes(s.inter, "i")}</div></div>
   <div class="j-grid"><div class="j-lab b">Behind the scenes</div><div class="j-row">${notes(s.behind, "b")}</div></div>` : ""}
   <div class="j-grid"><div class="j-lab k">KPIs that deliver it</div><div class="j-row">${K.length ? K.sort((a, b) => (a.owner === S.me ? -1 : 0) - (b.owner === S.me ? -1 : 0) || P(a.owner).short.localeCompare(P(b.owner).short)).map(jKpi).join("") : `<p class="j-empty">${isAdmin() ? "No KPI covers this stage yet. Add one from Team KPIs and choose this stage." : "None of your KPIs sit in this stage."}</p>`}</div></div>
   ${s.gaps && s.gaps.length ? `<div class="j-grid"><div class="j-lab g">Gaps to close</div><div class="j-row">${notes(s.gaps, "g")}</div></div>` : ""}
  </section>`;
}
function vJourney() {
  const all = S.kpis || [], gaps = JOURNEY.reduce((n, s) => n + s.gaps.length, 0), mine = all.filter(k => k.owner === S.me).length;
  const show = S.jStage === "all" ? STAGES : STAGES.filter(s => s.k === S.jStage);
  return `<div class="head"><div><h1>Customer journey</h1><p>Enrolling in a CEIBS Africa module, from first search to alumni, as the team mapped it on the Mural. ${isAdmin() ? "Every KPI is linked to the stage it delivers." : "Your KPIs are highlighted in blue, so you can see where your work fits."}</p></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${S.jStage !== "all" ? `<button class="btn" data-jst="all">Show every stage</button>` : ""}${isAdmin() ? `<button class="btn" data-view="kpiboard">Team KPIs</button>` : `<button class="btn" data-view="kpis">My KPIs</button>`}</div></div>
   <div class="j-strip">${JOURNEY.map(s => { const K = jKpis(s.k), ppl = [...new Set(K.map(k => k.owner))]; return `<button class="j-st" style="--c:${s.c}" data-jst="${s.k}" aria-pressed="${S.jStage === s.k}"><span class="n">${JOURNEY.indexOf(s) + 1} of 5</span><b>${s.n}</b><span class="n">${plural(K.length, "KPI")} · ${plural(ppl.length, "person", "people")}</span><span class="row"><span class="stack">${ppl.slice(0, 4).map(k => av(k, "sm")).join("")}</span>${s.gaps.length ? `<span class="gap">${s.gaps.length} gap${s.gaps.length > 1 ? "s" : ""}</span>` : ""}</span></button>`; }).join("")}</div>
   <div class="j-arrow">Entice → Enter → Engage → Exit → Extend · <b>${plural(all.length, "KPI")}</b>${isAdmin() ? ` across the team` : mine ? ` of yours` : ""} · <b>${gaps} gaps</b> from the first graduation cycle (the orange notes)</div>
   ${show.map(jStage).join("")}`;
}

/* ---------- Special projects ---------- */
function pCard(p) {
  const can = isAdmin() || p.owner === S.me || p.sponsor === S.me || (p.members || []).includes(S.me), notes = S.pnotes.filter(n => n.project_id === p.id), st = { active: ["Active", "green"], paused: ["Paused", "amber"], done: ["Done", "blue"] }[p.status] || ["Active", "green"];
  return `<article class="pj"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><div><h2>${esc(p.title)}</h2>
     <div class="meta"><span class="who">${av(p.owner, "sm")}${esc(P(p.owner).short)}</span><span>reports to</span><span class="who">${av(p.sponsor, "sm")}${esc(P(p.sponsor).short)}</span>${p.due ? `<span>Due ${fmtY(p.due)}</span>` : ""}${p.kind === "mini" ? `<span class="chip" style="background:#EDE9FE;color:#5B21B6">Mini project</span>` : ""}${(p.members || []).length ? `<span class="stack">${p.members.map(k => av(k, "sm")).join("")}</span><span>with ${esc(p.members.map(k => P(k).short).join(", "))}</span>` : ""}<span>Only the project team, ${esc(P(p.sponsor).short)} and HR can see this</span></div></div>
     <span class="pill ${st[1]}"><i></i>${st[0]}</span></div>
    ${p.summary ? `<p style="margin:0 0 6px">${esc(p.summary)}</p>` : ""}
    <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--mute)"><span>Progress</span><b style="color:var(--ink)">${p.progress || 0}%</b></div><div class="bar"><i style="width:${p.progress || 0}%"></i></div>
    ${p.next_step ? `<div class="nx"><b>Next step:</b> ${esc(p.next_step)}</div>` : ""}
    ${can ? `<details style="margin-top:6px"><summary class="more" style="font-size:13px;cursor:pointer">Update this project</summary><div class="pj-f" style="margin-top:10px">
       <div><label for="pp-${p.id}">Progress (%)</label><input class="input" id="pp-${p.id}" type="number" min="0" max="100" value="${p.progress || 0}"></div>
       <div><label for="ps-${p.id}">Status</label><select class="select" id="ps-${p.id}">${[["active", "Active"], ["paused", "Paused"], ["done", "Done"]].map(([v, l]) => `<option value="${v}" ${v === p.status ? "selected" : ""}>${l}</option>`).join("")}</select></div>
       <div class="full"><label for="pn-${p.id}">Next step</label><input class="input" id="pn-${p.id}" value="${esc(p.next_step || "")}"></div>
       <div><label for="pd-${p.id}">Due date</label><input class="input" id="pd-${p.id}" type="date" value="${esc(p.due || "")}"></div>
       <div style="display:flex;align-items:flex-end"><button class="btn red" data-psave="${p.id}">Save</button></div></div></details>` : ""}
    <div class="notes"><b style="font-size:13.5px">Updates</b>
     ${can ? `<div style="display:flex;gap:8px;margin:8px 0"><label class="sr" for="pu-${p.id}">Add an update</label><input class="input" id="pu-${p.id}" placeholder="What happened? e.g. Demo of HubSpot booked for Tuesday"><button class="btn" data-pnote="${p.id}">Add</button></div>` : ""}
     ${notes.length ? notes.slice(0, 8).map(n => `<div class="note">${av(n.by, "sm")}<div>${esc(n.note)}<small>${esc(P(n.by).short)} · ${new Date(n.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</small></div></div>`).join("") : `<p class="j-empty">No updates yet.</p>`}</div>
    <div class="notes"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13.5px">Files</b>${can ? `<button class="more" style="font-size:13px" data-fnewp="${p.id}">+ Add a file</button>` : ""}</div>${typeof fForProject === "function" ? (fForProject(p.id) || `<p class="j-empty">No files yet.</p>`) : ""}</div></article>`;
}
function vProjects() {
  const L = myProjects();
  return `<div class="head"><div><h1>Projects</h1><p>Special projects that report straight to Prof, and Mini Projects that bring people from different teams together, especially in quieter months. Progress counts towards each member's project KPIs. Only the project team, the sponsor and HR can see each one.</p></div>${isAdmin() || S.people.some(x => x.manager === S.me) ? `<button class="btn red" data-pnew="1">New project</button>` : ""}</div>
   ${S.pNew ? `<section class="pj"><h2 style="margin-bottom:10px">New project</h2><div class="pj-f">
     <div><label for="pf-k">Type</label><select class="select" id="pf-k"><option value="mini">Mini project (people from any team)</option><option value="special">Special project (reports to Prof)</option></select></div><div></div>
     <div class="full"><label for="pf-t">Project</label><input class="input" id="pf-t" placeholder="e.g. Alumni database clean-up"></div>
     <div><label for="pf-o">Led by</label><select class="select" id="pf-o">${S.people.filter(x => x.dept).map(x => `<option value="${x.key}">${esc(x.short)} · ${esc(x.title)}</option>`).join("")}</select></div>
     <div><label for="pf-s">Reports to</label><select class="select" id="pf-s">${S.people.filter(x => x.dept).map(x => `<option value="${x.key}" ${x.key === "gordon" ? "selected" : ""}>${esc(x.short)}</option>`).join("")}</select></div>
     <div class="full"><span style="display:block;font-size:12.5px;font-weight:650;margin-bottom:4px">Team members (any department)</span><div style="display:flex;flex-wrap:wrap;gap:6px">${S.people.filter(x => x.dept).map(x => `<label class="chip" style="cursor:pointer;display:inline-flex;gap:6px;align-items:center"><input type="checkbox" class="pf-m" value="${x.key}">${esc(x.short)}</label>`).join("")}</div></div>
     <div class="full"><label for="pf-sum">What it is</label><input class="input" id="pf-sum"></div>
     <div class="full"><label for="pf-n">First next step</label><input class="input" id="pf-n"></div>
     <div><label for="pf-d">Due date (optional)</label><input class="input" id="pf-d" type="date"></div>
     <div class="full err" id="pf-err"></div>
     <div class="full" style="display:flex;gap:8px"><button class="btn red" data-padd="1">Create project</button><button class="btn" data-pnew="0">Cancel</button></div></div></section>` : ""}
   ${L.length ? L.map(pCard).join("") : `<section class="card"><p class="empty">No special projects yet.</p></section>`}`;
}

/* ---------- events ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-jst],[data-jkpi],[data-pnew],[data-padd],[data-psave],[data-pnote]"); if (!t) return;
  const d = t.dataset;
  if (d.jst !== undefined) { S.jStage = d.jst; render(); if (d.jst !== "all") { const el = document.getElementById("j-" + d.jst); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); } return; }
  if (d.jkpi !== undefined) { S.kpiFor = d.jkpi === S.me ? null : d.jkpi; go("kpis"); return; }
  if (d.pnew !== undefined) { S.pNew = d.pnew === "1"; render(); return; }
  if (d.padd) {
    const g = id => $("#" + id).value.trim(), row = { title: g("pf-t"), owner: g("pf-o"), sponsor: g("pf-s"), summary: g("pf-sum") || null, next_step: g("pf-n") || null, due: g("pf-d") || null, kind: g("pf-k") || "special", members: [...document.querySelectorAll(".pf-m:checked")].map(x => x.value).filter(k => k !== g("pf-o")) };
    if (!row.title) return $("#pf-err").textContent = "Give the project a name.";
    const { data, error } = await sb.from("hub_projects").insert(row).select().single();
    if (error) return toast(error.message); S.projects.push(data); S.pNew = false; render(); toast("Project created"); return;
  }
  if (d.psave) {
    const id = d.psave, p = S.projects.find(x => x.id === id), patch = { progress: Math.max(0, Math.min(100, Number($("#pp-" + id).value) || 0)), status: $("#ps-" + id).value, next_step: $("#pn-" + id).value.trim() || null, due: $("#pd-" + id).value || null, updated_at: new Date().toISOString() };
    const { data, error } = await sb.from("hub_projects").update(patch).eq("id", id).select().single();
    if (error) return toast(error.message); Object.assign(p, data); render(); toast("Project updated"); return;
  }
  if (d.pnote) {
    const id = d.pnote, v = $("#pu-" + id).value.trim(); if (!v) return;
    const { data, error } = await sb.from("hub_project_notes").insert({ project_id: id, note: v }).select().single();
    if (error) return toast(error.message); S.pnotes.unshift(data); render(); toast("Update added"); return;
  }
});

/* ---------- Department workbook: what each team does at each stage (from the Mural's "Behind the scenes" rows) ---------- */
FAM.Projects = "#0F766E"; FAM_LABEL.Projects = "Projects & preparation";
const WORKBOOK = [
  { k: "marketing", n: "Marketing & admissions", who: ["samuel", "dela"], duties: {
    entice: ["Run online ads on Google and social media", "Plan info sessions and webinars, with Google Forms for sign-up", "Film and share alumni videos and testimonials", "Find and attend education fairs", "Keep the CRM of corporate clients, partners and prospects current", "Track which channels bring the most prospects"],
    enter: ["Keep the programme page current: tuition, class size, dates", "Follow up every enquiry and call back about fees", "Guide applicants until their documents are complete"],
    engage: ["Take photos and capture impact stories at each module", "Share class composition and welcome details"],
    exit: ["Photos, media capture and interviews at graduation", "Design the graduation booklet and materials"],
    extend: ["Graduate profiles in the newsletter", "Marketing material for the China immersion", "Gather alumni stories for the next intake"] } },
  { k: "programmes", n: "Programmes (Academic Services)", who: ["daniel", "anna"], duties: {
    enter: ["Review applications and check documents are complete", "Issue admission letters and documents for visas", "Send faculty and partner letters"],
    engage: ["Orientation plan: structure, timetable, policies", "Timetable, student ID cards and groups", "Course materials on Canvas (LMS) before the first class", "Detailed email with the module overview", "Reminders to participants at set intervals", "Classroom, name tags and printed packs ready"],
    exit: ["Capture the components of the transcript properly", "Reminders about graduation during the modules", "Evaluate every course and share the report", "Graduation committee meets 4 months ahead"],
    extend: ["Final list of graduates for the alumni platform", "Nomination guidelines for graduates"] } },
  { k: "events", n: "Experience, events & facilities", who: ["celestine", "ernest", "kofi"], duties: {
    enter: ["Campus tours and visitor access", "Security and facilities ready for visitors"],
    engage: ["Welcome pack, catering and supplies for each session", "Classroom and event set-up on time", "Pick-ups and transport for faculty and guests", "Water, power, ACs and washrooms checked"],
    exit: ["Graduation venue, seating plan and ushers", "Set-up starts on time", "Buses, snacks and the day's schedule", "Orderly departure"],
    extend: ["Airport pick-ups and hotels for the immersion", "Company visits logistics"] } },
  { k: "finance", n: "Finance & admin", who: ["nicholas"], duties: {
    enter: ["Explain fees and payment plans", "Confirm proof of payment and receipts", "Update the fee sheet for Programmes"],
    engage: ["Remainder of fees collected", "Share payment information with Programmes so reminders go out"],
    exit: ["Outstanding fees cleared before graduation"],
    extend: ["Immersion deposits and payments recorded"] } },
  { k: "nigeria", n: "Nigeria office (Lagos & Abuja)", who: ["chigozirim", "damilola"], duties: {
    entice: ["WELA recruitment and partner events", "AMP Hybrid and ODP lead follow-up", "Media, social media and PR, with the Ghana digital team", "Weekly CRM lead logging, clean-up and reports", "Business Skills promotion"],
    enter: ["WELA and AMP/ODP admissions", "Payment plans for participants", "Customised programme proposals and client meetings"],
    engage: ["Marketing Playbook: faculty scheduling, venue and registration", "Business Skills agreement and scheduling", "Travel, venues, catering and photography", "Raise and track expense requests and payments to TSPs"],
    exit: ["Participant follow-up at the end of each programme"],
    extend: ["Alumni events, referrals and newsletter", "BusinessDay FBP partner liaison and deliverables"] } },
  { k: "bds", n: "Business Development Services", who: ["sylvia"], duties: {
    entice: ["Find corporate clients and understand what they need", "Write and submit proposals on deadline", "Price custom programmes with Finance"],
    enter: ["Agree the contract and scope with the client", "Hand the client over to Programmes with a full brief"],
    engage: ["Check in with the client during the programme"],
    exit: ["Collect the client's feedback and results"],
    extend: ["Win repeat or follow-on business from the client"] } },
  { k: "exec", n: "Executive Office & China–Africa Center", who: ["gordon", "rebecca", "cassie"], duties: {
    entice: ["China–Africa Center leads shared with Marketing"],
    exit: ["Invitations to the diplomatic corps sent early (include the Nigerian ambassador)", "Oath administered with the alumni presidents"],
    extend: ["China immersion: contract, flights and Chinese company visits", "Shanghai and partner requests answered"] } }
];
const myTeam = () => WORKBOOK.find(w => w.who.includes(S.me));
S.jMode = null; S.jTeam = null;
function wbTeam(w) {
  const K = (S.kpis || []).filter(k => w.who.includes(k.owner)), people = w.who.filter(k => S.people.some(p => p.key === k));
  return `<section class="j-stage" style="--c:#0E2240;--soft:#F1F5FB"><div class="j-hd"><div><h2>${esc(w.n)}</h2><p>What this team does at each stage of the journey, and the KPIs that measure it.</p></div><div class="j-who">${people.map(k => av(k, "sm")).join("")}<span class="muted" style="font-size:12.5px;margin-left:4px">${plural(K.length, "KPI")}</span></div></div>
   ${STAGES.filter(st => (w.duties[st.k] || []).length || K.some(k => (k.stage || "office") === st.k)).map(st => {
     const D = w.duties[st.k] || [], SK = K.filter(k => (k.stage || "office") === st.k);
     return `<div class="j-grid"><div class="j-lab" style="background:${st.soft};color:${st.c}">${esc(st.n)}</div><div style="padding:12px 14px">
       ${D.length ? `<div class="j-row" style="padding:0 0 10px">${D.map(x => `<span class="j-n b">${esc(x)}</span>`).join("")}</div>` : ""}
       <div class="j-row" style="padding:0">${SK.length ? SK.map(jKpi).join("") : `<span class="j-n g">No KPI measures this stage for ${esc(w.n)} yet</span>`}</div></div></div>`;
   }).join("")}</section>`;
}
const _vJourneyStage = vJourney;
vJourney = function () {
  const mine = myTeam(), mode = isAdmin() ? (S.jMode || "team") : "team";
  if (S.jTeam === undefined || S.jTeam === null && !S.jAll) S.jTeam = isAdmin() && S.me === "gordon" ? null : (mine ? mine.k : null);
  const team = !isAdmin() ? mine : S.jTeam ? WORKBOOK.find(w => w.k === S.jTeam) : null;
  const tabs = !isAdmin() ? "" : `<div class="toolbar" style="margin-bottom:14px"><div class="seg" role="group" aria-label="View"><button data-jmode="team" aria-pressed="${mode === "team"}">By department</button><button data-jmode="stage" aria-pressed="${mode === "stage"}">By stage</button></div>
    ${mode === "team" ? `<div class="seg" role="group" aria-label="Department" style="margin-left:8px;flex-wrap:wrap">${isAdmin() ? `<button data-jteam="" aria-pressed="${!team}">All departments (HR view)</button>` : ""}${WORKBOOK.map(w => `<button data-jteam="${w.k}" aria-pressed="${team && team.k === w.k}">${esc(w.n)}${mine && mine.k === w.k ? " (yours)" : ""}</button>`).join("")}</div>` : ""}</div>`;
  if (mode === "stage") { const h = _vJourneyStage(), i = h.indexOf('<div class="j-strip">'); return h.slice(0, i) + tabs + h.slice(i); }
  return `<div class="head"><div><h1>Customer journey</h1><p>${isAdmin() ? "Every department's workbook" : "Your department's workbook"}, taken from the Mural the team built: what you do at each stage, from Entice to Extend, and the KPIs that measure it. Orange means a stage your team works on that no KPI measures yet.</p></div>${isAdmin() ? `<button class="btn" data-view="kpiboard">Team KPIs</button>` : `<button class="btn" data-view="kpis">My KPIs</button>`}</div>
   ${tabs}${team ? wbTeam(team) : isAdmin() ? WORKBOOK.map(wbTeam).join("") : `<section class="card"><p class="empty">Your department's workbook isn't set up yet. Ask Anna to add you.</p></section>`}`;
};
document.addEventListener("click", e => { const b = e.target.closest("[data-jmode],[data-jteam]"); if (!b) return; if (b.dataset.jmode !== undefined) S.jMode = b.dataset.jmode; if (b.dataset.jteam !== undefined) { S.jTeam = b.dataset.jteam || null; S.jAll = !b.dataset.jteam; } render(); });

/* ---------- each person sees only their own area ---------- */
const teamKeys = () => { const g = myTeam(), set = new Set([S.me, ...(g ? g.who : [])]); S.people.forEach(p => { if (p.manager === S.me || p.manager2 === S.me) set.add(p.key); }); return [...set]; };
const inProgrammes = () => isAdmin() || canPlan() || (myTeam() || {}).k === "programmes";
/* people who don't need Team Progress (Kofi, Selassie) */
const NO_TEAM_VIEW = ["kofi", "ernest"];
const _NAVJ2 = NAV;
NAV = function () {
  let L = _NAVJ2();
  if (!isAdmin()) {
    const progOnly = ["overview", "programmes", "workflows", "templates", "brief"];
    L = L.filter(([k]) => k !== "people" && (inProgrammes() || !progOnly.includes(k)));
    L = L.map(x => x[0] === "team" ? ["team", "My team"] : x);
    if (NO_TEAM_VIEW.includes(S.me)) L = L.filter(x => x[0] !== "team");
  }
  return L;
};
const _vTeamJ = vTeam;
vTeam = function () {
  if (isAdmin()) return _vTeamJ();
  const save = S.people, keep = teamKeys(); S.people = S.people.filter(p => keep.includes(p.key));
  try { return _vTeamJ().replace("Where everyone is, without a phone call.", "Your department and the people you work with. Work with other departments shows up in Handoffs."); } finally { S.people = save; }
};
/* two line managers (Anna: Daniel for programmes, Prof for research) */
const reportsLine = p => p.manager_note ? esc(p.manager_note) : p.manager ? "reports to " + esc(P(p.manager).short) + (p.manager2 ? " and " + esc(P(p.manager2).short) : "") : "";

/* ---------- Team KPIs: your department, plus any team you add when they're involved in your work ---------- */
S.tlinks = [];
const _loadAllT = loadAll; loadAll = async function () { await _loadAllT(); try { const { data } = await sb.from("hub_team_links").select("*"); S.tlinks = data || []; } catch (_) { } };
const myLinked = () => S.tlinks.filter(l => l.viewer === S.me).map(l => l.dept);
const _NAVJ3 = NAV;
NAV = function () { const L = _NAVJ3(); if (!L.some(x => x[0] === "kpiboard") && P(S.me).dept) { const i = L.findIndex(x => x[0] === "reports"); L.splice(i + 1, 0, ["kpiboard", "Team KPIs"]); } return L; };
const _vKpiBoardJ = vKpiBoard;
vKpiBoard = function () {
  if (isAdmin()) return _vKpiBoardJ();
  const me = P(S.me), linked = myLinked(), depts = [...new Set(S.people.map(p => p.dept).filter(Boolean))];
  const vis = S.people.filter(p => p.dept && (p.dept === me.dept || linked.includes(p.dept) || p.manager === S.me));
  const groups = [me.dept, ...linked].filter((d, i, a) => d && a.indexOf(d) === i);
  const other = depts.filter(d => !groups.includes(d));
  return `<div class="head"><div><h1>Team KPIs</h1><p>Your department's KPIs. When another team is involved in your work, add them here to see their KPIs too. You can only update your own.</p></div></div>
   <section class="card" style="margin-bottom:16px;display:flex;gap:10px;flex-wrap:wrap;align-items:center"><b style="font-size:13.5px">Teams you see:</b>
    <span class="chip" style="background:var(--blue-soft);color:var(--blue)">${esc(me.dept)} (yours)</span>
    ${linked.map(d => `<span class="chip">${esc(d)} <button class="more" data-tlrm="${esc(d)}" aria-label="Remove ${esc(d)}" style="font-size:12px;margin-left:4px">✕</button></span>`).join("")}
    ${other.length ? `<label class="sr" for="tl-add">Add a team</label><select class="select sm" id="tl-add" style="width:auto"><option value="">+ Add a team you work with…</option>${other.map(d => `<option>${esc(d)}</option>`).join("")}</select>` : ""}</section>
   ${groups.map(d => { const ppl = vis.filter(p => p.dept === d), L = S.kpis.filter(k => ppl.some(p => p.key === k.owner)); return `<section class="k-dept"><h2>${esc(d)} <span class="muted" style="font-weight:500;font-size:13px">${plural(ppl.length, "person", "people")} · ${plural(L.length, "KPI")}</span></h2><div class="card" style="padding:4px 0">${ppl.map(personRow).join("")}</div></section>`; }).join("")}`;
};
document.addEventListener("change", async e => {
  if (e.target.id !== "tl-add" || !e.target.value) return;
  const { data, error } = await sb.from("hub_team_links").insert({ viewer: S.me, dept: e.target.value }).select().single();
  if (error) return toast(error.message); S.tlinks.push(data); await kLoad(); render(); toast(data.dept + " added");
});
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-tlrm]"); if (!b) return; const d = b.dataset.tlrm;
  const { error } = await sb.from("hub_team_links").delete().eq("viewer", S.me).eq("dept", d); if (error) return toast(error.message);
  S.tlinks = S.tlinks.filter(l => !(l.viewer === S.me && l.dept === d)); await kLoad(); render(); toast(d + " removed");
});

/* ---------- who's online now, last seen, and each person's local time ---------- */
let ONLINE = new Set(), PRES = null, ME0 = null;
const jcss2 = document.createElement("style");
jcss2.textContent = `.av{position:relative}.av.on::after{content:"";position:absolute;right:-1px;bottom:-1px;width:9px;height:9px;border-radius:50%;background:#16A34A;border:2px solid #fff}
.on-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line-2);font-size:13.5px}.on-row:first-child{border-top:0}.on-row .st{margin-left:auto;font-size:12.5px;color:var(--mute);text-align:right}
.on-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:#CBD5E1}.on-dot.g{background:#16A34A}`;
document.head.appendChild(jcss2);
const _avJ = av; av = function (key, size = "") { const h = _avJ(key, size); return ONLINE.has(key) ? h.replace('class="av', 'class="av on') : h; };
const localTime = tz => { try { return new Date().toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }); } catch (_) { return ""; } };
const myTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (_) { return "Africa/Accra"; } };
const agoSeen = t => { if (!t) return "Not signed in yet"; const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 5 ? "Active just now" : m < 60 ? `Last seen ${m} min ago` : m < 1440 ? `Last seen ${Math.round(m / 60)} h ago` : `Last seen ${new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`; };
function presenceStart() {
  if (PRES || !S.me) return; ME0 = S.me;
  const beat = () => { if (document.visibilityState === "visible") sb.rpc("hub_seen").then(() => { }, () => { }); };
  beat(); setInterval(beat, 180000);
  PRES = sb.channel("flow-online", { config: { presence: { key: ME0 } } });
  PRES.on("presence", { event: "sync" }, () => { ONLINE = new Set(Object.keys(PRES.presenceState())); const a = document.activeElement; if (["team", "board", "people", "kpiboard"].includes(S.view) && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !S.drawer) soon(); })
    .subscribe(async st => { if (st === "SUBSCRIBED") { try { await PRES.track({ at: Date.now() }); } catch (_) { } } });
}
const _loadAllP = loadAll; loadAll = async function () { await _loadAllP(); try { presenceStart(); } catch (_) { } };
function onlinePanel(keys) {
  const ppl = S.people.filter(p => keys.includes(p.key) && p.dept).sort((a, b) => (ONLINE.has(b.key) - ONLINE.has(a.key)) || a.short.localeCompare(b.short));
  const mine = myTz();
  return `<section class="card" style="margin-bottom:16px"><div class="ch" style="display:flex;justify-content:space-between;align-items:center"><span>Who's online</span><span class="muted" style="font-size:12.5px;font-weight:500">${ONLINE.size ? plural([...ONLINE].filter(k => keys.includes(k)).length, "person", "people") + " in Flow now" : ""}</span></div>
   ${ppl.map(p => { const on = ONLINE.has(p.key), tz = p.tz || "Africa/Accra", other = tz !== mine; return `<div class="on-row">${av(p.key, "sm")}<span><b>${esc(p.short)}</b> <span class="muted">${esc(p.title || "")}</span></span><span class="st"><span class="on-dot ${on ? "g" : ""}"></span>${on ? "Online now" : esc(agoSeen(p.last_seen))}${other ? `<br>${esc(tz.split("/")[1] || tz)} · ${localTime(tz)}` : ""}</span></div>`; }).join("")}</section>`;
}
const _vTeamP = vTeam;
vTeam = function () {
  const html = _vTeamP(), keys = isAdmin() ? S.people.map(p => p.key) : teamKeys();
  const i = html.indexOf("</div></div>"); const panel = onlinePanel(keys);
  return i > 0 ? html.slice(0, i + 12) + panel + html.slice(i + 12) : panel + html;
};

/* ---------- responsibilities with back-ups (Prof's table for the Nigeria office) ---------- */
S.areas = [];
const _loadAllA = loadAll; loadAll = async function () { await _loadAllA(); try { const { data } = await sb.from("hub_areas").select("*").order("sort"); S.areas = data || []; } catch (_) { } };
function areasTable(office) {
  const L = S.areas.filter(a => a.office === office); if (!L.length) return "";
  const nm = k => k ? `<span class="who">${av(k, "sm")}${esc(P(k).short)}</span>` : `<span class="pill amber"><i></i>To be appointed</span>`;
  return `<section class="j-stage" style="--c:#0E2240;--soft:#F1F5FB"><div class="j-hd"><div><h2>Who covers what · ${esc(office)}</h2><p>Each area has one person responsible and a back-up who steps in during leave or handover, as Prof set out.</p></div></div>
   <div style="overflow:auto"><table class="tbl" style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr style="text-align:left;background:#F7F8FB"><th style="padding:10px 14px">Area</th><th style="padding:10px 14px">Responsible</th><th style="padding:10px 14px">Key tasks</th><th style="padding:10px 14px">Back-up</th></tr></thead>
   <tbody>${L.map(a => `<tr style="border-top:1px solid var(--line-2)${a.owner === S.me || a.backup === S.me ? ";background:#F8FBFF" : ""}"><td style="padding:10px 14px"><b>${esc(a.area)}</b></td><td style="padding:10px 14px">${nm(a.owner)}</td><td style="padding:10px 14px">${esc(a.tasks || "")}</td><td style="padding:10px 14px">${nm(a.backup)}</td></tr>`).join("")}</tbody></table></div></section>`;
}
const _wbTeamA = wbTeam;
wbTeam = function (w) { const h = _wbTeamA(w); return w.k === "nigeria" ? h + areasTable("Nigeria") : h; };
if (typeof OWNERS !== "undefined") OWNERS.push(
  { t: "WELA Lagos & Abuja", k: "chigozirim", w: ["wela lagos", "wela abuja", "abuja", "lagos cohort"] },
  { t: "AMP Hybrid, ODP and Nigeria CRM", k: "damilola", w: [" amp ", "amp hybrid", " odp ", "nigeria crm", "businessday", "playbook"] },
  { t: "Nigeria expenses and TSP payments", k: "chigozirim", w: ["nigeria expense", "tsp payment", "nigeria payment"] });
