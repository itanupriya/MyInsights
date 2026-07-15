const mongoose = require('mongoose');

const videoCacheSchema = new mongoose.Schema(
  {
    videoId: { type: String, required: true, unique: true, index: true },
    title: { type: String },
    channelId: { type: String },
    channelName: { type: String },
    categoryId: { type: String },
    categoryName: { type: String },
    durationSeconds: { type: Number },
    isShort: { type: Boolean, default: false },
    fetchedAt: { type: Date, default: Date.now },
    // If the video was deleted/private/unavailable, we still cache that fact
    // so we don't keep re-requesting it from the YouTube API.
    unavailable: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VideoCache', videoCacheSchema);
