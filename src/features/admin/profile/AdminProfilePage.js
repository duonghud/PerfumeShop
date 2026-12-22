import React, { useEffect, useRef, useState } from 'react';
import {
  BoxArrowRight, CheckCircleFill, ClockHistory, Envelope, Hash,
  Key, PencilSquare, PersonBadge, PersonVcard, ShieldCheck,
} from 'react-bootstrap-icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/components/ToastProvider';
import { apiRequest } from '../../../shared/api/api';
import { PageHeader, Panel } from '../components/AdminUI';
import AdminAvatar from '../components/AdminAvatar';
import './AdminProfilePage.css';

export default function AdminProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '' });
  const savingRef = useRef(false);

  const name = user?.name || 'Quản trị viên';
  const email = user?.email || 'Chưa có email';
  const role = user?.role || 'Quản trị viên';
  const accountId = user?.adminId || user?.id || '—';

  useEffect(() => {
    setForm({ fullName: name, email });
  }, [name, email]);

  useEffect(() => {
    if (!user) return undefined;
    if (user.adminId || user.id) return undefined;

    let active = true;
    apiRequest('/admins')
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.content)
            ? data.content
            : Array.isArray(data?.data)
              ? data.data
              : [];
        const matched = list.find((item) =>
          item.email && String(item.email).toLowerCase() === String(email).toLowerCase()
        );
        if (matched) {
          updateUser({
            adminId: matched.adminId ?? matched.id ?? null,
            name: matched.fullName ?? name,
            email: matched.email ?? email,
            role: matched.roleName || matched.position || matched.role || role,
          });
        }
      })
      .catch((error) => {
        if (active) toast.warning(error.status === 403
          ? 'Không thể đọc mã tài khoản do quyền truy cập hiện tại.'
          : 'Không thể làm mới dữ liệu tài khoản.');
      })

    return () => {
      active = false;
    };
  }, [email, name, role, toast, updateUser, user]);

  useEffect(() => {
    if (!editOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !savingRef.current) setEditOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [editOpen]);

  const openEdit = () => {
    setForm({ fullName: name, email });
    setEditOpen(true);
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;

    const fullName = form.fullName.trim();
    const nextEmail = form.email.trim();
    if (!fullName || !nextEmail) {
      toast.error('Vui lòng nhập đầy đủ họ tên và email.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      toast.error('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!accountId || accountId === '—') {
      toast.warning('Không tìm thấy mã tài khoản trong dữ liệu phiên đăng nhập.');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await apiRequest(`/admins/update/${encodeURIComponent(accountId)}`, {
        method: 'PUT',
        body: JSON.stringify({ fullName, email: nextEmail }),
      });
      updateUser({ name: fullName, email: nextEmail });
      toast.success('Cập nhật thông tin tài khoản thành công.');
      setEditOpen(false);
    } catch (error) {
      toast.error(error.message || 'Không thể cập nhật thông tin tài khoản.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleLogout = () => {
    setLoggingOut(true);
    logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-profile-page">
      <nav className="admin-profile-breadcrumb" aria-label="Đường dẫn">
        <span>Quản trị</span>
        <span aria-hidden="true">/</span>
        <strong>Thông tin tài khoản</strong>
      </nav>

      <PageHeader>
        <div>
          <h1>Thông tin tài khoản</h1>
          <p>Hồ sơ và thông tin bảo mật của quản trị viên.</p>
        </div>
      </PageHeader>

      <div className="admin-profile-layout">
        <Panel className="admin-profile-card">
          <div className="admin-profile-hero-glow" aria-hidden="true" />
          <div className="admin-profile-identity">
            <div className="admin-profile-avatar-shell">
              <AdminAvatar user={user || { name }} className="admin-profile-avatar" />
              <span className="admin-profile-online" title="Phiên đang hoạt động" aria-label="Phiên đang hoạt động">
                <CheckCircleFill aria-hidden="true" />
              </span>
            </div>
            <div className="admin-profile-identity-copy">
              <p className="admin-profile-eyebrow">TÀI KHOẢN QUẢN TRỊ</p>
              <h2>{name}</h2>
              <span className="admin-profile-role"><PersonBadge aria-hidden="true" /> {role}</span>
              <span className="admin-profile-status"><span /> Đang hoạt động</span>
            </div>
          </div>

          <div className="admin-profile-primary-info">
            <div>
              <span><Envelope aria-hidden="true" /> Email quản trị</span>
              <strong>{email}</strong>
            </div>
            <div>
              <span><Hash aria-hidden="true" /> Mã tài khoản</span>
              <strong>{accountId}</strong>
            </div>
          </div>
        </Panel>

        <Panel className="admin-profile-security">
          <div className="admin-profile-section-title">
            <span className="admin-profile-section-icon"><ShieldCheck aria-hidden="true" /></span>
            <div>
              <h2>Bảo mật tài khoản</h2>
              <p>Thông tin phiên xác thực hiện tại.</p>
            </div>
          </div>
          <div className="admin-profile-security-list">
            <div>
              <span><Key aria-hidden="true" /> Mật khẩu</span>
              <strong>••••••••</strong>
              <small>Không hiển thị mật khẩu gốc</small>
            </div>
            <div>
              <span><ClockHistory aria-hidden="true" /> Phiên đăng nhập</span>
              <strong className="admin-profile-session">Đang hoạt động</strong>
            </div>
          </div>
          <small className="admin-profile-security-note">
            Chức năng đổi mật khẩu chưa được cung cấp bởi API hiện tại.
          </small>
        </Panel>

        <Panel className="admin-profile-personal">
          <div className="admin-profile-section-title">
            <span className="admin-profile-section-icon"><PersonVcard aria-hidden="true" /></span>
            <div>
              <h2>Thông tin cá nhân</h2>
              <p>Các trường đang có trong dữ liệu quản trị viên.</p>
            </div>
          </div>
          <div className="admin-profile-details">
            <div className="admin-profile-detail">
              <span><PersonVcard aria-hidden="true" /> Họ và tên</span>
              <strong>{name}</strong>
            </div>
            <div className="admin-profile-detail">
              <span><Envelope aria-hidden="true" /> Email</span>
              <strong>{email}</strong>
            </div>
            <div className="admin-profile-detail">
              <span><Hash aria-hidden="true" /> Mã tài khoản</span>
              <strong>{accountId}</strong>
            </div>
            <div className="admin-profile-detail">
              <span><PersonBadge aria-hidden="true" /> Vai trò</span>
              <strong>{role}</strong>
            </div>
          </div>
        </Panel>

        <Panel className="admin-profile-actions">
          <div className="admin-profile-section-title">
            <span className="admin-profile-section-icon"><PencilSquare aria-hidden="true" /></span>
            <div>
              <h2>Thao tác nhanh</h2>
              <p>Quản lý phiên và thông tin tài khoản.</p>
            </div>
          </div>
          <div className="admin-profile-action-grid">
            <button type="button" className="admin-profile-action admin-profile-action--primary" onClick={openEdit}>
              <PencilSquare aria-hidden="true" />
              <span><strong>Chỉnh sửa thông tin</strong><small>Họ tên và email</small></span>
            </button>
            <button
              type="button"
              className="admin-profile-action admin-profile-action--danger"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? <span className="admin-profile-spinner" aria-hidden="true" /> : <BoxArrowRight aria-hidden="true" />}
              <span><strong>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</strong><small>Kết thúc phiên hiện tại</small></span>
            </button>
          </div>
        </Panel>
      </div>

      {editOpen && (
        <div
          className="admin-profile-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingRef.current) setEditOpen(false);
          }}
        >
          <section className="admin-profile-modal" role="dialog" aria-modal="true" aria-labelledby="admin-profile-edit-title">
            <div className="admin-profile-modal-header">
              <span className="admin-profile-section-icon"><PencilSquare aria-hidden="true" /></span>
              <div>
                <h2 id="admin-profile-edit-title">Chỉnh sửa tài khoản</h2>
                <p>Cập nhật thông tin quản trị viên.</p>
              </div>
            </div>
            <form onSubmit={submitEdit} noValidate>
              <label htmlFor="profile-full-name">Họ và tên</label>
              <input
                id="profile-full-name"
                value={form.fullName}
                onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
                disabled={saving}
                autoComplete="name"
              />
              <label htmlFor="profile-email">Email</label>
              <input
                id="profile-email"
                type="email"
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                disabled={saving}
                autoComplete="email"
              />
              <div className="admin-profile-modal-actions">
                <button type="button" onClick={() => setEditOpen(false)} disabled={saving}>Hủy</button>
                <button type="submit" className="admin-profile-modal-save" disabled={saving}>
                  {saving && <span className="admin-profile-spinner" aria-hidden="true" />}
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
