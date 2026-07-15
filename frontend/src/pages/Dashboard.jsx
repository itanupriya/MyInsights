import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TopBar from '../components/TopBar';
import StatCard from '../components/StatCard';
import CategoryChart from '../components/CategoryChart';
import ChannelChart from '../components/ChannelChart';
import TimelineChart from '../components/TimelineChart';
import api from '../api/axios';

function formatHours(totalSeconds) {
  const hours = totalSeconds / 3600;
  return hours >= 10 ? Math.round(hours) : Math.round(hours * 10) / 10;
}

function formatMinutes(totalSeconds) {
  return Math.round(totalSeconds / 60);
}

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState(null);
  const [channels, setChannels] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAll() {
      try {
        const [ov, cat, ch, tl] = await Promise.all([
          api.get('/insights/overview'),
          api.get('/insights/categories'),
          api.get('/insights/channels?limit=8'),
          api.get('/insights/timeline'),
        ]);
        setOverview(ov.data);
        setCategories(cat.data.categories);
        setChannels(ch.data.channels);
        setTimeline(tl.data.timeline);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load your insights.');
      } finally {
        setLoading(false);
      }
    }
    loadAll();
  }, []);

  const hasNoData = overview && overview.totalVideos === 0;

  return (
    <div className="app-shell">
      <TopBar />
      <div className="dashboard-wrap">
        <div className="dashboard-header">
          <h1>Your watch insights</h1>
          <Link className="re-upload" to="/upload">
            Re-upload history
          </Link>
        </div>

        {loading && <div className="loading-state">CRUNCHING YOUR HISTORY…</div>}

        {error && <div className="status-line error">{error}</div>}

        {hasNoData && !loading && (
          <div className="empty-state">
            No watch history found yet. <Link to="/upload">Upload your Takeout file</Link> to get started.
          </div>
        )}

        {overview && !hasNoData && (
          <>
            <div className="stat-grid">
              <StatCard label="Total videos" value={overview.totalVideos.toLocaleString()} />
              <StatCard label="Total watch time" value={formatHours(overview.totalWatchTimeSeconds)} unit="hrs" />
              <StatCard label="Avg. time / video" value={formatMinutes(overview.avgWatchTimePerVideoSeconds)} unit="min" />
              <StatCard label="Avg. videos / active day" value={overview.avgVideosPerActiveDay} />
            </div>

            <div className="stat-grid">
              <StatCard label="Shorts watched" value={overview.shortsCount.toLocaleString()} />
              <StatCard label="Long-form watched" value={overview.longFormCount.toLocaleString()} />
              <StatCard
                label="Shorts share"
                value={Math.round((overview.shortsCount / overview.totalVideos) * 100)}
                unit="%"
              />
              <StatCard label="Active days" value={overview.activeDays.toLocaleString()} />
            </div>

            <div className="panel-grid">
              <div className="chart-panel">
                <h2>Content by category</h2>
                <div className="chart-body">
                  <CategoryChart categories={categories} />
                </div>
              </div>

              <div className="chart-panel">
                <h2>Top channels</h2>
                <div className="chart-body">
                  <ChannelChart channels={channels} />
                </div>
              </div>

              <div className="chart-panel full-span">
                <h2>Monthly trend</h2>
                <div className="chart-body">
                  <TimelineChart timeline={timeline} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
