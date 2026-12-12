import { LESSON, lessonLines, authorised, deny, codeHash } from './_lib.js';

// GET /api/lesson?teacher=nana  ->  lesson outline, caption lines and the cache key for audio URLs
export default function handler(req, res) {
  if (!authorised(req)) return deny(res, 401, 'Wrong or missing demo code');
  const teacher = req.query.teacher === 'breezy' ? 'breezy' : 'nana';
  const lines = lessonLines(teacher);
  res.setHeader('cache-control', 'no-store');
  res.status(200).json({
    title: LESSON.title, grade: LESSON.grade, subject: LESSON.subject,
    parts: LESSON.parts.map((p, i) => ({ title: p.title, board: p.board, lines: lines[i] })),
    k: codeHash(),
    needsCode: !!process.env.DEMO_CODE
  });
}
