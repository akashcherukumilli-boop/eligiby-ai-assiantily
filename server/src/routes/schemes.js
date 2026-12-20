import express from 'express';
import mongoose from 'mongoose';
import Scheme from '../models/Scheme.js';
import { verifyAuth, optionalAuth, requireRole } from '../middleware/auth.js';
import {
  schemeCreateSchema,
  schemeUpdateSchema,
  schemeStatusSchema,
} from '../utils/validators.js';

const router = express.Router();

// GET /api/schemes/meta
router.get('/meta', async (_req, res, next) => {
  try {
    const [categories, states, totalPublished, featuredCount] = await Promise.all([
      Scheme.distinct('category', { status: 'published' }),
      Scheme.distinct('state', { status: 'published' }),
      Scheme.countDocuments({ status: 'published' }),
      Scheme.countDocuments({ status: 'published', featured: true }),
    ]);

    res.json({
      categories: categories.sort(),
      states: states.sort(),
      totalPublished,
      featuredCount,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/schemes
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      q = '',
      level = '',
      category = '',
      state = '',
      featured = '',
      status = 'published',
      page = '1',
      limit = '24',
    } = req.query;

    const filter = {};
    const isAdmin = req.user?.role === 'admin';

    if (isAdmin && status === 'all') {
      // show all statuses
    } else if (isAdmin && ['published', 'draft', 'archived'].includes(String(status))) {
      filter.status = String(status);
    } else {
      filter.status = 'published';
    }

    if (['central', 'state'].includes(String(level))) {
      filter.level = String(level);
    }

    if (category && String(category) !== 'all') {
      filter.category = String(category);
    }

    if (state && String(state) !== 'all') {
      filter.$or = [{ state: String(state) }, { state: 'All India' }];
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (q && String(q).trim()) {
      const escaped = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const textCond = [
        { title: regex },
        { shortDescription: regex },
        { description: regex },
        { category: regex },
        { department: regex },
        { 'localized.te.title': regex },
        { 'localized.hi.title': regex },
        { 'localized.ta.title': regex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: textCond }];
        delete filter.$or;
      } else {
        filter.$or = textCond;
      }
    }

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      Scheme.find(filter)
        .sort({ featured: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Scheme.countDocuments(filter),
    ]);

    res.json({
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/schemes/:idOrSlug
router.get('/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.isValidObjectId(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: idOrSlug.toLowerCase() };

    const scheme = await Scheme.findOne(query).lean();
    if (!scheme) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }

    if (scheme.status !== 'published' && req.user?.role !== 'admin') {
      return res.status(404).json({ error: 'Scheme not found.' });
    }

    res.json(scheme);
  } catch (err) {
    next(err);
  }
});

// POST /api/schemes (Admin only)
router.post('/', verifyAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = schemeCreateSchema.parse(req.body);
    const scheme = await Scheme.create({
      ...parsed,
      createdBy: req.user._id,
    });
    res.status(201).json(scheme);
  } catch (err) {
    next(err);
  }
});

// PUT /api/schemes/:id (Admin only)
router.put('/:id', verifyAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = schemeUpdateSchema.parse(req.body);
    const updated = await Scheme.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/schemes/:id/status (Admin only)
router.patch('/:id/status', verifyAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = schemeStatusSchema.parse(req.body);
    const updated = await Scheme.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/schemes/:id (Admin only)
router.delete('/:id', verifyAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const deleted = await Scheme.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }
    res.json({ message: 'Scheme deleted successfully.', id: deleted._id });
  } catch (err) {
    next(err);
  }
});

export default router;
