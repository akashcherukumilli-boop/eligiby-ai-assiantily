import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';

let firebaseReady = false;
let initAttempted = false;

export function initFirebaseAdmin() {
  if (initAttempted) return firebaseReady;
  initAttempted = true;

  if (admin.apps.length > 0) {
    firebaseReady = true;
    return true;
  }

  try {
    const saPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    if (saPath) {
      const resolved = path.isAbsolute(saPath)
        ? saPath
        : path.resolve(process.cwd(), saPath);

      if (fs.existsSync(resolved)) {
        const serviceAccount = JSON.parse(fs.readFileSync(resolved, 'utf8'));
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
        firebaseReady = true;
        console.log('[Firebase Admin] Initialized using service account file.');
        return true;
      } else {
        console.warn(`[Firebase Admin] Service account file not found at: ${resolved}`);
      }
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY;

    const looksLikePlaceholder =
      !projectId ||
      !clientEmail ||
      !privateKeyRaw ||
      projectId.includes('your_firebase_project_id') ||
      privateKeyRaw.includes('YOUR_PRIVATE_KEY_HERE');

    if (!looksLikePlaceholder) {
      const privateKey = privateKeyRaw.replace(/\\n/g, '\n');
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
      firebaseReady = true;
      console.log('[Firebase Admin] Initialized using environment credentials.');
      return true;
    }

    console.warn(
      '[Firebase Admin] Not configured. Protected auth routes will return 503 until Firebase credentials are set in server/.env.'
    );
    return false;
  } catch (err) {
    console.error('[Firebase Admin] Initialization failed:', err.message);
    firebaseReady = false;
    return false;
  }
}

export function isFirebaseConfigured() {
  return firebaseReady;
}

export function getFirebaseAuth() {
  if (!firebaseReady) {
    throw new Error('Firebase Admin SDK is not configured.');
  }
  return admin.auth();
}
