import React, { useEffect, useRef, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { useCart } from '../../../shared/context/CartContext';
import { useAuth } from '../../../shared/context/AuthContext';
import { CheckCircleFill, Cash, ArrowLeft } from 'react-bootstrap-icons';
import { useNavigate } from 'react-router-dom';
import { createIdempotencyKey, createOrderApi } from '../../../shared/api/api';
import { getPaymentMethods } from '../../../shared/api/paymentMethodApi';
import ProductImage from '../../../shared/components/ProductImage';
import { getMyCustomerProfile } from '../../../shared/api/customerApi';

const fmt = v => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v);

const getPaymentMethodId = (method) => method?.paymentMethodId ?? method?.id;

const Checkout = () => {
  const { items, totalPrice, dispatch } = useCart();
  const { user, openLogin } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1=delivery info, 2=payment, 3=done
  const [info, setInfo] = useState({
    name: user?.name || '',
    phone: user?.phone || '', address: '', city: '', note: '',
  });
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [payment, setPayment] = useState('');
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(false);
  const [paymentMethodsError, setPaymentMethodsError] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const submittingRef = useRef(false);
  const idempotencyKey = useRef(createIdempotencyKey());

  useEffect(() => {
    if (!user || user.accountType !== 'customer') {
      openLogin('/checkout');
      return;
    }

    let active = true;
    getMyCustomerProfile()
      .then((data) => {
        if (!active) return;
        const profile = data?.data || data?.customer || data;
        if (!profile) return;
        setProfileError('');
        setInfo((current) => ({
          ...current,
          name: profile.fullName || current.name,
          phone: profile.phone || current.phone,
          address: profile.address || current.address,
          city: profile.city || profile.province || current.city,
        }));
      })
      .catch((error) => {
        if (active) setProfileError(error.message || 'Không thể tải thông tin tài khoản. Vui lòng nhập thông tin giao hàng.');
      });

    return () => { active = false; };
  }, [openLogin, user]);

  useEffect(() => {
    if (step !== 2) return undefined;

    let active = true;
    setPaymentMethodsLoading(true);
    setPaymentMethodsError('');

    getPaymentMethods()
      .then((methods) => {
        if (!Array.isArray(methods)) {
          throw new Error('Danh sách phương thức thanh toán không hợp lệ.');
        }
        if (!active) return;
        setPaymentMethods(methods.filter((method) => (
          getPaymentMethodId(method) != null && typeof method.name === 'string' && method.name.trim()
        )));
        setPayment('');
      })
      .catch((error) => {
        if (!active) return;
        setPaymentMethods([]);
        setPaymentMethodsError(error.message || 'Không thể tải phương thức thanh toán.');
      })
      .finally(() => {
        if (active) setPaymentMethodsLoading(false);
      });

    return () => { active = false; };
  }, [step]);

  if (items.length === 0 && step !== 3) {
    return (
      <EmptyWrap>
        <p>🛒 Giỏ hàng của bạn đang trống</p>
        <button onClick={() => navigate('/shop')}>Tiếp tục mua sắm</button>
      </EmptyWrap>
    );
  }

  const validate = () => {
    const e = {};
    if (!info.name.trim()) e.name = 'Vui lòng nhập họ tên';
    if (!info.phone.trim()) e.phone = 'Vui lòng nhập số điện thoại';
    if (!/^(0|\+84)[0-9]{9}$/.test(info.phone.replace(/\s/g, ''))) e.phone = 'Số điện thoại không hợp lệ';
    if (!info.address.trim()) e.address = 'Vui lòng nhập địa chỉ';
    if (!info.city.trim()) e.city = 'Vui lòng nhập tỉnh/thành phố';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const nextStep = () => {
    if (step === 1 && !validate()) return;
    setStep(s => s + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrder = async () => {
    if (submittingRef.current) return;
    if (!user || user.accountType !== 'customer') {
      window.alert('Vui lòng đăng nhập tài khoản khách hàng để đặt hàng.');
      openLogin();
      return;
    }
    if (items.some(item => !Number.isSafeInteger(item.qty) || item.qty < 1 || item.qty > 2147483647)) {
      window.alert('Giỏ hàng có số lượng không hợp lệ. Vui lòng kiểm tra lại sản phẩm trước khi đặt hàng.');
      return;
    }
    submittingRef.current = true;
    setLoading(true);
    try {
      const orderPayload = {
        recipientName: info.name,
        phone: info.phone,
        address: info.address,
        city: info.city,
        note: info.note,
        paymentMethod: payment,
        items: items.map(i => ({ productId: i.id, quantity: i.qty })),
        idempotencyKey: idempotencyKey.current,
      };
      const response = await createOrderApi(orderPayload);
      if (!response || response.orderId == null || !Array.isArray(response.items)) {
        throw new Error('Backend trả về dữ liệu đơn hàng không hợp lệ; giỏ hàng vẫn được giữ lại.');
      }
      const orderId = response.orderId;
      window.__lastOrderId = orderId;
      dispatch({ type: 'CLEAR_CART' });
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const message = error.status === 403
        ? 'Phiên đăng nhập hiện tại không có quyền đặt hàng. Hãy đăng xuất và đăng nhập lại bằng tài khoản khách hàng.'
        : error.message;
      window.alert(`Không thể đặt hàng: ${message}`);
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const setField = (k) => (e) => {
    setInfo(f => ({ ...f, [k]: e.target.value }));
    setErrors(prev => ({ ...prev, [k]: '' }));
  };

  if (step === 3) {
    return (
      <SuccessWrap>
        <div className="icon"><CheckCircleFill size={72} /></div>
        <h1>Đặt hàng thành công!</h1>
        <p>Cảm ơn bạn đã tin tưởng SynPe. Chúng tôi sẽ liên hệ xác nhận đơn hàng trong thời gian sớm nhất.</p>
        <div className="order-id">Mã đơn hàng: <strong>#{window.__lastOrderId || `SPE${Date.now().toString().slice(-6)}`}</strong></div>
        <div className="actions">
          <button className="primary" onClick={() => navigate('/')}>Tiếp tục mua sắm</button>
        </div>
      </SuccessWrap>
    );
  }

  const STEPS = ['Thông tin giao hàng', 'Thanh toán'];

  return (
    <Wrapper>
      {/* Back */}
      <BackBtn onClick={() => step > 1 ? setStep(s => s - 1) : navigate(-1)}>
        <ArrowLeft size={16} /> Quay lại
      </BackBtn>

      <h1 className="page-title">Thanh toán</h1>

      {/* Stepper */}
      <Stepper>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className={`step ${step > i + 1 ? 'done' : ''} ${step === i + 1 ? 'active' : ''}`}>
              <div className="dot">{step > i + 1 ? <CheckCircleFill size={14} /> : i + 1}</div>
              <span>{s}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`line ${step > i + 1 ? 'done' : ''}`} />}
          </React.Fragment>
        ))}
      </Stepper>

      <Layout>
        {/* LEFT */}
        <Left>
          {/* Step 1: Thông tin */}
          {step === 1 && (
            <Card>
              <h2>Thông tin giao hàng</h2>
              {profileError && <p className="payment-error" role="alert">{profileError}</p>}
              <div className="grid-2">
                <FormGroup error={errors.name}>
                  <label>Họ và tên *</label>
                  <input placeholder="Nguyễn Văn A" value={info.name} onChange={setField('name')} />
                  {errors.name && <span className="err">{errors.name}</span>}
                </FormGroup>
                <FormGroup error={errors.phone}>
                  <label>Số điện thoại *</label>
                  <input placeholder="0901 234 567" value={info.phone} onChange={setField('phone')} />
                  {errors.phone && <span className="err">{errors.phone}</span>}
                </FormGroup>
              </div>
              <FormGroup>
                <label>Email tài khoản</label>
                <input type="email" value={user?.email || ''} disabled />
              </FormGroup>
              <FormGroup error={errors.address}>
                <label>Địa chỉ *</label>
                <input placeholder="Số nhà, tên đường, phường/xã" value={info.address} onChange={setField('address')} />
                {errors.address && <span className="err">{errors.address}</span>}
              </FormGroup>
              <FormGroup error={errors.city}>
                <label>Tỉnh / Thành phố *</label>
                <input placeholder="Hà Nội" value={info.city} onChange={setField('city')} />
                {errors.city && <span className="err">{errors.city}</span>}
              </FormGroup>
              <FormGroup>
                <label>Ghi chú</label>
                <textarea placeholder="Ghi chú thêm về đơn hàng..." value={info.note} onChange={setField('note')} rows={3} />
              </FormGroup>
              <NextBtn onClick={nextStep}>Tiếp tục thanh toán →</NextBtn>
            </Card>
          )}

          {/* Step 2: Thanh toán */}
          {step === 2 && (
            <Card>
              <h2>Phương thức thanh toán</h2>
              <div className="shipping-list">
                {paymentMethodsLoading && <p role="status">Đang tải phương thức thanh toán...</p>}
                {paymentMethodsError && <p className="payment-error" role="alert">{paymentMethodsError}</p>}
                {!paymentMethodsLoading && !paymentMethodsError && paymentMethods.length === 0 && (
                  <p>Chưa có phương thức thanh toán. Vui lòng liên hệ cửa hàng.</p>
                )}
                {paymentMethods.map((method) => {
                  const methodId = String(getPaymentMethodId(method));
                  return (
                    <label key={methodId} className={`option-card ${payment === methodId ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="payment"
                        value={methodId}
                        checked={payment === methodId}
                        onChange={(event) => setPayment(event.target.value)}
                      />
                      <Cash size={20} />
                      <div className="opt-info"><strong>{method.name}</strong></div>
                    </label>
                  );
                })}
              </div>
              <PlaceOrderBtn onClick={handleOrder} disabled={loading || paymentMethodsLoading || !payment}>
                {loading ? <><span className="spinner" /> Đang xử lý...</> : `Đặt hàng · ${fmt(totalPrice)}`}
              </PlaceOrderBtn>
            </Card>
          )}
        </Left>

        {/* RIGHT: Order Summary */}
        <Right>
          <Card className="summary">
            <h2>Đơn hàng ({items.length} sản phẩm)</h2>
            <div className="items-list">
              {items.map(item => (
                <div key={item.id} className="summary-item">
                  <div className="img-wrap">
                    <ProductImage src={item.img} alt={item.name} />
                    <span className="qty">{item.qty}</span>
                  </div>
                  <div className="item-details">
                    <p>{item.name}</p>
                    <span>{item.brand} · {item.ml}ml</span>
                  </div>
                  <strong>{fmt(item.discount * item.qty)}</strong>
                </div>
              ))}
            </div>
            <div className="summary-rows">
              <div className="row"><span>Tạm tính</span><span>{fmt(totalPrice)}</span></div>
              <div className="row total"><span>Tổng cộng</span><strong>{fmt(totalPrice)}</strong></div>
            </div>
          </Card>
        </Right>
      </Layout>
    </Wrapper>
  );
};

/* ─── Styled Components ───────────────────────────────────────── */

const fadeIn = keyframes`from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}`;

const Wrapper = styled.div`
  max-width: 1100px; margin: 0 auto; padding: 40px 20px 80px;
  animation: ${fadeIn} 0.4s ease;
  .page-title { font-size: 28px; font-weight: 800; color: #D4AF37; margin: 12px 0 32px; }
`;

const BackBtn = styled.button`
  background: transparent; border: none;
  color: #888; cursor: pointer; font-size: 14px;
  display: flex; align-items: center; gap: 6px; padding: 0;
  &:hover { color: #D4AF37; }
`;

const Stepper = styled.div`
  display: flex; align-items: center; margin-bottom: 40px;
  .step {
    display: flex; align-items: center; gap: 8px;
    .dot {
      width: 30px; height: 30px; border-radius: 50%;
      background: rgba(255,255,255,0.07); border: 2px solid #444;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700; color: #888;
      transition: all 0.3s;
    }
    span { font-size: 14px; color: #888; transition: color 0.3s; }
    &.active .dot { background: #D4AF37; border-color: #D4AF37; color: #000; }
    &.active span { color: #D4AF37; font-weight: 600; }
    &.done .dot { background: #2ecc71; border-color: #2ecc71; color: #fff; }
    &.done span { color: #2ecc71; }
    body:not(.dark) & .dot { background: #f8f7f2; border-color: #ddd; color: #999; }
    body:not(.dark) &.active .dot { background: #D4AF37; border-color: #D4AF37; color: #000; }
  }
  .line {
    flex: 1; height: 2px; background: rgba(255,255,255,0.1); margin: 0 12px;
    transition: background 0.3s;
    &.done { background: #2ecc71; }
    body:not(.dark) & { background: #eee; }
  }
`;

const Layout = styled.div`
  display: grid; grid-template-columns: 1fr 380px; gap: 28px;
  @media(max-width:820px) { grid-template-columns: 1fr; }
`;

const Left = styled.div``;
const Right = styled.div``;

const Card = styled.div`
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px; padding: 28px;
  body:not(.dark) & { background: #fff; border-color: #eee; box-shadow: 0 2px 16px rgba(0,0,0,0.06); }
  h2 { font-size: 18px; font-weight: 700; margin: 0 0 22px; color: inherit; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

  .shipping-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; }
  .option-card {
    display: flex; align-items: center; gap: 14px;
    padding: 14px 16px; border-radius: 12px;
    border: 2px solid rgba(255,255,255,0.08); cursor: pointer;
    transition: all 0.2s;
    input[type=radio] { display: none; }
    svg { color: #888; flex-shrink: 0; }
    .opt-info { flex: 1; strong { display: block; font-size: 14px; }
      span { font-size: 12px; color: #888; } }
    .opt-price { font-weight: 700; color: #D4AF37; font-size: 14px; }
    &.selected { border-color: #D4AF37; background: rgba(212,175,55,0.08); svg { color: #D4AF37; } }
    body:not(.dark) & { border-color: #eee; background: #fafaf8; &.selected { background: #fffbe8; } }
  }
  .trust {
    display: flex; align-items: center; gap: 8px;
    color: #888; font-size: 13px; margin-bottom: 16px;
    svg { color: #2ecc71; flex-shrink: 0; }
  }

  /* Summary */
  &.summary .items-list { margin-bottom: 20px; max-height: 320px; overflow-y: auto;
    &::-webkit-scrollbar { width: 3px; }
    &::-webkit-scrollbar-thumb { background: #D4AF37; border-radius: 2px; }
  }
  &.summary .summary-item {
    display: flex; align-items: center; gap: 12px; padding: 10px 0;
    border-bottom: 1px solid rgba(255,255,255,0.06);
    body:not(.dark) & { border-bottom-color: #f0f0f0; }
    .img-wrap { position: relative; flex-shrink: 0;
      img { width: 56px; height: 64px; object-fit: cover; border-radius: 8px; }
      .qty { position: absolute; top: -6px; right: -6px; width: 20px; height: 20px;
        background: #D4AF37; color: #000; border-radius: 50%; font-size: 11px;
        font-weight: 700; display: flex; align-items: center; justify-content: center; }
    }
    .item-details { flex: 1;
      p { font-size: 13px; font-weight: 600; margin: 0 0 3px; }
      span { font-size: 12px; color: #888; }
    }
    strong { font-size: 13px; color: #D4AF37; }
  }
  &.summary .summary-rows .row {
    display: flex; justify-content: space-between; align-items: center;
    padding: 8px 0; font-size: 14px; color: #888;
    body:not(.dark) & { color: #666; }
    &.total { font-size: 16px; border-top: 1px solid rgba(255,255,255,0.1); margin-top: 6px;
      padding-top: 14px; color: inherit;
      body:not(.dark) & { border-color: #eee; }
      strong { color: #D4AF37; font-size: 20px; }
    }
  }
`;

const FormGroup = styled.div`
  margin-bottom: 14px;
  label { display: block; font-size: 13px; color: #888; margin-bottom: 6px;
    body:not(.dark) & { color: #666; } }
  input, textarea {
    width: 100%; padding: 12px 16px; box-sizing: border-box;
    border: 1px solid ${p => p.error ? '#e74c3c' : 'rgba(255,255,255,0.1)'};
    border-radius: 10px; outline: none;
    background: rgba(255,255,255,0.05); color: inherit; font-size: 14px;
    font-family: inherit; resize: vertical; transition: 0.2s;
    &::placeholder { color: #555; }
    &:focus { border-color: #D4AF37; box-shadow: 0 0 0 3px rgba(212,175,55,0.12); }
    body:not(.dark) & { background: #f8f7f2; border-color: ${p => p.error ? '#e74c3c' : '#e0d5b0'};
      color: #111; &::placeholder { color: #aaa; } }
  }
  .err { font-size: 12px; color: #e74c3c; margin-top: 4px; display: block; }
`;

const spin = keyframes`to{transform:rotate(360deg)}`;

const NextBtn = styled.button`
  width: 100%; padding: 14px; background: #D4AF37; color: #000;
  border: none; border-radius: 12px; font-size: 15px; font-weight: 700;
  cursor: pointer; margin-top: 8px; transition: all 0.3s;
  &:hover { background: #c9a227; transform: translateY(-1px); }
`;

const PlaceOrderBtn = styled.button`
  width: 100%; padding: 16px; background: linear-gradient(135deg, #D4AF37, #f0c84a);
  color: #000; border: none; border-radius: 12px; font-size: 16px; font-weight: 800;
  cursor: pointer; transition: all 0.3s; display: flex; align-items: center;
  justify-content: center; gap: 10px;
  &:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(212,175,55,0.4); }
  &:disabled { opacity: 0.7; cursor: not-allowed; }
  .spinner { width: 18px; height: 18px; border: 2px solid rgba(0,0,0,0.2);
    border-top-color: #000; border-radius: 50%; animation: ${spin} 0.7s linear infinite; }
`;

const EmptyWrap = styled.div`
  text-align: center; padding: 80px 20px;
  p { font-size: 20px; margin-bottom: 20px; }
  button { padding: 12px 28px; background: #D4AF37; color: #000; border: none;
    border-radius: 10px; font-size: 15px; font-weight: 700; cursor: pointer; }
`;

const SuccessWrap = styled.div`
  text-align: center; padding: 80px 20px; max-width: 500px; margin: 0 auto;
  animation: ${fadeIn} 0.5s ease;
  .icon { color: #2ecc71; margin-bottom: 24px; }
  h1 { font-size: 30px; font-weight: 800; margin: 0 0 16px; }
  p { color: #888; font-size: 16px; line-height: 1.6; margin-bottom: 20px; }
  .order-id { background: rgba(212,175,55,0.1); border: 1px solid rgba(212,175,55,0.3);
    border-radius: 10px; padding: 14px; font-size: 15px; margin-bottom: 32px; }
  .actions { display: flex; gap: 12px; justify-content: center; }
  .primary { padding: 14px 32px; background: #D4AF37; color: #000; border: none;
    border-radius: 12px; font-size: 15px; font-weight: 700; cursor: pointer;
    &:hover { background: #c9a227; } }
`;

export default Checkout;
