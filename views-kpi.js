/* CEIBS Africa Flow · KPI tracker, handoffs and KPI generator */
"use strict";

const DEPTS = ["Executive Office", "Academic Services", "Executive Education", "Marketing", "Finance & Admin", "Experience & Events"];
const KSTAT = [["not_started", "Not started", "grey"], ["on_track", "On track", "green"], ["at_risk", "At risk", "amber"], ["off_track", "Off track", "red"], ["achieved", "Achieved", "blue"]];
const kStat = k => KSTAT.find(s => s[0] === k) || KSTAT[0];
const PERIODS = [["month", "Monthly"], ["quarter", "Quarterly"], ["half", "Half-year"], ["year", "Annual"], ["event", "Event or project"]];
const KAREAS = ["Productivity", "Customer service", "Excellence", "Financial efficiency", "Value chain connection", "Proactiveness", "Timeliness"];
const HOKIND = { action: "Action", approval: "Approval", information: "Information" };
const orgPeople = () => S.people.filter(p => p.dept);
const manages = k => isAdmin() || P(k).manager === S.me;
const reportsOf = k => S.people.filter(p => p.manager === k);
const kpisOf = k => S.kpis.filter(x => x.owner === k).sort((a, b) => (a.project || "").localeCompare(b.project || "") || a.sort - b.sort || a.title.localeCompare(b.title));
const hoOpen = () => S.handoffs.filter(h => h.status === "open");
const hoForMe = () => hoOpen().filter(h => h.on_whom === S.me);
const ago = ts => { const d = Math.max(0, Math.round((Date.now() - new Date(ts)) / DAY)); return d === 0 ? "today" : d === 1 ? "1 day" : d + " days"; };
const num = v => v === null || v === undefined || v === "" ? "" : Number(v).toLocaleString("en-GB", { maximumFractionDigits: 2 });
const withUnit = (v, u) => v === null || v === undefined || v === "" ? "—" : u === "%" ? num(v) + "%" : u === "GHS" || u === "USD" ? u + " " + num(v) : num(v) + (u ? " " + u : "");
function kPct(k) {
  if (k.target === null || k.target === undefined || k.current === null || k.current === undefined) return null;
  const t = Number(k.target), c = Number(k.current);
  if (k.direction === "down") return c <= t ? 100 : t === 0 ? 0 : Math.max(0, Math.round(t / c * 100));
  return t === 0 ? 100 : Math.min(100, Math.max(0, Math.round(c / t * 100)));
}
const kTone = k => ({ on_track: "", achieved: "", at_risk: "amber", off_track: "red", not_started: "blue" }[k.status] || "blue");
function kSummary(L) { const c = { total: L.length }; for (const [k] of KSTAT) c[k] = L.filter(x => x.status === k).length; const p = L.map(kPct).filter(x => x !== null); c.avg = p.length ? Math.round(p.reduce((a, b) => a + b, 0) / p.length) : null; return c; }
const statPill = k => { const [, l, c] = kStat(k.status); return `<span class="pill ${c}"><i></i>${l}</span>`; };
const kIcon = d => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

Object.assign(ICON, {
  kpis: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  handoffs: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
  kpiboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  kpigen: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>'
});
Object.assign(S, { kpis: [], handoffs: [], kpiFor: null, kpiProj: "all", hoTab: "forme", kSheet: null, kHist: {}, gen: { text: "", rows: [], project: "", due: "" } });

const kcss = document.createElement("style");
kcss.textContent = `
.k-tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:18px}
@media(max-width:760px){.k-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
.k-tile{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;box-shadow:var(--shadow)}
.k-tile b{display:block;font-size:24px;font-weight:800;letter-spacing:-.02em}.k-tile span{font-size:12.5px;color:var(--mute)}
.k-list{display:grid;gap:12px}
.k-card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;box-shadow:var(--shadow);display:grid;gap:10px}
.k-top{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}
.k-top h3{font-size:15.5px;font-weight:700}.k-meas{color:var(--mute);font-size:13px;margin-top:3px}
.k-nums{display:flex;gap:18px;flex-wrap:wrap;font-size:13px;color:var(--ink-2)}.k-nums b{color:var(--ink);font-weight:700}
.k-bar{display:flex;align-items:center;gap:10px}.k-bar .prog{max-width:none;flex:1}
.k-upd{display:flex;gap:8px;flex-wrap:wrap;align-items:center;border-top:1px solid var(--line-2);padding-top:10px}
.k-upd .input{width:auto;min-width:0}.k-upd .num-in{width:120px}.k-upd .note-in{flex:1;min-width:180px}
.k-acts{display:flex;gap:6px;flex-shrink:0}
.k-ib{border:1px solid var(--line);background:#fff;border-radius:9px;padding:6px 8px;cursor:pointer;color:var(--ink-2);display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:12.5px}
.k-ib:hover{border-color:var(--ink-2)}
.k-group{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin:18px 0 8px}
.k-hist{font-size:12.5px;color:var(--mute);display:grid;gap:4px;border-top:1px dashed var(--line);padding-top:8px}
.k-dept{margin-bottom:22px}.k-dept h2{font-size:15px;margin-bottom:10px;display:flex;align-items:center;gap:8px}
.k-row{display:grid;grid-template-columns:minmax(0,2.2fr) minmax(0,2fr) 90px 120px;gap:14px;align-items:center;padding:12px 14px;border-top:1px solid var(--line-2);cursor:pointer;background:none;border-left:0;border-right:0;border-bottom:0;width:100%;text-align:left;font:inherit;color:inherit}
.k-row:first-of-type{border-top:0}.k-row:hover{background:var(--bg)}
@media(max-width:760px){.k-row{grid-template-columns:1fr 1fr}}
.k-rag{display:flex;gap:4px;flex-wrap:wrap}.k-rag span{font-size:12px;border-radius:999px;padding:2px 8px;font-weight:600}
.k-rag .g{background:var(--green-soft);color:var(--green)}.k-rag .a{background:var(--amber-soft);color:var(--amber)}.k-rag .r{background:var(--red-soft);color:var(--red)}.k-rag .n{background:var(--line-2);color:var(--mute)}.k-rag .b{background:var(--blue-soft);color:var(--blue)}
.ho{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:flex-start;padding:14px 4px;border-top:1px solid var(--line-2)}
.ho:first-child{border-top:0}.ho h4{font-size:14.5px;font-weight:650;margin:0}
.ho .meta{display:flex;gap:10px;flex-wrap:wrap;font-size:12.5px;color:var(--mute);margin-top:4px;align-items:center}
.ho-path{display:flex;align-items:center;gap:4px}.ho-path svg{color:var(--mute)}
.ho-acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.ho-reply{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap}.ho-reply .input{flex:1;min-width:180px}
.ho-old{font-size:12.5px;margin-top:6px;color:var(--ink-2);background:var(--bg);border-radius:8px;padding:6px 10px}
.k-chain{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12.5px}
.gen-t{width:100%;min-height:200px;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace}
.gen-tab td,.gen-tab th{font-size:13px;vertical-align:top}.gen-tab select,.gen-tab input{font-size:13px}
.gen-bad{color:var(--red);font-weight:600}
`;
document.head.appendChild(kcss);

