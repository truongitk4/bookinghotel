import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  CategoryScale,
} from 'chart.js';

ChartJS.register(LineElement, PointElement, LinearScale, Title, Tooltip, Legend, CategoryScale);

function MultiLine({ data }) {
  const bookings = data || [];

  const calculateMonthlyData = (bookings) => {
    const monthlyCount = Array(12).fill(0);
    const monthlyRevenue = Array(12).fill(0);
    const currentYear = new Date().getFullYear();

    bookings.forEach((booking) => {
      const date = new Date(booking.checkInDate);
      const year = date.getFullYear();
      const month = date.getMonth();

      if (year === currentYear) {
        monthlyCount[month] += 1;
        monthlyRevenue[month] += (booking.totalPrice || 0);
      }
    });

    return { monthlyCount, monthlyRevenue };
  };

  const { monthlyCount, monthlyRevenue } = calculateMonthlyData(bookings);
  const labels = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

  const dataMultiLine = {
    labels,
    datasets: [
      {
        label: 'Số lượng đặt phòng',
        data: monthlyCount,
        fill: true,
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderColor: '#3b82f6',
        pointBackgroundColor: '#3b82f6',
        tension: 0.4,
        yAxisID: 'y',
      },
      {
        label: 'Doanh thu (Triệu VND)',
        data: monthlyRevenue.map(v => v / 1000000),
        fill: true,
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        borderColor: '#8b5cf6',
        pointBackgroundColor: '#8b5cf6',
        tension: 0.4,
        yAxisID: 'y1',
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { 
        position: 'top',
        labels: { color: '#1e293b', font: { size: 12, weight: '600' } }
      },
      title: {
        display: true,
        text: `XU HƯỚNG KINH DOANH NĂM ${new Date().getFullYear()}`,
        color: '#0f172a',
        font: { size: 16, weight: '800' }
      },
      tooltip: {
        backgroundColor: '#ffffff',
        titleColor: '#0f172a',
        bodyColor: '#334155',
        borderColor: '#e2e8f0',
        borderWidth: 1
      }
    },
    scales: {
      x: {
        grid: { color: '#f1f5f9' },
        ticks: { color: '#64748b' }
      },
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        beginAtZero: true,
        grid: { color: '#f1f5f9' },
        ticks: { color: '#3b82f6' },
        title: { display: true, text: 'Số lượng đặt phòng', color: '#3b82f6' },
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        beginAtZero: true,
        grid: { drawOnChartArea: false },
        ticks: { color: '#8b5cf6' },
        title: { display: true, text: 'Doanh thu (Triệu VND)', color: '#8b5cf6' },
      },
    },
  };

  return <Line data={dataMultiLine} options={options} />;
}

export default MultiLine;