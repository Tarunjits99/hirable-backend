const { callClaude, parseJSON } = require('../config/claude');

const ATS_SYSTEM_PROMPT = `You are a world-class ATS (Applicant Tracking System) expert and senior technical recruiter with 15+ years of experience at top tech companies. You deeply understand how ATS software parses resumes, what keywords matter, and what makes candidates stand out.

Analyze resumes with extreme precision. Be specific, actionable, and honest. Return ONLY valid JSON — no markdown, no explanation outside the JSON.`;

async function scoreResume(resumeText, jobDescription) {
  const userMessage = `
RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Analyze this resume against the job description thoroughly. Return this exact JSON structure:
{
  "atsScore": <integer 0-100>,
  "verdict": "<one powerful sentence summarizing the match quality>",
  "matchLevel": "<'Strong Match' | 'Good Match' | 'Moderate Match' | 'Weak Match'>",
  "keywordMatches": ["<matched keyword from JD found in resume>", ...],
  "missingKeywords": ["<critical keyword from JD NOT in resume>", ...],
  "suggestions": [
    { "text": "<specific actionable suggestion>", "impact": "+X%", "priority": "<'high'|'medium'|'low'>" }
  ],
  "breakdown": {
    "content": <0-100>,
    "structure": <0-100>,
    "keywords": <0-100>,
    "readability": <0-100>
  },
  "strengths": ["<specific strength>", ...],
  "weaknesses": ["<specific weakness>", ...],
  "quickWins": ["<do this TODAY to improve your score>", ...]
}`;

  const raw = await callClaude(ATS_SYSTEM_PROMPT, userMessage, 2000);
  return parseJSON(raw);
}

module.exports = { scoreResume };
