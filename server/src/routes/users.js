import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Scheme from '../models/Scheme.js';
import ApplicationTracker from '../models/ApplicationTracker.js';
import { verifyAuth } from '../middleware/auth.js';
import {
  userUpdateSchema,
  trackerCreateSchema,
  trackerUpdateSchema,
} from '../utils/validators.js';

const router = express.Router();

// All user routes require authentication
router.use(verifyAuth);

// GET /api/users/me
router.get('/me', async (req, res) => {
  res.json({
    id: req.user._id,
    email: req.user.email,
    displayName: req.user.displayName,
    role: req.user.role,
    preferredLanguage: req.user.preferredLanguage,
    habitation: req.user.habitation,
    savedSchemesCount: req.user.savedSchemes?.length || 0,
    savedSchemes: req.user.savedSchemes || [],
    createdAt: req.user.createdAt,
  });
});

// PATCH /api/users/me
router.patch('/me', async (req, res, next) => {
  try {
    const parsed = userUpdateSchema.parse(req.body);
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    res.json({
      id: updated._id,
      email: updated.email,
      displayName: updated.displayName,
      role: updated.role,
      preferredLanguage: updated.preferredLanguage,
      habitation: updated.habitation,
      savedSchemes: updated.savedSchemes || [],
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/users/me/saved
router.get('/me/saved', async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'savedSchemes',
        match: { status: { $ne: 'archived' } },
      })
      .lean();
    res.json({ items: user?.savedSchemes || [] });
  } catch (err) {
    next(err);
  }
});

// POST /api/users/me/saved/:schemeId (toggle or ensure saved)
router.post('/me/saved/:schemeId', async (req, res, next) => {
  try {
    const { schemeId } = req.params;
    if (!mongoose.isValidObjectId(schemeId)) {
      return res.status(400).json({ error: 'Invalid schemeId.' });
    }
    const scheme = await Scheme.findById(schemeId).select('_id');
    if (!scheme) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { savedSchemes: scheme._id } },
      { new: true }
    ).select('savedSchemes');

    res.status(200).json({ savedSchemes: updated.savedSchemes, saved: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/users/me/saved/:schemeId
router.delete('/me/saved/:schemeId', async (req, res, next) => {
  try {
    const { schemeId } = req.params;
    if (!mongoose.isValidObjectId(schemeId)) {
      return res.status(400).json({ error: 'Invalid schemeId.' });
    }
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { savedSchemes: schemeId } },
      { new: true }
    ).select('savedSchemes');

    res.status(200).json({ savedSchemes: updated.savedSchemes, saved: false });
  } catch (err) {
    next(err);
  }
});

// GET /api/users/me/tracker
router.get('/me/tracker', async (req, res, next) => {
  try {
    const items = await ApplicationTracker.find({ userId: req.user._id })
      .populate('schemeId', 'slug title localized level category benefitAmount officialUrl requiredDocuments')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// POST /api/users/me/tracker
router.post('/me/tracker', async (req, res, next) => {
  try {
    const parsed = trackerCreateSchema.parse(req.body);
    const scheme = await Scheme.findById(parsed.schemeId).select('_id');
    if (!scheme) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }

    const update = {
      status: parsed.status,
      referenceNumber: parsed.referenceNumber,
      notes: parsed.notes,
      documentsReady: parsed.documentsReady,
      appliedAt: parsed.status === 'applied' ? new Date() : null,
    };

    const item = await ApplicationTracker.findOneAndUpdate(
      { userId: req.user._id, schemeId: scheme._id },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).populate('schemeId', 'slug title localized level category benefitAmount officialUrl requiredDocuments');

    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/users/me/tracker/:id
router.patch('/me/tracker/:id', async (req, res, next) => {
  try {
    const parsed = trackerUpdateSchema.parse(req.body);
    const update = { ...parsed };
    if (parsed.status === 'applied' && parsed.appliedAt === undefined) {
      update.appliedAt = new Date();
    }

    const item = await ApplicationTracker.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: update },
      { new: true, runValidators: true }
    ).populate('schemeId', 'slug title localized level category benefitAmount officialUrl requiredDocuments');

    if (!item) {
      return res.status(404).json({ error: 'Tracker entry not found.' });
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/users/me/tracker/:id
router.delete('/me/tracker/:id', async (req, res, next) => {
  try {
    const deleted = await ApplicationTracker.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Tracker entry not found.' });
    }
    res.json({ message: 'Removed from tracker.', id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
