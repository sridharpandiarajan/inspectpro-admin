import admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// Use `any` because the raw service account JSON uses snake_case keys
// (project_id, private_key, etc.) that aren't on admin.ServiceAccount's type.
// admin.credential.cert() accepts both shapes at runtime.
let serviceAccount: any;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  /**
   * ✅ PRODUCTION (Render)
   */
  console.log('🔐 Loading Firebase service account from ENV');

  try {
    const decoded = Buffer.from(
      process.env.FIREBASE_SERVICE_ACCOUNT,
      'base64'
    ).toString('utf-8');

    serviceAccount = JSON.parse(decoded);

    if (!serviceAccount.project_id) {
      throw new Error('Missing project_id in decoded service account');
    }

    console.log(
      '✅ Loaded service account from ENV for project:',
      serviceAccount.project_id
    );
  } catch (error) {
    console.error('❌ Failed to parse FIREBASE_SERVICE_ACCOUNT');
    throw error;
  }
} else {
  /**
   * ✅ LOCAL DEV (fallback)
   */
  const serviceAccountPath = path.resolve(__dirname, '../../serviceAccount.json');

  console.log('🔍 Looking for service account at:', serviceAccountPath);

  if (!fs.existsSync(serviceAccountPath)) {
    throw new Error(`❌ serviceAccount.json not found at ${serviceAccountPath}`);
  }

  const file = fs.readFileSync(serviceAccountPath, 'utf-8');
  serviceAccount = JSON.parse(file);

  if (!serviceAccount.project_id) {
    throw new Error('❌ serviceAccount.json is malformed (missing project_id)');
  }

  console.log(
    '📁 Loaded service account from file for project:',
    serviceAccount.project_id
  );
}

/**
 * 🔥 Initialize Firebase Admin
 */
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  console.log('✅ Firebase Admin initialized');
}

export const auth = admin.auth();
export const db = admin.firestore();
export default admin;