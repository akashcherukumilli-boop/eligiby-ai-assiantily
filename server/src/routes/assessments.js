import express from 'express';
import Scheme from '../models/Scheme.js';
import Assessment from '../models/Assessment.js';
import { verifyAuth, optionalAuth } from '../middleware/auth.js';
import { assessmentInputSchema, INCOME_BRACKET_MAP } from '../utils/validators.js';
import { evaluateProfileAgainstSchemes } from '../services/eligibilityEngine.js';
import { evaluateEligibilityWithAI } from '../services/geminiService.js';

const router = express.Router();

// POST /api/assessments/evaluate
router.post('/evaluate', optionalAuth, async (req, res, next) => {
  try {
    const input = assessmentInputSchema.parse(req.body);
    const maxIncomeValue = INCOME_BRACKET_MAP[input.incomeBracket];

    const profileSnapshot = {
      age: input.age,
      gender: input.gender,
      state: input.state,
      habitation: input.habitation || 'Vedullanarava',
      occupation: input.occupation,
      incomeBracket: input.incomeBracket,
      maxIncomeValue,
      category: input.category,
      isStudent: input.isStudent || input.occupation === 'student',
      isFarmer: input.isFarmer || input.occupation === 'farmer',
      isSenior: input.isSenior || input.age >= 60,
      isWidow: input.isWidow,
      hasDisability: input.hasDisability,
      hasBplCard: input.hasBplCard,
      ownedDocuments: input.ownedDocuments,
    };

    const publishedSchemes = await Scheme.find({ status: 'published' }).lean();
    const candidates = evaluateProfileAgainstSchemes(profileSnapshot, publishedSchemes);

    const { aiProvider, aiSummary, enrichedResults } = await evaluateEligibilityWithAI({
      profile: profileSnapshot,
      candidates,
      language: input.language,
    });

    const assessment = await Assessment.create({
      userId: req.user?._id || null,
      profileSnapshot,
      language: input.language,
      matchedSchemes: enrichedResults,
      aiSummary,
      aiProvider,
    });

    res.status(201).json(assessment);
  } catch (err) {
    next(err);
  }
});

// GET /api/assessments/mine
router.get('/mine', verifyAuth, async (req, res, next) => {
  try {
    const items = await Assessment.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// GET /api/assessments/:id
router.get('/:id', verifyAuth, async (req, res, next) => {
  try {
    const item = await Assessment.findById(req.params.id).lean();
    if (!item) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }
    const isOwner = item.userId && String(item.userId) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

export default router;
