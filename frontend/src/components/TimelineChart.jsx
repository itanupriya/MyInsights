import { Line } from 'react-chartjs-2';
import { CHART_FONT } from './chartSetup';

export default function TimelineChart({ timeline }) {
  if (!timeline || timeline.length === 0) {
    return <div className="empty-state">No timeline data yet.</div>;
  }

  const data = {
    labels: timeline.map((t) => t.month),
    datasets: [
      {
        label: 'Videos watched',
        data: timeline.map((t) => t.count),
        borderColor: '#33c2a8',
        backgroundColor: 'rgba(51, 194, 168, 0.12)',
        pointBackgroundColor: '#33c2a8',
        pointRadius: 3,
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 900, easing: 'easeOutQuart' },
    plugins: { legend: { display: false } },
    scales: {
      x: {
        ticks: { color: '#888e94', font: { family: CHART_FONT, size: 10 } },
        grid: { color: '#1e2227' },
      },
      y: {
        beginAtZero: true,
        ticks: { color: '#888e94', font: { family: CHART_FONT, size: 10 } },
        grid: { color: '#1e2227' },
      },
    },
  };

  return <Line data={data} options={options} />;
}
