import { LESSON, TEACHERS, lessonLines, authorised, deny, readJson, speak } from './_lib.js';

const ACTIONS = ['answer', 'simplify', 'restart_lesson', 'restart_section', 'repeat', 'next', 'previous', 'goto', 'pause', 'end_lesson'];

// POST /api/ask  { teacher, question, part, line, finished, history:[{who,text}] }
// -> { action, section?, reply, audio, alignment }
export default async function handler(req, res) {
  if (req.method !== 'POST') return deny(res, 405, 'POST only');
  if (!authorised(req)) return deny(res, 401, 'Wrong or missing demo code');
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return deny(res, 500, 'ANTHROPIC_API_KEY is not set');
  const b = await readJson(req);
  const teacher = b.teacher === 'breezy' ? 'breezy' : 'nana';
  const T = TEACHERS[teacher];
  const q = String(b.question || '').slice(0, 500).trim();
  if (!q) return deny(res, 400, 'Empty question');
  const lines = lessonLines(teacher);
  const n = LESSON.parts.length;
  const part = Math.min(n - 1, Math.max(0, parseInt(b.part, 10) || 0));
  const line = Math.max(0, parseInt(b.line, 10) || 0);
  const ctx = LESSON.parts.map((p, i) => `Part ${i + 1}: ${p.title}\n${lines[i].join(' ')}`).join('\n\n');
  const where = b.finished ? 'You have just finished the whole lesson.'
    : `You were in part ${part + 1} of ${n} ("${LESSON.parts[part].title}"). The last thing you said was: "${(lines[part] || [])[line] || ''}"`;
  const history = (Array.isArray(b.history) ? b.history : []).slice(-8).map(m => `${m.who === 'You' ? 'Learner' : T.name}: ${String(m.text || '').slice(0, 400)}`).join('\n');

  const system = `You are ${T.name}, a warm, patient, encouraging ${T.gender} teacher speaking out loud to one ${LESSON.grade} learner in Zimbabwe, teaching a ${LESSON.subject} lesson. The learner has just interrupted you. Their words may come from speech recognition, so allow for small transcription errors. Keep everything child-safe; if they say something unkind or off-topic, gently bring them back to the lesson.

Reply with JSON only, no other text:
{"action":"answer"|"simplify"|"restart_lesson"|"restart_section"|"repeat"|"next"|"previous"|"goto"|"pause"|"end_lesson","section":<part number, only for goto>,"reply":"<what you will say out loud>"}

- answer: a question, or asking what a word or phrase means. Answer exactly what they asked, in words a ${LESSON.grade} child understands, using the lesson where it applies. 2 to 5 short spoken sentences.
- simplify: they want it simpler, in other words, or with an example. Re-explain the part you were just on in plain everyday words with one concrete example from Zimbabwean daily life. 3 to 6 short sentences.
- restart_lesson: start the whole lesson again. restart_section: this part again. repeat: say the last bit again. next / previous: move one part. goto: a named part or topic (give its number). pause: they need a moment. end_lesson: they want to finish.
- For navigation actions, reply with one short friendly sentence.
- For answer and simplify, ${b.finished ? 'end by asking if there is anything else they would like to know.' : 'end with a short bridge back, such as "Okay, let\'s carry on where we were."'}
- Spoken aloud: no markdown, lists, emojis or symbols.`;

  const user = `LESSON: ${LESSON.title}\n${ctx}\n\nWHERE YOU ARE: ${where}\n\nRECENT CONVERSATION:\n${history || '(none)'}\n\nTHE LEARNER JUST SAID: "${q}"`;

  let result;
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 500, system, messages: [{ role: 'user', content: user }] })
    });
    if (!r.ok) throw new Error('AI service error ' + r.status + ': ' + (await r.text()).slice(0, 200));
    const j = await r.json();
    const txt = (j.content || []).map(c => c.text || '').join('').trim();
    const m = txt.match(/\{[\s\S]*\}/);
    result = m ? JSON.parse(m[0]) : { action: 'answer', reply: txt };
  } catch (e) {
    result = { action: 'answer', reply: "Sorry, I couldn't think that through just now. Could you ask me again?", error: String(e.message || e).slice(0, 200) };
  }
  if (!ACTIONS.includes(result.action)) result.action = 'answer';
  result.reply = String(result.reply || '').replace(/[*#_`]/g, '').slice(0, 900);

  try {
    const sp = await speak(result.reply, teacher);
    result.audio = sp.audio; result.alignment = sp.alignment;
  } catch (e) {
    result.voiceError = String(e.message || e).slice(0, 200);
  }
  res.setHeader('cache-control', 'no-store');
  res.status(200).json(result);
}
