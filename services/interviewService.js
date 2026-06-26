const { callClaude, parseJSON } = require('../config/claude');

const COACH_SYSTEM = `You are a world-class interview coach who has prepared candidates for Google, Amazon, Microsoft, and top startups. You know exactly what interviewers look for, how to structure STAR answers, and how to turn weaknesses into strengths. Return ONLY valid JSON.`;

async function generateQuestions(role, company, category, resumeSummary = '') {
  const raw = await callClaude(COACH_SYSTEM, `
ROLE: ${role}
COMPANY: ${company}
QUESTION CATEGORY: ${category}
CANDIDATE BACKGROUND: ${resumeSummary}

Generate 8 highly relevant interview questions for this specific role and company.
Mix difficulty levels. For technical roles, include role-specific questions.

Categories: behavioural | technical | situational | culture-fit

Return JSON:
{
  "questions": [
    {
      "id": "q1",
      "question": "<the interview question>",
      "category": "<category>",
      "difficulty": "<easy|medium|hard>",
      "tip": "<what the interviewer is really looking for>",
      "starGuide": "<quick STAR framework hint for this specific question>"
    }
  ]
}`, 2000);
  return parseJSON(raw);
}

async function scoreAnswer(question, answer, role) {
  const raw = await callClaude(COACH_SYSTEM, `
ROLE BEING INTERVIEWED FOR: ${role}
INTERVIEW QUESTION: ${question}
CANDIDATE'S ANSWER: ${answer}

Evaluate this answer rigorously but fairly. Be specific in your feedback.

Return JSON:
{
  "score": <1-10>,
  "grade": "<A+ | A | B | C | D>",
  "feedback": "<2-3 sentences of specific, actionable feedback>",
  "whatWorked": ["<specific thing that was good>"],
  "improvements": ["<specific thing to improve>"],
  "idealAnswer": "<a model STAR-format answer in 3-4 sentences>",
  "fillerWordsUsed": ["<filler words detected if any>"],
  "confidenceScore": <1-10>
}`, 1500);
  return parseJSON(raw);
}

module.exports = { generateQuestions, scoreAnswer };
