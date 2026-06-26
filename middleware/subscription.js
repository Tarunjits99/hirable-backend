const FEATURE_GATES = {
  ats_scan:      ['free_trial', 'basic', 'premium'],
  rewriter:      ['premium'],
  cover_letter:  ['premium'],
  job_matching:  ['premium'],
  interview:     ['premium'],
  templates_all: ['premium'],
};

const FREE_TRIAL_SCAN_LIMIT = 3;

function requireFeature(featureKey) {
  return (req, res, next) => {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const allowed = FEATURE_GATES[featureKey] || [];

    // Check trial expiry
    if (user.tier === 'free_trial') {
      const trialEnds = new Date(user.trial_ends_at);
      if (new Date() > trialEnds) {
        return res.status(403).json({
          error: 'Trial expired',
          code: 'TRIAL_EXPIRED',
          upgradeUrl: '/subscription',
        });
      }
    }

    // Check scan limit for free trial
    if (featureKey === 'ats_scan' && user.tier === 'free_trial') {
      if (user.ats_scans_used >= FREE_TRIAL_SCAN_LIMIT) {
        return res.status(403).json({
          error: `Free trial limit reached (${FREE_TRIAL_SCAN_LIMIT} scans). Upgrade to continue.`,
          code: 'SCAN_LIMIT_REACHED',
          scansUsed: user.ats_scans_used,
          upgradeUrl: '/subscription',
        });
      }
    }

    if (!allowed.includes(user.tier)) {
      return res.status(403).json({
        error: `This feature requires a ${featureKey === 'rewriter' || featureKey === 'cover_letter' ? 'Premium' : 'paid'} plan.`,
        code: 'FEATURE_LOCKED',
        requiredTier: allowed[0],
        upgradeUrl: '/subscription',
      });
    }

    next();
  };
}

module.exports = { requireFeature };
