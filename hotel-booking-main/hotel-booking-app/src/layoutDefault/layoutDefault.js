import { Layout, Menu } from 'antd'
import './layoutDefault.scss'
import logo from '../image/logo.png'
import logoFold from '../image/logo-fold.png'
import { MenuUnfoldOutlined, SearchOutlined, MenuFoldOutlined, DashboardOutlined, PlusOutlined, UnorderedListOutlined, UserOutlined, MenuOutlined } from '@ant-design/icons'
import { Grid, Drawer } from 'antd'
import { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import Notification from '../components/notification'
const { Sider, Content } = Layout;

function LayoutDefault() {
  const role = localStorage.getItem("role");
  const navigate = useNavigate();

  useEffect(() => {
    const userRole = role ? role.toUpperCase() : "";
    if (userRole !== "ADMIN" && userRole !== "MANAGER") {
      alert("Bạn không có quyền truy cập");
      navigate("/");
    }
  }, [role, navigate]);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileVisible, setMobileVisible] = useState(false);
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const items = [
    {
      label: <Link to="" >Bảng điều khiển</Link>,
      icon: <DashboardOutlined />,
      key: 'menu-1',
    },
    {
      label: <Link to='create-room'>Thêm khách sạn & phòng</Link>,
      icon: <PlusOutlined />,
      key: 'create-room'
    },
    {
      label: <Link to='list-room'>Danh sách phòng</Link>,
      icon: <UnorderedListOutlined />,
      key: 'list-room'
    },
    {
      label: <Link to="acc">Quản lý tài khoản</Link>,
      icon: <UserOutlined />,
      key: "account",
      disabled: (role ? role.toUpperCase() : "") !== "ADMIN"  
    }
  ]

return (
  <>
    <Layout className='layout-default'>
      <header className='layout-default__header'>
        <div className="header">
          <div className={"header__logo " + (collapsed && 'header__logo--fold')} >
            <img src={collapsed ? (logoFold) : (logo)} alt='logo'></img>
          </div>
          <div className='header__body'>
            <div className='header__body-left'>
              {isMobile ? (
                <div className='menu' onClick={() => setMobileVisible(true)}><MenuOutlined /></div>
              ) : (
                <div className='menu' onClick={() => { setCollapsed(!collapsed) }}>{collapsed ? (<MenuUnfoldOutlined />) : (<MenuFoldOutlined />)}</div>
              )}
              <div className='search'><SearchOutlined /></div>
            </div>
            <div className='header__body-right'>
              <Notification />
            </div>
          </div>
        </div>
      </header>
      <Layout>
        {!isMobile ? (
          <Sider className='layout-default__sider'
            theme='light' collapsed={collapsed}
            width={250}>
            <Menu items={items} mode='inline' defaultOpenKeys={['menu-1']} defaultSelectedKeys={['menu-1']}></Menu>
          </Sider>
        ) : (
          <Drawer
            placement="left"
            closable={false}
            onClose={() => setMobileVisible(false)}
            open={mobileVisible}
            width={250}
            styles={{ body: { padding: 0 } }}
          >
            <div className="mobile-sidebar-logo" style={{ padding: '20px', textAlign: 'center', borderBottom: '1px solid #f0f0f0' }}>
              <img src={logo} alt='logo' style={{ height: '40px' }}></img>
            </div>
            <Menu 
              items={items} 
              mode='inline' 
              defaultOpenKeys={['menu-1']} 
              defaultSelectedKeys={['menu-1']}
              onClick={() => setMobileVisible(false)}
            ></Menu>
          </Drawer>
        )}
        <Content className={'layout-default__content ' + ((collapsed || isMobile) && 'layout-default__content--collapsed')}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  </>
)
}

export default LayoutDefault;