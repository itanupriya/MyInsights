import { Bar } from 'react-chartjs-2';
import { CHART_FONT } from './chartSetup';

export default function ChannelChart({ channels }) {
  if (!channels || channels.length === 0) {
    return <div className="empty-state">No channel data yet.</div>;
  }

  const sorted = [...channels].reverse(); // so #1 renders at the top

  const data = {
    labels: sorted.map((c) => c.channel || 'Unknown channel'),
    datasets: [
      {
        data: sorted.map((c) => c.count),
        backgroundColor: '#ff4b3e',
        borderRadius: 3,
        barThickness: 14,
      },
    ],
  };

  const options = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 900, easing: 'easeOutQuart' },
    plugins: { legend: { display: false } },
    scales: {
      x: {
        ticks: { color: '#888e94', font: { family: CHART_FONT, size: 11 } },
        grid: { color: '#262b31' },
      },
      y: {
        ticks: { color: '#edeef0', font: { family: CHART_FONT, size: 11 } },
        grid: { display: false },
      },
    },
  };

  return <Bar data={data} options={options} />;
}
