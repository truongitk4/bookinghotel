import { Button, Col, Row, Card, Skeleton, Select, Space } from 'antd';
import './grid.scss';
import MultiLine from '../MultiLine';
import DemoRadar from '../Radar';
import { useState, useEffect } from 'react';
import { getBookings, getStats, getStatsByPeriod, downloadReportPdf } from '../../Service/DashboardService';
import { FaClipboardList, FaRegMoneyBillAlt, FaUsers, FaChartLine, FaChartPie, FaDownload, FaCalendarAlt } from 'react-icons/fa';

import BookingTable from '../BookingTable';
import { exportBookingsToPDF } from '../ExportBookingsToPDF';

const { Option } = Select;

const StatsCard = ({ title, value, icon, color }) => {
  return (
    <Card className="stats-card-premium" variant="borderless">
      <div className="stats-content">
        <div className="stats-icon-wrapper" style={{ backgroundColor: color + '15', color: color }}>
          {icon}
        </div>
        <div className="stats-info">
          <h3>{title}</h3>
          <div className="value-wrapper">
             <span className="value">{value}</span>
          </div>
        </div>
      </div>
    </Card>
  );
};

const AdditionalStats = ({ bookings }) => {
  if (!bookings || bookings.length === 0) {
    return (
      <div className="additional-stats-premium col box-11">
        <h3><FaChartPie size={20} /> Thống kê bổ trợ</h3>
        <Row gutter={[20, 20]}>
          <Col span={12} md={6}><h4>Hủy phòng: 0%</h4></Col>
          <Col span={12} md={6}><h4>Chiếm dụng: 0%</h4></Col>
          <Col span={12} md={6}><h4>Thành công: 0%</h4></Col>
          <Col span={12} md={6}><h4>Đang chờ: 0%</h4></Col>
        </Row>
      </div>
    );
  }

  const total = bookings.length;
  const cancelled = bookings.filter(b => b.status?.toLowerCase() === 'cancelled').length;
  const confirmed = bookings.filter(b => b.status?.toLowerCase() === 'confirmed' || b.status?.toLowerCase() === 'completed').length;
  const pending = bookings.filter(b => b.status?.toLowerCase() === 'pending').length;

  const calculateRate = (count) => ((count / total) * 100).toFixed(1);

  const cancelRate = calculateRate(cancelled);
  const occupancyRate = calculateRate(confirmed);
  const pendingRate = calculateRate(pending);
  const successRate = occupancyRate;

  return (
    <div className="additional-stats-premium col box-11">
      <h3><FaChartPie size={20} /> Thống kê trạng thái đơn</h3>
      <Row gutter={[20, 20]}>
        <Col span={12} md={6}>
          <div className="mini-stat">
            <span className="label">Tỷ lệ hủy:</span>
            <span className="val">{cancelRate}%</span>
          </div>
        </Col>
        <Col span={12} md={6}>
          <div className="mini-stat">
            <span className="label">Chiếm dụng:</span>
            <span className="val">{occupancyRate}%</span>
          </div>
        </Col>
        <Col span={12} md={6}>
          <div className="mini-stat">
            <span className="label">Thành công:</span>
            <span className="val">{successRate}%</span>
          </div>
        </Col>
        <Col span={12} md={6}>
          <div className="mini-stat">
            <span className="label">Đang chờ:</span>
            <span className="val">{pendingRate}%</span>
          </div>
        </Col>
      </Row>
    </div>
  );
};

