const { callClaude, parseJSON } = require('../config/claude');

const REWRITER_SYSTEM = `You are an elite resume writer who has helped thousands of candidates land jobs at FAANG companies. You specialize in ATS optimization, powerful action verbs, quantified achievements, and keyword integration. Return ONLY valid JSON.`;

async function rewriteBullets(bullets, targetRole, missingKeywords, company = '') {
  const raw = await callClaude(REWRITER_SYSTEM, `
TARGET ROLE: ${targetRole}
TARGET COMPANY: ${company}
MISSING KEYWORDS TO INTEGRATE: ${missingKeywords.join(', ')}

ORIGINAL BULLETS:
${bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}

Rewrite each bullet to:
- Start with a powerful action verb
- Include specific metrics/numbers where possible
- Naturally integrate missing keywords
- Use the STAR format where appropriate
- Be ATS-optimized and human-readable

Return JSON:
{
  "rewrittenBullets": [
    { "original": "...", "improved": "...", "improvement": "+X%", "keywordsAdded": ["..."] }
  ],
  "newSummary": "<compelling 3-4 sentence professional summary tailored to the role and company>",
  "skillsToAdd": ["skill1", "skill2"],
  "estimatedScoreIncrease": "+X points"
}`, 2000);
  return parseJSON(raw);
}

async function generateSummary(resumeData, targetRole, jobDescription) {
  const raw = await callClaude(REWRITER_SYSTEM, `
CANDIDATE INFO:
Name: ${resumeData.personalInfo?.name}
Current Role: ${resumeData.experience?.[0]?.title} at ${resumeData.experience?.[0]?.company}
Education: ${resumeData.education?.[0]?.degree} from ${resumeData.education?.[0]?.school}
Skills: ${resumeData.skills?.join(', ')}

TARGET ROLE: ${targetRole}
JOB DESCRIPTION EXCERPT: ${jobDescription?.substring(0, 500)}

Write a powerful 3-4 sentence professional summary. Make it specific, keyword-rich, and compelling.

Return JSON:
{
  "summary": "<the professional summary>",
  "alternativeVersions": ["<version 2>", "<version 3>"]
}`, 1000);
  return parseJSON(raw);
}

async function optimizeResume(resumeText, targetRole, jobDescription = '') {
  const raw = await callClaude(REWRITER_SYSTEM, `
TARGET ROLE: ${targetRole}
JOB DESCRIPTION:
${jobDescription || 'No specific job description provided.'}

ORIGINAL RESUME:
${resumeText}

Rewrite this into a complete ATS-friendly resume. Keep facts truthful and do not invent employers, degrees, dates, phone numbers, emails, or certifications.
Use a clean single-column structure that can be parsed by ATS systems. Include these sections when available:
- Name and contact
- Target role headline
- Professional summary
- Core skills
- Professional experience with achievement bullets
- Projects
- Education
- Certifications

Tailor the wording to the target role and job description. Add relevant keywords only when they fit the candidate background.

Return JSON:
{
  "title": "<resume title>",
  "optimizedResume": "<plain text resume, ATS friendly>",
  "atsScoreEstimate": <0-100>,
  "targetRole": "<target role>",
  "keywordsAdded": ["<keyword>"],
  "missingInfo": ["<important missing info the user should add>"],
  "downloadFormats": ["PDF", "Word", "Plain Text"]
}`, 4000);
  return parseJSON(raw);
}

module.exports = { rewriteBullets, generateSummary, optimizeResume };
