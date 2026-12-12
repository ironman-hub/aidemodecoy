import { lessonLines, authorised, deny, speak } from './_lib.js';

// GET /api/tts?teacher=nana&p=0&l=0&k=<hash>
// Speaks one line of the built-in lesson. Only lesson lines can be spoken here (no free text), and the
// response is cached at Vercel's edge, so each line is generated once per teacher and then reused.
export default async function handler(req, res) {
  if (!authorised(req)) return deny(res, 401, 'Wrong or missing demo code');
  const teacher = req.query.teacher === 'breezy' ? 'breezy' : 'nana';
  const p = parseInt(req.query.p, 10), l = parseInt(req.query.l, 10);
  const lines = lessonLines(teacher);
  const text = lines[p] && lines[p][l];
  if (!text) return deny(res, 404, 'No such line');
  try {
    const out = await speak(text, teacher);
    res.setHeader('cache-control', 'public, s-maxage=31536000, max-age=0');
    res.status(200).json({ text, ...out });
  } catch (e) {
    deny(res, e.status || 500, e.message);
  }
}
