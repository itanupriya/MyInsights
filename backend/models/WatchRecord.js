const mongoose = require('mongoose');

const watchRecordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    videoId: { type: String, required: true },
    titleAtWatchTime: { type: String },
    watchedAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

// Speed up per-user time range queries
watchRecordSchema.index({ userId: 1, watchedAt: -1 });

module.exports = mongoose.model('WatchRecord', watchRecordSchema);
