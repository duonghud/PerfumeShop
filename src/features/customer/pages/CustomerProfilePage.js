import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { PencilSquare, PersonCircle } from 'react-bootstrap-icons';
import { getMyCustomerProfile, updateMyCustomerProfile } from '../../../shared/api/customerApi';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/components/ToastProvider';

const EMPTY_FORM = { fullName: '', phone: '', address: '', city: '' };

function unwrapProfile(data) {
  return data?.data || data?.customer || data;
}

export default function CustomerProfilePage() {
  const { user, updateUser, openLogin } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const savingRef = useRef(false);
  const isCustomer = user?.accountType === 'customer';
  const customerEmail = user?.email;

  useEffect(() => {
    if (!isCustomer) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setLoadError('');
    getMyCustomerProfile()
      .then(data => {
        if (!active) return;
        const customer = unwrapProfile(data);
        setProfile(customer);
        setForm({
          fullName: customer?.fullName || '',
          phone: customer?.phone || '',
          address: customer?.address || '',
          city: customer?.city || '',
        });
      })
      .catch(error => {
        if (!active) return;
        setLoadError(error.message || 'Không thể tải thông tin khách hàng.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [customerEmail, isCustomer, toast]);

  const saveProfile = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;

    const fullName = form.fullName.trim();
    const phone = form.phone.trim();
    const normalizedPhone = phone.replace(/[\s-]/g, '');
    if (!fullName || !phone) {
      toast.error('Vui lòng nhập họ tên và số điện thoại.');
      return;
    }
    if (!/^(0[0-9]{9}|\+84[0-9]{9})$/.test(normalizedPhone)) {
      toast.error('Số điện thoại phải có 10 chữ số hoặc bắt đầu bằng +84.');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const updated = unwrapProfile(await updateMyCustomerProfile({
        fullName,
        phone: normalizedPhone,
        address: form.address.trim(),
        city: form.city.trim(),
      }));
      setProfile(updated);
      setForm({
        fullName: updated.fullName,
        phone: updated.phone,
        address: updated.address || '',
        city: updated.city || '',
      });
      updateUser({
        name: updated.fullName,
        phone: updated.phone,
        avatar: updated.fullName.charAt(0).toUpperCase(),
      });
      setEditing(false);
      toast.success('Cập nhật thông tin khách hàng thành công.');
    } catch (error) {
      toast.error(error.message || 'Không thể cập nhật thông tin khách hàng.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const startEditing = () => {
    setForm({
      fullName: profile.fullName || '',
      phone: profile.phone || '',
      address: profile.address || '',
      city: profile.city || '',
    });
    setEditing(true);
  };

  return (
    <Page>
      <header className="page-header">
        <span className="eyebrow">TÀI KHOẢN</span>
        <h1>Thông tin khách hàng</h1>
        <p>Xem và cập nhật thông tin liên hệ của bạn.</p>
      </header>

      {!isCustomer ? (
        <section className="message-panel">
          <PersonCircle aria-hidden="true" />
          <h2>Đăng nhập để xem thông tin</h2>
          <p>Trang này chỉ dành cho tài khoản khách hàng.</p>
          <button type="button" onClick={openLogin}>Đăng nhập</button>
        </section>
      ) : loading ? (
        <section className="message-panel" role="status">Đang tải thông tin khách hàng...</section>
      ) : loadError ? (
        <section className="message-panel" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => window.location.reload()}>Thử tải lại</button>
        </section>
      ) : profile ? (
        <section className="profile-card">
          <div className="profile-heading">
            <div className="avatar" aria-hidden="true">
              {(profile.fullName || user.name || 'K').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2>{profile.fullName}</h2>
              <p>Mã khách hàng: {profile.customerId}</p>
            </div>
            {!editing && (
              <button type="button" className="edit-button" onClick={startEditing}>
                <PencilSquare aria-hidden="true" /> Chỉnh sửa
              </button>
            )}
          </div>

          {editing ? (
            <form className="profile-form" onSubmit={saveProfile} noValidate>
              <label htmlFor="customer-profile-name">Họ và tên</label>
              <input
                id="customer-profile-name"
                autoComplete="name"
                value={form.fullName}
                onChange={event => setForm(current => ({ ...current, fullName: event.target.value }))}
                disabled={saving}
              />
              <label htmlFor="customer-profile-phone">Số điện thoại</label>
              <input
                id="customer-profile-phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={event => setForm(current => ({ ...current, phone: event.target.value }))}
                disabled={saving}
              />
              <label htmlFor="customer-profile-address">Địa chỉ mặc định</label>
              <input
                id="customer-profile-address"
                autoComplete="street-address"
                placeholder="Số nhà, đường, phường/xã, quận/huyện"
                value={form.address}
                onChange={event => setForm(current => ({ ...current, address: event.target.value }))}
                disabled={saving}
              />
              <label htmlFor="customer-profile-city">Tỉnh / Thành phố</label>
              <input
                id="customer-profile-city"
                autoComplete="address-level1"
                value={form.city}
                onChange={event => setForm(current => ({ ...current, city: event.target.value }))}
                disabled={saving}
              />
              <label htmlFor="customer-profile-email">Email đăng nhập</label>
              <input id="customer-profile-email" type="email" value={profile.email || ''} readOnly />
              <p className="form-note">Email được dùng để đăng nhập nên không thể đổi tại đây.</p>
              <div className="form-actions">
                <button type="button" className="secondary" onClick={() => setEditing(false)} disabled={saving}>Hủy</button>
                <button type="submit" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
              </div>
            </form>
          ) : (
            <dl className="profile-details">
              <div><dt>Họ và tên</dt><dd>{profile.fullName || 'Chưa cập nhật'}</dd></div>
              <div><dt>Số điện thoại</dt><dd>{profile.phone || 'Chưa cập nhật'}</dd></div>
              <div><dt>Email đăng nhập</dt><dd>{profile.email || 'Chưa cập nhật'}</dd></div>
              <div><dt>Địa chỉ mặc định</dt><dd>{profile.address || 'Chưa cập nhật'}</dd></div>
              <div><dt>Tỉnh / Thành phố</dt><dd>{profile.city || 'Chưa cập nhật'}</dd></div>
            </dl>
          )}
        </section>
      ) : null}
    </Page>
  );
}

const Page = styled.div`
  max-width: 1000px;
  min-height: 65vh;
  margin: 0 auto;
  padding: 48px 24px 80px;
  color: inherit;

  .page-header {
    margin-bottom: 28px;
    .eyebrow { color: #D4AF37; font-size: 12px; font-weight: 700; letter-spacing: 2px; }
    h1 { margin: 8px 0; font-size: 30px; }
    p { margin: 0; color: #888; }
  }

  .profile-card, .message-panel {
    padding: 28px;
    border: 1px solid rgba(212,175,55,0.2);
    border-radius: 16px;
    background: #111520;
    body:not(.dark) & { background: #fff; border-color: #eee; }
  }

  .message-panel { text-align: center; padding: 48px 24px; color: #888;
    svg { width: 36px; height: 36px; color: #D4AF37; }
    h2 { color: inherit; margin: 12px 0 8px; }
  }

  button {
    padding: 10px 16px;
    border: 0;
    border-radius: 8px;
    background: #D4AF37;
    color: #111;
    font-weight: 700;
    cursor: pointer;
    &:disabled { opacity: 0.6; cursor: not-allowed; }
  }

  .profile-heading {
    display: flex;
    align-items: center;
    gap: 16px;
    padding-bottom: 24px;
    border-bottom: 1px solid rgba(128,128,128,0.2);
    .avatar {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg,#D4AF37,#c9a227);
      color: #111;
      font-size: 24px;
      font-weight: 800;
    }
    h2 { margin: 0 0 4px; font-size: 20px; }
    p { margin: 0; color: #888; font-size: 13px; }
    .edit-button { margin-left: auto; display: flex; align-items: center; gap: 8px; }
  }

  .profile-details {
    margin: 0;
    > div { display: grid; grid-template-columns: minmax(150px, 1fr) 2fr; gap: 16px; padding: 18px 0;
      border-bottom: 1px solid rgba(128,128,128,0.15); }
    > div:last-child { border-bottom: 0; }
    dt { color: #888; }
    dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
  }

  .profile-form {
    display: grid;
    gap: 10px;
    max-width: 560px;
    padding-top: 24px;
    label { margin-top: 8px; font-weight: 600; }
    input { width: 100%; padding: 11px 12px; border: 1px solid rgba(128,128,128,0.35);
      border-radius: 8px; background: transparent; color: inherit; font: inherit; }
    input[readonly] { opacity: 0.65; }
    .form-note { margin: 0; color: #888; font-size: 13px; }
    .form-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
    .secondary { background: transparent; color: inherit; border: 1px solid rgba(128,128,128,0.35); }
  }

  @media (max-width: 600px) {
    padding: 32px 16px 56px;
    .profile-card { padding: 20px; }
    .profile-heading { flex-wrap: wrap; .edit-button { width: 100%; justify-content: center; margin-left: 0; } }
    .profile-details > div { grid-template-columns: 1fr; gap: 6px; }
  }
`;
