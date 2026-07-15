const express = require('express');
const multer = require('multer');
const requireAuth = require('../middleware/auth');
const { parseTakeoutJson } = require('../utils/parseTakeout');
const { fetchVideoMetadataBatch } = require('../utils/youtubeApi');
const WatchRecord = require('../models/WatchRecord');
const VideoCache = require('../models/VideoCache');
const User = require('../models/User');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 75 * 1024 * 1024 }, // 75MB - takeout files can get large
});

router.post('/', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Attach your watch-history.json.' });
  }

  let parsed;
  try {
    parsed = parseTakeoutJson(req.file.buffer);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const { records, totalParsed, skipped } = parsed;

  if (records.length === 0) {
    return res.status(400).json({ error: 'No usable watch records found in this file.' });
  }

  const uniqueVideoIds = [...new Set(records.map((r) => r.videoId))];

  // 1. Check the shared cache first so we never re-fetch a video that
  //    ANY user has already enriched before.
  const cached = await VideoCache.find({ videoId: { $in: uniqueVideoIds } });
  const cachedIds = new Set(cached.map((c) => c.videoId));
  const idsToFetch = uniqueVideoIds.filter((id) => !cachedIds.has(id));

  // 2. Fetch only what's missing from the YouTube Data API (in batches of 50)
  if (idsToFetch.length > 0) {
    const freshMetadata = await fetchVideoMetadataBatch(idsToFetch);
    const bulkOps = Object.entries(freshMetadata).map(([videoId, meta]) => ({
      updateOne: {
        filter: { videoId },
        update: { $set: { videoId, ...meta, fetchedAt: new Date() } },
        upsert: true,
      },
    }));
    if (bulkOps.length > 0) await VideoCache.bulkWrite(bulkOps);
  }

  // 3. Replace this user's previous history with the freshly uploaded set.
  //    (Keeps things simple: one upload = one source of truth per user.)
  await WatchRecord.deleteMany({ userId: req.userId });

  const docs = records.map((r) => ({
    userId: req.userId,
    videoId: r.videoId,
    titleAtWatchTime: r.titleAtWatchTime,
    watchedAt: r.watchedAt,
  }));

  // insertMany in chunks to avoid one giant payload on very large histories
  const CHUNK = 5000;
  for (let i = 0; i < docs.length; i += CHUNK) {
    await WatchRecord.insertMany(docs.slice(i, i + CHUNK), { ordered: false });
  }

  await User.findByIdAndUpdate(req.userId, { lastUploadAt: new Date() });

  res.json({
    message: 'Watch history uploaded and enriched successfully.',
    totalEntriesInFile: totalParsed,
    skippedEntries: skipped,
    savedRecords: docs.length,
    uniqueVideos: uniqueVideoIds.length,
    newlyFetchedFromApi: idsToFetch.length,
    servedFromCache: cachedIds.size,
  });
});

module.exports = router;