/* ---------- data ---------- */
async function kLoad() {
  const [k, h] = await Promise.all([sb.from("hub_kpis").select("*").order("sort"), sb.from("hub_handoffs").select("*").order("created_at", { ascending: false }).limit(1000)]);
  S.kpis = k.data || []; S.handoffs = h.data || [];
}
const _loadAll = loadAll;
loadAll = async function () { await _loadAll(); await kLoad(); };
const _subscribe = subscribe;
subscribe = function () {
  _subscribe();
  sb.channel("hub-kpi")
    .on("postgres_changes", { event: "*", schema: "public", table: "hub_kpis" }, p => { upsert(S.kpis, p); soon(); })
    .on("postgres_changes", { event: "*", schema: "public", table: "hub_handoffs" }, p => { upsert(S.handoffs, p); soon(); })
    .subscribe();
};
async function kSave(table, arr, id, patch, msg) {
  const x = arr.find(r => r.id === id), before = x ? { ...x } : null;
  if (x) { Object.assign(x, patch); render(); }
  const { data, error } = await sb.from(table).update(patch).eq("id", id).select().single();
  if (error) { if (x) Object.assign(x, before); render(); toast(error.message); return null; }
  if (x) Object.assign(x, data); if (msg) toast(msg); render(); return data;
}

