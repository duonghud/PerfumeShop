import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Eye, EyeSlash, Lock, ShieldCheck, ShieldLock } from 'react-bootstrap-icons';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/components/ToastProvider';
import './LoginPage.css';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const emailInputRef = useRef(null);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Vui lòng nhập email và mật khẩu.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    setLoading(true);

    try {
      const result = await login(email, password);

      if (result && result.ok) {
        navigate('/admin', { replace: true });
      } else {
        toast.error(result?.error || 'Email hoặc mật khẩu không chính xác!');
      }
    } catch (err) {
      toast.error(err.message || 'Đã có lỗi xảy ra, vui lòng kiểm tra lại kết nối!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login">
      <section className="admin-login__brand" aria-label="Thông tin cổng quản trị">
        <div className="admin-login__brand-inner">
          <Link className="admin-login__brand-name" to="/" aria-label="Perfume Atelier - về trang chủ">
            <span className="admin-login__brand-mark"><ShieldLock aria-hidden="true" /></span>
            <span>PERFUME <span className="admin-login__brand-light">ATELIER</span></span>
          </Link>

          <div className="admin-login__story">
            <span className="admin-login__eyebrow"><span /> KHÔNG GIAN QUẢN TRỊ</span>
            <h1>Vận hành tinh tế.<br /><span>Bảo mật tuyệt đối.</span></h1>
            <p>Một không gian an toàn để quản lý cửa hàng, chăm sóc khách hàng và phát triển trải nghiệm hương thơm của bạn.</p>
          </div>

          <div className="admin-login__trust">
            <ShieldCheck aria-hidden="true" />
            <span><strong>Quyền riêng tư được ưu tiên</strong><small>Chỉ dành cho quản trị viên được cấp quyền</small></span>
          </div>
        </div>
        <div className="admin-login__brand-glow" aria-hidden="true" />
      </section>

      <section className="admin-login__panel">
        <div className="admin-login__form-wrap">
          <div className="admin-login__mobile-brand">
            <span className="admin-login__brand-mark"><ShieldLock aria-hidden="true" /></span>
            <span>PERFUME <span>ATELIER</span></span>
          </div>

          <div className="admin-login__heading">
            <span className="admin-login__eyebrow admin-login__eyebrow--light">CHÀO MỪNG TRỞ LẠI</span>
            <h2>Đăng nhập quản trị</h2>
            <p>Nhập thông tin tài khoản để tiếp tục vào hệ thống.</p>
          </div>

          <form className="admin-login__form" onSubmit={handleLogin} noValidate>
            <div className="admin-login__field">
              <label htmlFor="admin-email">Email quản trị</label>
              <div className="admin-login__input-wrap">
                <span className="admin-login__input-icon" aria-hidden="true">@</span>
                <input
                  ref={emailInputRef}
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="name@perfumeatelier.vn"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="admin-login__field">
              <div className="admin-login__label-row">
                <label htmlFor="admin-password">Mật khẩu</label>
              </div>
              <div className="admin-login__input-wrap">
                <Lock className="admin-login__input-icon" aria-hidden="true" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu của bạn"
                  disabled={loading}
                />
                <button
                  className="admin-login__password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-pressed={showPassword}
                  disabled={loading}
                >
                  {showPassword ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="admin-login__options">
              <label className="admin-login__remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                />
                <span className="admin-login__checkmark"><Check aria-hidden="true" /></span>
                Ghi nhớ đăng nhập
              </label>
              <span className="admin-login__secure-note"><ShieldCheck aria-hidden="true" /> Kết nối an toàn</span>
            </div>

            <button className="admin-login__submit" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="admin-login__spinner" aria-hidden="true" />
                  Đang xác thực...
                </>
              ) : (
                <>Đăng nhập hệ thống <ArrowRight aria-hidden="true" /></>
              )}
            </button>
            <p className="admin-login__form-foot"><ShieldCheck aria-hidden="true" /> Tài khoản của bạn được bảo vệ bằng mã hóa an toàn.</p>
          </form>
        </div>

        <div className="admin-login__version"><span /> CỔNG QUẢN TRỊ <span className="admin-login__version-separator">·</span> v0.1.0</div>
      </section>
    </main>
  );
}