import express from 'express';
import Scheme from '../models/Scheme.js';
import ChatLog from '../models/ChatLog.js';
import { optionalAuth } from '../middleware/auth.js';
import { chatInputSchema } from '../utils/validators.js';
import { chatWithAI } from '../services/geminiService.js';

const router = express.Router();

// POST /api/chat
router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const { message, language, history, usedVoice } = chatInputSchema.parse(req.body);
    const schemes = await Scheme.find({ status: 'published' })
      .select('title localized level state category benefitAmount benefitSummary requiredDocuments officialUrl shortDescription')
      .lean();

    const { aiProvider, reply } = await chatWithAI({
      message,
      history,
      language,
      schemes,
      userProfile: req.user || null,
    });

    // Store strictly anonymized chat metadata for CSP impact stats
    ChatLog.create({
      language,
      aiProvider,
      usedVoiceHint: usedVoice,
      messageLength: message.length,
    }).catch(() => {});

    res.json({
      reply,
      language,
      aiProvider,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