function Grid() {
  const [data, setData] = useState({ bookingList: [] });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all');
  const [periodStats, setPeriodStats] = useState(null);
  const [allBookings, setAllBookings] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        if (period === 'all') {
            const [bookingsData, statsData] = await Promise.all([
                getBookings(),
                getStats()
            ]);

            if (bookingsData.statusCode === 200) {
                setData(bookingsData);
                setAllBookings(bookingsData.bookingList || []);
            }
            
            if (statsData.statusCode === 200) {
                setStats(statsData.stats);
                setPeriodStats({
                    totalBookings: statsData.stats.totalBookings,
                    totalRevenue: statsData.stats.totalRevenue,
                    totalGuests: statsData.stats.totalGuests,
                    totalUsers: statsData.stats.totalUsers
                });
            }
            return;
        }

        // Handle specific period fetching
        const res = await getStatsByPeriod(period);
        if (res.statusCode === 200) {
            // Use fallback logic to ensure data is displayed if either stats or data map is populated
            const summary = res.stats || {};
            const rawData = res.data || {};
            
            setPeriodStats({
                totalBookings: summary.totalBookings ?? rawData.totalBookings ?? 0,
                totalRevenue: summary.totalRevenue ?? rawData.totalRevenue ?? 0,
                totalGuests: summary.totalGuests ?? rawData.totalGuests ?? 0,
                totalUsers: summary.totalUsers ?? rawData.totalCustomers ?? 0
            });
            setData(prev => ({ ...prev, bookingList: res.bookingList || rawData.bookings || [] }));
        }
        
      } catch (error) {
        console.error('Lỗi khi tải dữ liệu:', error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [period]);

  const handlePeriodChange = (value) => {
    setPeriod(value);
    setPeriodStats(null); // Clear old stats to show skeleton
  };

  const handleDownloadReport = () => {
    downloadReportPdf(period === 'all' ? 'month' : period);
  };

  if (loading && !periodStats) return <div style={{ padding: '20px' }}><Skeleton active /></div>;

  return (
    <div className="dashboard-premium">
      <main className="dashboard-main">
        <div className="dashboard-header-stats">
          <div className="header-title">
            <h1><FaChartLine /> Dashboard Thống Kê</h1>
            <p>Tổng quan hoạt động kinh doanh khách sạn</p>
          </div>
          <div className="header-actions">
            <Space size="middle">
              <div className="period-selector">
                <span className="label"><FaCalendarAlt /> Chọn kỳ: </span>
                <Select value={period} style={{ width: 150 }} onChange={handlePeriodChange}>
                  <Option value="all">Tất cả</Option>
                  <Option value="day">Hôm nay</Option>
                  <Option value="week">Tuần này</Option>
                  <Option value="month">Tháng này</Option>
                  <Option value="year">Năm này</Option>
                </Select>
              </div>
              <Button 
                type="primary" 
                icon={<FaDownload />} 
                onClick={handleDownloadReport}
                disabled={period === 'all'}
              >
                Tải báo cáo {period !== 'all' ? period : ''}
              </Button>
            </Space>
          </div>
        </div>

        <Row gutter={[20, 20]}>
          <Col xxl={6} xl={6} lg={12} md={12} sm={24} xs={24}>
            <StatsCard 
                title="Đặt phòng" 
                value={periodStats?.totalBookings || 0} 
                icon={<FaClipboardList size={28} />} 
                color="#8B4513" 
            />
          </Col>
          <Col xxl={6} xl={6} lg={12} md={12} sm={24} xs={24}>
            <StatsCard 
                title="Doanh thu" 
                value={`${(periodStats?.totalRevenue || 0).toLocaleString('vi-VN')} VND`} 
                icon={<FaRegMoneyBillAlt size={28} />} 
                color="#daa520" 
            />
          </Col>
          <Col xxl={6} xl={6} lg={12} md={12} sm={24} xs={24}>
            <StatsCard 
                title="Khách hàng" 
                value={periodStats?.totalUsers || 0} 
                icon={<FaUsers size={28} />} 
                color="#6a0dad" 
            />
          </Col>
          <Col xxl={6} xl={6} lg={12} md={12} sm={24} xs={24}>
            <StatsCard 
                title="Số người ở" 
                value={periodStats?.totalGuests || 0} 
                icon={<FaUsers size={28} />} 
                color="#2e8b57" 
            />
          </Col>

          <Col xxl={16} xl={16} lg={24} md={24} sm={24} xs={24}>
            <Card className="chart-card-premium" title={<span><FaChartLine size={18} /> Xu hướng kinh doanh</span>}>
                <MultiLine data={data?.bookingList || []} />
            </Card>
          </Col>
          <Col xxl={8} xl={8} lg={24} md={24} sm={24} xs={24}>
             <Card className="chart-card-premium" title={<span><FaChartPie size={18} /> Tỷ lệ theo tỉnh</span>}>
                <DemoRadar data={data?.bookingList || []} />
             </Card>
          </Col>

          <Col span={24}>
             <Card className="table-card-premium" title="Danh sách đặt phòng gần đây">
                <BookingTable bookings={data?.bookingList || []} />
             </Card>
          </Col>

          <Col span={24}>
            <AdditionalStats bookings={data?.bookingList || []} />
          </Col>

          <Col span={24} style={{ textAlign: 'center', marginTop: '20px' }}>
            <Button 
                type='primary' 
                size='large' 
                style={{ height: 'auto', padding: '12px 40px', borderRadius: '8px' }}
                onClick={() => exportBookingsToPDF(data?.bookingList || [])}
            >
              <h3 style={{ margin: 0, color: 'white' }}><FaDownload /> Xuất toàn bộ dữ liệu đặt phòng (PDF)</h3>
            </Button>
          </Col>
        </Row>
      </main>
    </div>
  );
}

export default Grid;