/* CEIBS Africa Flow · Give someone work: a manager or Prof pastes a list, picks the person and what it sits under */
"use strict";

const asCan = () => isAdmin() || S.people.some(p => p.manager === S.me || p.manager2 === S.me);
const asPeople = () => orgPeople().filter(p => p.key !== S.me && (isAdmin() || p.manager === S.me || p.manager2 === S.me));
const asProjectsOf = k => (S.projects || []).filter(p => p.status !== "done" && (p.owner === k || p.sponsor === k || (p.members || []).includes(k)));
const asSessionsSoon = () => (S.sessions || []).filter(s => s.kind !== "holiday" && (s.end_date || s.start_date) >= TODAY && s.start_date <= addDays(TODAY, 120)).sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 30);
const asLabelSess = s => `${s.programme}${s.short ? " · " + s.short : ""}`;

function asUnder(k, cur) {
  const pj = asProjectsOf(k), ss = asSessionsSoon();
  const own = [...new Set(S.todos.filter(t => t.owner === k && t.status !== "done" && t.project).map(t => t.project))].filter(x => !pj.some(p => p.title === x) && !ss.some(s => asLabelSess(s) === x));
  return `<option value="">General (no project)</option>
    ${pj.length ? `<optgroup label="Their current projects">${pj.map(p => `<option ${cur === p.title ? "selected" : ""}>${esc(p.title)}</option>`).join("")}</optgroup>` : ""}
    ${own.length ? `<optgroup label="Other work they're doing">${own.map(x => `<option ${cur === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</optgroup>` : ""}
    ${ss.length ? `<optgroup label="Programmes coming up">${ss.map(s => `<option ${cur === asLabelSess(s) ? "selected" : ""}>${esc(asLabelSess(s))}</option>`).join("")}</optgroup>` : ""}
    <option value="__new">+ A new project…</option>`;
}
function asLoad(k) {
  const open = S.todos.filter(t => t.owner === k && t.status !== "done"), late = open.filter(t => t.due && t.due < TODAY).length;
  const pj = asProjectsOf(k), soon = (S.tasks || []).filter(t => (t.owner === k || t.co_owner === k) && t.status !== "done" && t.due >= TODAY && t.due <= addDays(TODAY, 14)).length;
  return `<div class="as-load">${av(k, "sm")}<div><b>${esc(P(k).name || P(k).short)}</b><span>${esc(P(k).title || "")}</span></div>
    <div class="as-nums"><span><b>${open.length}</b> open to-dos${late ? ` · <em>${late} late</em>` : ""}</span><span><b>${soon}</b> programme tasks in the next 2 weeks</span><span><b>${pj.length}</b> current project${pj.length === 1 ? "" : "s"}${pj.length ? ": " + pj.map(p => esc(p.title)).join(", ") : ""}</span></div></div>`;
}
function asForm(k) {
  const L = asPeople(); k = k || S.asWho || (L[0] && L[0].key);
  S.asWho = k;
  return drawerWrap("Give someone work", "Add tasks for a colleague", `<form class="form2" id="asform">
    <div class="field full"><label for="as-who">Who is it for?</label><select class="select" id="as-who">${L.map(p => `<option value="${p.key}" ${p.key === k ? "selected" : ""}>${esc(p.short)} · ${esc(p.dept || p.title || "")}</option>`).join("")}</select></div>
    <div class="full" id="as-load">${k ? asLoad(k) : ""}</div>
    <div class="field full"><label for="as-list">The tasks, one per line</label><textarea class="input" id="as-list" rows="7" placeholder="Paste the list here. Each line becomes one task.\ne.g.\nDraft the AMP cohort report\nConfirm Lagos venue for ODP\nSend faculty bios to Marketing"></textarea><p class="muted" style="font-size:12px;margin-top:4px" id="as-count">Bullets, numbers and dashes at the start of a line are removed for you.</p></div>
    <div class="field full"><label for="as-under">What does this come under?</label><select class="select" id="as-under">${k ? asUnder(k) : ""}</select><input class="input" id="as-new" placeholder="Name of the new project, e.g. 20th anniversary" style="display:none;margin-top:6px"></div>
    <div class="field"><label for="as-due">Due by</label><input class="input" type="date" id="as-due" value="${addDays(TODAY, 7)}"></div>
    <div class="field"><label for="as-pri">Priority</label><select class="select" id="as-pri"><option value="high">High</option><option value="medium" selected>Medium</option><option value="low">Low</option></select></div>
    <div class="field full"><label for="as-note">Note for them (optional)</label><input class="input" id="as-note" placeholder="e.g. From the board meeting. Ask me if anything is unclear."></div>
    <div class="err full" id="as-err"></div>
    <div class="full" style="display:flex;gap:8px"><button class="btn red" type="button" data-assave="1">Add to their to-do board</button><button class="btn" type="button" data-close="1">Cancel</button></div>
  </form>`);
}
const asLines = () => (($("#as-list") || {}).value || "").split(/\r?\n/).map(x => x.replace(/^\s*(?:[-–—•*·▪●]|\d+[.)]|\(?[a-z]\))\s*/i, "").trim()).filter(Boolean);

document.addEventListener("click", async e => {
  const b = e.target.closest("[data-asnew],[data-assave]"); if (!b) return;
  if (b.dataset.asnew !== undefined) { if (!asCan()) return toast("Only line managers and Prof can give work to others."); $("#sheet").innerHTML = asForm(b.dataset.asnew || null); return; }
  const k = $("#as-who").value, lines = asLines(); let under = $("#as-under").value;
  if (under === "__new") under = $("#as-new").value.trim();
  if (!lines.length) return $("#as-err").textContent = "Paste at least one task.";
  if (lines.length > 40) return $("#as-err").textContent = "That's more than 40 lines. Split it into two lists.";
  const rows = lines.map((title, i) => ({ owner: k, created_by: S.me, title: title.slice(0, 300), project: under || null, due: $("#as-due").value || null, priority: $("#as-pri").value, status: "todo", note: $("#as-note").value.trim() || null, sort: i }));
  b.disabled = true;
  const { data, error } = await sb.from("hub_todos").insert(rows).select(); if (error) { b.disabled = false; return $("#as-err").textContent = error.message; }
  for (const x of data) if (!S.todos.some(y => y.id === x.id)) S.todos.push(x);
  closeDrawer(); render(); toast(`${plural(data.length, "task")} added to ${P(k).short}'s board${under ? " under " + under : ""}`);
});
document.addEventListener("change", e => {
  if (e.target.id === "as-who") { S.asWho = e.target.value; $("#as-load").innerHTML = asLoad(S.asWho); $("#as-under").innerHTML = asUnder(S.asWho); $("#as-new").style.display = "none"; }
  if (e.target.id === "as-under") $("#as-new").style.display = e.target.value === "__new" ? "block" : "none";
});
document.addEventListener("input", e => { if (e.target.id === "as-list") { const n = asLines().length; $("#as-count").textContent = n ? `${plural(n, "task")} will be added.` : "Bullets, numbers and dashes at the start of a line are removed for you."; } });

/* The button on My workspace, and on Team Progress */
const _renderAs = render;
render = function () {
  _renderAs();
  if (!asCan()) return;
  const r = document.querySelector(".ws-hero-r");
  if (r && !r.querySelector("[data-asnew]")) r.insertAdjacentHTML("beforeend", `<button class="btn" data-asnew="">Give someone work</button>`);
  if (S.view === "team") { const h = document.querySelector(".page .head"); if (h && !h.querySelector("[data-asnew]")) h.insertAdjacentHTML("beforeend", `<button class="btn red" data-asnew="">Give someone work</button>`); }
};

const asCss = document.createElement("style");
asCss.textContent = `.as-load{display:flex;gap:12px;align-items:flex-start;background:#F6F7FB;border-radius:14px;padding:12px 14px;margin-bottom:4px}.as-load>div:first-of-type b{display:block;font-size:14px}.as-load>div:first-of-type span{font-size:12px;color:var(--mute)}
.as-nums{margin-left:auto;display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--mute);text-align:right;max-width:60%}.as-nums b{color:var(--ink)}.as-nums em{color:var(--red);font-style:normal;font-weight:700}
.kb-from{background:#EEF2FB;color:#1F3B73;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:650}`;
document.head.appendChild(asCss);
