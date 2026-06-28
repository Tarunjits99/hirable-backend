const founderEmails = new Set(
  (process.env.FOUNDER_PREMIUM_EMAILS || 'tarunjits99@gmail.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

function isFounderEmail(email) {
  return !!email && founderEmails.has(String(email).trim().toLowerCase());
}

function tierForEmail(email) {
  return isFounderEmail(email) ? 'premium' : 'free_trial';
}

module.exports = { isFounderEmail, tierForEmail };
