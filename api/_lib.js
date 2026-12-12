// Shared helpers for the GLUMA demo API. Files starting with "_" are not exposed as endpoints.
import crypto from 'node:crypto';

export const TEACHERS = {
  breezy: { name: 'Breezy', gender: 'male', voice: () => process.env.VOICE_BREEZY || 'JBFqnCBsd6RMkjVDRZzb' },
  nana: { name: 'Nana', gender: 'female', voice: () => process.env.VOICE_NANA || 'Xb7hH8MSUJpSbSDYk0k2' }
};

export const LESSON = {
  id: 'family-tree',
  title: 'Identity: Family Tree',
  grade: 'Grade 3',
  subject: 'Social Science',
  parts: [
    { title: 'Who is in your family?', board: ['Grandparents', 'Parents', 'You, brothers and sisters', 'All connected!'],
      say: "Hello! I'm TEACHER, your teacher today. Let's think about the people who make up your family. Do you know who is in your family? Close your eyes for a moment and picture them. Your grandparents. Your parents. And you, with your brothers and sisters. You are all connected in a very special way. Today we are going to learn about identity, and something called a family tree. By the end of the lesson, you will be able to trace your family origins, which means finding out where your family comes from, and explain why a family tree is important. And remember, if you have a question at any time, just tap the Prompt button and talk to me, or type your question." },
    { title: 'What is a family tree?', board: ['A drawing of family members', 'Shows how they are related', 'Helps us see where we come from'],
      say: "So, what is a family tree? A family tree is a drawing that shows family members and how they are related to each other. It is not a real tree with leaves and branches! But it looks a little bit like one, because it starts at the top and spreads out as it goes down. A family tree helps us see where we come from, and how everyone in our family is joined together. For example, it can show that your mother's mother is your grandmother." },
    { title: 'The shape of a family tree', board: ['Top: grandparents', 'Middle: parents', 'Bottom: children (you!)'],
      say: "Now let's look at how a family tree is built. It has three levels. At the very top are the grandparents. They are the parents of your parents. In the middle of the tree are the parents. They take care of the children. And at the bottom of the tree are the children. That means you, and your brothers and sisters. So if you start at the bottom and go up, you go from you, to your parents, to your grandparents. That is how we trace our family origins, by following the tree upwards." },
    { title: 'Why is a family tree important?', board: ['Learn about family members', 'Know where we come from', 'See how we are related'],
      say: "Why is a family tree important? Here are three reasons. First, it helps us learn about our family members, even ones we have never met, like a great grandparent. Second, it helps us understand where we come from, such as which village or town our family started in. Third, it helps us see how family members are related. For example, your father's brother is your uncle, and his children are your cousins. Can you think of one cousin or uncle in your family?" },
    { title: "Let's remember", board: ['Family tree = members + links', 'Grandparents at the top', 'Parents in the middle', 'Children at the bottom'],
      say: "Well done! Let's remember what we learned today. A family tree shows family members and how they are related. Grandparents are at the top. Parents are in the middle. Children are at the bottom. And here is a very important message. Every family is important, and every family looks a little different. We should always respect all family members. For homework, why not ask someone at home to help you draw your own family tree? Great work today!" }
  ]
};

export function chunks(text) {
  const parts = String(text).replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [text];
  const out = []; let cur = '';
  for (const p of parts) { if ((cur + p).length > 170 && cur) { out.push(cur.trim()); cur = p } else cur += p }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function lessonLines(teacherId) {
  const t = TEACHERS[teacherId] || TEACHERS.nana;
  return LESSON.parts.map(p => chunks(p.say.replace(/TEACHER/g, t.name)));
}

export function codeHash() {
  return crypto.createHash('sha256').update('gluma:' + (process.env.DEMO_CODE || '')).digest('hex').slice(0, 16);
}

// Accepts the code from the x-demo-code header, or its hash from the k query param (used for cacheable audio URLs).
export function authorised(req) {
  const need = process.env.DEMO_CODE;
  if (!need) return true;
  const given = req.headers['x-demo-code'];
  if (given && given.trim().toLowerCase() === need.trim().toLowerCase()) return true;
  const k = (req.query && req.query.k) || '';
  return k === codeHash();
}

export function deny(res, status, message) {
  res.status(status).json({ error: message });
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body) } catch { return {} } }
  const chunksArr = []; for await (const c of req) chunksArr.push(c);
  try { return JSON.parse(Buffer.concat(chunksArr).toString('utf8') || '{}') } catch { return {} }
}

// ElevenLabs text-to-speech with character timings (used for exact lip-sync).
export async function speak(text, teacherId) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw Object.assign(new Error('ELEVENLABS_API_KEY is not set'), { status: 500 });
  const t = TEACHERS[teacherId] || TEACHERS.nana;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${t.voice()}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      text,
      model_id: process.env.TTS_MODEL || 'eleven_multilingual_v2',
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true }
    })
  });
  if (!r.ok) {
    const detail = await r.text().catch(() => '');
    throw Object.assign(new Error('Voice service error ' + r.status + ': ' + detail.slice(0, 200)), { status: 502 });
  }
  const j = await r.json();
  const a = j.alignment || j.normalized_alignment || null;
  return {
    audio: j.audio_base64,
    alignment: a ? { chars: a.characters, starts: a.character_start_times_seconds, ends: a.character_end_times_seconds } : null
  };
}
