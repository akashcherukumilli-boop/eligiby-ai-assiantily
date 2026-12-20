import express from 'express';
import { isDBConnected } from '../config/db.js';
import { isFirebaseConfigured } from '../config/firebase.js';
import { isGeminiConfigured } from '../services/geminiService.js';

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Eligify AI API',
    timestamp: new Date().toISOString(),
    database: isDBConnected() ? 'connected' : 'disconnected',
    firebaseAdminConfigured: isFirebaseConfigured(),
    geminiConfigured: isGeminiConfigured(),
  });
});

export default router;
