const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');
const { v4: uuidv4 } = require('uuid');

// GET /api/resumes - list all user resumes
router.get('/', auth, async (req, res) => {
  try {
    const { data } = await supabase
      .from('resumes')
      .select('*')
      .eq('user_id', req.user.id)
      .order('updated_at', { ascending: false });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch resumes' });
  }
});

// GET /api/resumes/:id - single resume
router.get('/:id', auth, async (req, res) => {
  try {
    const { data } = await supabase
      .from('resumes')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    if (!data) return res.status(404).json({ error: 'Resume not found' });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch resume' });
  }
});

// POST /api/resumes - create resume
router.post('/', auth, async (req, res) => {
  try {
    const { name, targetRole, content } = req.body;
    const { data } = await supabase
      .from('resumes')
      .insert({
        id: uuidv4(),
        user_id: req.user.id,
        name: name || 'Untitled Resume',
        target_role: targetRole || '',
        ats_score: 0,
        content: content || {},
      })
      .select()
      .single();
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create resume' });
  }
});

// PUT /api/resumes/:id - update resume
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, targetRole, content, atsScore } = req.body;
    const { data } = await supabase
      .from('resumes')
      .update({
        name,
        target_role: targetRole,
        content,
        ats_score: atsScore,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select()
      .single();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update resume' });
  }
});

// DELETE /api/resumes/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    await supabase
      .from('resumes')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resume' });
  }
});

module.exports = router;
