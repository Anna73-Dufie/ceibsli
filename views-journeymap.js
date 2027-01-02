/* CEIBS Africa Flow · Journey map: the five stages as a connected flow, with who makes each stage work */
"use strict";

S.jMode = null;
const JM_ICON = {
  entice: '<path d="M3 11l18-8-8 18-2-8z"/>',
  enter: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  engage: '<path d="m2 9 10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5"/>',
  exit: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
  extend: '<path d="M17 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M21 20v-2a4 4 0 0 0-3-3.9M16 2.1a4 4 0 0 1 0 7.8"/>',
  office: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h6"/>'
};
const jmI = k => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${JM_ICON[k] || ""}</svg>`;
const jmTeams = st => WORKBOOK.filter(w => (w.duties[st] || []).length);
const jmOk = k => k.status === "on_track" || k.status === "achieved";

function jmNode(s, i) {
  const K = jKpis(s.k), ok = K.filter(jmOk).length, pct = K.length ? Math.round(ok / K.length * 100) : 0;
  const teams = jmTeams(s.k), mine = myTeam(), isMine = mine && teams.some(w => w.k === mine.k);
  const people = [...new Set([...teams.flatMap(w => w.who), ...K.map(k => k.owner)])].filter(k => S.people.some(p => p.key === k));
  const items = (s.exp || []).slice(0, 4);
  const myDuties = mine ? (mine.duties[s.k] || []) : [];
  return `<article class="jm-node ${isMine ? "mine" : ""}" style="--c:${s.c};--soft:${s.soft}">
    <div class="jm-tag">${jmI(s.k)}<span>${i ? i + " · " : ""}${esc(s.n)}</span></div>
    <div class="jm-card">
      <p class="jm-q">${esc(s.q)}</p>
      ${items.length ? `<ul class="jm-list">${items.map((x, j) => `<li><i class="${j < 2 ? "done" : ""}">${j < 2 ? "✓" : j + 1}</i>${esc(x)}</li>`).join("")}</ul>` : `<ul class="jm-list"><li><i class="done">✓</i>Finance, facilities and payments</li><li><i class="done">✓</i>Prof's office and research</li><li><i>3</i>IT, HR and procurement</li></ul>`}
      ${isMine && myDuties.length ? `<div class="jm-mine"><b>Your team here</b>${esc(myDuties[0])}${myDuties.length > 1 ? ` <span>+${myDuties.length - 1} more</span>` : ""}</div>` : ""}
      <div class="jm-who"><span class="stack">${people.slice(0, 5).map(k => av(k, "xs")).join("")}${people.length > 5 ? `<span class="av xs" style="--c:#64748B">+${people.length - 5}</span>` : ""}</span><span>${teams.length ? plural(teams.length, "team") : "Whole office"}</span>${s.gaps && s.gaps.length ? `<span class="jm-gap">${plural(s.gaps.length, "gap")}</span>` : ""}</div>
      <div class="jm-kpi"><span>KPIs on track</span><b>${K.length ? `${ok}/${K.length}` : "—"}</b></div>
      <div class="jm-bar"><i style="width:${pct}%"></i></div>
      <button class="jm-go" data-jmap="${s.k}">Open ${esc(s.n)} <span>→</span></button>
    </div></article>`;
}
const jmLink = () => `<div class="jm-link" aria-hidden="true"><svg viewBox="0 0 60 20" preserveAspectRatio="none"><path d="M0 10 C 20 10, 40 10, 60 10" fill="none" stroke="#7CC4E4" stroke-width="2"/><circle cx="2" cy="10" r="3.5" fill="#fff" stroke="#7CC4E4" stroke-width="2"/><circle cx="58" cy="10" r="3.5" fill="#fff" stroke="#7CC4E4" stroke-width="2"/></svg></div>`;

function jmLanes() {
  const mine = myTeam(), keys = JOURNEY.map(s => s.k);
  const rows = WORKBOOK.map(w => {
    const cells = keys.map(k => (w.duties[k] || []).length);
    const first = cells.findIndex(n => n), last = cells.length - 1 - [...cells].reverse().findIndex(n => n);
    const seg = cells.map((n, i) => {
      const s = JOURNEY[i];
      if (!n) return `<span class="jm-cell">${i > first && i < last ? `<i class="jm-thin"></i>` : ""}</span>`;
      return `<span class="jm-cell"><i class="jm-seg l r" style="--c:${s.c}" title="${esc(w.n)} · ${esc(s.n)}: ${esc((w.duties[s.k] || []).join("; "))}"><b>${n}</b></i></span>`;
    }).join("");
    const people = w.who.filter(k => S.people.some(p => p.key === k));
    return `<button class="jm-row ${mine && mine.k === w.k ? "mine" : ""}" data-jteamgo="${w.k}"><span class="jm-rn"><span class="stack">${people.slice(0, 3).map(k => av(k, "xs")).join("")}</span><b>${esc(w.n)}${mine && mine.k === w.k ? " <em>yours</em>" : ""}</b></span>${seg}</button>`;
  }).join("");
  return `<section class="card jm-lanes"><div class="ch-row"><h2 class="ch">Who makes each stage work</h2><span class="muted" style="font-size:12px">Each bar shows a stage a team works in, with how many of its duties sit there. Hover for the duties. Tap a team for its workbook.</span></div>
    <div class="jm-grid"><div class="jm-row jm-head"><span class="jm-rn"></span>${JOURNEY.map(s => `<span class="jm-cell" style="color:${s.c}">${esc(s.n)}</span>`).join("")}</div>${rows}</div></section>`;
}

function vJourneyMap() {
  const all = S.kpis || [], ok = all.filter(jmOk).length, gaps = JOURNEY.reduce((n, s) => n + s.gaps.length, 0), mine = myTeam();
  return `<div class="jm-canvas">
     <div class="jm-flow">${JOURNEY.map((s, i) => (i ? jmLink() : "") + jmNode(s, i + 1)).join("")}</div>
     <div class="jm-officewrap"><div class="jm-drop" aria-hidden="true"></div>${jmNode(OFFICE, 0)}</div>
    </div>
    <div class="jm-stats">
     <div class="ws-stat"><i style="background:var(--red-soft);color:var(--red)">${jmI("entice")}</i><div><span class="ws-l">Stages</span><b>5</b><span class="ws-sub">Entice to Extend, plus running the office</span></div></div>
     <div class="ws-stat"><i style="background:var(--green-soft);color:var(--green)">✓</i><div><span class="ws-l">KPIs on track</span><b>${ok}/${all.length}</b><span class="ws-sub">${isAdmin() ? "across every team" : "that you can see"}</span></div></div>
     <div class="ws-stat"><i style="background:var(--amber-soft);color:var(--amber)">!</i><div><span class="ws-l">Gaps to close</span><b>${gaps}</b><span class="ws-sub">from the first graduation cycle</span></div></div>
     <div class="ws-stat"><i style="background:var(--blue-soft);color:var(--blue)">${jmI("extend")}</i><div><span class="ws-l">${mine ? "Your team" : "Teams"}</span><b>${mine ? JOURNEY.filter(s => (mine.duties[s.k] || []).length).length + "/5" : WORKBOOK.length}</b><span class="ws-sub">${mine ? "stages " + esc(mine.n) + " works in" : "mapped on the Mural"}</span></div></div>
    </div>
    ${jmLanes()}`;
}

const _vJourneyPrev = vJourney;
vJourney = function () {
  const mode = S.jMode || "map";
  const tabs = `<div class="seg jm-tabs" role="group" aria-label="View"><button data-jmode2="map" aria-pressed="${mode === "map"}">Journey map</button><button data-jmode2="team" aria-pressed="${mode === "team"}">${isAdmin() ? "By department" : "My department"}</button><button data-jmode2="stage" aria-pressed="${mode === "stage"}">By stage</button></div>`;
  if (mode === "map") return `<div class="head"><div><h1>Customer journey</h1><p>How a participant moves through a CEIBS Africa programme, from first search to alumni, as the team mapped it on the Mural. ${myTeam() ? `Stages where ${esc(myTeam().n)} works are outlined.` : ""}</p></div>${tabs}</div>${vJourneyMap()}`;
  let h = mode === "stage" ? _vJourneyStage() : _vJourneyPrev();
  h = h.replace(/<div class="seg" role="group" aria-label="View">[\s\S]*?<\/div>/, "");
  const i = h.indexOf("</div>", h.indexOf('<div class="head">') + 18);
  const j = h.indexOf("</div>", i + 6);
  return j > 0 ? h.slice(0, j) + tabs + h.slice(j) : tabs + h;
};

document.addEventListener("click", e => {
  const b = e.target.closest("[data-jmode2],[data-jmap],[data-jteamgo]"); if (!b) return; const d = b.dataset;
  if (d.jmode2) { S.jMode = d.jmode2; if (d.jmode2 === "stage") S.jStage = S.jStage || "all"; return render(); }
  if (d.jmap) { S.jMode = "stage"; S.jStage = d.jmap; render(); setTimeout(() => { const el = document.getElementById("j-" + d.jmap); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30); return; }
  if (d.jteamgo) { if (!isAdmin() && (!myTeam() || myTeam().k !== d.jteamgo)) { toast("You can open your own department's workbook. HR and Prof see every team."); return; } S.jMode = "team"; S.jTeam = d.jteamgo; S.jAll = false; render(); window.scrollTo(0, 0); }
});

const jmCss = document.createElement("style");
jmCss.textContent = `
.jm-tabs{align-self:flex-end}
.jm-canvas{position:relative;border:1px solid var(--line);border-radius:22px;padding:22px 16px 18px;margin-bottom:16px;overflow-x:auto;
 background-color:#FBFCFE;background-image:radial-gradient(#DCE2EC 1px,transparent 1px);background-size:16px 16px;box-shadow:var(--shadow)}
.jm-flow{display:flex;align-items:stretch;min-width:980px}
.jm-node{flex:1 1 0;min-width:172px;display:flex;flex-direction:column}
.jm-tag{align-self:flex-start;display:inline-flex;gap:6px;align-items:center;background:var(--soft);color:var(--c);font-weight:700;font-size:12.5px;padding:6px 12px;border-radius:12px 12px 0 0;border:1px solid color-mix(in srgb,var(--c) 25%,#fff);border-bottom:0;margin-left:12px}
.jm-card{flex:1;background:#fff;border:1px solid var(--line);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 12px 30px -20px rgba(14,27,51,.35);position:relative}
.jm-node.mine .jm-card{border-color:var(--c);box-shadow:0 0 0 3px color-mix(in srgb,var(--c) 18%,transparent),0 12px 30px -20px rgba(14,27,51,.35)}
.jm-q{font-size:12px;color:var(--mute);line-height:1.45;margin:0}
.jm-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.jm-list li{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.35;color:var(--ink-2)}
.jm-list i{flex:none;width:18px;height:18px;border-radius:6px;display:grid;place-items:center;font-style:normal;font-size:10.5px;font-weight:700;background:#F1F4F8;color:var(--mute)}
.jm-list i.done{background:color-mix(in srgb,var(--c) 85%,#fff);color:#fff}
.jm-mine{background:var(--soft);border-radius:12px;padding:8px 10px;font-size:12px;color:var(--ink-2)}.jm-mine b{display:block;color:var(--c);font-size:11.5px;margin-bottom:2px}.jm-mine span{color:var(--mute)}
.jm-who{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--mute);flex-wrap:wrap;margin-top:auto}
.jm-gap{margin-left:auto;background:#FEF4E4;color:#B45309;font-weight:700;border-radius:999px;padding:2px 8px;font-size:11px}
.jm-kpi{display:flex;justify-content:space-between;font-size:12px;color:var(--mute)}.jm-kpi b{color:var(--ink)}
.jm-bar{height:7px;border-radius:999px;background:#F1F4F8;overflow:hidden}.jm-bar i{display:block;height:100%;border-radius:999px;background:repeating-linear-gradient(135deg,var(--c) 0 6px,color-mix(in srgb,var(--c) 75%,#fff) 6px 12px)}
.jm-go{display:flex;justify-content:space-between;align-items:center;width:100%;background:var(--c);color:#fff;font-weight:650;font-size:12.5px;border-radius:10px;padding:8px 12px}
.jm-go:hover{filter:brightness(1.08)}
.jm-link{flex:0 0 30px;display:flex;align-items:center;padding-top:26px}.jm-link svg{width:100%;height:20px;overflow:visible}
.jm-officewrap{position:relative;display:flex;justify-content:center;margin-top:26px;min-width:980px}
.jm-officewrap .jm-node{flex:0 0 380px}
.jm-officewrap .jm-card{flex-direction:row;flex-wrap:wrap;align-items:center}.jm-officewrap .jm-q{flex:1 1 100%}.jm-officewrap .jm-list{flex:1 1 60%}.jm-officewrap .jm-who,.jm-officewrap .jm-kpi,.jm-officewrap .jm-bar,.jm-officewrap .jm-go{flex:1 1 100%}
.jm-drop{position:absolute;left:10%;right:10%;top:-26px;height:26px;border:2px dashed #BFD9E8;border-top:0;border-radius:0 0 16px 16px;pointer-events:none}
.jm-drop::after{content:"";position:absolute;left:50%;bottom:-2px;width:2px;height:0}
.jm-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:16px}
.jm-lanes .jm-grid{overflow-x:auto}
.jm-row{display:grid;grid-template-columns:240px repeat(5,minmax(110px,1fr));align-items:center;width:100%;min-width:800px;text-align:left;padding:7px 0;border-top:1px solid var(--line-2)}
.jm-row:hover:not(.jm-head){background:#FAFBFD}.jm-row.mine{background:#FFF8F9}
.jm-head{border-top:0;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}.jm-head .jm-cell{text-align:center}
.jm-rn{display:flex;gap:8px;align-items:center;min-width:0;padding-right:10px}.jm-rn b{font-size:13px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jm-rn em{font-style:normal;font-size:10.5px;color:var(--red);background:var(--red-soft);border-radius:999px;padding:1px 7px;margin-left:4px}
.jm-cell{position:relative;height:22px;display:flex;align-items:center}
.jm-seg{display:flex;align-items:center;height:14px;width:100%;background:repeating-linear-gradient(135deg,var(--c) 0 6px,color-mix(in srgb,var(--c) 78%,#fff) 6px 12px)}
.jm-seg.l{border-radius:999px 0 0 999px;margin-left:8px}.jm-seg.r{border-radius:0 999px 999px 0;margin-right:8px}.jm-seg.l.r{border-radius:999px}
.jm-seg b{width:22px;height:22px;margin-left:-8px;border-radius:50%;background:#fff;border:2.5px solid var(--c);color:var(--c);font-size:10.5px;display:grid;place-items:center;flex:none}
.jm-thin{display:block;width:100%;height:2px;background:repeating-linear-gradient(90deg,#CBD5E1 0 5px,transparent 5px 10px)}
@media (max-width:960px){.jm-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
document.head.appendChild(jmCss);
