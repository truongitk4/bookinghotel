import React from "react";
import { Dropdown, Button } from "antd";
import { DownOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import './LanguageSelector.scss'

const LanguageSelector = () => {
  const { i18n } = useTranslation();

  const languages = [
    { key: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
    { key: "en", label: "English", flag: "🇺🇸" }
  ];

  const handleMenuClick = (e) => {
    i18n.changeLanguage(e.key);
    localStorage.setItem("language", e.key);
  };

  const currentLang = languages.find(l => l.key === i18n.language) || languages[0];

  const menuItems = languages.map((lang) => ({
    key: lang.key,
    label: (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>{lang.flag}</span>
            <span>{lang.label}</span>
        </div>
    ),
  }));

  return (
    <Dropdown 
      menu={{ 
        items: menuItems, 
        onClick: handleMenuClick 
      }} 
      trigger={["click"]}
    >
      <Button className="button--language">
        {currentLang.label} <DownOutlined />
      </Button>
    </Dropdown>
  );
};

export default LanguageSelector;

