import React from "react";
import { Menu } from "antd";
import { Link } from "react-router";
import {
  HomeOutlined,
  RocketOutlined,
  ShoppingOutlined,
  CarOutlined,
  AppstoreOutlined,
  BarcodeOutlined,
  BulbOutlined,
  BulbFilled
} from "@ant-design/icons";
import { Switch, Select } from "antd";
import { useTheme } from "../../context/ThemeContext";
import { useTranslation } from "react-i18next";
import './TopMenu.scss';

const TopMenu = () => {
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  const items = [
    {
      key: '1',
      icon: <HomeOutlined />,
      label: <Link to="/discover">{t('menu.stay')}</Link>,
    },
    {
      key: '2',
      icon: <RocketOutlined />,
      label: t('menu.flight'),
      disabled: true,
    },
    {
      key: '3',
      icon: <ShoppingOutlined />,
      label: t('menu.flight_hotel'),
      disabled: true,
    },
    {
      key: '4',
      icon: <CarOutlined />,
      label: t('menu.car_rental'),
      disabled: true,
    },
    {
      key: '5',
      icon: <AppstoreOutlined />,
      label: t('menu.activities'),
      disabled: true,
    },
    {
      key: '6',
      icon: <BarcodeOutlined />,
      label: t('menu.taxi'),
      disabled: true,
    },
    {
      key: 'theme-toggle',
      label: (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {theme === 'dark' ? <BulbFilled /> : <BulbOutlined />}
          <Switch 
            checked={theme === 'dark'} 
            onChange={toggleTheme} 
            size="small" 
          />
        </div>
      ),
    },
    {
        key: 'lang-selector',
        label: (
          <Select
            value={i18n.language}
            style={{ width: 80 }}
            onChange={changeLanguage}
            size="small"
            options={[
              { value: 'vi', label: '🇻🇳 Tiếng Việt' },
              { value: 'en', label: '🇺🇸 English' },
            ]}
          />
        )
    }

  ];

  return (
    <Menu 
      mode="horizontal" 
      defaultSelectedKeys={['1']} 
      className="top-menu" 
      theme={theme} 
      items={items} 
    />
  );
};

export default TopMenu;
