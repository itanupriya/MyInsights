/**
 * Parses the JSON export of YouTube watch history from Google Takeout.
 *
 * How to get this file (for the README / user instructions):
 *   1. Go to https://takeout.google.com
 *   2. Deselect everything, select only "YouTube and YouTube Music"
 *   3. Click "All YouTube data included" -> keep only "history"
 *   4. Choose export type: JSON (not HTML)
 *   5. Download and unzip, find watch-history.json
 *
 * Each raw entry roughly looks like:
 * {
 *   "header": "YouTube",
 *   "title": "Watched Some Video Title",
 *   "titleUrl": "https://www.youtube.com/watch?v=VIDEO_ID",
 *   "subtitles": [{ "name": "Channel Name", "url": "..." }],
 *   "time": "2024-06-01T12:34:56.789Z"
 * }
 *
 * Entries for deleted/private videos often have no titleUrl - we skip those.
 */

function extractVideoId(titleUrl) {
  if (!titleUrl) return null;
  try {
    const url = new URL(titleUrl);
    return url.searchParams.get('v');
  } catch {
    return null;
  }
}

function parseTakeoutJson(rawBuffer) {
  let data;
  try {
    data = JSON.parse(rawBuffer.toString('utf-8'));
  } catch (err) {
    throw new Error('Could not parse file as JSON. Make sure you exported watch-history.json (not the HTML format) from Google Takeout.');
  }

  if (!Array.isArray(data)) {
    throw new Error('Unexpected file format: expected a JSON array of watch-history entries.');
  }

  const records = [];
  let skipped = 0;

  for (const entry of data) {
    // Only keep actual "watched a video" entries, not YouTube Music or ads
    if (entry.header !== 'YouTube') continue;

    const videoId = extractVideoId(entry.titleUrl);
    const watchedAt = entry.time ? new Date(entry.time) : null;

    if (!videoId || !watchedAt || isNaN(watchedAt.getTime())) {
      skipped += 1;
      continue;
    }

    const rawTitle = entry.title || '';
    const titleAtWatchTime = rawTitle.startsWith('Watched ')
      ? rawTitle.slice('Watched '.length)
      : rawTitle;

    records.push({ videoId, titleAtWatchTime, watchedAt });
  }

  return { records, totalParsed: data.length, skipped };
}

module.exports = { parseTakeoutJson, extractVideoId };
