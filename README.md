# Watch Insights — YouTube Watch History Analytics (MERN)

A full-stack MERN app that turns your YouTube watch history into a personal
analytics dashboard: most-watched categories, top channels, average watch
time, Shorts vs. long-form split, and a monthly consumption trend.

## Why Takeout upload instead of a pure API pull?

YouTube's Data API v3 does **not** expose a "get my watch history" endpoint —
Google removed it for privacy reasons. So this app uses the realistic,
honest approach:

- **Google OAuth ("Sign in with Google")** — handles identity/login.
- **Google Takeout export** — the user downloads their own `watch-history.json`
  and uploads it once. The server then enriches every video ID against the
  YouTube Data API (category, channel, duration) and caches results so the
  same video is never re-fetched twice, even across different users.

## Tech stack

- **MongoDB** + Mongoose — users, watch records, shared video-metadata cache
- **Express / Node** — REST API, Passport Google OAuth, JWT auth
- **React (Vite)** — login, upload, and dashboard pages
- **Chart.js** via `react-chartjs-2` — doughnut / bar / line charts

## Project structure

```
backend/
  config/passport.js       Google OAuth strategy
  middleware/auth.js        JWT verification
  models/                   User, WatchRecord, VideoCache
  routes/                   auth, upload, insights
  utils/parseTakeout.js     Takeout JSON -> normalized records
  utils/youtubeApi.js       Batched YouTube Data API metadata fetch
  server.js

frontend/
  src/pages/                Login, AuthCallback, Upload, Dashboard
  src/components/           TopBar, StatCard, chart components
  src/api/axios.js          API client with JWT attached
```

## Setup

### 1. Google Cloud project

1. Create a project at [console.cloud.google.com](https://console.cloud.google.com)
2. Enable the **YouTube Data API v3**
3. Create an **API key** (for `YOUTUBE_API_KEY`)
4. Create an **OAuth 2.0 Client ID** (Web application):
   - Authorized redirect URI: `http://localhost:5000/api/auth/google/callback`
   - Copy the Client ID / Secret

### 2. Backend

```bash
cd backend
cp .env.example .env      # fill in Mongo URI, JWT secret, Google credentials
npm install
npm run dev                # or: npm start
```

Requires a running MongoDB instance (local `mongod` or a free MongoDB Atlas cluster).

### 3. Frontend

```bash
cd frontend
cp .env.example .env      # points at your backend, defaults to localhost:5000
npm install
npm run dev
```

Visit `http://localhost:5173`.

### 4. Get your data in

1. Sign in with Google on the app
2. Go to [takeout.google.com](https://takeout.google.com), export **YouTube and
   YouTube Music → history** as **JSON**
3. Upload the resulting `watch-history.json` on the Upload page

## API reference

| Method | Route                          | Description                          |
|--------|---------------------------------|---------------------------------------|
| GET    | `/api/auth/google`              | Start OAuth flow                      |
| GET    | `/api/auth/google/callback`     | OAuth callback, issues JWT            |
| GET    | `/api/auth/me`                  | Current user profile (auth required)  |
| POST   | `/api/upload`                   | Upload + enrich Takeout file          |
| GET    | `/api/insights/overview`        | Summary stat-card numbers             |
| GET    | `/api/insights/categories`      | Count + avg watch time per category   |
| GET    | `/api/insights/channels`        | Top channels by videos watched        |
| GET    | `/api/insights/timeline`        | Monthly watch count trend             |

## Notable engineering decisions (good interview talking points)

- **Shared metadata cache** (`VideoCache`) means the YouTube API is only ever
  called once per unique video, across *all* users — keeps API quota usage low.
- **Batched API calls** — up to 50 video IDs per YouTube API request.
- **Aggregation pipelines** (MongoDB `$lookup` + `$group`) compute stats
  server-side instead of shipping raw records to the client.
- **Stateless JWT auth** — no server-side session store needed.

## Possible future enhancements

- Binge-watching / rabbit-hole detection (sequences of same-channel videos)
- Day-of-week / time-of-day heatmap
- Shareable "Wrapped"-style summary card (export as image)
- Background job queue (BullMQ) for very large Takeout files
