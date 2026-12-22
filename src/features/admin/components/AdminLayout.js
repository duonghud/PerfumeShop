import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import {
  BarChartFill, PeopleFill, BoxSeam, CartFill, Coin,
  BoxSeamFill, BoxArrowRight, Person, ChevronDown, ChevronLeft, ChevronRight, List, X
} from 'react-bootstrap-icons';
import AdminAvatar from './AdminAvatar';

import './AdminLayout.css';

const NAV_ITEMS = [
  { path: '/admin', label: 'Tổng quan', icon: <BarChartFill />, end: true },
  { path: '/admin/orders', label: 'Đơn hàng', icon: <CartFill /> },
  { path: '/admin/products', label: 'Sản phẩm', icon: <BoxSeam /> },
  { path: '/admin/admins', label: 'Quản trị viên', icon: <PeopleFill /> },
  { path: '/admin/customers', label: 'Khách hàng', icon: <PeopleFill /> },
  { path: '/admin/payment-methods', label: 'Phương thức thanh toán', icon: <Coin /> },
  { path: '/admin/fragrance', label: 'Hương nước hoa', icon: <BoxSeamFill /> },
  { path: '/admin/type', label: 'Loại nước hoa', icon: <BoxSeamFill /> },
  { path: '/admin/profile', label: 'Thông tin tài khoản', icon: <Person /> },
];

export default function AdminLayout() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => window.matchMedia('(max-width: 760px)').matches
  );
  const dropdownRef = useRef(null);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const currentUser = user || {
    name: 'Nguyễn Văn Admin',
    role: 'Super Admin',
    avatar: null
  };
  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function handleViewportChange() {
      const isMobile = window.matchMedia('(max-width: 760px)').matches;
      setIsMobileViewport(isMobile);
      if (!isMobile) {
        setIsMobileSidebarOpen(false);
      }
    }

    window.addEventListener('resize', handleViewportChange);
    return () => window.removeEventListener('resize', handleViewportChange);
  }, []);

  const handleSidebarToggle = () => {
    if (isMobileViewport) {
      setIsMobileSidebarOpen(isOpen => !isOpen);
      return;
    }
    setIsSidebarCollapsed(isCollapsed => !isCollapsed);
  };

  const handleLogout = () => {
    setIsDropdownOpen(false);
    if (logout) {
      logout(); // Xóa thông tin xác thực trong context/localStorage
    }
    navigate('/admin/login', { replace: true }); // Chuyển hướng về trang đăng nhập
  };

  return (
    <div className={`admin-layout ${isSidebarCollapsed ? 'sidebar-collapsed' : ''} ${isMobileSidebarOpen ? 'mobile-sidebar-open' : ''}`}>
      {isMobileSidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Đóng menu điều hướng"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <aside className="admin-sidebar" id="admin-sidebar">
        <div className="admin-brand">⚜ SynPe Admin</div>
        <nav className="admin-nav" aria-label="Điều hướng quản trị">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => `admin-nav-btn${isActive ? ' active' : ''}`}
              onClick={() => setIsMobileSidebarOpen(false)}
              title={isSidebarCollapsed ? item.label : undefined}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="admin-main-container">
        {/* Header góc phải */}
        <header className="admin-header">
          <button
            type="button"
            className="admin-sidebar-toggle"
            onClick={handleSidebarToggle}
            aria-label={
              isMobileViewport
                ? isMobileSidebarOpen
                  ? 'Đóng menu điều hướng'
                  : 'Mở menu điều hướng'
                : isSidebarCollapsed
                  ? 'Mở rộng thanh điều hướng'
                  : 'Thu gọn thanh điều hướng'
            }
            aria-controls="admin-sidebar"
            aria-expanded={isMobileViewport ? isMobileSidebarOpen : !isSidebarCollapsed}
            title={isMobileSidebarOpen ? 'Đóng menu' : 'Điều khiển thanh điều hướng'}
          >
            <span className="admin-sidebar-toggle-desktop">
              {isSidebarCollapsed ? <ChevronRight /> : <ChevronLeft />}
            </span>
            <span className="admin-sidebar-toggle-mobile">
              {isMobileSidebarOpen ? <X /> : <List />}
            </span>
          </button>
          <h2 className="admin-header-title">Quản trị hệ thống</h2>
          
          <div className="admin-user-dropdown-container" ref={dropdownRef}>
            <button 
              type="button" 
              className="admin-user-profile-btn"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <AdminAvatar user={currentUser} className="admin-user-avatar" />
              <div className="admin-user-info">
                <span className="admin-user-name">{currentUser.name}</span>
                <span className="admin-user-role">{currentUser.role || 'Quản trị viên'}</span>
              </div>
              <ChevronDown className={`admin-chevron ${isDropdownOpen ? 'open' : ''}`} />
            </button>

            {/* Menu sụp xuống */}
            {isDropdownOpen && (
              <div className="admin-dropdown-menu">
                <button 
                  type="button"
                  className="admin-dropdown-item"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    navigate('/admin/profile');
                  }}
                >
                  <Person /> <span>Thông tin admin</span>
                </button>
                <div className="admin-dropdown-divider"></div>
                <button 
                  type="button"
                  className="admin-dropdown-item danger"
                  onClick={handleLogout}
                >
                  <BoxArrowRight /> <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Nội dung trang */}
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}