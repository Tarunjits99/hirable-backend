const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');

// GET /api/users/me
router.get('/me', auth, async (req, res) => {
  res.json({
    success: true,
    data: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      tier: req.user.tier,
      trialDaysLeft: req.user.trial_ends_at
        ? Math.max(0, Math.ceil((new Date(req.user.trial_ends_at) - new Date()) / (1000 * 60 * 60 * 24)))
        : 0,
      atsScansUsed: req.user.ats_scans_used,
      createdAt: req.user.created_at,
    },
  });
});

// PUT /api/users/me
router.put('/me', auth, async (req, res) => {
  try {
    const { name, targetRole, targetLocation, targetSalary } = req.body;
    const { data } = await supabase
      .from('users')
      .update({ name, target_role: targetRole, target_location: targetLocation, target_salary: targetSalary })
      .eq('id', req.user.id)
      .select()
      .single();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// POST /api/users/subscription - RevenueCat webhook
router.post('/subscription', async (req, res) => {
  try {
    const { event } = req.body;
    if (!event) return res.status(400).json({ error: 'No event' });

    const { type, app_user_id, product_id } = event;

    let tier = 'free_trial';
    if (type === 'INITIAL_PURCHASE' || type === 'RENEWAL') {
      tier = product_id?.includes('premium') ? 'premium' : 'basic';
    } else if (type === 'CANCELLATION' || type === 'EXPIRATION') {
      tier = 'expired';
    }

    await supabase
      .from('users')
      .update({ tier })
      .eq('firebase_uid', app_user_id);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Webhook error' });
  }
});

module.exports = router;
