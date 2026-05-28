import { Button, Col, Layout, Row, Pagination, Switch } from "antd";
import { Link, Outlet, useLocation, useParams } from "react-router";
import "./Discover.scss";
import { Content, Footer } from "antd/es/layout/layout";
import { useEffect, useState, useCallback, useMemo } from "react";
import { getHotels } from "../../Service/HotelService";
import ListHotel from "./ListHotel";
import HotelSearch from "../../components/Search";
import TopMenu from "../../components/TopMenu";
import RatingFilter from "../../components/RatingFilter";
import MapComponent from "../../components/GoogleMap";
import { useTranslation } from "react-i18next";
import LanguageSelector from "../../components/LanguageSelector";



function capitalizeWords(str) {
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}



function Discover() {
  const [hotels, setHotels] = useState([]);
  const [selectedRatings, setSelectedRatings] = useState([]);
  const [keywordFromURL, setKeywordFromURL] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10); // Số hotel hiển thị mỗi trang
  const [showMap, setShowMap] = useState(false);

  const location = useLocation();
  const param = useParams()

  const token = localStorage.getItem("accessToken");

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("fullName");
    localStorage.removeItem("email");
    localStorage.removeItem("phone");
    localStorage.removeItem("role");
    localStorage.removeItem("userId")
  }

  useEffect(() => {
    const fetchAPI = async () => {
      try {
        const response = await getHotels();
        setHotels(response.hotelList);

      } catch (error) {
        console.error("Lỗi khi tải danh sách khách sạn:", error);
      }
    };
    fetchAPI();
  }, [param]);

  // Lọc khách sạn theo từ khóa & số sao
  const filteredHotels = useMemo(() => {
    let result = hotels;
    const searchKey = keywordFromURL.trim().toLowerCase();

    if (searchKey) {
      result = result.filter(
        (hotel) =>
          hotel?.name?.toLowerCase().includes(searchKey) ||
          hotel?.address?.toLowerCase().includes(searchKey)
      );
    }

    if (selectedRatings.length > 0) {
      result = result.filter((hotel) => selectedRatings.includes(Math.floor(hotel.rate)));
    }

    return result;
  }, [hotels, keywordFromURL, selectedRatings]);

  // Tính toán dữ liệu hiển thị cho trang hiện tại
  const currentPageData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredHotels.slice(startIndex, endIndex);
  }, [filteredHotels, currentPage, pageSize]);

  // Xử lý tìm kiếm và cập nhật keywordFromURL
  const handleSearch = useCallback(({ keyword }) => {
    setKeywordFromURL(keyword); // Cập nhật keyword ngay lập tức
    setCurrentPage(1); // Reset về trang đầu khi tìm kiếm mới
    const newParams = new URLSearchParams(location.search);
    if (keyword) {
      newParams.set("keyword", keyword);
    } else {
      newParams.delete("keyword");
    }
    window.history.replaceState(null, "", `?${newParams.toString()}`);
  }, [location.search]);

  // Cập nhật bộ lọc số sao
  const handleFilter = useCallback((ratings) => {
    setSelectedRatings(ratings);
    setCurrentPage(1); // Reset về trang đầu khi thay đổi filter
  }, []);

  // Xử lý thay đổi trang
  const handlePageChange = useCallback((page, size) => {
    setCurrentPage(page);
    setPageSize(size);

    // Scroll to top khi chuyển trang
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const keyword = params.get("keyword") || "";
    setKeywordFromURL(keyword);
  }, [location.search]);

  // Reset trang khi filteredHotels thay đổi
  useEffect(() => {
    if (currentPage > Math.ceil(filteredHotels.length / pageSize)) {
      setCurrentPage(1);
    }
  }, [filteredHotels.length, pageSize, currentPage]);

  const { t } = useTranslation();

  return (
    <Layout className="layout-home">
      <header>
        <div className="layout-home__header">
          <div className="logo">
            <Link to="/">HotelBooking.com</Link>
          </div>
          <div className="option">
            <div className="language">
              <LanguageSelector />
            </div>
            <Row className="login/logout" gutter={20}>
              <Col span={24}>
                {token ? (
                  <>
                    <Button className="login" onClick={handleLogout}>
                      <Link>{t('header.logout')}</Link>
                    </Button>
                    {token ? (
                      <Link to="/profile" style={{ marginLeft: "10px", color: "#fff", fontWeight: "500", }}>{capitalizeWords(localStorage.getItem("fullName") || "")}</Link>
                    )
                      :
                      (
                        <></>
                      )
                    }
                  </>
                ) : (
                  <>
                    <Button className="login">
                      <Link to={"/auth"}>{t('header.login')}</Link>
                    </Button>
                  </>
                )}
              </Col>
            </Row>
          </div>
        </div>

        <div className="menu">
          <TopMenu />
        </div>
        <div className="search">
          <HotelSearch onSearch={handleSearch} defaultKeyword={keywordFromURL} />
        </div>
      </header>

      <Content className="layout-home__content">
        {param.id ? (
          <><Outlet /></>
        ) : (
          <>
            <Row gutter={20}>
              <Col span={5} className="filter">
                <h2>{t('discover.filter_by')}</h2>
                <RatingFilter onFilter={handleFilter} />
              </Col>
              <Col span={19}>
                <div>
                  {/* Hiển thị thông tin tổng quan */}
                  <div style={{
                    textAlign: 'right',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div className="view-toggle">
                      <span style={{ marginRight: '8px' }}>{t('discover.map_mode')}:</span>
                      <Switch checked={showMap} onChange={setShowMap} />
                    </div>
                    <div>
                      {t('discover.found_start')} {filteredHotels.length} {t('discover.found_end')}
                      {keywordFromURL && (
                        <span> {t('discover.for_keyword')} "<strong>{keywordFromURL}</strong>"</span>
                      )}
                    </div>
                  </div>

                  {/* Danh sách khách sạn hoặc Bản đồ */}
                  {showMap ? (
                    <div style={{ height: '600px', marginBottom: '20px' }}>
                      <MapComponent hotels={filteredHotels} />
                    </div>
                  ) : (
                    <ListHotel data={currentPageData} />
                  )}

                   {/* Pagination */}
                  {!showMap && filteredHotels.length > 0 && (
                    <div style={{
                      display: 'flex',
                      justifyContent: 'center',
                      marginTop: '32px',
                      marginBottom: '20px'
                    }}>
                      <Pagination
                        current={currentPage}
                        total={filteredHotels.length}
                        pageSize={pageSize}
                        onChange={handlePageChange}
                        showSizeChanger={true}
                        showQuickJumper={true}
                        showTotal={(total, range) =>
                          `${range[0]}-${range[1]} ${t('discover.of')} ${total} ${t('discover.found_end')}`
                        }
                        pageSizeOptions={['5', '10', '15', '20']}
                        locale={{
                          items_per_page: `/ ${t('discover.page')}`,
                          jump_to: t('discover.jump_to'),
                          jump_to_confirm: t('discover.confirm'),
                          page: '',
                          prev_page: t('discover.prev'),
                          next_page: t('discover.next'),
                        }}
                      />
                    </div>
                  )}

                  {/* Thông báo không tìm thấy kết quả */}
                  {filteredHotels.length === 0 && hotels.length > 0 && (
                    <div style={{
                      textAlign: 'center',
                      padding: '40px',
                      color: '#999'
                    }}>
                      <h3>{t('discover.no_hotels')}</h3>
                      <p>{t('discover.try_changing')}</p>
                    </div>
                  )}
                </div>
              </Col>
            </Row>

          </>
        )}
      </Content>
    </Layout>
  );
}

export default Discover;