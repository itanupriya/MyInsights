import { Doughnut } from 'react-chartjs-2';
import { CHART_COLORS, CHART_FONT } from './chartSetup';

export default function CategoryChart({ categories }) {
  if (!categories || categories.length === 0) {
    return <div className="empty-state">No category data yet.</div>;
  }

  const data = {
    labels: categories.map((c) => c.category),
    datasets: [
      {
        data: categories.map((c) => c.count),
        backgroundColor: CHART_COLORS,
        borderColor: '#15181c',
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 900, easing: 'easeOutQuart' },
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: '#888e94',
          font: { family: CHART_FONT, size: 11 },
          boxWidth: 10,
          padding: 12,
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.label}: ${ctx.parsed} videos`,
        },
      },
    },
  };

  return <Doughnut data={data} options={options} />;
}
