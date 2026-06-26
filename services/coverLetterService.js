const { callClaude, parseJSON } = require('../config/claude');

const CL_SYSTEM = `You are an expert cover letter writer who crafts compelling, personalized cover letters that pass ATS filters AND impress human recruiters. Your letters feel genuine, specific, and confident — never generic. Return ONLY valid JSON.`;

async function generateCoverLetter(resumeText, jobDescription, company, role, tone = 'professional') {
  const raw = await callClaude(CL_SYSTEM, `
RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

COMPANY: ${company}
ROLE: ${role}
TONE: ${tone} (professional = formal and polished, enthusiastic = energetic and passionate, concise = brief and punchy)

Write a cover letter that:
1. Opens with a strong hook (NOT "I am writing to apply for...")
2. Paragraph 2: connects specific resume experience to job requirements
3. Paragraph 3: shows knowledge of the company and cultural fit
4. Closes with a confident call to action

Return JSON:
{
  "coverLetter": "<full cover letter, 3-4 paragraphs, ~300 words>",
  "subject": "<email subject line>",
  "openingHook": "<just the first sentence>",
  "keyPointsHighlighted": ["<what you emphasized>"],
  "wordCount": <approximate word count>
}`, 2000);
  return parseJSON(raw);
}

module.exports = { generateCoverLetter };
