const axios = require('axios');

const YT_BASE = 'https://www.googleapis.com/youtube/v3';
const API_KEY = process.env.YOUTUBE_API_KEY;

// In-memory cache for category id -> name, refreshed once per server run.
// (Category names rarely change, so this is safe to cache long-term.)
let categoryMapCache = null;

// Fallback list in case the categories.list call fails (quota, network, etc.)
// Covers the most common IDs YouTube actually uses.
const FALLBACK_CATEGORIES = {
  1: 'Film & Animation',
  2: 'Autos & Vehicles',
  10: 'Music',
  15: 'Pets & Animals',
  17: 'Sports',
  19: 'Travel & Events',
  20: 'Gaming',
  22: 'People & Blogs',
  23: 'Comedy',
  24: 'Entertainment',
  25: 'News & Politics',
  26: 'Howto & Style',
  27: 'Education',
  28: 'Science & Technology',
  29: 'Nonprofits & Activism',
};

async function getCategoryMap(regionCode = 'US') {
  if (categoryMapCache) return categoryMapCache;

  try {
    const res = await axios.get(`${YT_BASE}/videoCategories`, {
      params: { part: 'snippet', regionCode, key: API_KEY },
    });
    const map = {};
    for (const item of res.data.items) {
      map[item.id] = item.snippet.title;
    }
    categoryMapCache = map;
    return map;
  } catch (err) {
    console.warn('Falling back to static category map:', err.message);
    categoryMapCache = FALLBACK_CATEGORIES;
    return FALLBACK_CATEGORIES;
  }
}

// Parses ISO 8601 durations like "PT4M13S" -> seconds
function parseDuration(iso) {
  if (!iso) return 0;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  return hours * 3600 + minutes * 60 + seconds;
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * Fetches metadata for up to 50 video IDs per call (YouTube API limit).
 * Returns a map: videoId -> { title, channelId, channelName, categoryId,
 * categoryName, durationSeconds, isShort } or { unavailable: true } for
 * videos that no longer exist / are private.
 */
async function fetchVideoMetadataBatch(videoIds) {
  const categoryMap = await getCategoryMap();
  const results = {};
  const batches = chunk(videoIds, 50);

  for (const batch of batches) {
    try {
      const res = await axios.get(`${YT_BASE}/videos`, {
        params: {
          part: 'snippet,contentDetails',
          id: batch.join(','),
          key: API_KEY,
        },
      });

      const found = new Set();
      for (const item of res.data.items) {
        found.add(item.id);
        const durationSeconds = parseDuration(item.contentDetails.duration);
        results[item.id] = {
          title: item.snippet.title,
          channelId: item.snippet.channelId,
          channelName: item.snippet.channelTitle,
          categoryId: item.snippet.categoryId,
          categoryName: categoryMap[item.snippet.categoryId] || 'Other',
          durationSeconds,
          // Shorts are effectively defined as vertical videos <= 60s.
          // The public API doesn't expose a direct "isShort" flag, so
          // duration is the best available proxy.
          isShort: durationSeconds > 0 && durationSeconds <= 60,
        };
      }

      // Anything requested but not returned = deleted/private video
      for (const id of batch) {
        if (!found.has(id)) results[id] = { unavailable: true };
      }
    } catch (err) {
      console.error('YouTube API batch failed:', err.response?.data || err.message);
      // Mark this batch as unavailable rather than crashing the whole upload
      for (const id of batch) results[id] = { unavailable: true };
    }
  }

  return results;
}

module.exports = { fetchVideoMetadataBatch, parseDuration, getCategoryMap };
