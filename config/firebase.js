const admin = require('firebase-admin');

if (!admin.apps.length) {
  const projectId  = process.env.FIREBASE_PROJECT_ID || '';
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || '';
  const privateKey = process.env.FIREBASE_PRIVATE_KEY || '';

  // Treat any leftover placeholder value as "not configured"
  const isPlaceholder = (v) =>
    !v ||
    /your[-_]?project|your[-_]?key|your_private_key_here|adminsdk@your-project/i.test(v);

  const hasFirebase =
    !isPlaceholder(projectId) &&
    !isPlaceholder(clientEmail) &&
    !isPlaceholder(privateKey);

  if (hasFirebase) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
    console.log('✅ Firebase Admin initialized');
  } else {
    // Initialize with no credential — auth middleware will use dev mode
    admin.initializeApp({ projectId: 'resumeiq-dev' });
    console.log('⚠️  Firebase running in dev mode (no credentials set)');
  }
}

module.exports = admin;
