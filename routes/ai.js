const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const auth = require('../middleware/auth');
const { requireFeature } = require('../middleware/subscription');
const { rewriteBullets, generateSummary, optimizeResume } = require('../services/rewriterService');
const { generateCoverLetter } = require('../services/coverLetterService');
const { generateQuestions, scoreAnswer } = require('../services/interviewService');
const { searchJobs, matchJobsToResume } = require('../services/jobService');
const supabase = require('../config/supabase');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

// ── REWRITER ──────────────────────────────────────────────────────
// POST /api/ai/rewrite
router.post('/rewrite', auth, requireFeature('rewriter'), async (req, res) => {
  try {
    const { bullets, targetRole, missingKeywords, company } = req.body;
    if (!bullets?.length || !targetRole) {
      return res.status(400).json({ error: 'bullets and targetRole are required' });
    }
    const result = await rewriteBullets(bullets, targetRole, missingKeywords || [], company);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error('Rewrite error:', err);
    res.status(500).json({ error: 'Failed to rewrite resume. Please try again.' });
  }
});

// POST /api/ai/summary
router.post('/summary', auth, requireFeature('rewriter'), async (req, res) => {
  try {
    const { resumeData, targetRole, jobDescription } = req.body;
    const result = await generateSummary(resumeData, targetRole, jobDescription);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate summary.' });
  }
});

// POST /api/ai/resume/upload
router.post('/resume/upload', auth, requireFeature('rewriter'), upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'resume file is required' });
    }

    const name = req.file.originalname || 'resume';
    const mime = req.file.mimetype || '';
    let text = '';

    if (mime.includes('pdf') || name.toLowerCase().endsWith('.pdf')) {
      const parsed = await pdfParse(req.file.buffer);
      text = parsed.text || '';
    } else if (
      mime.includes('text') ||
      name.toLowerCase().endsWith('.txt') ||
      name.toLowerCase().endsWith('.md')
    ) {
      text = req.file.buffer.toString('utf8');
    } else {
      return res.status(400).json({
        error: 'Unsupported file. Upload a PDF or TXT resume, or paste DOC/DOCX text into the builder.',
      });
    }

    const cleaned = text.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
    if (cleaned.length < 30) {
      return res.status(400).json({ error: 'Could not read enough resume text from this file.' });
    }

    res.json({ success: true, data: { fileName: name, text: cleaned } });
  } catch (err) {
    console.error('Resume upload error:', err);
    res.status(500).json({ error: 'Failed to parse uploaded resume.' });
  }
});

// POST /api/ai/resume/optimize
router.post('/resume/optimize', auth, requireFeature('rewriter'), async (req, res) => {
  try {
    const { resumeText, targetRole, jobDescription } = req.body;
    if (!resumeText || !targetRole) {
      return res.status(400).json({ error: 'resumeText and targetRole are required' });
    }
    const result = await optimizeResume(resumeText, targetRole, jobDescription);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error('Resume optimize error:', err);
    res.status(500).json({ error: 'Failed to optimize resume.' });
  }
});

// ── COVER LETTER ──────────────────────────────────────────────────
// POST /api/ai/cover-letter
router.post('/cover-letter', auth, requireFeature('cover_letter'), async (req, res) => {
  try {
    const { resumeText, jobDescription, company, role, tone } = req.body;
    if (!resumeText || !jobDescription) {
      return res.status(400).json({ error: 'resumeText and jobDescription are required' });
    }
    const result = await generateCoverLetter(resumeText, jobDescription, company, role, tone);

    // Save to DB
    await supabase.from('cover_letters').insert({
      user_id: req.user.id,
      company, role,
      content: result.coverLetter,
      subject: result.subject,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('Cover letter error:', err);
    res.status(500).json({ error: 'Failed to generate cover letter.' });
  }
});

// ── INTERVIEW COACH ───────────────────────────────────────────────
// POST /api/ai/interview/questions
router.post('/interview/questions', auth, requireFeature('interview'), async (req, res) => {
  try {
    const { role, company, category, resumeSummary } = req.body;
    const result = await generateQuestions(role, company, category, resumeSummary);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate interview questions.' });
  }
});

// POST /api/ai/interview/score
router.post('/interview/score', auth, requireFeature('interview'), async (req, res) => {
  try {
    const { question, answer, role } = req.body;
    if (!question || !answer) {
      return res.status(400).json({ error: 'question and answer are required' });
    }
    const result = await scoreAnswer(question, answer, role);

    // Save session
    await supabase.from('interview_sessions').insert({
      user_id: req.user.id,
      question,
      answer,
      score: result.score,
      feedback: result,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ error: 'Failed to score answer.' });
  }
});

// ── JOB MATCHING ─────────────────────────────────────────────────
// POST /api/ai/jobs/match
router.post('/jobs/match', auth, requireFeature('job_matching'), async (req, res) => {
  try {
    const { role, location, remote, skills, summary } = req.body;
    const rawJobs = await searchJobs(role, location, remote);
    const matched = await matchJobsToResume(rawJobs, skills || [], summary || '');
    res.json({ success: true, data: matched, total: matched.length });
  } catch (err) {
    console.error('Job match error:', err);
    res.status(500).json({ error: 'Failed to find job matches.' });
  }
});

// ── APPLICATIONS TRACKER ─────────────────────────────────────────
// GET /api/ai/applications
router.get('/applications', auth, async (req, res) => {
  try {
    const { data } = await supabase
      .from('applications')
      .select('*')
      .eq('user_id', req.user.id)
      .order('date_applied', { ascending: false });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// POST /api/ai/applications
router.post('/applications', auth, async (req, res) => {
  try {
    const { company, role, status, resumeId, jobUrl } = req.body;
    const { data } = await supabase
      .from('applications')
      .insert({
        user_id: req.user.id,
        company, role,
        status: status || 'Applied',
        resume_id: resumeId || null,
        job_url: jobUrl || null,
        date_applied: new Date().toISOString(),
      })
      .select()
      .single();
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track application' });
  }
});

// PATCH /api/ai/applications/:id - update status
router.patch('/applications/:id', auth, async (req, res) => {
  try {
    const { status, notes } = req.body;
    const { data } = await supabase
      .from('applications')
      .update({ status, notes, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update application' });
  }
});

module.exports = router;
