const express = require('express');
const mongoose = require('mongoose');
const requireAuth = require('../middleware/auth');
const WatchRecord = require('../models/WatchRecord');

const router = express.Router();

// Shared aggregation prefix: join each watch record with its cached
// YouTube metadata, and drop videos we couldn't enrich (deleted/private).
function withVideoMetadata(userId) {
  return [
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $lookup: {
        from: 'videocaches',
        localField: 'videoId',
        foreignField: 'videoId',
        as: 'video',
      },
    },
    { $unwind: { path: '$video', preserveNullAndEmptyArrays: false } },
    { $match: { 'video.unavailable': { $ne: true } } },
  ];
}

// GET /api/insights/overview
// High-level stat-card numbers for the top of the dashboard.
router.get('/overview', requireAuth, async (req, res) => {
  try {
    const pipeline = [
      ...withVideoMetadata(req.userId),
      {
        $group: {
          _id: null,
          totalVideos: { $sum: 1 },
          totalWatchTimeSeconds: { $sum: '$video.durationSeconds' },
          shortsCount: { $sum: { $cond: ['$video.isShort', 1, 0] } },
          distinctDays: { $addToSet: { $dateToString: { format: '%Y-%m-%d', date: '$watchedAt' } } },
        },
      },
    ];

    const [result] = await WatchRecord.aggregate(pipeline);

    if (!result) {
      return res.json({
        totalVideos: 0,
        totalWatchTimeSeconds: 0,
        avgWatchTimePerVideoSeconds: 0,
        shortsCount: 0,
        longFormCount: 0,
        activeDays: 0,
        avgVideosPerActiveDay: 0,
      });
    }

    const activeDays = result.distinctDays.length || 1;

    res.json({
      totalVideos: result.totalVideos,
      totalWatchTimeSeconds: result.totalWatchTimeSeconds,
      avgWatchTimePerVideoSeconds: Math.round(result.totalWatchTimeSeconds / result.totalVideos),
      shortsCount: result.shortsCount,
      longFormCount: result.totalVideos - result.shortsCount,
      activeDays,
      avgVideosPerActiveDay: Math.round((result.totalVideos / activeDays) * 10) / 10,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to compute overview stats.' });
  }
});

// GET /api/insights/categories
// Count + average watch time per YouTube content category.
router.get('/categories', requireAuth, async (req, res) => {
  try {
    const pipeline = [
      ...withVideoMetadata(req.userId),
      {
        $group: {
          _id: '$video.categoryName',
          count: { $sum: 1 },
          totalWatchTimeSeconds: { $sum: '$video.durationSeconds' },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          count: 1,
          totalWatchTimeSeconds: 1,
          avgWatchTimeSeconds: { $round: [{ $divide: ['$totalWatchTimeSeconds', '$count'] }, 0] },
        },
      },
      { $sort: { count: -1 } },
    ];

    const categories = await WatchRecord.aggregate(pipeline);
    res.json({ categories });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to compute category insights.' });
  }
});

// GET /api/insights/channels?limit=10
// Top channels by number of videos watched.
router.get('/channels', requireAuth, async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);

    const pipeline = [
      ...withVideoMetadata(req.userId),
      {
        $group: {
          _id: '$video.channelName',
          count: { $sum: 1 },
          totalWatchTimeSeconds: { $sum: '$video.durationSeconds' },
        },
      },
      {
        $project: {
          _id: 0,
          channel: '$_id',
          count: 1,
          totalWatchTimeSeconds: 1,
        },
      },
      { $sort: { count: -1 } },
      { $limit: limit },
    ];

    const channels = await WatchRecord.aggregate(pipeline);
    res.json({ channels });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to compute channel insights.' });
  }
});

// GET /api/insights/timeline
// Monthly video count, for the "how has my consumption changed" line chart.
router.get('/timeline', requireAuth, async (req, res) => {
  try {
    const pipeline = [
      ...withVideoMetadata(req.userId),
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$watchedAt' } },
          count: { $sum: 1 },
          totalWatchTimeSeconds: { $sum: '$video.durationSeconds' },
        },
      },
      { $project: { _id: 0, month: '$_id', count: 1, totalWatchTimeSeconds: 1 } },
      { $sort: { month: 1 } },
    ];

    const timeline = await WatchRecord.aggregate(pipeline);
    res.json({ timeline });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to compute timeline insights.' });
  }
});

module.exports = router;
