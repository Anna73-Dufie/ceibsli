/* CEIBS Africa Flow · My workspace: project health, team workload, activity and a personal to-do board */
"use strict";

Object.assign(ICON, { board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>' });
Object.assign(S, { todos: [], tdForm: null, wsFor: null });
const TCOLS = [["todo", "To do", "#94A3B8"], ["progress", "In progress", "var(--blue)"], ["review", "Review", "#E0A100"], ["done", "Done", "var(--green)"]];
const TPRI = { low: ["Low", "grey"], medium: ["Medium", "amber"], high: ["High", "red"] };

const bcss = document.createElement("style");
bcss.textContent = `.ws-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px}@media(max-width:860px){.ws-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ws-stat{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:16px;display:flex;gap:12px;align-items:center;box-shadow:var(--shadow)}
.ws-stat i{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;flex:none;font-style:normal}.ws-stat b{font-size:24px;font-weight:800;display:block;line-height:1.1}.ws-stat span{font-size:12.5px;color:var(--mute)}
.ws-grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px;margin-bottom:16px}@media(max-width:960px){.ws-grid{grid-template-columns:1fr}}
.ph-row{display:grid;grid-template-columns:minmax(0,1fr) 120px 46px 86px;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line-2)}.ph-row:first-of-type{border-top:0}
.wl-row{display:grid;grid-template-columns:minmax(0,1fr) 110px 40px;gap:10px;align-items:center;padding:7px 0}
.kb{display:grid;grid-template-columns:repeat(4,minmax(220px,1fr));gap:12px;overflow-x:auto;padding-bottom:4px}
.kb-col{background:var(--bg);border-radius:14px;padding:10px;min-height:160px}.kb-col h4{display:flex;align-items:center;gap:8px;font-size:13px;margin:2px 4px 10px}.kb-col h4 i{width:9px;height:9px;border-radius:50%}
.kb-card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.kb-card b{font-size:13.5px;font-weight:650;display:block;margin-bottom:6px}.kb-meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--mute)}
.kb-acts{display:flex;gap:4px;margin-top:8px}.kb-acts button{border:1px solid var(--line);background:#fff;border-radius:8px;padding:3px 8px;font:inherit;font-size:11.5px;cursor:pointer}
.ws-hero{background:linear-gradient(120deg,#BB141A,#7A0D12);color:#fff;border-radius:18px;padding:20px 24px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}.ws-hero h1{color:#fff;margin:0;font-size:24px}.ws-hero p{margin:4px 0 0;opacity:.85}
.ws-grid3{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:16px;margin-bottom:16px}@media(max-width:960px){.ws-grid3{grid-template-columns:1fr}}
.wa{display:flex;align-items:flex-end;gap:8px;height:150px;padding-top:10px}.wa div{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:var(--mute)}.wa i{width:100%;max-width:34px;border-radius:8px 8px 3px 3px;background:var(--blue);display:block;min-height:3px}.wa b{font-size:11.5px;color:var(--ink,#111)}
.mc{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;font-size:12px}.mc span{padding:6px 0;border-radius:8px;position:relative}.mc .h{color:var(--mute);font-weight:600;font-size:11px}.mc .t{background:#BB141A;color:#fff;font-weight:700}.mc .d::after{content:"";position:absolute;left:50%;bottom:2px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:#E0A100}.mc .t.d::after{background:#fff}.mc .o{opacity:.3}
.ms-row{display:flex;gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--line-2);font-size:13px}.ms-row:first-of-type{border-top:0}.ms-date{width:46px;text-align:center;flex:none;background:var(--bg);border-radius:10px;padding:4px 0;line-height:1.1}.ms-date b{display:block;font-size:16px}.ms-date small{font-size:10.5px;color:var(--mute);text-transform:uppercase}
.ws-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}@media(max-width:960px){.ws-kpis{grid-template-columns:1fr 1fr}}@media(max-width:560px){.ws-kpis{grid-template-columns:1fr}}.ws-kpi{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:5px}.ws-kpi .chip{align-self:flex-start}.ws-kpi b{font-size:13.5px;font-weight:650}
.act-row{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line-2);font-size:13px}.act-row:first-child{border-top:0}`;
document.head.appendChild(bcss);

async function tdLoad() { const { data } = await sb.from("hub_todos").select("*").order("sort").order("created_at"); S.todos = data || []; }
const _loadAllB = loadAll; loadAll = async function () { await _loadAllB(); await tdLoad(); };
const _subB = subscribe; subscribe = function () { _subB(); sb.channel("hub-todo").on("postgres_changes", { event: "*", schema: "public", table: "hub_todos" }, p => { upsert(S.todos, p); soon(); }).subscribe(); };

const progOf = t => { const s = SID[t.session_id]; return s ? (s.family || s.programme || "Other") : "Other"; };
function wsStat(icon, bg, col, v, l, sub, tr) { return `<div class="ws-stat"><i style="background:${bg};color:${col}">${icon}</i><div><span class="ws-l">${l}</span><b>${v}</b>${tr ? `<span class="ws-tr ${tr.up ? "up" : "down"}">${tr.up ? "↑" : "↓"} ${tr.txt}</span><span class="ws-sub">${tr.vs || "vs last 30 days"}</span>` : sub ? `<span class="ws-sub">${sub}</span>` : ""}</div></div>`; }
const trendOf = (now, before, goodUp = true) => { if (!now && !before) return null; const pct = before ? Math.round((now - before) / before * 100) : 100; return { up: goodUp ? now >= before : now <= before, txt: before < 3 ? `${Math.abs(now - before)} ${now >= before ? "more" : "fewer"}` : `${Math.abs(pct)}%`, raw: pct }; };
function lineChart(labels, A, B, la, lb) {
  const W = 560, H = 190, pl = 28, pr = 10, pt = 14, pb = 26, mx = Math.max(4, ...A, ...B), n = labels.length;
  const x = i => pl + (W - pl - pr) * (n === 1 ? 0.5 : i / (n - 1)), y = v => pt + (H - pt - pb) * (1 - v / mx);
  const path = D => D.map((v, i) => { if (!i) return `M${x(i)},${y(v)}`; const x0 = x(i - 1), x1 = x(i), c = (x1 - x0) / 2; return `C${x0 + c},${y(D[i - 1])} ${x1 - c},${y(v)} ${x1},${y(v)}`; }).join(" ");
  const area = D => `${path(D)} L${x(n - 1)},${H - pb} L${x(0)},${H - pb} Z`;
  const ticks = [0, .25, .5, .75, 1].map(f => Math.round(mx * f));
  return `<div class="lc"><div class="lc-leg"><span><i style="background:#C8102E"></i>${la}</span><span><i style="background:#0E2240"></i>${lb}</span></div>
   <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${la} and ${lb} per week"><defs><linearGradient id="lcA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C8102E" stop-opacity=".22"/><stop offset="1" stop-color="#C8102E" stop-opacity="0"/></linearGradient><linearGradient id="lcB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E2240" stop-opacity=".12"/><stop offset="1" stop-color="#0E2240" stop-opacity="0"/></linearGradient></defs>
   ${ticks.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" stroke="#EEF1F6"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join("")}
   <path d="${area(B)}" fill="url(#lcB)"/><path d="${area(A)}" fill="url(#lcA)"/>
   <path d="${path(B)}" fill="none" stroke="#0E2240" stroke-width="2.2" stroke-linecap="round"/><path d="${path(A)}" fill="none" stroke="#C8102E" stroke-width="2.6" stroke-linecap="round"/>
   ${labels.map((l, i) => `<g class="lc-pt"><rect x="${x(i) - 22}" y="${pt}" width="44" height="${H - pt - pb}" fill="transparent"/><circle cx="${x(i)}" cy="${y(B[i])}" r="3.5" fill="#fff" stroke="#0E2240" stroke-width="2"/><circle cx="${x(i)}" cy="${y(A[i])}" r="4" fill="#fff" stroke="#C8102E" stroke-width="2.4"/><text x="${x(i)}" y="${H - 6}" text-anchor="middle">${l}</text><title>${l}: ${la} ${A[i]}, ${lb} ${B[i]}</title></g>`).join("")}
   </svg></div>`;
}
const DONUT = ["#C8102E", "#0E2240", "#1F5FAE", "#E0A100", "#15803D", "#7C3AED", "#94A3B8"];
function donut(parts, centre, sub) {
  const tot = parts.reduce((a, p) => a + p[1], 0) || 1, R = 54, C = 2 * Math.PI * R; let off = 0;
  const segs = parts.map((p, i) => { const len = p[1] / tot * C, s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${DONUT[i % DONUT.length]}" stroke-width="18" stroke-dasharray="${Math.max(0, len - 2)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += len; return s; }).join("");
  return `<div class="dn"><svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="${esc(sub)}"><circle r="${R}" cx="70" cy="70" fill="none" stroke="#F1F4F8" stroke-width="18"/>${segs}<text x="70" y="70" text-anchor="middle" class="dn-c">${centre}</text><text x="70" y="88" text-anchor="middle" class="dn-s">${esc(sub)}</text></svg>
   <div class="dn-leg">${parts.map((p, i) => `<div><i style="background:${DONUT[i % DONUT.length]}"></i><span>${p[2] || esc(p[0])}</span><b>${Math.round(p[1] / tot * 100)}%</b></div>`).join("")}</div></div>`;
}
function teamFor(k) { const p = P(k); if (isAdminOf(k)) return orgPeople(); const rep = S.people.filter(x => x.manager === k); return rep.length ? [p, ...rep] : orgPeople().filter(x => x.dept && x.dept === p.dept); }
const greet2 = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const isAdminOf = k => P(k).access === "admin";

function vBoard() {
  const k = S.me, me = P(k), all = S.tasks.filter(t => t.owner === k || t.co_owner === k), O = all.filter(isOpen);
  const d30 = addDays(TODAY, -30), done30 = all.filter(t => t.status === "done" && t.done_at && t.done_at.slice(0, 10) >= d30).length + S.todos.filter(t => t.owner === k && t.status === "done" && t.done_at && t.done_at.slice(0, 10) >= d30).length;
  const d60 = addDays(TODAY, -60), inWin = (ts) => ts && ts.slice(0, 10) >= d60 && ts.slice(0, 10) < d30;
  const done60 = all.filter(t => t.status === "done" && inWin(t.done_at)).length + S.todos.filter(t => t.owner === k && t.status === "done" && inWin(t.done_at)).length;
  const myTodo = S.todos.filter(t => t.owner === k), helping = S.todos.filter(t => t.helper === k && t.owner !== k && t.status !== "done");
  const pending = O.filter(t => t.due <= addDays(TODAY, 30)).length + myTodo.filter(t => t.status !== "done").length;
  const progs = {}; for (const t of all.filter(t => t.status !== "na")) { const g = progOf(t); (progs[g] || (progs[g] = { n: 0, done: 0, late: 0, next: null })); const x = progs[g]; x.n++; if (t.status === "done") x.done++; else { if (t.due < TODAY) x.late++; if (!x.next || t.due < x.next) x.next = t.due; } }
  const active = Object.entries(progs).filter(([, x]) => x.done < x.n);
  const team = teamFor(k).filter(p => p.key !== k);

  const health = active.sort((a, b) => (a[1].next || "9").localeCompare(b[1].next || "9")).slice(0, 7).map(([g, x]) => {
    const pct = Math.round(x.done / x.n * 100), st = x.late > 2 ? ["Delayed", "red"] : x.late ? ["At risk", "amber"] : ["On track", "green"];
    return `<div class="ph-row"><span style="min-width:0"><b style="font-weight:650">${esc(g)}</b><span class="muted" style="display:block;font-size:12px">${x.n - x.done} open${x.next ? ` · next ${fmt(x.next)}` : ""}</span></span><span class="prog ${st[1] === "green" ? "" : st[1]}"><i style="width:${pct}%"></i></span><span class="pct">${pct}%</span><span class="pill ${st[1]}"><i></i>${st[0]}</span></div>`;
  }).join("") || `<p class="empty">No programme work assigned to you yet.</p>`;

  const load = teamFor(k).map(p => [p, S.tasks.filter(t => t.owner === p.key && isOpen(t) && t.due <= addDays(TODAY, 30)).length + S.todos.filter(t => t.owner === p.key && t.status !== "done").length]).sort((a, b) => b[1] - a[1]);
  const mx = Math.max(1, ...load.map(x => x[1]));
  const wlParts = load.filter(x => x[1] > 0), wlTop = wlParts.slice(0, 5).map(([p, n]) => [p.short, n, `${av(p.key, "xs")} ${esc(p.short)}`]), wlRest = wlParts.slice(5).reduce((a, x) => a + x[1], 0);
  const wlTot = wlParts.reduce((a, x) => a + x[1], 0);
  const workload = wlTot ? donut([...wlTop, ...(wlRest ? [["Others", wlRest]] : [])], wlTot, "open tasks") + `<p class="muted" style="font-size:12px;margin-top:10px">${wlParts[0] && wlParts[0][1] / wlTot > .4 ? `${esc(wlParts[0][0].short)} carries the most right now. ` : ""}Share of the team's open work in the next 30 days.</p>` : `<p class="empty">No open work for your team in the next 30 days.</p>`;

  const people = new Set(teamFor(k).map(p => p.key));
  const acts = [
    ...S.tasks.filter(t => t.status === "done" && t.done_at && people.has(t.done_by || t.owner)).map(t => ({ at: t.done_at, who: t.done_by || t.owner, txt: `completed <b>${esc(t.title)}</b>`, sub: progOf(t) })),
    ...S.todos.filter(t => people.has(t.owner) && t.updated_at).map(t => ({ at: t.updated_at, who: t.owner, txt: `${t.status === "done" ? "finished" : "moved"} <b>${esc(t.title)}</b>${t.status !== "done" ? " to " + TCOLS.find(c => c[0] === t.status)[1] : ""}`, sub: t.project || "To-do" })),
    ...(S.handoffs || []).filter(h => people.has(h.waiting) || people.has(h.on_whom)).map(h => ({ at: h.resolved_at || h.created_at, who: h.status === "open" ? h.waiting : (h.resolved_by || h.on_whom), txt: h.status === "open" ? `is waiting on ${esc(P(h.on_whom).short)} for <b>${esc(h.title)}</b>` : `completed a handoff: <b>${esc(h.title)}</b>`, sub: "Handoff" }))
  ].filter(a => a.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);
  const ago2 = ts => { const m = Math.round((Date.now() - new Date(ts)) / 6e4); return m < 60 ? Math.max(1, m) + "m ago" : m < 1440 ? Math.round(m / 60) + "h ago" : Math.round(m / 1440) + "d ago"; };
  const feed = acts.map(a => `<div class="act-row">${av(a.who, "sm")}<div style="flex:1;min-width:0"><b style="font-weight:650">${esc(P(a.who).short)}</b> ${a.txt}<div class="muted" style="font-size:12px">${esc(a.sub)}</div></div><span class="muted" style="font-size:12px;white-space:nowrap">${ago2(a.at)}</span></div>`).join("") || `<p class="empty">Nothing yet. Activity from your team shows here.</p>`;

  const card = t => { const pr = TPRI[t.priority] || TPRI.medium, i = TCOLS.findIndex(c => c[0] === t.status), mine = t.owner === k;
    return `<div class="kb-card"><b>${esc(t.title)}</b><div class="kb-meta">${t.project ? `<span class="chip">${esc(t.project)}</span>` : ""}<span class="pill ${pr[1]}"><i></i>${pr[0]}</span>${t.due ? `<span style="${t.due < TODAY && t.status !== "done" ? "color:var(--red);font-weight:600" : ""}">${fmt(t.due)}</span>` : ""}${!mine ? `<span>for ${esc(P(t.owner).short)}</span>` : ""}${t.created_by && t.created_by !== t.owner ? `<span class="kb-from">From ${esc(P(t.created_by).short)}</span>` : ""}${t.helper && t.helper !== k ? `<span>· ${esc(P(t.helper).short)} helping</span>` : ""}</div>
     <div class="kb-acts">${i > 0 ? `<button data-tdmove="${t.id}" data-to="${TCOLS[i - 1][0]}" aria-label="Move back">‹</button>` : ""}${i < 3 ? `<button data-tdmove="${t.id}" data-to="${TCOLS[i + 1][0]}">${TCOLS[i + 1][1]} ›</button>` : ""}<button data-tdedit="${t.id}">Edit</button></div></div>`; };
  const board = `<div class="kb">${TCOLS.map(([s, l, c]) => { const L = myTodo.filter(t => t.status === s).slice(0, s === "done" ? 8 : 50); return `<div class="kb-col"><h4><i style="background:${c}"></i>${l} <span class="muted" style="font-weight:500">${myTodo.filter(t => t.status === s).length}</span></h4>${L.map(card).join("") || `<p class="muted" style="font-size:12.5px;padding:0 4px">${s === "todo" ? "Add your first task." : "Nothing here."}</p>`}${s === "todo" ? `<button class="more" data-tdnew="1" style="font-size:13px;padding:4px">+ Add task</button>` : ""}</div>`; }).join("")}</div>`;

  // workflow analytics: tasks completed per week, last 8 weeks
  const wk = [...Array(8)].map((_, i) => addDays(TODAY, -7 * (7 - i) - 6));
  const doneAt = [...all.filter(t => t.status === "done" && t.done_at).map(t => t.done_at.slice(0, 10)), ...myTodo.filter(t => t.status === "done" && t.done_at).map(t => t.done_at.slice(0, 10))];
  const wkN = wk.map(a => doneAt.filter(d => d >= a && d <= addDays(a, 6)).length), wmx = Math.max(1, ...wkN);
  const wk6 = wk.slice(2), dueN = wk6.map(a => [...all.filter(t => t.status !== "na"), ...myTodo].filter(t => t.due && t.due >= a && t.due <= addDays(a, 6)).length);
  const analytics = lineChart(wk6.map(a => fmt(a)), wkN.slice(2), dueN, "Completed", "Due");
  // calendar: this month, dots where something of yours is due or a programme runs
  const ym = TODAY.slice(0, 7), first = pd(ym + "-01"), dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const dueDays = new Set([...O.map(t => t.due), ...myTodo.filter(t => t.status !== "done").map(t => t.due), ...sess().filter(x => x.start_date).map(x => x.start_date)].filter(d => d && d.startsWith(ym)));
  const cal = `<div class="mc">${["M","T","W","T","F","S","S"].map(d => `<span class="h">${d}</span>`).join("")}${"<span></span>".repeat(lead)}${[...Array(dim)].map((_, i) => { const d = ym + "-" + String(i + 1).padStart(2, "0"); return `<span class="${d === TODAY ? "t " : ""}${dueDays.has(d) ? "d" : ""}" title="${dueDays.has(d) ? "Something due or a programme day" : ""}">${i + 1}</span>`; }).join("")}</div>`;
  // upcoming milestones: programme sessions plus your own deadlines, next 60 days
  const ms = [...nextSession().filter(x => x.start_date <= addDays(TODAY, 60)).map(x => ({ d: x.start_date, t: x.title || x.programme, sub: x.family || x.programme || "Programme" })),
    ...O.filter(t => t.due >= TODAY && t.due <= addDays(TODAY, 60)).map(t => ({ d: t.due, t: t.title, sub: progOf(t) })),
    ...myTodo.filter(t => t.status !== "done" && t.due && t.due >= TODAY).map(t => ({ d: t.due, t: t.title, sub: t.project || "My to-do" }))].sort((a, b) => a.d.localeCompare(b.d)).slice(0, 6);
  const miles = ms.map(m => `<div class="ms-row"><span class="ms-date"><b>${pd(m.d).getDate()}</b><small>${fmt(m.d, { month: "short" })}</small></span><span style="min-width:0"><b style="font-weight:650">${esc(m.t || "")}</b><span class="muted" style="display:block;font-size:12px">${esc(m.sub)}</span></span></div>`).join("") || `<p class="empty">Nothing due in the next 60 days.</p>`;

  return `<div class="ws-hero"><div><h1>${greet2()}, ${esc(me.short)} 👋</h1><p>Here's what's happening with your work today · ${esc(me.title)}${me.dept ? " · " + esc(me.dept) : ""}${me.manager ? " · reports to " + esc(P(me.manager).short) : ""}</p></div><div class="ws-hero-r"><span class="ws-date">${fmt(TODAY, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span><button class="btn red" data-tdnew="1">+ Add task</button></div></div>
  <div class="ws-stats">${wsStat(ICON.board ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">${ICON.board}</svg>` : "", "var(--blue-soft)", "var(--blue)", active.length, "Active programmes")}
   ${wsStat("✓", "var(--green-soft)", "var(--green)", done30, "Tasks completed", "last 30 days", trendOf(done30, done60))}
   ${wsStat("⏳", "var(--amber-soft)", "var(--amber)", pending, "Pending tasks", "next 30 days")}
   ${wsStat("👥", "#F3E8FF", "#7C3AED", team.length, "Team members", esc(me.dept || ""))}</div>
  ${(() => { const MK = (S.kpis || []).filter(x => x.owner === k).sort((a, b) => (a.sort || 0) - (b.sort || 0)); return `<section class="card" style="margin-bottom:16px"><div class="ch-row"><h2 class="ch">My KPIs</h2><span class="muted" style="font-size:12px">${MK.length ? (MK.some(x => x.source === "draft") ? "Draft, waiting for Prof's review · " : "") + MK[0].period_label : ""}</span><button class="more" data-view="kpis">Update my KPIs ›</button></div>${MK.length ? `<div class="ws-kpis">${MK.map(x => { const tgt = x.target_text || (x.target != null ? x.target + (x.unit === "%" ? "%" : x.unit ? " " + x.unit : "") : "—"), cur = x.current != null ? x.current + (x.unit === "%" ? "%" : "") : "Not yet updated"; return `<div class="ws-kpi"><span class="chip">${esc(x.area || "")}</span><b>${esc(x.title)}</b><div class="muted" style="font-size:12px">Target <b style="display:inline;font-size:12px">${esc(String(tgt))}</b> · Now ${esc(String(cur))}</div></div>`; }).join("")}</div>` : `<p class="empty">No KPIs yet. Your line manager or Prof will add them.</p>`}</section>`; })()}
  <div class="ws-grid"><section class="card"><div class="ch-row"><h2 class="ch">Programme health</h2><button class="more" data-view="work">My Work ›</button></div>${health}</section>
   <section class="card"><div class="ch-row"><h2 class="ch">Team workload</h2><span class="muted" style="font-size:12px">open tasks, next 30 days</span></div>${workload}</section></div>
  ${helping.length ? `<section class="card" style="margin-bottom:16px"><h2 class="ch">You're helping</h2>${helping.map(t => `<div class="act-row">${av(t.owner, "sm")}<div style="flex:1"><b style="font-weight:650">${esc(P(t.owner).short)}</b> asked for your help with <b>${esc(t.title)}</b>${t.due ? ` · by ${fmt(t.due)}` : ""}</div><button class="k-ib" data-tdmove="${t.id}" data-to="review">Done my part</button></div>`).join("")}</section>` : ""}
  <div class="ws-grid3"><section class="card"><div class="ch-row"><h2 class="ch">Workflow analytics</h2><span class="muted" style="font-size:12px">last 6 weeks</span></div>${analytics}</section>
   <section class="card"><div class="ch-row"><h2 class="ch">${fmt(TODAY, { month: "long", year: "numeric" })}</h2><button class="more" data-view="calendar">Full calendar ›</button></div>${cal}</section></div>
  <section class="card" style="margin-bottom:16px"><div class="ch-row"><h2 class="ch">My to-do board</h2><span class="muted" style="font-size:12px">Your own tasks and mini projects. Your line manager and Prof can see them.</span></div>${board}</section>
  <div class="ws-grid"><section class="card"><h2 class="ch" style="margin-bottom:6px">Recent activity</h2>${feed}</section>
   <section class="card"><h2 class="ch" style="margin-bottom:6px">Upcoming milestones</h2>${miles}</section></div>`;
}

function tdForm(t) {
  const isNew = !t.id, projs = [...new Set(sess().map(s => s.family || s.programme).filter(Boolean))].sort();
  return drawerWrap("To-do", isNew ? "Add a task" : "Edit task", `<form class="form2" id="tdform">
   <div class="field full"><label for="td-title">Task</label><input class="input" id="td-title" value="${esc(t.title || "")}" placeholder="e.g. Draft WELA welcome pack"></div>
   <div class="field"><label for="td-proj">Programme or project</label><input class="input" id="td-proj" list="td-projs" value="${esc(t.project || "")}" placeholder="e.g. WELA, AMP, Marketing"><datalist id="td-projs">${projs.map(p => `<option>${esc(p)}</option>`).join("")}</datalist></div>
   <div class="field"><label for="td-due">Due</label><input class="input" id="td-due" type="date" value="${esc(t.due || "")}"></div>
   <div class="field"><label for="td-pri">Priority</label><select class="select" id="td-pri">${Object.entries(TPRI).map(([v, [l]]) => `<option value="${v}" ${v === (t.priority || "medium") ? "selected" : ""}>${l}</option>`).join("")}</select></div>
   <div class="field"><label for="td-st">Status</label><select class="select" id="td-st">${TCOLS.map(([v, l]) => `<option value="${v}" ${v === (t.status || "todo") ? "selected" : ""}>${l}</option>`).join("")}</select></div>
   <div class="field full"><label for="td-help">Ask a colleague to help (optional)</label><select class="select" id="td-help"><option value="">No one</option>${orgPeople().filter(p => p.key !== S.me).map(p => `<option value="${p.key}" ${p.key === t.helper ? "selected" : ""}>${esc(p.short)} · ${esc(p.title)}</option>`).join("")}</select></div>
   <div class="field full"><label for="td-note">Notes</label><textarea class="textarea" id="td-note" rows="3">${esc(t.note || "")}</textarea></div>
   <div class="err full" id="td-err"></div>
   <div class="full" style="display:flex;gap:8px"><button class="btn red" type="button" data-tdsave="${t.id || ""}">${isNew ? "Add task" : "Save"}</button><button class="btn" type="button" data-close="1">Cancel</button>${!isNew && t.owner === S.me ? `<button class="btn" type="button" style="margin-left:auto;border-color:var(--red);color:var(--red)" data-tddel="${t.id}">Delete</button>` : ""}</div></form>`, "");
}

document.addEventListener("click", async e => {
  const t = e.target.closest("[data-tdnew],[data-tdedit],[data-tdsave],[data-tddel],[data-tdmove]"); if (!t) return; const d = t.dataset;
  if (d.tdnew) { $("#sheet").innerHTML = tdForm({}); $("#td-title").focus(); return; }
  if (d.tdedit) { $("#sheet").innerHTML = tdForm(S.todos.find(x => x.id === d.tdedit) || {}); return; }
  if (d.tdmove) { const x = S.todos.find(y => y.id === d.tdmove); if (!x) return; const old = x.status; x.status = d.to; render(); const { error } = await sb.from("hub_todos").update({ status: d.to }).eq("id", x.id); if (error) { x.status = old; render(); toast(error.message); } else if (d.to === "done") toast("Done ✅"); return; }
  if (d.tddel) { if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.textContent = "Tap again to delete"; return; } const { error } = await sb.from("hub_todos").delete().eq("id", d.tddel); if (error) return toast(error.message); S.todos = S.todos.filter(x => x.id !== d.tddel); closeDrawer(); render(); return; }
  if (d.tdsave !== undefined) {
    const g = id => $("#" + id).value.trim(), row = { title: g("td-title"), project: g("td-proj") || null, due: g("td-due") || null, priority: g("td-pri"), status: g("td-st"), helper: g("td-help") || null, note: g("td-note") || null };
    if (!row.title) return $("#td-err").textContent = "Write the task.";
    const q = d.tdsave ? sb.from("hub_todos").update(row).eq("id", d.tdsave) : sb.from("hub_todos").insert({ ...row, owner: S.me });
    const { data, error } = await q.select().single(); if (error) return $("#td-err").textContent = error.message;
    const i = S.todos.findIndex(x => x.id === data.id); if (i >= 0) S.todos[i] = data; else S.todos.push(data);
    closeDrawer(); render(); toast(row.helper && !d.tdsave ? `Added. ${P(row.helper).short} can see you've asked for help.` : "Saved"); return;
  }
});
