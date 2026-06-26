require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const atsRoutes    = require('./routes/ats');
const aiRoutes     = require('./routes/ai');
const resumeRoutes = require('./routes/resumes');
const userRoutes   = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;

// ── SECURITY ──────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true,
}));

// ── RATE LIMITING ─────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 100,
  message: { error: 'Too many requests. Please try again in 15 minutes.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 10,
  message: { error: 'AI rate limit reached. Please wait a moment.' },
});

app.use(globalLimiter);
app.use(morgan('dev'));
app.use(express.json({ limit: '5mb' }));

// ── HEALTH CHECK ──────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    services: {
      claude: !!process.env.ANTHROPIC_API_KEY,
      supabase: !!process.env.SUPABASE_URL,
      firebase: !!process.env.FIREBASE_PROJECT_ID,
    },
  });
});

// ── ROUTES ────────────────────────────────────────────────────────
app.use('/api/ats',     aiLimiter, atsRoutes);
app.use('/api/ai',      aiLimiter, aiRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/users',   userRoutes);

// ── 404 ───────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ── ERROR HANDLER ─────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error. Please try again.' });
});

// ── START ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════╗
║   ResumeIQ Backend v1.0.0            ║
║   Running on port ${PORT}               ║
║   Claude: claude-sonnet-4-6         ║
╚══════════════════════════════════════╝
  `);
});

module.exports = app;
