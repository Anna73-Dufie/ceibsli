/* CEIBS Africa Flow · Files: upload, photos, receipts, voice notes with transcripts, sharing with people, folders, project files */
"use strict";

Object.assign(ICON, { files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' });
Object.assign(S, { files: [], fshares: [], fFilter: "all", fFolder: "", fQ: "", fUp: null, fKind: "file", fThumb: {}, fRec: null });
const F_BUCKET = "flow-files";
const F_SCOPE = { dept: ["My department", "blue"], all: ["Whole office", "green"], private: ["Only me, my manager and people I share with", "grey"] };
const F_FOLDERS = ["Brochures", "Proposals", "Programme documents", "Reports", "Receipts", "Meeting recordings", "Policies and handbook", "Templates", "Finance", "Photos", "Other"];
const F_KIND = { file: "File", photo: "Photo", audio: "Voice note", receipt: "Receipt" };

async function fLoad() {
  const [a, b] = await Promise.all([sb.from("hub_files").select("*").order("created_at", { ascending: false }).limit(1000), sb.from("hub_folder_shares").select("*")]);
  S.files = a.data || []; S.fshares = b.data || [];
}
const _loadAllF = loadAll; loadAll = async function () { await _loadAllF(); try { await fLoad(); } catch (_) { } };
const _subF = subscribe; subscribe = function () { _subF(); sb.channel("hub-files").on("postgres_changes", { event: "*", schema: "public", table: "hub_files" }, p => { upsert(S.files, p); soon(); }).on("postgres_changes", { event: "*", schema: "public", table: "hub_folder_shares" }, p => { upsert(S.fshares, p); soon(); }).subscribe(); };

const _NAVF = NAV;
NAV = function () { const L = _NAVF(), i = L.findIndex(x => x[0] === "reports"); L.splice(i >= 0 ? i + 1 : 4, 0, ["files", "Files" + (fSharedNew() ? `<span class="n">${fSharedNew()}</span>` : "")]); return L; };
const _vOverviewF = vOverview;
vOverview = function () { return S.view === "files" ? vFiles() : _vOverviewF(); };

/* ---------- helpers ---------- */
const fSize = n => !n ? "" : n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB";
const fExt = f => (String(f.name).split(".").pop() || "").toLowerCase();
const fIsImg = f => /^image\//.test(f.mime || "") || ["png", "jpg", "jpeg", "gif", "webp", "heic", "svg"].includes(fExt(f));
const fIsAud = f => /^audio\//.test(f.mime || "") || ["mp3", "m4a", "wav", "webm", "ogg", "aac", "oga", "opus"].includes(fExt(f)) || f.kind === "audio";
function fType(f) {
  const e = fExt(f);
  if (f.kind === "receipt") return ["RCPT", "#B45309", "#FEF4E4"];
  if (fIsAud(f)) return ["AUDIO", "#0F766E", "#E6F6F4"];
  if (e === "pdf") return ["PDF", "#C8102E", "#FDECEE"];
  if (["doc", "docx", "rtf", "odt", "txt"].includes(e)) return ["DOC", "#1F5FAE", "#EAF2FC"];
  if (["xls", "xlsx", "csv", "ods"].includes(e)) return ["XLS", "#15803D", "#E8F6EE"];
  if (["ppt", "pptx", "key", "odp"].includes(e)) return ["PPT", "#C2410C", "#FFF1E6"];
  if (fIsImg(f)) return ["IMG", "#7C3AED", "#F3E8FF"];
  if (["mp4", "mov", "avi"].includes(e)) return ["VID", "#DB2777", "#FCE7F3"];
  if (["zip", "rar", "7z"].includes(e)) return ["ZIP", "#475569", "#EEF2F7"];
  return [e.toUpperCase().slice(0, 4) || "FILE", "#475569", "#EEF2F7"];
}
const F_SVG = { mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>', rcpt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>' };
const fi = k => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${F_SVG[k]}</svg>`;
const fBadge = (f, big) => { const [l, c, bg] = fType(f); return `<span class="f-badge${big ? " big" : ""}" style="color:${c};background:${bg}">${f.kind === "receipt" ? fi("rcpt") : fIsAud(f) ? fi("mic") : ic("doc")}<b>${l}</b></span>`; };
const fProj = id => (S.projects || []).find(p => p.id === id);
const fMine = f => f.owner === S.me;
const fCanEdit = f => fMine(f) || isAdmin();
const fAgo = ts => { const m = Math.round((Date.now() - new Date(ts)) / 6e4); return m < 60 ? Math.max(1, m) + "m ago" : m < 1440 ? Math.round(m / 60) + "h ago" : m < 10080 ? Math.round(m / 1440) + "d ago" : fmtY(ts.slice(0, 10)); };
const fFolderShare = f => S.fshares.find(s => s.owner === f.owner && s.folder === (f.folder || "Other"));
const fSharedToMe = f => !fMine(f) && ((f.shared_with || []).includes(S.me) || (fFolderShare(f)?.people || []).includes(S.me));
const fSharedNew = () => S.files.filter(f => fSharedToMe(f) && Date.now() - new Date(f.created_at) < 3 * 864e5).length;
const fPeople = () => orgPeople().filter(p => p.key !== S.me);
const fMoney = f => f.amount != null ? `${f.currency || "GHS"} ${Number(f.amount).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "";

function fList() {
  const me = P(S.me), q = S.fQ.toLowerCase();
  return S.files.filter(f => {
    if (S.fFilter === "mine" && !fMine(f)) return false;
    if (S.fFilter === "shared" && !fSharedToMe(f)) return false;
    if (S.fFilter === "dept" && !(f.scope === "dept" && f.dept === me.dept)) return false;
    if (S.fFilter === "office" && f.scope !== "all") return false;
    if (S.fFilter === "projects" && !f.project_id) return false;
    if (S.fFilter === "media" && !(fIsImg(f) || fIsAud(f))) return false;
    if (S.fFolder && (f.folder || "Other") !== S.fFolder) return false;
    if (q && !(`${f.name} ${f.folder || ""} ${f.note || ""} ${f.vendor || ""} ${f.transcript || ""} ${P(f.owner).short} ${fProj(f.project_id)?.title || ""}`).toLowerCase().includes(q)) return false;
    return true;
  });
}
function fWho(f) {
  if (f.scope === "all") return ["Whole office", "green"];
  const n = (f.shared_with || []).length + (fFolderShare(f)?.people || []).length;
  if (f.scope === "dept") return [(f.dept || "Department") + (n ? ` + ${n}` : ""), "blue"];
  return [n ? `Shared with ${n}` : "Private", "grey"];
}

/* ---------- cards ---------- */
function fCard(f) {
  const pj = fProj(f.project_id), w = fWho(f), th = S.fThumb[f.id];
  const top = fIsImg(f) ? `<button class="f-top img" data-fview="${f.id}" aria-label="Open ${esc(f.name)}" data-thumb="${f.id}">${th ? `<img src="${esc(th)}" alt="">` : fBadge(f, true)}</button>` : `<button class="f-top" data-fview="${f.id}" aria-label="Open ${esc(f.name)}">${fBadge(f, true)}</button>`;
  return `<div class="f-card">${top}
    <div class="f-body"><button class="f-name" data-fview="${f.id}" title="${esc(f.name)}">${esc(f.name)}</button>
     <div class="f-meta">${f.kind === "receipt" ? `<b style="color:var(--ink)">${fMoney(f)}</b>${f.vendor ? " · " + esc(f.vendor) : ""}${f.spent_on ? " · " + fmt(f.spent_on) : ""}` : `${fSize(f.size)}${f.folder ? ` · ${esc(f.folder)}` : ""}`}</div>
     <div class="f-tags"><span class="pill ${w[1]}"><i></i>${esc(w[0])}</span>${fSharedToMe(f) ? `<span class="pill red"><i></i>Shared with you</span>` : ""}${pj ? `<span class="chip sm">${esc(pj.title)}</span>` : ""}${fIsAud(f) ? `<span class="chip sm">${f.transcript_status === "done" ? "📝 Transcript" : f.transcript_status === "working" ? "Transcribing…" : "No transcript yet"}</span>` : ""}</div>
     ${f.note ? `<p class="f-note">${esc(f.note)}</p>` : ""}
     <div class="f-foot"><span class="who">${av(f.owner, "xs")}<span>${esc(P(f.owner).short)} · ${fAgo(f.created_at)}</span></span>
      <span class="f-acts"><button class="k-ib" data-fdl="${f.id}" title="Download" aria-label="Download">↓</button>${fCanEdit(f) ? `<button class="k-ib" data-fedit="${f.id}" title="Edit and share" aria-label="Edit and share">${fi("share")}</button>` : ""}</span></div></div></div>`;
}

function vFiles() {
  const me = P(S.me), L = fList(), all = S.files;
  const folders = [...new Set([...F_FOLDERS, ...all.map(f => f.folder || "Other")])].map(n => [n, all.filter(f => (f.folder || "Other") === n).length]);
  const used = all.filter(fMine).reduce((a, f) => a + (f.size || 0), 0);
  const shared = all.filter(fSharedToMe).length;
  const chips = [["all", "All I can see"], ["shared", `Shared with me${shared ? ` (${shared})` : ""}`], ["dept", me.dept ? esc(me.dept) : "My department"], ["office", "Whole office"], ["projects", "Projects"], ["media", "Photos and audio"], ["mine", "Uploaded by me"]];
  const recent = all.slice(0, 4);
  const mineShare = f => S.fshares.find(s => s.owner === S.me && s.folder === f);
  return `<div class="head"><div><h1>Files</h1><p>Documents, photos, receipts and voice notes. Share with your department, a project or chosen colleagues. HR and Prof see everything.</p></div></div>
   <div class="f-actions">
    <button class="f-act" data-fnew="file"><i style="background:var(--red-soft);color:var(--red)">${fi("up")}</i><span><b>Upload files</b><small>Documents, slides, sheets</small></span></button>
    <button class="f-act" data-fnew="photo"><i style="background:#F3E8FF;color:#7C3AED">${fi("cam")}</i><span><b>Take a photo</b><small>Uses your phone camera</small></span></button>
    <button class="f-act" data-fnew="receipt"><i style="background:var(--amber-soft);color:var(--amber)">${fi("rcpt")}</i><span><b>Add a receipt</b><small>Photo, amount and date</small></span></button>
    <button class="f-act" data-frec="1"><i style="background:#E6F6F4;color:#0F766E">${fi("mic")}</i><span><b>Record a voice note</b><small>With an automatic transcript</small></span></button>
   </div>
   <div class="f-drop" data-fnew="file" id="f-drop"><b>Drag files here to upload</b><span>or click to choose · up to 50 MB each · ${fSize(used) || "0 KB"} uploaded by you</span></div>
   <div class="f-wrap"><aside class="card f-side"><h2 class="ch" style="font-size:15px;margin-bottom:8px">Folders</h2>
     <button class="f-fold ${!S.fFolder ? "on" : ""}" data-ffold="">All folders<span>${all.length}</span></button>
     ${folders.map(([n, c]) => { const sh = mineShare(n); return `<div class="f-foldrow"><button class="f-fold ${S.fFolder === n ? "on" : ""}" data-ffold="${esc(n)}">${esc(n)}${sh && sh.people.length ? ` <small title="Shared with ${esc(sh.people.map(k => P(k).short).join(", "))}">👥</small>` : ""}<span>${c}</span></button><button class="f-fsh" data-ffshare="${esc(n)}" title="Share this folder" aria-label="Share the ${esc(n)} folder">${fi("share")}</button></div>`; }).join("")}
     ${recent.length ? `<h2 class="ch" style="font-size:15px;margin:18px 0 8px">Recently added</h2>${recent.map(f => `<button class="f-rec" data-fview="${f.id}">${fBadge(f)}<span><b>${esc(f.name)}</b><small>${esc(P(f.owner).short)} · ${fAgo(f.created_at)}</small></span></button>`).join("")}` : ""}
    </aside>
    <section style="min-width:0"><div class="f-bar"><div class="chips">${chips.map(([k, l]) => `<button class="chip ${S.fFilter === k ? "on" : ""}" data-ffilter="${k}">${l}</button>`).join("")}</div>
      <input class="input f-q" id="f-q" placeholder="Search files and transcripts…" value="${esc(S.fQ)}" autocomplete="off"></div>
     ${L.length ? `<div class="f-grid">${L.map(fCard).join("")}</div>` : `<div class="card f-empty"><div class="f-empty-ic">${ic("files")}</div><h3>${all.length ? "No files match" : "No files yet"}</h3><p class="muted">${all.length ? "Try another folder or filter." : "Upload brochures and proposals, snap a receipt, or record a voice note. Your department sees them straight away."}</p></div>`}
    </section></div>`;
}

/* ---------- forms ---------- */
function fPeoplePick(sel, id = "f-ppl") {
  const S2 = new Set(sel || []);
  return `<div class="f-ppl" id="${id}">${fPeople().map(p => `<label class="f-pp ${S2.has(p.key) ? "on" : ""}"><input type="checkbox" value="${p.key}" ${S2.has(p.key) ? "checked" : ""}>${av(p.key, "xs")}<span><b>${esc(p.short)}</b><small>${esc(p.dept || p.title || "")}</small></span></label>`).join("")}</div>`;
}
const fPicked = id => [...document.querySelectorAll(`#${id} input:checked`)].map(i => i.value);

function fForm(f, picked) {
  const isNew = !f.id, kind = f.kind || S.fKind || "file", pj = typeof myProjects === "function" ? myProjects() : [];
  const scopes = Object.entries(F_SCOPE).filter(([k]) => k !== "all" || isAdmin());
  const defFolder = f.folder ?? (kind === "receipt" ? "Receipts" : kind === "photo" ? "Photos" : kind === "audio" ? "Meeting recordings" : "");
  const defScope = f.scope || (kind === "receipt" ? "private" : "dept");
  const accept = kind === "photo" || kind === "receipt" ? `accept="image/*" capture="environment"` : "";
  const pickTxt = kind === "photo" ? "Take or choose a photo" : kind === "receipt" ? "Photograph the receipt" : "Choose files";
  return drawerWrap("Files", isNew ? { file: "Upload files", photo: "Take a photo", receipt: "Add a receipt", audio: "Save voice note" }[kind] : "Edit and share", `<form class="form2" id="fform" data-kind="${kind}">
    ${isNew && kind !== "audio" ? `<div class="field full"><label for="f-in">${kind === "file" ? "Files" : "Photo"}</label><label class="f-pick" for="f-in">${picked && picked.length && S.fPrev ? `<img src="${S.fPrev}" alt="" class="f-previmg">` : ""}<b>${picked && picked.length ? plural(picked.length, "file") + " chosen" : pickTxt}</b><span>${picked && picked.length ? picked.map(x => esc(x.name)).join(", ") : kind === "file" ? "You can pick several at once. Up to 50 MB each." : "On a phone this opens the camera."}</span></label><input id="f-in" type="file" ${kind === "file" ? "multiple" : ""} ${accept} hidden></div>`
      : isNew ? "" : `<div class="field full"><label for="f-name">File name</label><input class="input" id="f-name" value="${esc(f.name)}"></div>`}
    ${kind === "audio" && isNew ? `<div class="field full"><label for="f-name">Title</label><input class="input" id="f-name" value="${esc(f.name || "")}" placeholder="e.g. WELA planning call with Daniel"></div>` : ""}
    ${kind === "receipt" ? `<div class="field"><label for="f-amt">Amount</label><input class="input" id="f-amt" type="number" step="0.01" min="0" value="${esc(f.amount ?? "")}" placeholder="0.00"></div>
      <div class="field"><label for="f-cur">Currency</label><select class="select" id="f-cur">${["GHS", "USD", "NGN", "EUR", "GBP", "CNY"].map(c => `<option ${c === (f.currency || "GHS") ? "selected" : ""}>${c}</option>`).join("")}</select></div>
      <div class="field"><label for="f-ven">Paid to</label><input class="input" id="f-ven" value="${esc(f.vendor || "")}" placeholder="e.g. Accra Printing Press"></div>
      <div class="field"><label for="f-on">Date</label><input class="input" id="f-on" type="date" value="${esc(f.spent_on || TODAY)}"></div>` : ""}
    <div class="field"><label for="f-folder">Folder</label><input class="input" id="f-folder" list="f-folders" value="${esc(defFolder)}" placeholder="e.g. Brochures"><datalist id="f-folders">${[...new Set([...F_FOLDERS, ...S.files.map(x => x.folder).filter(Boolean)])].map(n => `<option>${esc(n)}</option>`).join("")}</datalist></div>
    <div class="field"><label for="f-scope">Who can see it</label><select class="select" id="f-scope">${scopes.map(([k, [l]]) => `<option value="${k}" ${k === defScope ? "selected" : ""}>${k === "dept" ? esc(P(S.me).dept || "My department") : l}</option>`).join("")}</select></div>
    <div class="field full"><label>Also share with (optional)</label>${fPeoplePick(f.shared_with)}<p class="muted" style="font-size:12px;margin-top:4px">These people can open it whatever their department.${kind === "receipt" ? " For a claim, tick Nicholas or whoever handles it." : ""}</p></div>
    <div class="field full"><label for="f-proj">Link to a project (optional)</label><select class="select" id="f-proj"><option value="">No project</option>${pj.map(p => `<option value="${p.id}" ${p.id === f.project_id ? "selected" : ""}>${esc(p.title)}</option>`).join("")}</select></div>
    <div class="field full"><label for="f-note">Note (optional)</label><input class="input" id="f-note" value="${esc(f.note || "")}" placeholder="${kind === "receipt" ? "e.g. Printing for WELA M1 class materials" : "e.g. Final version approved by Prof"}"></div>
    <div class="err full" id="f-err"></div><div class="full f-prog" id="f-prog"></div>
    <div class="full" style="display:flex;gap:8px"><button class="btn red" type="button" data-fsave="${f.id || ""}">${isNew ? (kind === "audio" ? "Save and transcribe" : "Upload") : "Save"}</button><button class="btn" type="button" data-close="1">Cancel</button>${!isNew && fCanEdit(f) ? `<button class="btn" type="button" style="margin-left:auto;border-color:var(--red);color:var(--red)" data-fdel="${f.id}">Delete</button>` : ""}</div>
  </form>`);
}
function fFields() {
  const g = id => ($("#" + id) || {}).value || "";
  const o = { folder: g("f-folder").trim() || null, scope: g("f-scope") || "dept", project_id: g("f-proj") || null, note: g("f-note").trim() || null, shared_with: fPicked("f-ppl") };
  if ($("#f-amt")) Object.assign(o, { amount: g("f-amt") === "" ? null : Number(g("f-amt")), currency: g("f-cur") || "GHS", vendor: g("f-ven").trim() || null, spent_on: g("f-on") || null });
  return o;
}

/* ---------- detail drawer ---------- */
function fDetail(f) {
  const pj = fProj(f.project_id), w = fWho(f), th = S.fThumb[f.id];
  const share = [...new Set([...(f.shared_with || []), ...(fFolderShare(f)?.people || [])])];
  const prev = fIsImg(f) ? `<div class="f-dprev">${th ? `<img src="${esc(th)}" alt="${esc(f.name)}">` : fBadge(f, true)}</div>`
    : fIsAud(f) ? `<audio controls preload="none" class="f-audio" id="f-aud"></audio>` : `<div class="f-dprev">${fBadge(f, true)}</div>`;
  const tr = !fIsAud(f) ? "" : f.transcript_status === "done" && f.transcript ? `${f.summary ? `<div class="f-sum"><b>Summary</b><div>${esc(f.summary).replace(/\n/g, "<br>")}</div></div>` : ""}
      <div class="f-tr"><div style="display:flex;justify-content:space-between;align-items:center"><b>Transcript</b><button class="k-ib" data-fcopy="${f.id}">Copy</button></div><div class="f-trtext">${esc(f.transcript).replace(/\n/g, "<br>")}</div></div>`
    : f.transcript_status === "working" ? `<div class="f-tr"><b>Transcript</b><p class="muted">Transcribing… about a minute for a 10-minute recording. You can close this and come back.</p></div>`
    : `<div class="f-tr"><b>Transcript</b><p class="muted">${f.transcript_status === "failed" ? "The last try didn't work. " : ""}Turn this recording into text, with a short summary and actions.</p><button class="btn red sm" data-ftrans="${f.id}" style="margin-top:8px">Transcribe now</button></div>`;
  return drawerWrap(F_KIND[f.kind] || "File", esc(f.name), `${prev}
    <div class="f-dmeta">
     <div><span>Uploaded by</span><b class="who">${av(f.owner, "xs")}${esc(P(f.owner).short)} · ${fAgo(f.created_at)}</b></div>
     ${f.kind === "receipt" ? `<div><span>Amount</span><b>${fMoney(f) || "—"}</b></div><div><span>Paid to</span><b>${esc(f.vendor || "—")}</b></div><div><span>Date</span><b>${f.spent_on ? fmtY(f.spent_on) : "—"}</b></div>` : ""}
     <div><span>Folder</span><b>${esc(f.folder || "Other")}</b></div><div><span>Size</span><b>${fSize(f.size) || "—"}</b></div>
     <div><span>Who can see it</span><b><span class="pill ${w[1]}"><i></i>${esc(w[0])}</span></b></div>
     ${pj ? `<div><span>Project</span><b>${esc(pj.title)}</b></div>` : ""}
     ${share.length ? `<div><span>Shared with</span><b><span class="stack">${share.map(k => av(k, "xs")).join("")}</span> ${esc(share.map(k => P(k).short).join(", "))}</b></div>` : ""}
    </div>
    ${f.note ? `<p class="f-note" style="margin:10px 0">${esc(f.note)}</p>` : ""}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0"><button class="btn red" data-fopen="${f.id}">Open</button><button class="btn" data-fdl="${f.id}">Download</button>${fCanEdit(f) ? `<button class="btn" data-fedit="${f.id}">${fi("share")} Edit and share</button>` : ""}</div>
    ${tr}`);
}
async function fBindDetail(f) { const a = $("#f-aud"); if (a) { const u = await fUrl(f); if (u) a.src = u; } }

/* ---------- folder sharing ---------- */
function fFolderForm(folder) {
  const sh = S.fshares.find(s => s.owner === S.me && s.folder === folder), n = S.files.filter(f => fMine(f) && (f.folder || "Other") === folder).length;
  return drawerWrap("Share a folder", esc(folder), `<p class="muted" style="margin-bottom:12px">The people you tick can open every file <b>you</b> put in <b>${esc(folder)}</b>, now and in future (${plural(n, "file")} so far). Other people's files in this folder keep their own sharing.</p>
    ${fPeoplePick(sh ? sh.people : [], "f-fppl")}<div class="err" id="f-err"></div>
    <div style="display:flex;gap:8px;margin-top:14px"><button class="btn red" data-ffsave="${esc(folder)}">Save sharing</button><button class="btn" data-close="1">Cancel</button></div>`);
}

/* ---------- voice recorder ---------- */
function fRecDraw() {
  const R = S.fRec, t = R ? Math.floor((R.elapsed + (R.state === "rec" ? Date.now() - R.since : 0)) / 1000) : 0, mm = String(Math.floor(t / 60)).padStart(2, "0"), ss = String(t % 60).padStart(2, "0");
  const st = !R ? "idle" : R.state;
  return drawerWrap("Voice note", "Record a voice note", `<div class="f-recbox ${st}">
     <div class="f-recdot">${fi("mic")}</div><div class="f-rectime">${mm}:${ss}</div>
     <p class="muted">${st === "idle" ? "Press record, speak, then stop. Your browser asks to use the microphone the first time." : st === "rec" ? "Recording… speak normally. Up to 60 minutes." : st === "pause" ? "Paused." : "Done. Listen back, give it a title and save. Flow writes the transcript for you."}</p>
     ${st === "done" ? `<audio controls src="${R.url}" class="f-audio"></audio>` : ""}
     <div class="f-recbtns">${st === "idle" ? `<button class="btn red" data-frecgo="start">● Record</button>` : st === "rec" ? `<button class="btn" data-frecgo="pause">Pause</button><button class="btn red" data-frecgo="stop">■ Stop</button>` : st === "pause" ? `<button class="btn" data-frecgo="resume">Resume</button><button class="btn red" data-frecgo="stop">■ Stop</button>` : `<button class="btn" data-frecgo="again">Record again</button>`}</div>
    </div>${st === "done" ? `<div id="f-recform"></div>` : ""}<div class="err" id="f-rerr"></div>`);
}
let fRecTimer = null;
function fRecRender() {
  $("#sheet").innerHTML = fRecDraw();
  if (S.fRec && S.fRec.state === "done") { const tmp = document.createElement("div"); tmp.innerHTML = fForm({ kind: "audio", name: `Voice note ${fmt(TODAY)}` }); const form = tmp.querySelector("form"); if (form) $("#f-recform").appendChild(form); }
}
async function fRecGo(a) {
  const R = S.fRec;
  if (a === "start" || a === "again") {
    if (!navigator.mediaDevices || !window.MediaRecorder) { $("#f-rerr").textContent = "This browser can't record audio. Try Chrome, or record on your phone and upload the file."; return; }
    try {
      if (R && R.stream) R.stream.getTracks().forEach(t => t.stop());
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
      const mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined), chunks = [];
      mr.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
      mr.onstop = () => { const blob = new Blob(chunks, { type: (mr.mimeType || type || "audio/webm").split(";")[0] }); S.fRec.blob = blob; S.fRec.url = URL.createObjectURL(blob); S.fRec.state = "done"; stream.getTracks().forEach(t => t.stop()); clearInterval(fRecTimer); fRecRender(); };
      mr.start(1000); S.fRec = { mr, stream, state: "rec", since: Date.now(), elapsed: 0 };
      clearInterval(fRecTimer); fRecTimer = setInterval(() => { const el = $(".f-rectime"); if (el && S.fRec && S.fRec.state === "rec") { const t = Math.floor((S.fRec.elapsed + Date.now() - S.fRec.since) / 1000); el.textContent = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; if (t >= 3600) fRecGo("stop"); } }, 500);
      fRecRender();
    } catch (e) { $("#f-rerr").textContent = "The microphone isn't allowed. Allow it from your browser's address bar and try again."; }
    return;
  }
  if (!R || !R.mr) return;
  if (a === "pause") { R.mr.pause(); R.elapsed += Date.now() - R.since; R.state = "pause"; fRecRender(); }
  if (a === "resume") { R.mr.resume(); R.since = Date.now(); R.state = "rec"; fRecRender(); }
  if (a === "stop") { if (R.state === "rec") R.elapsed += Date.now() - R.since; R.mr.stop(); }
}

/* ---------- storage ---------- */
async function fUrl(f, dl) { const { data, error } = await sb.storage.from(F_BUCKET).createSignedUrl(f.path, 3600, dl ? { download: f.name } : undefined); if (error || !data) { toast((error && error.message) || "Couldn't open the file."); return null; } return data.signedUrl; }
const fSafe = n => n.normalize("NFKD").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "_").slice(-120) || "file";
async function fThumbs() {
  const need = [...document.querySelectorAll("[data-thumb]")].map(b => b.dataset.thumb).filter(id => !S.fThumb[id]); if (!need.length) return;
  const L = need.map(id => S.files.find(f => f.id === id)).filter(Boolean).slice(0, 40); if (!L.length) return;
  const { data } = await sb.storage.from(F_BUCKET).createSignedUrls(L.map(f => f.path), 3600);
  (data || []).forEach((d, i) => { if (d && d.signedUrl) { S.fThumb[L[i].id] = d.signedUrl; const b = document.querySelector(`[data-thumb="${L[i].id}"]`); if (b) b.innerHTML = `<img src="${d.signedUrl}" alt="">`; } });
}
const _renderF = render; render = function () { _renderF(); if (S.view === "files") fThumbs().catch(() => { }); };

async function fPut(file, name, extra) {
  const path = `${S.me}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}-${fSafe(name)}`;
  const up = await sb.storage.from(F_BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (up.error) throw new Error(`${name}: ${up.error.message}`);
  const { data, error } = await sb.from("hub_files").insert({ ...extra, name, path, size: file.size, mime: file.type || null, owner: S.me, dept: P(S.me).dept || null }).select().single();
  if (error) { await sb.storage.from(F_BUCKET).remove([path]); throw new Error(error.message); }
  if (!S.files.some(x => x.id === data.id)) S.files.unshift(data); return data;
}
async function fUpload(files) {
  const err = $("#f-err"), pr = $("#f-prog"), kind = ($("#fform") || {}).dataset?.kind || "file";
  if (!files || !files.length) return err.textContent = kind === "file" ? "Choose at least one file." : "Take or choose a photo first.";
  const big = [...files].find(x => x.size > 52428800); if (big) return err.textContent = `${big.name} is over 50 MB.`;
  const row = { ...fFields(), kind };
  if (kind === "receipt" && row.amount == null) return err.textContent = "Add the amount on the receipt.";
  const btn = $("[data-fsave]"); if (btn) btn.disabled = true; let done = 0;
  const ext = f => (f.name.split(".").pop() || "jpg").toLowerCase();
  try {
    for (const file of files) {
      pr.textContent = `Uploading ${done + 1} of ${files.length}: ${file.name}…`;
      const name = kind === "receipt" ? `Receipt${row.vendor ? " · " + row.vendor : ""} ${row.spent_on || TODAY}.${ext(file)}` : kind === "photo" && /^(image|IMG|PXL|\d)/i.test(file.name) ? `Photo ${fmt(TODAY)} ${new Date().toTimeString().slice(0, 5).replace(":", "")}.${ext(file)}` : file.name;
      await fPut(file, name, row); done++;
    }
  } catch (e) { err.textContent = e.message; if (btn) btn.disabled = false; return; }
  S.fUp = null; S.fPrev = null; closeDrawer(); if (S.view !== "files") go("files"); else render();
  toast(`${plural(done, kind === "receipt" ? "receipt" : kind === "photo" ? "photo" : "file")} uploaded${row.shared_with.length ? ` and shared with ${row.shared_with.map(k => P(k).short).join(", ")}` : ""}`);
}
async function fSaveVoice() {
  const R = S.fRec, err = $("#f-err"); if (!R || !R.blob) return;
  const ext = /mp4/.test(R.blob.type) ? "m4a" : /ogg/.test(R.blob.type) ? "ogg" : "webm", title = (($("#f-name") || {}).value || "").trim() || `Voice note ${fmt(TODAY)}`;
  const btn = $("[data-fsave]"); if (btn) btn.disabled = true; $("#f-prog").textContent = "Saving…";
  try {
    const f = await fPut(new File([R.blob], `${title}.${ext}`, { type: R.blob.type }), `${title}.${ext}`, { ...fFields(), kind: "audio", transcript_status: "working" });
    S.fRec = null; closeDrawer(); if (S.view !== "files") go("files"); else render(); toast("Voice note saved. Writing the transcript…"); fTranscribe(f.id);
  } catch (e) { err.textContent = e.message; if (btn) btn.disabled = false; }
}
async function fTranscribe(id) {
  const f = S.files.find(x => x.id === id); if (!f) return; f.transcript_status = "working"; render(); if (S.fOpen === id && $("#sheet").innerHTML) { $("#sheet").innerHTML = fDetail(f); fBindDetail(f); }
  try {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch("/api/transcribe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || "Couldn't transcribe.");
    Object.assign(f, { transcript: j.transcript, summary: j.summary, transcript_status: "done" }); toast(`Transcript ready: ${f.name}`);
  } catch (e) { f.transcript_status = "failed"; toast(e.message); }
  render(); if (S.fOpen === id && $("#sheet").innerHTML) { $("#sheet").innerHTML = fDetail(f); fBindDetail(f); }
}

function fBindInput() {
  const i = $("#f-in"); if (!i) return;
  i.onchange = () => {
    const keep = { ...fFields(), kind: ($("#fform") || {}).dataset?.kind || "file" }, L = [...i.files];
    if ($("#f-amt")) Object.assign(keep, fFields());
    S.fUp = keep.kind === "file" ? [...(S.fUp || []), ...L] : L; S.fPrev = null; const first = S.fUp[0];
    const draw = () => { $("#sheet").innerHTML = fForm(keep, S.fUp); fBindInput(); };
    if (first && /^image\//.test(first.type) && first.size < 15e6) { const rd = new FileReader(); rd.onload = () => { S.fPrev = rd.result; draw(); }; rd.readAsDataURL(first); } else draw();
  };
}
function fOpenUpload(kind, list) { S.fKind = kind || "file"; S.fUp = list || null; S.fPrev = null; $("#sheet").innerHTML = fForm({ kind: S.fKind }, S.fUp); fBindInput(); }

/* ---------- events ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-fnewp],[data-fnew],[data-frec],[data-frecgo],[data-fview],[data-fopen],[data-fdl],[data-fedit],[data-fsave],[data-fdel],[data-ffilter],[data-ffold],[data-ffshare],[data-ffsave],[data-ftrans],[data-fcopy]"); if (!t) return; const d = t.dataset;
  if (d.fnew) { e.preventDefault(); return fOpenUpload(d.fnew); }
  if (d.fnewp) { S.fKind = "file"; S.fUp = null; $("#sheet").innerHTML = fForm({ kind: "file", project_id: d.fnewp, scope: "dept" }, null); fBindInput(); return; }
  if (d.frec) { S.fRec = null; return fRecRender(); }
  if (d.frecgo) return fRecGo(d.frecgo);
  if (d.ffilter) { S.fFilter = d.ffilter; return render(); }
  if (d.ffold !== undefined) { S.fFolder = d.ffold; return render(); }
  if (d.ffshare) { $("#sheet").innerHTML = fFolderForm(d.ffshare); return; }
  if (d.ffsave) {
    const people = fPicked("f-fppl"), ex = S.fshares.find(s => s.owner === S.me && s.folder === d.ffsave);
    const q = ex ? sb.from("hub_folder_shares").update({ people }).eq("id", ex.id) : sb.from("hub_folder_shares").insert({ owner: S.me, folder: d.ffsave, people });
    const { data, error } = await q.select().single(); if (error) return $("#f-err").textContent = error.message;
    const i = S.fshares.findIndex(x => x.id === data.id); if (i >= 0) S.fshares[i] = data; else S.fshares.push(data);
    closeDrawer(); render(); toast(people.length ? `${d.ffsave} shared with ${people.map(k => P(k).short).join(", ")}` : `${d.ffsave} is no longer shared`); return;
  }
  const f = S.files.find(x => x.id === (d.fview || d.fopen || d.fdl || d.fedit || d.fdel || d.ftrans || d.fcopy));
  if (d.fview && f) { S.fOpen = f.id; $("#sheet").innerHTML = fDetail(f); fBindDetail(f); return; }
  if (d.fopen && f) { const w = window.open("", "_blank"); const u = await fUrl(f); if (u && w) w.location = u; else if (w) w.close(); return; }
  if (d.fdl && f) { const u = await fUrl(f, true); if (u) { const a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); } return; }
  if (d.fedit && f) { S.fKind = f.kind; $("#sheet").innerHTML = fForm(f); return; }
  if (d.ftrans && f) return fTranscribe(f.id);
  if (d.fcopy && f) { try { await navigator.clipboard.writeText((f.summary ? f.summary + "\n\n" : "") + f.transcript); toast("Copied"); } catch (_) { toast("Couldn't copy. Select the text instead."); } return; }
  if (d.fdel && f) {
    if (t.dataset.armed !== "1") { t.dataset.armed = "1"; t.textContent = "Tap again to delete"; return; }
    const { error } = await sb.from("hub_files").delete().eq("id", f.id); if (error) return toast(error.message);
    await sb.storage.from(F_BUCKET).remove([f.path]); S.files = S.files.filter(x => x.id !== f.id); closeDrawer(); render(); toast("File deleted"); return;
  }
  if (d.fsave !== undefined) {
    if (!d.fsave) return ($("#fform") || {}).dataset?.kind === "audio" ? fSaveVoice() : fUpload(S.fUp);
    const g = id => (($("#" + id) || {}).value || "").trim(), patch = { name: g("f-name") || f?.name, ...fFields() };
    const { data, error } = await sb.from("hub_files").update(patch).eq("id", d.fsave).select().single(); if (error) return $("#f-err").textContent = error.message;
    const i = S.files.findIndex(x => x.id === data.id); if (i >= 0) S.files[i] = data; closeDrawer(); render(); toast(patch.shared_with.length ? `Saved and shared with ${patch.shared_with.map(k => P(k).short).join(", ")}` : "Saved");
  }
});
document.addEventListener("change", e => { const l = e.target.closest && e.target.closest(".f-pp"); if (l) l.classList.toggle("on", e.target.checked); });
document.addEventListener("input", e => { if (e.target.id === "f-q") { S.fQ = e.target.value; render(); } });
["dragover", "dragenter"].forEach(ev => document.addEventListener(ev, e => { const z = e.target.closest && e.target.closest("#f-drop"); if (z) { e.preventDefault(); z.classList.add("over"); } }));
document.addEventListener("dragleave", e => { const z = e.target.closest && e.target.closest("#f-drop"); if (z) z.classList.remove("over"); });
document.addEventListener("drop", e => { const z = e.target.closest && e.target.closest("#f-drop"); if (!z) return; e.preventDefault(); z.classList.remove("over"); const L = [...(e.dataTransfer?.files || [])]; if (L.length) fOpenUpload("file", L); });

/* Files on a project card */
function fForProject(id) { const L = S.files.filter(f => f.project_id === id); return L.length ? `<div class="f-mini">${L.slice(0, 6).map(f => `<button class="f-rec" data-fview="${f.id}">${fBadge(f)}<span><b>${esc(f.name)}</b><small>${esc(P(f.owner).short)} · ${fAgo(f.created_at)}</small></span></button>`).join("")}</div>` : ""; }

/* Ask Flow can find files and read voice-note summaries */
if (typeof askContext === "function") { const _askCtxF = askContext; askContext = function () { return _askCtxF() + "\nFILES I CAN SEE (Files page):\n" + S.files.slice(0, 80).map(f => `- ${f.name} · ${F_KIND[f.kind] || "File"} · folder ${f.folder || "Other"} · ${fWho(f)[0]}${fProj(f.project_id) ? " · project " + fProj(f.project_id).title : ""}${f.kind === "receipt" ? ` · ${fMoney(f)} to ${f.vendor || "?"} on ${f.spent_on || "?"}` : ""} · by ${P(f.owner).short} on ${f.created_at.slice(0, 10)}${f.summary ? ` · summary: ${f.summary.replace(/\s+/g, " ").slice(0, 300)}` : ""}`).join("\n"); }; }
