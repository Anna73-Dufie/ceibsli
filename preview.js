/* CEIBS Africa Flow · "Preview as": admins see the whole Hub exactly as another person does, read-only */
"use strict";

S.preview = null; S.realMe = null;
const PV_MSG = "You're previewing as someone else, so changes are switched off.";
function pvBlocked() {
  const res = { data: null, error: { message: PV_MSG } };
  const p = new Proxy(function () { }, { get(_, k) { if (k === "then") return (a, b) => Promise.resolve(res).then(a, b); return () => p; }, apply() { return p; } });
  return p;
}
/* while previewing, every write is stopped before it reaches the database */
const _from = sb.from.bind(sb);
sb.from = function (t) { const q = _from(t); if (!S.preview) return q; for (const m of ["insert", "update", "upsert", "delete"]) q[m] = () => { toast(PV_MSG); return pvBlocked(); }; return q; };
const _rpc = sb.rpc.bind(sb);
sb.rpc = function (...a) { if (S.preview) { toast(PV_MSG); return pvBlocked(); } return _rpc(...a); };

const pcss = document.createElement("style");
pcss.textContent = `.pv-bar{position:sticky;top:0;z-index:40;background:#7C2D12;color:#fff;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:10px 18px;font-size:13.5px}
.pv-bar b{font-weight:700}.pv-bar button{border:0;border-radius:999px;padding:6px 14px;font:inherit;font-weight:650;cursor:pointer;background:#fff;color:#7C2D12}
.pv-pick{display:flex;align-items:center;gap:6px}.pv-pick select{height:36px;border-radius:10px;border:1px solid var(--line);padding:0 10px;font:inherit;font-size:13px;background:#fff;max-width:220px}
.pv-on .main{outline:4px solid #EA580C;outline-offset:-4px}`;
document.head.appendChild(pcss);

function pvAccess(k) {
  const p = P(k), mgr = S.people.filter(x => x.manager === k).map(x => x.short);
  return [p.access === "admin" ? "Admin: sees every department, every KPI and every handoff" : mgr.length ? `Line manager of ${mgr.join(", ")}: sees their KPIs, handoffs and weekly reports` : "Sees only their own KPIs, handoffs and reports",
    p.fees ? "can see Students & fees" : "no access to Students & fees"].join(" · ");
}
const _renderPv = render;
/* arriving from CEIBS Africa HR while previewing someone: ?as=<email or key> opens Flow already previewing them (admins only) */
let _asDone = false;
render = function () {
  if (!S.me) return _renderPv();
  if (!_asDone && S.people.length) {
    _asDone = true;
    try {
      const u = new URL(location.href), as = (u.searchParams.get("as") || "").toLowerCase();
      if (as && P(S.me).access === "admin") {
        const p = S.people.find(x => x.key === as || (x.email || "").toLowerCase() === as || (x.alt_emails || []).map(e => e.toLowerCase()).includes(as));
        if (p && p.key !== S.me) { S.preview = p.key; S.kpiFor = null; S.view = "board"; }
        else if (!p) setTimeout(() => toast("That person isn't set up in Flow yet, so you're seeing your own view. Add them under People."), 400);
      }
      if (as) { u.searchParams.delete("as"); history.replaceState(null, "", u.pathname + u.search + (u.hash || "#board")); }
    } catch (_) { }
  }
  const real = S.me; S.realMe = real; const k = S.preview && S.people.some(p => p.key === S.preview) ? S.preview : null;
  if (!k) { S.preview = null; _renderPv(); return pvAfter(real, null); }
  const save = { todos: S.todos, me: S.me, kpis: S.kpis, handoffs: S.handoffs, reports: S.reports, students: S.students, accounts: S.accounts, resets: S.resets, viewAs: S.viewAs, kpiFor: S.kpiFor };
  const pk = P(k), admin = pk.access === "admin", sees = o => admin || o === k || P(o).manager === k;
  S.me = k; S.viewAs = null;
  const tl = (S.tlinks || []).filter(l => l.viewer === k).map(l => l.dept), team = o => { const d = P(o).dept; return !!d && (d === pk.dept || tl.includes(d)); };
  S.kpis = (save.kpis || []).filter(x => sees(x.owner) || team(x.owner));
  S.handoffs = (save.handoffs || []).filter(h => h.waiting === k || h.on_whom === k || h.created_by === k || sees(h.waiting) || sees(h.on_whom));
  S.reports = (save.reports || []).filter(r => r.owner === k || P(r.owner).manager === k);
  S.todos = (save.todos || []).filter(t => sees(t.owner) || t.helper === k);
  if (!pk.fees) S.students = [];
  if (!admin) { S.accounts = []; S.resets = []; }
  if (S.kpiFor && !sees(S.kpiFor)) S.kpiFor = null;
  try { _renderPv(); } finally { const kf = S.kpiFor; Object.assign(S, save); S.kpiFor = kf; S.me = real; }
  pvAfter(real, k);
};
function pvAfter(real, k) {
  const admin = P(real).access === "admin"; document.body.classList.toggle("pv-on", !!k);
  if (!admin) return;
  const main = document.querySelector(".main"); if (!main) return;
  if (k) {
    main.insertAdjacentHTML("afterbegin", `<div class="pv-bar"><span>👁 Previewing as <b>${esc(P(k).name)}</b> (${esc(P(k).title)}). This is exactly what ${esc(P(k).short)} sees. ${esc(pvAccess(k))}. Changes are switched off.</span><span style="flex:1"></span><button data-pvexit="1">Back to my view</button></div>`);
  }
  const top = document.querySelector(".top .sp");
  if (top && !document.getElementById("pvSel")) top.insertAdjacentHTML("afterend", `<div class="pv-pick"><label class="sr" for="pvSel">Preview as</label><select id="pvSel"><option value="">👁 Preview as…</option>${S.people.filter(p => p.key !== real).map(p => `<option value="${p.key}" ${k === p.key ? "selected" : ""}>${esc(p.short)} · ${esc(p.title)}</option>`).join("")}</select></div>`);
}
document.addEventListener("change", e => { if (e.target.id === "pvSel") { S.preview = e.target.value || null; S.kpiFor = null; S.view = "board"; render(); window.scrollTo(0, 0); } });
document.addEventListener("click", e => { if (e.target.closest("[data-pvexit]")) { S.preview = null; S.kpiFor = null; render(); window.scrollTo(0, 0); } }, true);
/* the older "See someone's Home" buttons now open the full preview */
viewAsBar = () => "";
document.addEventListener("click", e => { const b = e.target.closest("[data-viewas]"); if (!b) return; e.stopPropagation(); e.preventDefault(); S.viewAs = null; S.preview = b.dataset.viewas || null; S.kpiFor = null; S.view = "board"; render(); window.scrollTo(0, 0); }, true);
