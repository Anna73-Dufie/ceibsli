// CEIBS Africa Flow · transcribe a voice note or audio file from the Files page.
// The signed-in person's own token is used throughout, so they can only transcribe files they can already open,
// and only the uploader (or HR) can save the transcript. Google and ElevenLabs models only; OpenAI is never used.
export const config = { maxDuration: 300 };
const SB_URL = "https://skuijlscyqtbqresyhbx.supabase.co";
const SB_KEY = "sb_publishable_lkFD6vqwlhat83gt0k1tPQ_Rkk6-1I0";
const STT = ["google/gemini-3.5-transcribe", "elevenlabs/scribe-v2", "google/gemini-transcribe-1"];
const LLM = ["anthropic/claude-haiku-5.5", "google/gemini-2.5-flash"];
const MAX = 40 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) { res.status(401).json({ error: "Please sign in again." }); return; }
  const H = { apikey: SB_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const id = String(body.id || "");
  if (!/^[0-9a-f-]{36}$/.test(id)) { res.status(400).json({ error: "Which file?" }); return; }
  const save = patch => fetch(`${SB_URL}/rest/v1/hub_files?id=eq.${id}`, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify(patch) });
  try {
    const fr = await fetch(`${SB_URL}/rest/v1/hub_files?id=eq.${id}&select=id,name,path,mime,size,owner`, { headers: H });
    const f = fr.ok ? (await fr.json())[0] : null;
    if (!f) { res.status(404).json({ error: "You can't open that file." }); return; }
    if (f.size && f.size > MAX) { res.status(413).json({ error: "That recording is too long to transcribe here (over 40 MB)." }); return; }
    await save({ transcript_status: "working" });

    const sr = await fetch(`${SB_URL}/storage/v1/object/sign/flow-files/${f.path.split("/").map(encodeURIComponent).join("/")}`, { method: "POST", headers: H, body: JSON.stringify({ expiresIn: 300 }) });
    if (!sr.ok) throw new Error("Couldn't open the recording.");
    const { signedURL } = await sr.json();
    const ar = await fetch(SB_URL + "/storage/v1" + signedURL);
    if (!ar.ok) throw new Error("Couldn't download the recording.");
    const buf = Buffer.from(await ar.arrayBuffer());
    const mediaType = (f.mime || "audio/webm").split(";")[0];

    const key = req.headers["x-vercel-oidc-token"] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
    if (!key) throw new Error("Transcription isn't set up on the server.");
    let text = "", last = "";
    for (const model of STT) {
      try {
        const r = await fetch("https://ai-gateway.vercel.sh/v4/ai/transcription-model", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "ai-gateway-protocol-version": "0.0.1", "ai-transcription-model-specification-version": "4", "ai-model-id": model, "Content-Type": "application/json" },
          body: JSON.stringify({ audio: buf.toString("base64"), mediaType })
        });
        if (!r.ok) { last = `${model}: ${r.status} ${(await r.text()).slice(0, 120)}`; continue; }
        const j = await r.json(); text = String(j.text || "").trim();
        if (text) break; last = `${model}: no speech found`;
      } catch (e) { last = `${model}: ${e.message}`; }
    }
    if (!text) { await save({ transcript_status: "failed" }); res.status(502).json({ error: "Couldn't transcribe this recording. " + last.slice(0, 160) }); return; }

    let summary = null;
    if (text.split(/\s+/).length > 40) {
      for (const model of LLM) {
        try {
          const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
            method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
            body: JSON.stringify({ model, max_tokens: 500, temperature: 0.2, messages: [
              { role: "system", content: "Summarise this CEIBS Africa staff voice note or meeting recording in British English. Give: a one-line summary, then 'Key points' (up to 5 bullets), then 'Actions' (bullets with who and when, only if said). Use only what is in the transcript; never invent names, dates or numbers. Plain text with simple dashes for bullets." },
              { role: "user", content: text.slice(0, 60000) }] })
          });
          if (!r.ok) continue; const j = await r.json(); summary = j.choices?.[0]?.message?.content?.trim() || null; if (summary) break;
        } catch (_) { }
      }
    }
    const up = await save({ transcript: text, summary, transcript_status: "done" });
    res.status(200).json({ transcript: text, summary, saved: up.ok });
  } catch (e) { await save({ transcript_status: "failed" }).catch(() => { }); res.status(500).json({ error: e.message }); }
}
