import React, { useEffect, useState } from 'react';
import { Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { getHotelByID } from '../../Service/HotelService';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const DemoRadar = ({ data }) => {
  const [chartData, setChartData] = useState(null);

  useEffect(() => {
    const calculateBookingRatesByProvince = async (bookings) => {
      if (!bookings || bookings.length === 0) {
        return {
          labels: ['Hà Nội', 'Đà Nẵng', 'TP HCM'],
          dataRadar: [0, 0, 0],
        };
      }
  
      const bookingCountByProvince = {
        'Hà Nội': 0,
        'Đà Nẵng': 0,
        'Thành phố Hồ Chí Minh': 0,
      };
      

      const uniqueHotelIds = [...new Set(bookings.map(b => b.hotelId))];
      const hotelResponses = await Promise.all(
        uniqueHotelIds.map((id) => getHotelByID(id))
      );
      
      const hotelMap = {};
      hotelResponses.forEach((response, index) => {
        const hotel = response.hotelList[0];
        if (hotel) {
          hotelMap[uniqueHotelIds[index]] = hotel;
        }
      });
  
      bookings.forEach((booking) => {
        const hotel = hotelMap[booking.hotelId];
        if (!hotel) return;
  
        const address = hotel.address || '';
        if (address.includes('Hà Nội')) {
          bookingCountByProvince['Hà Nội'] += 1;
        } else if (address.includes('Đà Nẵng')) {
          bookingCountByProvince['Đà Nẵng'] += 1;
        } else if (address.includes('Thành phố Hồ Chí Minh')) {
          bookingCountByProvince['Thành phố Hồ Chí Minh'] += 1;
        }
      });

  
      const totalBookings = bookings.length;
      const labels = ['Hà Nội', 'Đà Nẵng', 'TP HCM'];
  
      const dataRadar = labels.map((province) => {
        if (province === 'TP HCM') {
          return totalBookings > 0
            ? Math.round((bookingCountByProvince['Thành phố Hồ Chí Minh'] / totalBookings) * 100)
            : 0;
        }
        return totalBookings > 0
          ? Math.round((bookingCountByProvince[province] / totalBookings) * 100)
          : 0;
      });
  
      return { labels, dataRadar };
    };
  
    const prepareChart = async () => {
      const { labels, dataRadar } = await calculateBookingRatesByProvince(data);
      setChartData({
        labels,
        datasets: [
          {
            label: 'Tỷ lệ đặt phòng (%)',
            data: dataRadar,
            backgroundColor: 'rgba(59, 130, 246, 0.2)',
            borderColor: '#3b82f6',
            pointBackgroundColor: '#3b82f6',
            borderWidth: 2,
          },
        ],
      });
    };
  
    prepareChart();
  }, [data]);
  

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
        labels: { color: '#0f172a', font: { weight: '600' } }
      },
      title: {
        display: true,
        text: 'TỶ LỆ ĐẶT PHÒNG THEO TỈNH',
        color: '#0f172a',
        font: { size: 14, weight: '800' }
      },
    },
    scales: {
      r: {
        angleLines: { color: '#e2e8f0' },
        grid: { color: '#e2e8f0' },
        pointLabels: { color: '#334155', font: { size: 12, weight: '600' } },
        ticks: { backdropColor: 'transparent', color: '#1e293b', font: { size: 10 } },
        beginAtZero: true,
        max: 100,
      },
    },
  };

  if (!chartData) return <p>Đang tải dữ liệu biểu đồ...</p>;

  return <Radar data={chartData} options={options} />;
};

export default DemoRadar;