/* ---------- My KPIs ---------- */
function kpiCard(k) {
  const own = k.owner === S.me, mg = manages(k.owner), pct = kPct(k), hist = S.kHist[k.id];
  const target = k.target !== null && k.target !== undefined ? withUnit(k.target, k.unit) : (k.target_text || "—");
  const links = S.handoffs.filter(h => h.kpi_id === k.id && h.status === "open");
  return `<article class="k-card"><div class="k-top"><div style="min-width:0">${k.kind === "project" ? `<span class="chip" style="margin-bottom:6px;display:inline-block;background:#EDE9FE;color:#5B21B6">Project (non-role)</span> ` : ""}${k.stage && typeof stageOf === "function" && stageOf(k.stage) ? `<span class="chip" style="margin-bottom:6px;display:inline-block;background:${stageOf(k.stage).soft};color:${stageOf(k.stage).c}">${esc(stageOf(k.stage).n)}</span> ` : ""}${k.area ? `<span class="chip" style="margin-bottom:6px;display:inline-block">${esc(k.area)}</span>` : ""}${k.source === "draft" ? ` <span class="chip" style="margin-bottom:6px;display:inline-block;background:#FFF4D6;color:#8A5A00">Draft · for Prof's review</span>${manages(k.owner) && k.owner !== S.me ? ` <button class="chip" style="margin-bottom:6px;cursor:pointer;border:1px solid #16A34A;background:#fff;color:#15803D" data-kagree="${k.id}">Agree this KPI</button>` : ""}` : k.source === "agreed" ? ` <span class="chip" style="margin-bottom:6px;display:inline-block;background:#DCFCE7;color:#166534">Agreed${k.agreed_by ? " with " + esc(P(k.agreed_by).short) : ""}${k.agreed_at ? " · " + new Date(k.agreed_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""}</span>` : ""}<h3>${esc(k.title)}</h3>${k.measure ? `<div class="k-meas">${esc(k.measure)}</div>` : ""}</div>
   <div class="k-acts">${statPill(k)}${mg ? `<button class="k-ib" data-kedit="${k.id}" aria-label="Edit KPI">${kIcon('<path d="M4 20h4L19 9l-4-4L4 16z"/>')}</button>` : ""}</div></div>
   <div class="k-nums"><span>Target <b>${esc(target)}</b>${k.direction === "down" && k.target !== null ? " or less" : ""}</span><span>Now <b>${withUnit(k.current, k.unit)}</b></span><span>${esc(k.period_label || (PERIODS.find(p => p[0] === k.period) || [, ""])[1])}</span>${k.due ? `<span>By ${fmtY(k.due)}</span>` : ""}${!own ? `<span>${who(k.owner, "xs")}</span>` : ""}</div>
   ${pct !== null ? `<div class="k-bar"><span class="prog ${kTone(k)}"><i style="width:${pct}%"></i></span><span class="pct">${pct}%</span></div>` : ""}
   ${k.note ? `<div class="muted" style="font-size:13px">“${esc(k.note)}”</div>` : ""}
   ${links.length ? `<div class="k-chain">${ic("warn").replace("<svg", '<svg width="15" height="15"')}Waiting on ${links.map(h => `<b>${esc(P(h.on_whom).short)}</b> for “${esc(h.title)}”`).join(", ")}</div>` : ""}
   ${own || mg ? `<div class="k-upd"><label class="sr" for="kc-${k.id}">Current value</label><input class="input sm num-in" id="kc-${k.id}" type="number" step="any" placeholder="Now${k.unit ? " (" + esc(k.unit) + ")" : ""}" value="${k.current ?? ""}">
     <label class="sr" for="ks-${k.id}">Status</label><select class="select sm" id="ks-${k.id}" style="width:auto">${KSTAT.map(([v, l]) => `<option value="${v}" ${v === k.status ? "selected" : ""}>${l}</option>`).join("")}</select>
     <label class="sr" for="kn-${k.id}">Note</label><input class="input sm note-in" id="kn-${k.id}" placeholder="What changed? e.g. 18 of 25 confirmed" value="${esc(k.note || "")}">
     <button class="btn sm red" data-kupd="${k.id}">Save</button><button class="k-ib" data-khist="${k.id}">${hist ? "Hide history" : "History"}</button>
     ${own ? `<button class="k-ib" data-honew="kpi:${k.id}">Waiting on someone?</button>` : ""}</div>` : ""}
   ${hist ? `<div class="k-hist">${hist.length ? hist.map(u => `<div>${new Date(u.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${esc(P(u.by).short)} · ${u.value !== null ? withUnit(u.value, k.unit) + " · " : ""}${esc(kStat(u.status)[1])}${u.note ? " · “" + esc(u.note) + "”" : ""}</div>`).join("") : "No updates yet."}</div>` : ""}
  </article>`;
}
function kTiles(L) {
  const c = kSummary(L);
  return `<div class="k-tiles"><div class="k-tile"><b>${c.total}</b><span>KPIs</span></div><div class="k-tile"><b style="color:var(--green)">${c.on_track + c.achieved}</b><span>On track or achieved</span></div><div class="k-tile"><b style="color:var(--amber)">${c.at_risk}</b><span>At risk</span></div><div class="k-tile"><b style="color:var(--red)">${c.off_track}</b><span>Off track</span></div><div class="k-tile"><b>${c.avg === null ? "—" : c.avg + "%"}</b><span>Average progress</span></div></div>`;
}
function vKpis() {
  const k = S.kpiFor && S.people.some(p => p.key === S.kpiFor) && (S.kpiFor === S.me || manages(S.kpiFor) || S.kpis.some(x => x.owner === S.kpiFor)) ? S.kpiFor : S.me, p = P(k), mine = k === S.me;
  let L = kpisOf(k); const projects = [...new Set(L.map(x => x.project || "Day-to-day"))];
  if (S.kpiProj !== "all") L = L.filter(x => (x.project || "Day-to-day") === S.kpiProj);
  const groups = {}; for (const x of L) (groups[x.project || "Day-to-day"] || (groups[x.project || "Day-to-day"] = [])).push(x);
  const team = mine ? reportsOf(S.me) : [];
  const waitMe = hoOpen().filter(h => h.waiting === k), onMe = hoOpen().filter(h => h.on_whom === k);
  return `<div class="head"><div>${!mine ? `<button class="more" data-kfor="" style="font-size:13px">← Back to my KPIs</button>` : ""}<h1>${mine ? "My KPIs" : esc(p.short) + "'s KPIs"}</h1><p>${esc(p.title)}${p.dept ? " · " + esc(p.dept) : ""}${p.manager ? " · " + (typeof reportsLine === "function" ? reportsLine(p) : "reports to " + esc(P(p.manager).short)) : ""}</p></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap">${manages(k) ? `<button class="btn red" data-knew="${k}">Add a KPI</button>` : ""}<button class="btn" data-view="handoffs">Handoffs${onMe.length ? ` · ${onMe.length} for ${mine ? "you" : esc(p.short)}` : ""}</button></div></div>
  ${kTiles(L)}
  ${waitMe.length || onMe.length ? `<section class="card" style="margin-bottom:16px"><h2 class="ch" style="margin-bottom:6px">Handoffs</h2>${onMe.slice(0, 4).map(h => hoItem(h)).join("")}${waitMe.slice(0, 4).map(h => hoItem(h)).join("")}</section>` : ""}
  ${projects.length > 1 ? `<div class="toolbar"><div class="seg" role="group" aria-label="Project">${["all", ...projects].map(x => `<button data-kproj="${esc(x)}" aria-pressed="${S.kpiProj === x}">${x === "all" ? "All" : esc(x)}</button>`).join("")}</div></div>` : ""}
  ${L.length ? Object.entries(groups).map(([g, A]) => `<div class="k-group">${esc(g)}</div><div class="k-list">${A.map(kpiCard).join("")}</div>`).join("") : `<section class="card"><p class="empty">${mine ? "No KPIs set for you yet. Prof or your line manager will add them here." : `No KPIs set for ${esc(p.short)} yet.`}${manages(k) ? ` Use “Add a KPI”, or draft them with the KPI generator.` : ""}</p></section>`}
  ${team.length ? `<div class="k-group">Your team</div><section class="card" style="padding:4px 0">${team.map(personRow).join("")}</section>` : ""}`;
}

/* ---------- KPI Board (organogram) ---------- */
function personRow(p) {
  const L = kpisOf(p.key), c = kSummary(L), waitOn = hoOpen().filter(h => h.on_whom === p.key).length, waits = hoOpen().filter(h => h.waiting === p.key).length;
  const rag = L.length ? [["g", c.on_track + c.achieved, "on track"], ["a", c.at_risk, "at risk"], ["r", c.off_track, "off track"], ["n", c.not_started, "not started"]].filter(r => r[1]).map(r => `<span class="${r[0]}">${r[1]} ${r[2]}</span>`).join("") : `<span class="n">No KPIs yet</span>`;
  return `<button class="k-row" data-kfor="${p.key}"><span class="who" style="gap:10px">${av(p.key)}<span style="min-width:0"><b style="display:block">${esc(p.name)}</b><span class="muted" style="font-size:12.5px">${esc(p.title)}</span></span></span>
   <span class="k-rag">${rag}</span>
   <span>${c.avg === null ? '<span class="muted">—</span>' : `<span class="pct">${c.avg}%</span>`}</span>
   <span class="muted" style="font-size:12.5px">${waitOn ? `<b style="color:var(--amber)">${waitOn}</b> waiting on them` : ""}${waitOn && waits ? "<br>" : ""}${waits ? `waiting on ${waits}` : ""}${!waitOn && !waits ? "No handoffs" : ""}</span></button>`;
}
function vKpiBoard() {
  const vis = orgPeople().filter(p => isAdmin() || p.manager === S.me);
  const all = S.kpis.filter(k => vis.some(p => p.key === k.owner));
  const proj = [...new Set(all.map(k => k.project).filter(Boolean))];
  const depts = [...DEPTS, ...new Set(vis.map(p => p.dept).filter(d => !DEPTS.includes(d)))].filter(d => vis.some(p => p.dept === d));
  return `<div class="head"><div><h1>KPI Board</h1><p>${isAdmin() ? "Every department, following the organogram." : "The people who report to you."} Tap someone to see and update their KPIs.</p></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap">${isAdmin() ? `<button class="btn" data-view="kpigen" title="Draft KPIs for a new event or project with AI">Draft KPIs with AI</button>` : ""}<button class="btn red" data-knew="">Add a KPI</button></div></div>
  ${kTiles(all)}
  ${proj.length ? `<p class="muted" style="margin:-6px 0 14px;font-size:13px">Projects with KPIs: ${proj.map(esc).join(" · ")}</p>` : ""}
  ${depts.map(d => { const ppl = vis.filter(p => p.dept === d), L = all.filter(k => ppl.some(p => p.key === k.owner)), c = kSummary(L); return `<section class="k-dept"><h2>${esc(d)} <span class="muted" style="font-weight:500;font-size:13px">${plural(ppl.length, "person", "people")} · ${plural(L.length, "KPI")}${c.avg !== null ? ` · ${c.avg}% average` : ""}</span></h2><div class="card" style="padding:4px 0">${ppl.map(personRow).join("")}</div></section>`; }).join("")}`;
}

/* ---------- Handoffs ---------- */
function hoItem(h) {
  const forMe = h.on_whom === S.me, mineW = h.waiting === S.me, late = h.status === "open" && h.due && h.due < TODAY, t = h.task_id ? S.tasks.find(x => x.id === h.task_id) : null, k = h.kpi_id ? S.kpis.find(x => x.id === h.kpi_id) : null;
  const arrow = kIcon('<path d="M5 12h14M13 6l6 6-6 6"/>');
  const mail = P(h.on_whom).email ? `mailto:${P(h.on_whom).email}?subject=${encodeURIComponent("Quick reminder: " + h.title)}&body=${encodeURIComponent(`Hi ${P(h.on_whom).short},\n\nJust following up on "${h.title}"${h.due ? ", needed by " + fmtL(h.due) : ""}. It is on CEIBS Africa Flow under Handoffs.\n\nThank you,\n${P(S.me).short}`)}` : "";
  return `<div class="ho"><span class="ho-path">${av(h.waiting, "sm")}${arrow}${av(h.on_whom, "sm")}</span>
   <div style="min-width:0"><h4>${esc(h.title)}</h4>
    <div class="meta"><span><b style="color:var(--ink-2)">${esc(P(h.waiting).short)}</b> is waiting on <b style="color:var(--ink-2)">${esc(P(h.on_whom).short)}</b></span><span class="chip">${HOKIND[h.kind]}</span>${h.due ? `<span style="${late ? "color:var(--red);font-weight:600" : ""}">${late ? "Was needed " : "Needed by "}${fmtW(h.due)}</span>` : ""}${h.status === "open" ? `<span>Open ${ago(h.created_at)}</span>` : `<span>${h.status === "done" ? "Done" : "Couldn't be done"} ${h.resolved_at ? fmt(h.resolved_at.slice(0, 10)) : ""}</span>`}
     ${t ? `<button class="more" style="font-size:12.5px" data-session="${t.session_id}">Task: ${esc(t.title)}</button>` : ""}${k ? `<button class="more" style="font-size:12.5px" data-kfor="${k.owner}">KPI: ${esc(k.title)}</button>` : ""}</div>
    ${h.detail ? `<div class="ho-old">${esc(h.detail)}</div>` : ""}${h.reply ? `<div class="ho-old"><b>${esc(P(h.resolved_by || h.on_whom).short)}:</b> ${esc(h.reply)}</div>` : ""}
    ${h.status === "open" && (forMe || isAdmin()) && S.open["hr:" + h.id] ? `<div class="ho-reply"><label class="sr" for="hr-${h.id}">Reply</label><input class="input sm" id="hr-${h.id}" placeholder="Short reply, e.g. Catering confirmed for 40"><button class="btn sm red" data-hodone="${h.id}">Mark done</button><button class="btn sm" data-hodecline="${h.id}">Can't do it</button></div>` : ""}
   </div>
   <div class="ho-acts">${h.status === "open" ? `${(forMe || isAdmin()) && !S.open["hr:" + h.id] ? `<button class="btn sm red" data-horeply="${h.id}">Respond</button>` : ""}${(mineW || isAdmin()) && mail ? `<a class="k-ib" href="${mail}" title="Opens a reminder in your own email">Remind</a>` : ""}${mineW || isAdmin() ? `<button class="k-ib" data-hocancel="${h.id}">Cancel</button>` : ""}` : (mineW || forMe || isAdmin()) ? `<button class="k-ib" data-horeopen="${h.id}">Reopen</button>` : ""}</div></div>`;
}
function vHandoffs() {
  const O = hoOpen(), forMe = O.filter(h => h.on_whom === S.me), mine = O.filter(h => h.waiting === S.me), others = O.filter(h => h.on_whom !== S.me && h.waiting !== S.me), done = S.handoffs.filter(h => h.status !== "open").slice(0, 60);
  const tabs = [["forme", "Waiting for you", forMe], ["mine", "You're waiting on", mine], ...(others.length || isAdmin() ? [["team", isAdmin() ? "Everyone else" : "Your team", others]] : []), ["done", "Closed", done]];
  if (!tabs.some(t => t[0] === S.hoTab)) S.hoTab = "forme";
  const L = tabs.find(t => t[0] === S.hoTab)[2].slice().sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  const empty = { forme: "Nobody is waiting on you. 🎉", mine: "You're not waiting on anyone.", team: "No open handoffs.", done: "Nothing closed yet." }[S.hoTab];
  return `<div class="head"><div><h1>Handoffs</h1><p>Who is waiting on whom. When your work depends on someone else, log it here so they, and Prof, can see it.</p></div><button class="btn red" data-honew="">I'm waiting on someone</button></div>
  <div class="toolbar"><div class="seg" role="group" aria-label="Handoffs">${tabs.map(([k, l, A]) => `<button data-hotab="${k}" aria-pressed="${S.hoTab === k}">${l} · ${A.length}</button>`).join("")}</div></div>
  <section class="card">${L.length ? L.map(hoItem).join("") : `<p class="empty">${empty}</p>`}</section>`;
}

/* ---------- forms ---------- */
function peopleOpts(sel, filter = () => true) { return orgPeople().filter(filter).map(p => `<option value="${p.key}" ${p.key === sel ? "selected" : ""}>${esc(p.short)} · ${esc(p.title)}</option>`).join(""); }
function kForm(k) {
  const isNew = !k.id, v = f => esc(k[f] ?? "");
  const canOwn = p => manages(p.key);
  return drawerWrap(isNew ? "New KPI" : esc(P(k.owner).short), isNew ? "Add a KPI" : "Edit KPI", `<form class="form2" id="kform">
   <div class="field full"><label for="kf-owner">Whose KPI</label><select class="select" id="kf-owner">${peopleOpts(k.owner || S.kpiFor || "", canOwn)}</select></div>
   <div class="field full"><label for="kf-title">KPI</label><input class="input" id="kf-title" value="${v("title")}" placeholder="e.g. Participants confirmed for WELA Cohort 4"></div>
   <div class="field full"><label for="kf-measure">How it is measured</label><input class="input" id="kf-measure" value="${v("measure")}" placeholder="e.g. Signed registration forms divided by places"></div>
   <div class="field"><label for="kf-target">Target (number)</label><input class="input" id="kf-target" type="number" step="any" value="${v("target")}"></div>
   <div class="field"><label for="kf-unit">Unit</label><input class="input" id="kf-unit" list="kf-units" value="${v("unit")}" placeholder="%, GHS, days, participants"><datalist id="kf-units"><option>%</option><option>GHS</option><option>USD</option><option>days</option><option>participants</option><option>reports</option></datalist></div>
   <div class="field"><label for="kf-dir">Better when</label><select class="select" id="kf-dir"><option value="up" ${k.direction !== "down" ? "selected" : ""}>Higher</option><option value="down" ${k.direction === "down" ? "selected" : ""}>Lower (e.g. days late)</option></select></div>
   <div class="field"><label for="kf-tt">Or target in words</label><input class="input" id="kf-tt" value="${v("target_text")}" placeholder="e.g. Signed off by Prof"></div>
   <div class="field"><label for="kf-period">Period</label><select class="select" id="kf-period">${PERIODS.map(([p, l]) => `<option value="${p}" ${p === (k.period || "quarter") ? "selected" : ""}>${l}</option>`).join("")}</select></div>
   <div class="field"><label for="kf-pl">Period name</label><input class="input" id="kf-pl" value="${v("period_label")}" placeholder="e.g. Q1 2027"></div>
   <div class="field"><label for="kf-proj">Project or event (optional)</label><input class="input" id="kf-proj" value="${v("project")}" placeholder="e.g. Graduation 2027" list="kf-projs"><datalist id="kf-projs">${[...new Set(S.kpis.map(x => x.project).filter(Boolean))].map(x => `<option>${esc(x)}</option>`).join("")}</datalist></div>
   <div class="field"><label for="kf-due">Due</label><input class="input" id="kf-due" type="date" value="${v("due")}"></div>
   <div class="field"><label for="kf-kind">Type of KPI</label><select class="select" id="kf-kind"><option value="role" ${k.kind !== "project" ? "selected" : ""}>Role KPI (their own job)</option><option value="project" ${k.kind === "project" ? "selected" : ""}>Project KPI (non-role work, e.g. in a quieter period)</option></select></div>
   <div class="field full"><label for="kf-stage">Customer journey stage</label><select class="select" id="kf-stage">${(typeof STAGES !== "undefined" ? STAGES : []).map(st => `<option value="${st.k}" ${st.k === (k.stage || "office") ? "selected" : ""}>${esc(st.n)}</option>`).join("")}</select></div>
   <div class="err full" id="kf-err"></div>
   <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn red" type="button" data-ksave="${k.id || ""}">${isNew ? "Add KPI" : "Save changes"}</button><button class="btn" type="button" data-close="1">Cancel</button>${!isNew ? `<button class="btn" type="button" style="margin-left:auto;border-color:var(--red);color:var(--red)" data-kdel="${k.id}">Delete</button>` : ""}</div></form>`, "");
}
/* who looks after what, so a handoff goes to the right person */
const OWNERS = [
  { t: "Catering and supplies", k: "celestine", w: ["catering", "lunch", "food", "snack", "supplies", "feeding", "inventory", "venue", "event"] },
  { t: "Fees and payments", k: "nicholas", w: ["fee", "fees", "payment", "invoice", "receipt", "petty cash", "bpm", "refund", "pay "] },
  { t: "Transport and pick-ups", k: "kofi", w: ["pick", "pickup", "pick-up", "driver", "airport", "transport", "car", "drop"] },
  { t: "Facilities, water and power", k: "ernest", w: ["water", "electric", "power", "generator", "ac ", "aircon", "washroom", "clean", "set-up", "setup", "room"] },
  { t: "Faculty letters and Canvas", k: "daniel", w: ["faculty", "canvas", "lms", "evaluation", "grades", "transcript", "timetable"] },
  { t: "Classroom, printing and materials", k: "anna", w: ["print", "name tag", "materials", "pack", "classroom", "case"] },
  { t: "Design, flyers and social posts", k: "dela", w: ["flyer", "brochure", "design", "post", "linkedin", "social", "photo", "video", "crm"] },
  { t: "Marketing and enrolment", k: "samuel", w: ["marketing", "enrol", "lead", "info session", "partner", "campaign"] },
  { t: "Prof's diary and meetings", k: "rebecca", w: ["prof's diary", "meeting with prof", "schedule prof", "appointment", "minutes"] },
  { t: "China and Shanghai requests", k: "cassie", w: ["china", "shanghai", "immersion", "visa", "chinese"] },
  { t: "Corporate proposals", k: "sylvia", w: ["proposal", "corporate client", "custom programme", "tender"] }
];
const ownerFor = txt => { const x = " " + String(txt || "").toLowerCase() + " "; return OWNERS.find(o => o.k !== S.me && o.w.some(w => x.includes(w))); };
document.addEventListener("click", e => { const b = e.target.closest("[data-hopick]"); if (!b) return; const sel = $("#ho-on"); if (sel) sel.value = b.dataset.hopick; document.querySelectorAll("[data-hopick]").forEach(x => x.style.background = x === b ? "var(--blue-soft)" : "#fff"); const h = $("#ho-hint"); if (h) h.textContent = ""; });
document.addEventListener("input", e => { if (e.target.id !== "ho-title") return; const o = ownerFor(e.target.value), sel = $("#ho-on"), h = $("#ho-hint"); if (!o || !sel || !h || !S.people.some(p => p.key === o.k)) { if (h) h.textContent = ""; return; } if (!sel.value) { sel.value = o.k; document.querySelectorAll("[data-hopick]").forEach(x => x.style.background = x.dataset.hopick === o.k ? "var(--blue-soft)" : "#fff"); } h.innerHTML = `Sounds like <b>${esc(o.t.toLowerCase())}</b>, which <b>${esc(P(o.k).short)}</b> looks after.`; });
function hoForm(o) {
  const myTasksOpen = myTasks().filter(isOpen).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 60);
  const forWhom = isAdmin() ? peopleOpts(o.waiting || S.me) : "";
  return drawerWrap("Handoff", "I'm waiting on someone", `<form class="form2" id="hoform">
   ${isAdmin() ? `<div class="field full"><label for="ho-w">Who is waiting</label><select class="select" id="ho-w">${forWhom}</select></div>` : ""}
   <div class="field full"><span class="label" style="display:block;font-size:12.5px;font-weight:650;margin-bottom:6px">Who looks after it? Tap one</span><div style="display:flex;flex-wrap:wrap;gap:6px">${OWNERS.filter(x => x.k !== S.me && S.people.some(p => p.key === x.k)).map(x => `<button type="button" class="chip" style="cursor:pointer;border:1px solid var(--line);background:${o.on_whom === x.k ? "var(--blue-soft)" : "#fff"}" data-hopick="${x.k}">${esc(x.t)} · <b>${esc(P(x.k).short)}</b></button>`).join("")}</div></div>
   <div class="field full"><label for="ho-title">What do you need?</label><input class="input" id="ho-title" value="${esc(o.title || "")}" placeholder="e.g. Confirm WELA lunch for 40 on 12 March"><div class="muted" id="ho-hint" style="font-size:12.5px;margin-top:4px"></div></div>
   <div class="field"><label for="ho-on">From whom</label><select class="select" id="ho-on"><option value="">Choose…</option>${peopleOpts(o.on_whom || "", p => p.key !== S.me)}</select></div>
   <div class="field"><label for="ho-kind">Type</label><select class="select" id="ho-kind">${Object.entries(HOKIND).map(([k, l]) => `<option value="${k}" ${k === (o.kind || "action") ? "selected" : ""}>${l}</option>`).join("")}</select></div>
   <div class="field"><label for="ho-due">Needed by</label><input class="input" id="ho-due" type="date" value="${esc(o.due || "")}"></div>
   <div class="field"><label for="ho-task">Linked task (optional)</label><select class="select" id="ho-task"><option value="">None</option>${myTasksOpen.map(t => `<option value="${esc(t.id)}" ${t.id === o.task_id ? "selected" : ""}>${esc(t.title.slice(0, 60))} · ${fmt(t.due)}</option>`).join("")}</select></div>
   <div class="field full"><label for="ho-detail">Details (optional)</label><textarea class="textarea" id="ho-detail" rows="3" placeholder="Anything they need to know">${esc(o.detail || "")}</textarea></div>
   <input type="hidden" id="ho-kpi" value="${esc(o.kpi_id || "")}">
   <div class="err full" id="ho-err"></div>
   <div class="full" style="display:flex;gap:8px"><button class="btn red" type="button" data-hosave="1">Log it</button><button class="btn" type="button" data-close="1">Cancel</button></div>
   <p class="muted full" style="font-size:12.5px">They will see it under Handoffs and on their Home. Use “Remind” to send them a note from your own email.</p></form>`, "");
}
const sheet = html => { $("#sheet").innerHTML = html; const f = $("#sheet input:not([type=hidden]),#sheet select"); if (f) f.focus(); };
function openHo(o = {}) { sheet(hoForm(o)); }

/* ---------- KPI generator ---------- */
const GEN_TEMPLATE = `You are helping CEIBS Africa set KPIs.

Event or project: [describe it, e.g. 2027 graduation on 20 November, about 120 graduates and 300 guests]
Date or period: [e.g. by 20 November 2027]

Departments and people:
- Executive Office: Prof. Gordon (Executive Director), Rebecca (Executive Assistant)
- Academic Services: Daniel (Academic Services Manager), Anna (Research Associate & Programme Coordinator)
- Executive Education: Dr Sylvia (Executive Education Consultant)
- Marketing: Samuel (Marketing & Corporate Relations Manager), Dela (Marketing & Digital Media Executive)
- Finance & Admin: Nicholas (Accountant), Kofi (Logistics Officer, Driver)
- Experience & Events: Celestine (Experience & Events Manager), Selassie (Ernest Dzigbede, Logistics Officer)

Draft 2 to 4 measurable KPIs for each person who has a real part in this. Then list the handoffs between people (who must deliver what to whom, and by when).

Reply ONLY with two Markdown tables, no other text:

Table 1 columns: Department | Owner | KPI | Measure | Target | Unit | Due
- Owner = the first name above. Target = a number only. Unit = %, GHS, days, participants, etc. Due = YYYY-MM-DD.

Table 2 columns: Waiting | On | Needs | Due
- Waiting = person who needs it, On = person who must deliver it, Needs = what, Due = YYYY-MM-DD.`;
function matchPerson(s) {
  const q = String(s || "").toLowerCase().replace(/^(prof\.?|dr\.?)\s+/, "").trim(); if (!q) return "";
  const P2 = orgPeople();
  return (P2.find(p => p.key === q) || P2.find(p => p.short.toLowerCase().replace(/^(prof\.?|dr\.?)\s+/, "") === q) || P2.find(p => p.name.toLowerCase().split(/\s+/).includes(q.split(/\s+/)[0])) || {}).key || "";
}
function parseTables(txt) {
  const tables = [], lines = txt.split(/\r?\n/); let cur = null;
  for (const raw of lines) {
    const l = raw.trim();
    if (/^\|.*\|$/.test(l)) {
      const cells = l.slice(1, -1).split("|").map(c => c.trim().replace(/\*\*/g, ""));
      if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue;
      if (!cur) { cur = { head: cells.map(c => c.toLowerCase()), rows: [] }; tables.push(cur); } else cur.rows.push(cells);
    } else if (l.includes("\t") && l.split("\t").length >= 4) {
      const cells = l.split("\t").map(c => c.trim());
      if (!cur) { cur = { head: cells.map(c => c.toLowerCase()), rows: [] }; tables.push(cur); } else cur.rows.push(cells);
    } else cur = null;
  }
  const col = (t, ...n) => t.head.findIndex(h => n.some(x => h.startsWith(x)));
  const kpis = [], hos = [];
  for (const t of tables) {
    const iK = col(t, "kpi"), iW = col(t, "waiting");
    if (iK >= 0) {
      const iO = col(t, "owner", "person"), iD = col(t, "department", "dept"), iM = col(t, "measure", "how"), iT = col(t, "target"), iU = col(t, "unit"), iDue = col(t, "due", "by");
      for (const r of t.rows) {
        const tg = r[iT] || "", n = Number(String(tg).replace(/[^\d.\-]/g, "")), unit = (iU >= 0 ? r[iU] : "") || (/%/.test(tg) ? "%" : /ghs|₵/i.test(tg) ? "GHS" : "");
        const due = iDue >= 0 && /^\d{4}-\d{2}-\d{2}$/.test(r[iDue] || "") ? r[iDue] : "";
        kpis.push({ on: true, owner: matchPerson(r[iO]), ownerRaw: r[iO] || "", dept: iD >= 0 ? r[iD] : "", title: r[iK] || "", measure: iM >= 0 ? r[iM] : "", target: tg !== "" && !isNaN(n) && /\d/.test(tg) ? n : null, target_text: /\d/.test(tg) ? "" : tg, unit, due });
      }
    } else if (iW >= 0) {
      const iOn = col(t, "on", "from", "deliver"), iN = col(t, "needs", "what", "item"), iDue = col(t, "due", "by");
      for (const r of t.rows) hos.push({ on: true, waiting: matchPerson(r[iW]), waitingRaw: r[iW] || "", on_whom: matchPerson(r[iOn]), onRaw: r[iOn] || "", title: r[iN] || "", due: iDue >= 0 && /^\d{4}-\d{2}-\d{2}$/.test(r[iDue] || "") ? r[iDue] : "" });
    }
  }
  return { kpis, hos };
}
function vKpiGen() {
  if (!isAdmin()) return vKpis();
  const G = S.gen, R = G.parsed || { kpis: [], hos: [] };
  const bad = R.kpis.filter(r => r.on && (!r.owner || !r.title)).length + R.hos.filter(r => r.on && (!r.waiting || !r.on_whom || r.waiting === r.on_whom || !r.title)).length;
  const nK = R.kpis.filter(r => r.on).length, nH = R.hos.filter(r => r.on).length;
  return `<div class="head"><div><h1>KPI generator</h1><p>Pick departments and the AI drafts KPIs for each person across Prof’s performance areas, plus the handoffs between people. Nothing is saved until you review it.</p></div></div>
  ${genAiHTML()}
  <details class="card" style="margin-bottom:16px" ${G.text ? "open" : ""}><summary style="cursor:pointer;font-weight:700">Or draft it in the Prompting Space and paste the answer here</summary>
  <section style="margin-top:12px"><h2 class="ch">Draft with AI in the Prompting Space</h2>
   <p class="muted" style="margin:6px 0 12px">Copy this prompt into the <b>Prompting Space</b> on the Prof–Anna workflow (or any AI chat), fill in the [brackets], and ask the AI. Edit the answer together until you're happy.</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-gencopy="1">${ic("copy").replace("<svg", '<svg width="16" height="16"')} Copy the prompt</button><a class="btn" href="https://anna-workflow.vercel.app/#prompting" target="_blank" rel="noopener">Open Prompting Space ${ic("arrow").replace("<svg", '<svg width="16" height="16"')}</a></div></section>
  <section style="margin-top:12px"><h2 class="ch">Paste the AI's answer</h2>
   <div class="form2" style="margin-top:10px"><div class="field"><label for="gen-proj">Project or event name</label><input class="input" id="gen-proj" value="${esc(G.project)}" placeholder="e.g. Graduation 2027"></div><div class="field"><label for="gen-due">Default due date</label><input class="input" id="gen-due" type="date" value="${esc(G.due)}"></div>
   <div class="field full"><label for="gen-t">AI answer (the two tables)</label><textarea class="textarea gen-t" id="gen-t" placeholder="| Department | Owner | KPI | Measure | Target | Unit | Due |">${esc(G.text)}</textarea></div></div>
   <button class="btn red" data-genparse="1">Read the tables</button></section></details>
  ${G.parsed ? `<section class="card"><h2 class="ch">Review and add</h2><p class="muted" style="margin:6px 0 12px">Untick anything you don't want. Fix any owner the Hub couldn't match. ${bad ? `<span class="gen-bad">${plural(bad, "row needs", "rows need")} an owner or title.</span>` : ""}</p>
   ${R.kpis.length ? `<div class="tw"><table class="gen-tab"><thead><tr><th></th><th>Owner</th><th>Area</th><th>KPI</th><th>Measure</th><th>Target</th><th>Due</th></tr></thead><tbody>${R.kpis.map((r, i) => `<tr><td><input type="checkbox" data-genon="k${i}" ${r.on ? "checked" : ""} aria-label="Include"></td><td><select class="select sm" data-genown="k${i}"><option value="">${r.ownerRaw ? "“" + esc(r.ownerRaw) + "”?" : "Choose…"}</option>${peopleOpts(r.owner)}</select></td><td><select class="select sm" data-genarea="k${i}" aria-label="Area"><option value="">—</option>${KAREAS.map(a => `<option ${a === r.area ? "selected" : ""}>${a}</option>`).join("")}</select></td><td><b style="font-weight:600">${esc(r.title)}</b></td><td class="muted">${esc(r.measure)}</td><td>${r.target !== null ? withUnit(r.target, r.unit) : esc(r.target_text || "—")}</td><td>${r.due ? fmt(r.due) : G.due ? `<span class="muted">${fmt(G.due)}</span>` : "—"}</td></tr>`).join("")}</tbody></table></div>` : '<p class="empty">No KPI table found. Check the AI answered with the Department | Owner | KPI … table.</p>'}
   ${R.hos.length ? `<div class="k-group">Handoffs</div><div class="tw"><table class="gen-tab"><thead><tr><th></th><th>Waiting</th><th>On</th><th>Needs</th><th>Due</th></tr></thead><tbody>${R.hos.map((r, i) => `<tr><td><input type="checkbox" data-genon="h${i}" ${r.on ? "checked" : ""} aria-label="Include"></td><td><select class="select sm" data-genw="h${i}"><option value="">${r.waitingRaw ? "“" + esc(r.waitingRaw) + "”?" : "Choose…"}</option>${peopleOpts(r.waiting)}</select></td><td><select class="select sm" data-genonw="h${i}"><option value="">${r.onRaw ? "“" + esc(r.onRaw) + "”?" : "Choose…"}</option>${peopleOpts(r.on_whom)}</select></td><td>${esc(r.title)}</td><td>${r.due ? fmt(r.due) : "—"}</td></tr>`).join("")}</tbody></table></div>` : ""}
   <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn red" data-genadd="1" ${bad || !(nK + nH) ? "disabled" : ""}>Add ${plural(nK, "KPI")}${nH ? ` and ${plural(nH, "handoff")}` : ""}</button><button class="btn" data-genclear="1">Start again</button></div></section>` : ""}`;
}

/* ---------- Home: handoffs strip ---------- */
const _vOverview = vOverview;
vOverview = function () {
  const html = _vOverview(), f = hoForMe(), k = kpisOf(S.me), risk = k.filter(x => ["at_risk", "off_track"].includes(x.status));
  if (!f.length && !risk.length && !k.length) return html;
  const strip = `<section class="card" style="margin:0 0 16px;display:flex;gap:18px;flex-wrap:wrap;align-items:center">
   ${f.length ? `<div style="flex:1;min-width:220px"><b>${plural(f.length, "person is", "people are")} waiting on you</b><div class="muted" style="font-size:13px">${f.slice(0, 2).map(h => `${esc(P(h.waiting).short)}: ${esc(h.title)}`).join(" · ")}</div></div><button class="btn red sm" data-view="handoffs">See handoffs</button>` : ""}
   ${k.length ? `<div style="flex:1;min-width:220px"><b>Your KPIs</b><div class="muted" style="font-size:13px">${plural(k.length, "KPI")}${risk.length ? ` · <span style="color:var(--amber);font-weight:600">${risk.length} need attention</span>` : " · all on course"}</div></div><button class="btn sm" data-view="kpis">Update KPIs</button>` : ""}</section>`;
  const i = html.indexOf("</div></div>"); return i > 0 ? html.slice(0, i + 12) + strip + html.slice(i + 12) : strip + html;
};

/* ---------- events ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-kfor],[data-kproj],[data-knew],[data-kedit],[data-ksave],[data-kdel],[data-kupd],[data-khist],[data-hotab],[data-honew],[data-horeply],[data-hodone],[data-hodecline],[data-hocancel],[data-horeopen],[data-hosave],[data-gencopy],[data-genparse],[data-genadd],[data-genclear]");
  if (!t) return; const d = t.dataset;
  if (d.kfor !== undefined) { e.preventDefault(); S.kpiFor = d.kfor || null; S.kpiProj = "all"; closeDrawer(); go("kpis"); return; }
  if (d.kproj) { S.kpiProj = d.kproj; render(); return; }
  if (d.knew !== undefined) { sheet(kForm({ owner: d.knew || (S.view === "kpis" ? (S.kpiFor || S.me) : "") })); return; }
  if (d.kedit) { sheet(kForm(S.kpis.find(x => x.id === d.kedit))); return; }
  if (d.ksave !== undefined) {
    const g = id => $("#" + id).value.trim(), tg = g("kf-target");
    const row = { owner: g("kf-owner"), title: g("kf-title"), measure: g("kf-measure") || null, target: tg === "" ? null : Number(tg), unit: g("kf-unit") || null, direction: g("kf-dir"), target_text: g("kf-tt") || null, period: g("kf-period"), period_label: g("kf-pl") || null, project: g("kf-proj") || null, due: g("kf-due") || null, stage: $("#kf-stage") ? $("#kf-stage").value : null, kind: $("#kf-kind") ? $("#kf-kind").value : "role" };
    if (!row.owner) return $("#kf-err").textContent = "Choose whose KPI this is.";
    if (!row.title) return $("#kf-err").textContent = "Write the KPI.";
    row.dept = P(row.owner).dept || null;
    if (d.ksave) { const r = await kSave("hub_kpis", S.kpis, d.ksave, row, "KPI saved"); if (r) closeDrawer(); return; }
    const { data, error } = await sb.from("hub_kpis").insert(row).select().single(); if (error) return $("#kf-err").textContent = error.message;
    if (!S.kpis.some(x => x.id === data.id)) S.kpis.push(data); closeDrawer(); render(); toast("KPI added"); return;
  }
  if (d.kdel) { if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.textContent = "Tap again to delete"; return; } const { error } = await sb.from("hub_kpis").delete().eq("id", d.kdel); if (error) return toast(error.message); S.kpis = S.kpis.filter(x => x.id !== d.kdel); closeDrawer(); render(); toast("KPI deleted"); return; }
  if (d.kupd) { const id = d.kupd, c = $("#kc-" + id).value; await kSave("hub_kpis", S.kpis, id, { current: c === "" ? null : Number(c), status: $("#ks-" + id).value, note: $("#kn-" + id).value.trim() || null }, "Progress saved"); if (S.kHist[id]) { delete S.kHist[id]; } return; }
  if (d.khist) { const id = d.khist; if (S.kHist[id]) { delete S.kHist[id]; render(); return; } const { data } = await sb.from("hub_kpi_updates").select("*").eq("kpi_id", id).order("at", { ascending: false }).limit(20); S.kHist[id] = data || []; render(); return; }
  if (d.hotab) { S.hoTab = d.hotab; render(); return; }
  if (d.honew !== undefined) { const v = d.honew; openHo(v.startsWith("kpi:") ? { kpi_id: v.slice(4), title: "" } : v.startsWith("task:") ? (() => { const tk = S.tasks.find(x => x.id === v.slice(5)) || {}; return { task_id: tk.id, title: tk.title ? "For: " + tk.title : "", due: tk.due && tk.due >= TODAY ? addDays(tk.due, -2) < TODAY ? tk.due : addDays(tk.due, -2) : "" }; })() : {}); return; }
  if (d.horeply) { S.open["hr:" + d.horeply] = true; render(); const n = document.getElementById("hr-" + d.horeply); if (n) n.focus(); return; }
  if (d.hodone || d.hodecline) { const id = d.hodone || d.hodecline, r = ($("#hr-" + id) || {}).value || ""; if (d.hodecline && !r.trim()) { toast("Say briefly why, so they know what to do next."); $("#hr-" + id).focus(); return; } S.open["hr:" + id] = false; await kSave("hub_handoffs", S.handoffs, id, { status: d.hodone ? "done" : "declined", reply: r.trim() || null }, d.hodone ? "Done. They can see it." : "Sent back"); return; }
  if (d.hocancel) { if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.textContent = "Tap again"; return; } const { error } = await sb.from("hub_handoffs").delete().eq("id", d.hocancel); if (error) return toast(error.message); S.handoffs = S.handoffs.filter(x => x.id !== d.hocancel); render(); toast("Handoff cancelled"); return; }
  if (d.horeopen) { await kSave("hub_handoffs", S.handoffs, d.horeopen, { status: "open" }, "Reopened"); return; }
  if (d.hosave) {
    const g = id => ($("#" + id) || {}).value?.trim() || "", row = { waiting: isAdmin() ? g("ho-w") : S.me, on_whom: g("ho-on"), title: g("ho-title"), kind: g("ho-kind") || "action", due: g("ho-due") || null, task_id: g("ho-task") || null, kpi_id: g("ho-kpi") || null, detail: g("ho-detail") || null };
    if (!row.title) return $("#ho-err").textContent = "Say what you need.";
    if (!row.on_whom) return $("#ho-err").textContent = "Choose who you're waiting on.";
    if (row.on_whom === row.waiting) return $("#ho-err").textContent = "That's the same person.";
    const { data, error } = await sb.from("hub_handoffs").insert(row).select().single(); if (error) return $("#ho-err").textContent = error.message;
    if (!S.handoffs.some(x => x.id === data.id)) S.handoffs.unshift(data);
    if (row.task_id) { const tk = S.tasks.find(x => x.id === row.task_id); if (tk && tk.status !== "waiting" && canEditTask(tk)) setTask(tk.id, { status: "waiting", note: tk.note || `Waiting on ${P(row.on_whom).short}` }); }
    closeDrawer(); S.hoTab = "mine"; render(); toast(`Logged. ${P(row.on_whom).short} can see it.`); return;
  }
  if (d.gencopy) { try { await navigator.clipboard.writeText(GEN_TEMPLATE); toast("Prompt copied. Paste it into Prompting Space."); } catch (_) { toast("Couldn't copy. Select the text and copy it."); } return; }
  if (d.genparse) { const G = S.gen; G.text = $("#gen-t").value; G.project = $("#gen-proj").value.trim(); G.due = $("#gen-due").value; G.parsed = parseTables(G.text); render(); if (!G.parsed.kpis.length && !G.parsed.hos.length) toast("No tables found in that text."); return; }
  if (d.genclear) { S.gen = { text: "", rows: [], project: "", due: "" }; render(); return; }
  if (d.genadd) {
    const G = S.gen, R = G.parsed; G.project = $("#gen-proj").value.trim() || G.project; G.due = $("#gen-due").value || G.due;
    const K = R.kpis.filter(r => r.on).map((r, i) => ({ owner: r.owner, dept: P(r.owner).dept || r.dept || null, direction: r.direction === "down" ? "down" : "up", period_label: G.project || G.period || null, title: r.title, area: r.area || null, measure: r.measure || null, target: r.target, target_text: r.target_text || null, unit: r.unit || null, period: G.project ? "event" : "quarter", project: G.project || null, due: r.due || G.due || null, source: "generated", sort: i }));
    t.disabled = true; t.textContent = "Adding…";
    if (K.length) { const { data, error } = await sb.from("hub_kpis").insert(K).select(); if (error) { t.disabled = false; return toast(error.message); } for (const x of data) if (!S.kpis.some(y => y.id === x.id)) S.kpis.push(x); }
    const H = R.hos.filter(r => r.on).map(r => ({ waiting: r.waiting, on_whom: r.on_whom, title: r.title, due: r.due || null, detail: G.project ? "From the " + G.project + " KPI plan" : null }));
    if (H.length) { const { data, error } = await sb.from("hub_handoffs").insert(H).select(); if (error) toast(error.message); else for (const x of data) if (!S.handoffs.some(y => y.id === x.id)) S.handoffs.unshift(x); }
    S.gen = { text: "", rows: [], project: "", due: "" }; toast(`Added ${plural(K.length, "KPI")}${H.length ? ` and ${plural(H.length, "handoff")}` : ""}`); go("kpiboard"); return;
  }
});
document.addEventListener("input", e => {
  const el = e.target; if (el.id === "gen-t") S.gen.text = el.value; if (el.id === "gen-proj") S.gen.project = el.value; if (el.id === "gen-due") S.gen.due = el.value;
});
document.addEventListener("change", e => {
  const el = e.target, R = S.gen.parsed; if (!R) return;
  const pick = (v, f) => { const [kind, i] = [v[0], Number(v.slice(1))]; const row = (kind === "k" ? R.kpis : R.hos)[i]; if (row) { f(row); render(); } };
  if (el.dataset.genon) pick(el.dataset.genon, r => { r.on = el.checked; });
  if (el.dataset.genown) pick(el.dataset.genown, r => { r.owner = el.value; });
  if (el.dataset.genarea) pick(el.dataset.genarea, r => { r.area = el.value; });
  if (el.dataset.genw) pick(el.dataset.genw, r => { r.waiting = el.value; });
  if (el.dataset.genonw) pick(el.dataset.genonw, r => { r.on_whom = el.value; });
});

/* ---------- AI KPI generator (Prof's performance areas) ---------- */
S.genAi = S.genAi || { depts: [], focus: "", period: "Q1 2027", per: 5, notes: "", busy: false, err: "" };
function genAiHTML() {
  const A = S.genAi, depts = [...new Set(orgPeople().map(p => p.dept))].sort((a, b) => DEPTS.indexOf(a) - DEPTS.indexOf(b));
  if (!A.depts.length && !A.touched) A.depts = depts.filter(d => d !== "Executive Office");
  const n = orgPeople().filter(p => A.depts.includes(p.dept)).length;
  return `<section class="card" style="margin-bottom:16px"><h2 class="ch">Generate KPIs with AI</h2>
   <p class="muted" style="margin:6px 0 12px">The AI uses each person's title, duties and job description, and spreads their KPIs across Prof's areas: ${KAREAS.map(esc).join(", ")}.</p>
   <div class="field"><label>Departments</label><div style="display:flex;gap:8px;flex-wrap:wrap">${depts.map(d => `<label class="chip" style="cursor:pointer;display:inline-flex;gap:6px;align-items:center;padding:6px 12px"><input type="checkbox" data-gadept="${esc(d)}" ${A.depts.includes(d) ? "checked" : ""}> ${esc(d)} <span class="muted">· ${orgPeople().filter(p => p.dept === d).length}</span></label>`).join("")}</div></div>
   <div class="form2" style="margin-top:10px">
    <div class="field"><label for="ga-focus">Focus</label><input class="input" id="ga-focus" value="${esc(A.focus)}" placeholder="Day-to-day work (or an event, e.g. Graduation 2027)"></div>
    <div class="field"><label for="ga-period">Period</label><input class="input" id="ga-period" value="${esc(A.period)}" placeholder="e.g. Q1 2027"></div>
    <div class="field"><label for="ga-per">KPIs per person</label><select class="select" id="ga-per">${[3, 4, 5, 6, 7].map(x => `<option ${x === A.per ? "selected" : ""}>${x}</option>`).join("")}</select></div>
    <div class="field full"><label for="ga-notes">Job descriptions or notes from Prof (optional)</label><textarea class="textarea" id="ga-notes" rows="4" placeholder="Paste job descriptions here, or anything Prof wants the KPIs to reflect, e.g. 'Marketing: 30 WELA applications per cohort'">${esc(A.notes)}</textarea></div></div>
   ${A.err ? `<p class="gen-bad" style="margin:8px 0">${esc(A.err)}</p>` : ""}
   <button class="btn red" data-gagen="1" ${A.busy || !n ? "disabled" : ""}>${A.busy ? "Drafting KPIs… (up to a minute)" : `Generate KPIs for ${plural(n, "person", "people")}`}</button></section>`;
}
document.addEventListener("change", e => { const el = e.target; if (el.dataset && el.dataset.gadept !== undefined) { const A = S.genAi; A.touched = true; A.depts = el.checked ? [...new Set([...A.depts, el.dataset.gadept])] : A.depts.filter(d => d !== el.dataset.gadept); render(); } if (el.id === "ga-per") S.genAi.per = +el.value; });
document.addEventListener("input", e => { const el = e.target; if (el.id === "ga-focus") S.genAi.focus = el.value; if (el.id === "ga-period") S.genAi.period = el.value; if (el.id === "ga-notes") S.genAi.notes = el.value; });
document.addEventListener("click", async e => {
  if (!e.target.closest("[data-gagen]")) return;
  const A = S.genAi; if (A.busy) return; A.busy = true; A.err = ""; render();
  try {
    const people = orgPeople().filter(p => A.depts.includes(p.dept)).map(p => ({ key: p.key, name: p.name, title: p.title, dept: p.dept, does: p.does, job_description: p.job_description || "", manager_name: p.manager ? P(p.manager).name : "" }));
    const s = await sb.auth.getSession();
    const r = await fetch("/api/kpi", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + s.data.session.access_token }, body: JSON.stringify({ people, focus: A.focus || "Day-to-day work", period: A.period, per_person: A.per, notes: A.notes }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ("Error " + r.status));
    S.gen.project = A.focus && !/day-to-day/i.test(A.focus) ? A.focus : ""; S.gen.period = A.period;
    S.gen.parsed = { kpis: j.kpis.map(k => ({ on: true, owner: k.owner, ownerRaw: "", dept: P(k.owner).dept, title: k.title, area: k.area, measure: k.measure, target: k.target, target_text: "", unit: k.unit, direction: k.direction, due: "" })),
      hos: (j.handoffs || []).map(h => ({ on: true, waiting: h.waiting, waitingRaw: "", on_whom: h.on, onRaw: "", title: h.needs, due: "" })) };
    toast(`Drafted ${plural(j.kpis.length, "KPI")}. Review them below.`);
  } catch (err) { A.err = "Couldn't generate: " + err.message; }
  A.busy = false; render();
  setTimeout(() => { const el = document.querySelector(".gen-tab"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 100);
});
