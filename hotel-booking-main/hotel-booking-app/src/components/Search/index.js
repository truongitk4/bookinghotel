import { useState, useEffect } from "react";
import { Input, Button, DatePicker, InputNumber } from "antd";
import { SearchOutlined, CalendarOutlined, UserOutlined } from "@ant-design/icons";
import dayjs from 'dayjs';
import "./HotelSearch.scss";

export default function HotelSearch({ onSearch, defaultKeyword = "" }) {
  const [keyword, setKeyword] = useState("");
  const [dates, setDates] = useState(null);
  const [guests, setGuests] = useState(1);

  // Fill dữ liệu keyword từ Discover
  useEffect(() => {
    setKeyword(defaultKeyword);
  }, [defaultKeyword]);

  const handleSearch = () => {
    onSearch({ keyword, dates, guests });
  };

  const disabledDate = (current) => {
    return current && current < dayjs().startOf('day');
  };

  return (
    <div className="hotel-search-bar">
      <div className="search-item">
        <SearchOutlined className="icon" />
        <Input
          placeholder="Nhập tên khách sạn hoặc địa điểm"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          className="input-field"
          variant="borderless"
        />
      </div>

      <div className="search-item">
        <CalendarOutlined className="icon" />
        <DatePicker.RangePicker
          className="date-picker"
          placeholder={['Nhận phòng', 'Trả phòng']}
          onChange={(values) => setDates(values)}
          variant="borderless"
          showTime={{ format: 'HH:mm' }}
          format="DD/MM/YYYY HH:mm"
          disabledDate={disabledDate}
        />
      </div>

      <div className="search-item">
        <UserOutlined className="icon" />
        <InputNumber
          min={1}
          max={20}
          value={guests}
          onChange={(value) => setGuests(value)}
          className="select-field"
          placeholder="Khách"
          variant="borderless"
        />
      </div>

      <Button type="primary" className="search-button" onClick={handleSearch}>
        Tìm
      </Button>
    </div>
  );
}

