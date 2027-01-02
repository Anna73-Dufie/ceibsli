/* CEIBS Africa Flow · Files: upload, folders, attach to projects, same privacy as the rest of Flow */
"use strict";

Object.assign(ICON, { files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' });
Object.assign(S, { files: [], fFilter: "all", fFolder: "", fQ: "", fUp: null });
const F_BUCKET = "flow-files";
const F_SCOPE = { dept: ["My department", "blue"], all: ["Whole office", "green"], private: ["Just me and my manager", "grey"] };
const F_FOLDERS = ["Brochures", "Proposals", "Programme documents", "Reports", "Policies and handbook", "Templates", "Finance", "Photos", "Other"];

async function fLoad() { const { data } = await sb.from("hub_files").select("*").order("created_at", { ascending: false }).limit(1000); S.files = data || []; }
const _loadAllF = loadAll; loadAll = async function () { await _loadAllF(); try { await fLoad(); } catch (_) { } };
const _subF = subscribe; subscribe = function () { _subF(); sb.channel("hub-files").on("postgres_changes", { event: "*", schema: "public", table: "hub_files" }, p => { upsert(S.files, p); soon(); }).subscribe(); };

const _NAVF = NAV;
NAV = function () { const L = _NAVF(), i = L.findIndex(x => x[0] === "reports"); L.splice(i >= 0 ? i + 1 : 4, 0, ["files", "Files"]); return L; };
const _vOverviewF = vOverview;
vOverview = function () { return S.view === "files" ? vFiles() : _vOverviewF(); };

const fSize = n => !n ? "" : n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB";
const fExt = f => (f.name.split(".").pop() || "").toLowerCase();
function fType(f) {
  const e = fExt(f);
  if (e === "pdf") return ["PDF", "#C8102E", "#FDECEE"];
  if (["doc", "docx", "rtf", "odt", "txt"].includes(e)) return ["DOC", "#1F5FAE", "#EAF2FC"];
  if (["xls", "xlsx", "csv", "ods"].includes(e)) return ["XLS", "#15803D", "#E8F6EE"];
  if (["ppt", "pptx", "key", "odp"].includes(e)) return ["PPT", "#C2410C", "#FFF1E6"];
  if (["png", "jpg", "jpeg", "gif", "webp", "heic", "svg"].includes(e)) return ["IMG", "#7C3AED", "#F3E8FF"];
  if (["mp4", "mov", "avi", "webm"].includes(e)) return ["VID", "#DB2777", "#FCE7F3"];
  if (["zip", "rar", "7z"].includes(e)) return ["ZIP", "#475569", "#EEF2F7"];
  return [e.toUpperCase().slice(0, 4) || "FILE", "#475569", "#EEF2F7"];
}
const fBadge = (f, big) => { const [l, c, bg] = fType(f); return `<span class="f-badge${big ? " big" : ""}" style="color:${c};background:${bg}">${ic("doc")}<b>${l}</b></span>`; };
const fProj = id => (S.projects || []).find(p => p.id === id);
const fMine = f => f.owner === S.me;
const fCanEdit = f => fMine(f) || isAdmin();
const fAgo = ts => { const m = Math.round((Date.now() - new Date(ts)) / 6e4); return m < 60 ? Math.max(1, m) + "m ago" : m < 1440 ? Math.round(m / 60) + "h ago" : m < 10080 ? Math.round(m / 1440) + "d ago" : fmtY(ts.slice(0, 10)); };

function fList() {
  const me = P(S.me), q = S.fQ.toLowerCase();
  return S.files.filter(f => {
    if (S.fFilter === "mine" && !fMine(f)) return false;
    if (S.fFilter === "dept" && !(f.scope === "dept" && f.dept === me.dept)) return false;
    if (S.fFilter === "all" ) { /* everything I can see */ }
    if (S.fFilter === "office" && f.scope !== "all") return false;
    if (S.fFilter === "projects" && !f.project_id) return false;
    if (S.fFolder && (f.folder || "Other") !== S.fFolder) return false;
    if (q && !(`${f.name} ${f.folder || ""} ${f.note || ""} ${P(f.owner).short} ${fProj(f.project_id)?.title || ""}`).toLowerCase().includes(q)) return false;
    return true;
  });
}

function fCard(f) {
  const pj = fProj(f.project_id), sc = F_SCOPE[f.scope] || F_SCOPE.dept;
  return `<div class="f-card">
    <button class="f-top" data-fopen="${f.id}" aria-label="Open ${esc(f.name)}">${fBadge(f, true)}</button>
    <div class="f-body"><button class="f-name" data-fopen="${f.id}" title="${esc(f.name)}">${esc(f.name)}</button>
     <div class="f-meta">${fSize(f.size)}${f.folder ? ` · ${esc(f.folder)}` : ""}</div>
     <div class="f-tags"><span class="pill ${sc[1]}"><i></i>${f.scope === "dept" ? esc(f.dept || "Department") : sc[0]}</span>${pj ? `<span class="chip sm">${esc(pj.title)}</span>` : ""}</div>
     ${f.note ? `<p class="f-note">${esc(f.note)}</p>` : ""}
     <div class="f-foot"><span class="who">${av(f.owner, "xs")}<span>${esc(P(f.owner).short)} · ${fAgo(f.created_at)}</span></span>
      <span class="f-acts"><button class="k-ib" data-fdl="${f.id}" title="Download" aria-label="Download">↓</button>${fCanEdit(f) ? `<button class="k-ib" data-fedit="${f.id}" title="Edit" aria-label="Edit">✎</button>` : ""}</span></div></div></div>`;
}

function vFiles() {
  const me = P(S.me), L = fList(), all = S.files;
  const folders = [...new Set([...F_FOLDERS, ...all.map(f => f.folder || "Other")])].map(n => [n, all.filter(f => (f.folder || "Other") === n).length]).filter(([n, c]) => c || F_FOLDERS.includes(n));
  const used = all.filter(fMine).reduce((a, f) => a + (f.size || 0), 0), tot = all.reduce((a, f) => a + (f.size || 0), 0);
  const chips = [["all", "All I can see"], ["dept", me.dept ? esc(me.dept) : "My department"], ["office", "Whole office"], ["projects", "Projects"], ["mine", "Uploaded by me"]];
  const recent = all.slice(0, 4);
  return `<div class="head"><div><h1>Files</h1><p>Documents for your department and projects, in one place. You see what your team can see; HR and Prof see everything.</p></div>
    <button class="btn red" data-fnew="1">${ic("arrow")}Upload files</button></div>
   <div class="ws-stats">
    ${wsStat(`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">${ICON.files}</svg>`, "var(--red-soft)", "var(--red)", all.length, "Files you can see")}
    ${wsStat("📁", "var(--blue-soft)", "var(--blue)", folders.filter(x => x[1]).length, "Folders in use")}
    ${wsStat("⬆", "var(--green-soft)", "var(--green)", all.filter(fMine).length, "Uploaded by you", fSize(used) || "0 KB")}
    ${wsStat("🗂", "#F3E8FF", "#7C3AED", all.filter(f => f.project_id).length, "Linked to projects", isAdmin() ? fSize(tot) + " in total" : "")}</div>
   <div class="f-drop" data-fnew="1" id="f-drop"><b>Drag files here to upload</b><span>or click to choose · PDF, Word, Excel, PowerPoint, images · up to 50 MB each</span></div>
   <div class="f-wrap"><aside class="card f-side"><h2 class="ch" style="font-size:15px;margin-bottom:8px">Folders</h2>
     <button class="f-fold ${!S.fFolder ? "on" : ""}" data-ffold="">All folders<span>${all.length}</span></button>
     ${folders.map(([n, c]) => `<button class="f-fold ${S.fFolder === n ? "on" : ""}" data-ffold="${esc(n)}">${esc(n)}<span>${c}</span></button>`).join("")}
     ${recent.length ? `<h2 class="ch" style="font-size:15px;margin:18px 0 8px">Recently added</h2>${recent.map(f => `<button class="f-rec" data-fopen="${f.id}">${fBadge(f)}<span><b>${esc(f.name)}</b><small>${esc(P(f.owner).short)} · ${fAgo(f.created_at)}</small></span></button>`).join("")}` : ""}
    </aside>
    <section style="min-width:0"><div class="f-bar"><div class="chips">${chips.map(([k, l]) => `<button class="chip ${S.fFilter === k ? "on" : ""}" data-ffilter="${k}">${l}</button>`).join("")}</div>
      <input class="input f-q" id="f-q" placeholder="Search files…" value="${esc(S.fQ)}" autocomplete="off"></div>
     ${L.length ? `<div class="f-grid">${L.map(fCard).join("")}</div>` : `<div class="card f-empty"><div class="f-empty-ic">${ic("files")}</div><h3>${all.length ? "No files match" : "No files yet"}</h3><p class="muted">${all.length ? "Try another folder or filter." : "Upload brochures, proposals, reports or the staff handbook. Your department will see them straight away."}</p>${all.length ? "" : `<button class="btn red" data-fnew="1" style="margin-top:12px">Upload the first file</button>`}</div>`}
    </section></div>`;
}

function fForm(f, picked) {
  const isNew = !f.id, pj = typeof myProjects === "function" ? myProjects() : [];
  const scopes = Object.entries(F_SCOPE).filter(([k]) => k !== "all" || isAdmin());
  return drawerWrap("Files", isNew ? "Upload files" : "Edit file", `<form class="form2" id="fform">
    ${isNew ? `<div class="field full"><label for="f-in">Files</label><label class="f-pick" for="f-in"><b>${picked && picked.length ? plural(picked.length, "file") + " chosen" : "Choose files"}</b><span>${picked && picked.length ? picked.map(x => esc(x.name)).join(", ") : "You can pick several at once. Up to 50 MB each."}</span></label><input id="f-in" type="file" multiple hidden></div>`
      : `<div class="field full"><label for="f-name">File name</label><input class="input" id="f-name" value="${esc(f.name)}"></div>`}
    <div class="field"><label for="f-folder">Folder</label><input class="input" id="f-folder" list="f-folders" value="${esc(f.folder || "")}" placeholder="e.g. Brochures"><datalist id="f-folders">${[...new Set([...F_FOLDERS, ...S.files.map(x => x.folder).filter(Boolean)])].map(n => `<option>${esc(n)}</option>`).join("")}</datalist></div>
    <div class="field"><label for="f-scope">Who can see it</label><select class="select" id="f-scope">${scopes.map(([k, [l]]) => `<option value="${k}" ${k === (f.scope || "dept") ? "selected" : ""}>${k === "dept" ? esc(P(S.me).dept || "My department") : l}</option>`).join("")}</select></div>
    <div class="field full"><label for="f-proj">Link to a project (optional)</label><select class="select" id="f-proj"><option value="">No project</option>${pj.map(p => `<option value="${p.id}" ${p.id === f.project_id ? "selected" : ""}>${esc(p.title)}</option>`).join("")}</select><p class="muted" style="font-size:12px;margin-top:4px">Everyone on the project can see linked files, whatever their department.</p></div>
    <div class="field full"><label for="f-note">Note (optional)</label><input class="input" id="f-note" value="${esc(f.note || "")}" placeholder="e.g. Final version approved by Prof"></div>
    <div class="err full" id="f-err"></div><div class="full f-prog" id="f-prog"></div>
    <div class="full" style="display:flex;gap:8px"><button class="btn red" type="button" data-fsave="${f.id || ""}">${isNew ? "Upload" : "Save"}</button><button class="btn" type="button" data-close="1">Cancel</button>${!isNew && fCanEdit(f) ? `<button class="btn" type="button" style="margin-left:auto;border-color:var(--red);color:var(--red)" data-fdel="${f.id}">Delete</button>` : ""}</div>
  </form>`);
}

async function fUrl(f, dl) { const { data, error } = await sb.storage.from(F_BUCKET).createSignedUrl(f.path, 600, dl ? { download: f.name } : undefined); if (error) { toast(error.message); return null; } return data.signedUrl; }
const fSafe = n => n.normalize("NFKD").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "_").slice(-120) || "file";

async function fUpload(files) {
  const me = P(S.me), g = id => ($("#" + id) || {}).value || "", err = $("#f-err"), pr = $("#f-prog");
  if (!files || !files.length) return err.textContent = "Choose at least one file.";
  const big = [...files].find(x => x.size > 52428800); if (big) return err.textContent = `${big.name} is over 50 MB.`;
  const row = { folder: g("f-folder").trim() || null, scope: g("f-scope") || "dept", project_id: g("f-proj") || null, note: g("f-note").trim() || null, dept: me.dept || null };
  let done = 0; const btn = $("[data-fsave]"); if (btn) btn.disabled = true;
  for (const file of files) {
    pr.textContent = `Uploading ${done + 1} of ${files.length}: ${file.name}…`;
    const path = `${S.me}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}-${fSafe(file.name)}`;
    const up = await sb.storage.from(F_BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false });
    if (up.error) { err.textContent = `${file.name}: ${up.error.message}`; if (btn) btn.disabled = false; return; }
    const { data, error } = await sb.from("hub_files").insert({ ...row, name: file.name, path, size: file.size, mime: file.type || null, owner: S.me }).select().single();
    if (error) { await sb.storage.from(F_BUCKET).remove([path]); err.textContent = error.message; if (btn) btn.disabled = false; return; }
    if (!S.files.some(x => x.id === data.id)) S.files.unshift(data); done++;
  }
  S.fUp = null; closeDrawer(); if (S.view !== "files") go("files"); else render(); toast(`${plural(done, "file")} uploaded`);
}

function fBindInput() { const i = $("#f-in"); if (i) i.onchange = () => { const g = id => ($("#" + id) || {}).value || ""; const keep = { folder: g("f-folder"), scope: g("f-scope"), project_id: g("f-proj"), note: g("f-note") }; S.fUp = [...(S.fUp || []), ...i.files]; $("#sheet").innerHTML = fForm(keep, S.fUp); fBindInput(); }; }
function fOpenUpload(list) { S.fUp = list || null; $("#sheet").innerHTML = fForm({}, S.fUp); fBindInput(); }

document.addEventListener("click", async e => {
  const t = e.target.closest("[data-fnewp],[data-fnew],[data-fopen],[data-fdl],[data-fedit],[data-fsave],[data-fdel],[data-ffilter],[data-ffold]"); if (!t) return; const d = t.dataset;
  if (d.fnew) { e.preventDefault(); return fOpenUpload(); }
  if (d.fnewp) { S.fUp = null; $("#sheet").innerHTML = fForm({ project_id: d.fnewp, scope: "dept" }, null); fBindInput(); return; }
  if (d.ffilter) { S.fFilter = d.ffilter; return render(); }
  if (d.ffold !== undefined) { S.fFolder = d.ffold; return render(); }
  const f = S.files.find(x => x.id === (d.fopen || d.fdl || d.fedit || d.fdel));
  if (d.fopen && f) { const w = window.open("", "_blank"); const u = await fUrl(f); if (u && w) w.location = u; else if (w) w.close(); return; }
  if (d.fdl && f) { const u = await fUrl(f, true); if (u) { const a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); } return; }
  if (d.fedit && f) { $("#sheet").innerHTML = fForm(f); return; }
  if (d.fdel && f) {
    if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.textContent = "Tap again to delete"; return; }
    const { error } = await sb.from("hub_files").delete().eq("id", f.id); if (error) return toast(error.message);
    await sb.storage.from(F_BUCKET).remove([f.path]); S.files = S.files.filter(x => x.id !== f.id); closeDrawer(); render(); toast("File deleted"); return;
  }
  if (d.fsave !== undefined) {
    if (!d.fsave) return fUpload(S.fUp);
    const g = id => $("#" + id).value.trim(), patch = { name: g("f-name") || f?.name, folder: g("f-folder") || null, scope: g("f-scope"), project_id: g("f-proj") || null, note: g("f-note") || null };
    const { data, error } = await sb.from("hub_files").update(patch).eq("id", d.fsave).select().single(); if (error) return $("#f-err").textContent = error.message;
    const i = S.files.findIndex(x => x.id === data.id); if (i >= 0) S.files[i] = data; closeDrawer(); render(); toast("Saved");
  }
});
document.addEventListener("input", e => { if (e.target.id === "f-q") { S.fQ = e.target.value; render(); } });
["dragover", "dragenter"].forEach(ev => document.addEventListener(ev, e => { const z = e.target.closest && e.target.closest("#f-drop"); if (z) { e.preventDefault(); z.classList.add("over"); } }));
document.addEventListener("dragleave", e => { const z = e.target.closest && e.target.closest("#f-drop"); if (z) z.classList.remove("over"); });
document.addEventListener("drop", e => { const z = e.target.closest && e.target.closest("#f-drop"); if (!z) return; e.preventDefault(); z.classList.remove("over"); const L = [...(e.dataTransfer?.files || [])]; if (L.length) fOpenUpload(L); });

/* Files on a project card */
function fForProject(id) { const L = S.files.filter(f => f.project_id === id); return L.length ? `<div class="f-mini">${L.slice(0, 6).map(f => `<button class="f-rec" data-fopen="${f.id}">${fBadge(f)}<span><b>${esc(f.name)}</b><small>${esc(P(f.owner).short)} · ${fAgo(f.created_at)}</small></span></button>`).join("")}</div>` : ""; }

/* Ask Flow can find files */
if (typeof askContext === "function") { const _askCtxF = askContext; askContext = function () { return _askCtxF() + "\nFILES I CAN SEE (Files page):\n" + S.files.slice(0, 80).map(f => `- ${f.name} · folder ${f.folder || "Other"} · ${f.scope === "all" ? "whole office" : f.scope === "dept" ? f.dept || "department" : "private"}${fProj(f.project_id) ? " · project " + fProj(f.project_id).title : ""} · uploaded by ${P(f.owner).short} on ${f.created_at.slice(0, 10)}`).join("\n"); }; }
