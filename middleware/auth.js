const admin = require('../config/firebase');
const supabase = require('../config/supabase');
const { isFounderEmail, tierForEmail } = require('../config/founderAccess');

const DEV_MODE = !process.env.FIREBASE_PROJECT_ID ||
  process.env.FIREBASE_PROJECT_ID === 'your-project-id';

module.exports = async function authMiddleware(req, res, next) {
  try {
    // DEV MODE — skip real auth, use a test user
    if (DEV_MODE) {
      req.user = {
        id: 'dev-user-001',
        firebase_uid: 'dev-uid',
        email: 'tarunjits99@gmail.com',
        name: 'Tarunjit',
        tier: 'premium',        // full access in dev mode
        trial_ends_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        ats_scans_used: 0,
      };
      return next();
    }

    // PRODUCTION MODE — verify real Firebase token
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing authorization header' });
    }

    const token = authHeader.split('Bearer ')[1];
    const decoded = await admin.auth().verifyIdToken(token);

    // Get or create user in Supabase
    let { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('firebase_uid', decoded.uid)
      .single();

    if (!user) {
      const { data: newUser } = await supabase
        .from('users')
        .insert({
          firebase_uid: decoded.uid,
          email: decoded.email,
          name: decoded.name || decoded.email?.split('@')[0],
          tier: tierForEmail(decoded.email),
          trial_ends_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          ats_scans_used: 0,
        })
        .select()
        .single();
      user = newUser;
    } else if (isFounderEmail(user.email) && user.tier !== 'premium') {
      const { data: updatedUser } = await supabase
        .from('users')
        .update({ tier: 'premium', updated_at: new Date().toISOString() })
        .eq('id', user.id)
        .select()
        .single();
      user = updatedUser || { ...user, tier: 'premium' };
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};
