import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, BoxSeam, CartCheck, People, PersonBadge, Tags, Bell,
} from 'react-bootstrap-icons';
import { apiRequest } from '../../../shared/api/api';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/components/ToastProvider';
import { Grid, PageHeader, Panel, Stat } from '../components/AdminUI';
import './DashboardPage.css';

const STAT_ENDPOINTS = [
  { key: 'products', label: 'Sản phẩm', path: '/perfumes', icon: <BoxSeam /> },
  { key: 'orders', label: 'Đơn hàng', path: '/orders', icon: <CartCheck /> },
  { key: 'customers', label: 'Khách hàng', path: '/customers', icon: <People /> },
  { key: 'types', label: 'Loại nước hoa', path: '/perfume_types', icon: <Tags /> },
];

function getCollectionCount(data) {
  if (Array.isArray(data)) return data.length;
  for (const key of ['content', 'data', 'items', 'results']) {
    if (Array.isArray(data?.[key])) return data[key].length;
  }
  for (const key of ['totalElements', 'totalCount', 'count']) {
    const count = Number(data?.[key]);
    if (Number.isFinite(count) && count >= 0) return count;
  }
  throw new Error('Dữ liệu thống kê không đúng định dạng.');
}

export default function DashboardPage() {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    let active = true;

    async function loadStats() {
      const results = await Promise.allSettled(
        STAT_ENDPOINTS.map(async ({ key, path }) => [
          key,
          getCollectionCount(await apiRequest(path)),
        ])
      );

      if (!active) return;

      const nextStats = {};
      const failedLabels = [];
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          const [key, count] = result.value;
          nextStats[key] = count;
        } else {
          failedLabels.push(STAT_ENDPOINTS[index].label);
        }
      });

      setStats(nextStats);
      setLoading(false);

      if (failedLabels.length === STAT_ENDPOINTS.length) {
        toast.error('Không thể tải thống kê. Hãy kiểm tra kết nối và quyền truy cập API.');
      } else if (failedLabels.length > 0) {
        toast.warning(`Chưa tải được thống kê: ${failedLabels.join(', ')}.`);
      }
    }

    loadStats();
    return () => {
      active = false;
    };
  }, [toast]);

  return (
    <div className="admin-dashboard">
      <PageHeader>
        <div>
          <h1>Tổng quan</h1>
          <p>Trung tâm vận hành cửa hàng SynPe.</p>
        </div>
      </PageHeader>

      <Panel className="admin-dashboard-welcome">
        <div className="admin-dashboard-welcome-copy">
          <span className="admin-dashboard-eyebrow">BẢNG ĐIỀU KHIỂN</span>
          <h2>Chào {user?.name || 'Quản trị viên'}, sẵn sàng cho hôm nay?</h2>
          <p>Theo dõi dữ liệu cửa hàng và truy cập nhanh các công cụ quản lý.</p>
        </div>
        <div className="admin-dashboard-welcome-mark" aria-hidden="true">
          <Bell />
        </div>
      </Panel>

      <Grid className="admin-dashboard-stats">
        {STAT_ENDPOINTS.map((item) => (
          <Stat className="admin-dashboard-stat" key={item.key}>
            <span className="admin-dashboard-stat-label">
              <span className={`admin-dashboard-stat-icon admin-dashboard-stat-icon--${item.key}`}>
                {item.icon}
              </span>
              {item.label}
            </span>
            <strong aria-live="polite">
              {loading ? <span className="admin-dashboard-skeleton" aria-label="Đang tải" /> : stats[item.key] ?? '—'}
            </strong>
            <small>{loading ? 'Đang cập nhật dữ liệu' : stats[item.key] == null ? 'Chưa có dữ liệu' : 'Tổng số hiện tại'}</small>
          </Stat>
        ))}
      </Grid>

      <Panel className="admin-dashboard-shortcuts">
        <div className="admin-dashboard-section-heading">
          <div>
            <h2>Truy cập nhanh</h2>
            <p>Tiếp tục các công việc quản trị thường dùng.</p>
          </div>
        </div>
        <div className="admin-dashboard-shortcut-grid">
          <Link to="/admin/products" className="admin-dashboard-shortcut">
            <span className="admin-dashboard-shortcut-icon"><BoxSeam /></span>
            <span><strong>Quản lý sản phẩm</strong><small>Thông tin sản phẩm và ảnh được quản lý cùng một nơi</small></span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link to="/admin/orders" className="admin-dashboard-shortcut">
            <span className="admin-dashboard-shortcut-icon"><CartCheck /></span>
            <span><strong>Quản lý đơn hàng</strong><small>Theo dõi hoạt động đơn hàng của cửa hàng</small></span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link to="/admin/customers" className="admin-dashboard-shortcut">
            <span className="admin-dashboard-shortcut-icon"><People /></span>
            <span><strong>Quản lý khách hàng</strong><small>Xem và cập nhật thông tin khách hàng</small></span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
          <Link to="/admin/profile" className="admin-dashboard-shortcut">
            <span className="admin-dashboard-shortcut-icon"><PersonBadge /></span>
            <span><strong>Tài khoản quản trị</strong><small>Xem thông tin tài khoản đang đăng nhập</small></span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </Panel>
    </div>
  );
}
