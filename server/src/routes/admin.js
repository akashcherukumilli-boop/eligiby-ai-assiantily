import express from 'express';
import Scheme from '../models/Scheme.js';
import User from '../models/User.js';
import Assessment from '../models/Assessment.js';
import ApplicationTracker from '../models/ApplicationTracker.js';
import ChatLog from '../models/ChatLog.js';
import { verifyAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(verifyAuth, requireRole('admin'));

// GET /api/admin/metrics
router.get('/metrics', async (_req, res, next) => {
  try {
    const [
      schemeStats,
      totalUsers,
      totalAssessments,
      totalTrackedApps,
      totalChatQueries,
      voiceChatQueries,
      byLanguage,
      byTrackerStatus,
      byHabitation,
      topMatchedSchemes,
      recentAssessments,
    ] = await Promise.all([
      Scheme.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      User.countDocuments(),
      Assessment.countDocuments(),
      ApplicationTracker.countDocuments(),
      ChatLog.countDocuments(),
      ChatLog.countDocuments({ usedVoiceHint: true }),
      Assessment.aggregate([
        { $group: { _id: '$language', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      ApplicationTracker.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Assessment.aggregate([
        { $group: { _id: { $ifNull: ['$profileSnapshot.habitation', 'Unspecified'] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      Assessment.aggregate([
        { $unwind: '$matchedSchemes' },
        { $group: { _id: '$matchedSchemes.title', matches: { $sum: 1 }, avgConfidence: { $avg: '$matchedSchemes.aiConfidence' } } },
        { $sort: { matches: -1 } },
        { $limit: 6 },
      ]),
      Assessment.find()
        .select('profileSnapshot.state profileSnapshot.habitation profileSnapshot.occupation profileSnapshot.category profileSnapshot.incomeBracket language aiProvider matchedSchemes.status createdAt')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
    ]);

    const statusCounts = { published: 0, draft: 0, archived: 0 };
    for (const row of schemeStats) {
      if (row._id in statusCounts) statusCounts[row._id] = row.count;
    }

    const anonymizedRecent = recentAssessments.map((a) => ({
      id: a._id,
      state: a.profileSnapshot?.state || '—',
      habitation: a.profileSnapshot?.habitation || '—',
      occupation: a.profileSnapshot?.occupation || '—',
      category: a.profileSnapshot?.category || '—',
      incomeBracket: a.profileSnapshot?.incomeBracket || '—',
      language: a.language,
      aiProvider: a.aiProvider,
      matchCount: a.matchedSchemes?.length || 0,
      likelyCount: (a.matchedSchemes || []).filter((m) => m.status === 'likely_eligible').length,
      createdAt: a.createdAt,
    }));

    res.json({
      totals: {
        publishedSchemes: statusCounts.published,
        draftSchemes: statusCounts.draft,
        archivedSchemes: statusCounts.archived,
        totalSchemes: statusCounts.published + statusCounts.draft + statusCounts.archived,
        totalUsers,
        totalAssessments,
        totalTrackedApps,
        totalChatQueries,
        voiceChatQueries,
      },
      charts: {
        byLanguage: byLanguage.map((r) => ({ language: r._id || 'en', count: r.count })),
        byTrackerStatus: byTrackerStatus.map((r) => ({ status: r._id || 'saved', count: r.count })),
        byHabitation: byHabitation.map((r) => ({ habitation: r._id || 'Other', count: r.count })),
        topMatchedSchemes: topMatchedSchemes.map((r) => ({
          title: r._id,
          matches: r.matches,
          avgConfidence: Math.round(r.avgConfidence || 0),
        })),
      },
      recentAssessments: anonymizedRecent,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users (anonymized role/habitation summary)
router.get('/users', async (_req, res, next) => {
  try {
    const byRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);
    const byLanguage = await User.aggregate([
      { $group: { _id: '$preferredLanguage', count: { $sum: 1 } } },
    ]);
    res.json({ byRole, byLanguage });
  } catch (err) {
    next(err);
  }
});

export default router;
