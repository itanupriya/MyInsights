import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Filler,
} from 'chart.js';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Filler
);

// Shared broadcast-monitor palette for charts (kept in sync with index.css)
export const CHART_COLORS = [
  '#ff4b3e',
  '#33c2a8',
  '#e8b74b',
  '#7c8cff',
  '#c96bff',
  '#4bd1ff',
  '#ff8a6b',
  '#8fd694',
  '#ff6ba0',
  '#a3a9b0',
];

export const CHART_FONT = "'IBM Plex Mono', monospace";
