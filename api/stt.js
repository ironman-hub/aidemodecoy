import { authorised, deny, readJson } from './_lib.js';

// POST /api/stt  { audio: <base64>, mime: "audio/webm" }  ->  { text }
// Turns the child's spoken question into text with ElevenLabs Scribe, so voice works on any device with a microphone.
export default async function handler(req, res) {
  if (req.method !== 'POST') return deny(res, 405, 'POST only');
  if (!authorised(req)) return deny(res, 401, 'Wrong or missing demo code');
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return deny(res, 500, 'ELEVENLABS_API_KEY is not set');
  const b = await readJson(req);
  if (!b.audio) return deny(res, 400, 'No audio');
  const buf = Buffer.from(String(b.audio), 'base64');
  if (buf.length > 3 * 1024 * 1024) return deny(res, 413, 'Recording too long');
  const mime = String(b.mime || 'audio/webm').split(';')[0];
  const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : mime.includes('wav') ? 'wav' : 'webm';
  const fd = new FormData();
  fd.append('model_id', 'scribe_v1');
  fd.append('language_code', 'en');
  fd.append('file', new Blob([buf], { type: mime }), 'question.' + ext);
  try {
    const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': key }, body: fd });
    if (!r.ok) throw new Error('Speech service error ' + r.status + ': ' + (await r.text()).slice(0, 200));
    const j = await r.json();
    res.setHeader('cache-control', 'no-store');
    res.status(200).json({ text: String(j.text || '').trim() });
  } catch (e) {
    deny(res, 502, String(e.message || e));
  }
}
