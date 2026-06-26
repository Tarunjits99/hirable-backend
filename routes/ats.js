const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { requireFeature } = require('../middleware/subscription');
const { scoreResume } = require('../services/atsService');
const supabase = require('../config/supabase');

// POST /api/ats/score
router.post('/score', auth, requireFeature('ats_scan'), async (req, res) => {
  try {
    const { resumeText, jobDescription, resumeId } = req.body;
    if (!resumeText || !jobDescription) {
      return res.status(400).json({ error: 'resumeText and jobDescription are required' });
    }

    const result = await scoreResume(resumeText, jobDescription);

    // Save scan to DB + increment counter
    await supabase.from('ats_scans').insert({
      user_id: req.user.id,
      resume_id: resumeId || null,
      ats_score: result.atsScore,
      result: result,
    });

    await supabase
      .from('users')
      .update({ ats_scans_used: (req.user.ats_scans_used || 0) + 1 })
      .eq('id', req.user.id);

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('ATS score error:', err);
    res.status(500).json({ error: 'Failed to analyze resume. Please try again.' });
  }
});

// GET /api/ats/history
router.get('/history', auth, async (req, res) => {
  try {
    const { data } = await supabase
      .from('ats_scans')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(20);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
