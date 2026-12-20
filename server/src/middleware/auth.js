import { getFirebaseAuth, isFirebaseConfigured } from '../config/firebase.js';
import User from '../models/User.js';

function getAdminEmails() {
  const raw = process.env.ADMIN_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function resolveUserFromToken(token) {
  const decoded = await getFirebaseAuth().verifyIdToken(token);
  const email = (decoded.email || '').toLowerCase();
  const isAdminEmail = email && getAdminEmails().includes(email);

  let user = await User.findOne({ firebaseUid: decoded.uid });
  if (!user && email) {
    user = await User.findOne({ email });
    if (user) {
      user.firebaseUid = decoded.uid;
      if (isAdminEmail && user.role !== 'admin') user.role = 'admin';
      await user.save();
    }
  }

  if (!user) {
    user = await User.create({
      firebaseUid: decoded.uid,
      email: email || `${decoded.uid}@no-email.local`,
      displayName: decoded.name || email.split('@')[0] || 'Citizen',
      role: isAdminEmail ? 'admin' : 'citizen',
    });
  } else if (isAdminEmail && user.role !== 'admin') {
    user.role = 'admin';
    await user.save();
  }

  return user;
}

export async function verifyAuth(req, res, next) {
  try {
    if (!isFirebaseConfigured()) {
      return res.status(503).json({
        error: 'Authentication service is not configured on the server. Set Firebase Admin credentials in server/.env.',
      });
    }

    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    }

    const token = header.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Empty authentication token.' });
    }

    const user = await resolveUserFromToken(token);
    req.user = user;
    next();
  } catch (err) {
    if (err.code && String(err.code).startsWith('auth/')) {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
    next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    if (!isFirebaseConfigured()) return next();
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return next();
    const token = header.slice(7).trim();
    if (!token) return next();

    const user = await resolveUserFromToken(token);
    req.user = user;
  } catch {
    // Guest fallback when optional token is invalid/expired
  }
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ error: `Forbidden: ${role} role required.` });
    }
    next();
  };
}
