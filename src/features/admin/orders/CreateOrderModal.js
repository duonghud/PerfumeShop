import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { getPaymentMethods } from '../../../shared/api/paymentMethodApi';
import { apiRequest, createIdempotencyKey, createOrderApi } from '../../../shared/api/api';
import { searchCustomers } from '../../../shared/api/customerApi';
import { normalizeProduct } from '../../../shared/api/products/normalizeProduct';

const formatCurrency = value => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
}).format(value || 0);

const getCustomerId = customer => customer?.customerId ?? customer?.id;
const getProductId = product => product?.id ?? product?.perfumeId;
const getPaymentMethodId = method => method?.paymentMethodId ?? method?.id;

function getCollection(data, label) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  throw new Error(`Danh sách ${label} từ backend không hợp lệ.`);
}

export default function CreateOrderModal({ onClose, onCreated }) {
  const [customerQuery, setCustomerQuery] = useState('');
  const [customers, setCustomers] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [searchingCustomers, setSearchingCustomers] = useState(false);
  const [customerSearchError, setCustomerSearchError] = useState('');
  const [products, setProducts] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [items, setItems] = useState([]);
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const savingRef = useRef(false);
  const idempotencyKey = useRef(createIdempotencyKey());

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/perfumes?activeOnly=true'), getPaymentMethods()])
      .then(([productData, paymentData]) => {
        if (!active) return;
        const availableProducts = getCollection(productData, 'sản phẩm')
          .map(normalizeProduct)
          .filter(product => product.quantity > 0 && product.active !== false);
        const availablePayments = getCollection(paymentData, 'phương thức thanh toán')
          .filter(method => getPaymentMethodId(method) != null && method.active !== false);
        setProducts(availableProducts);
        setPaymentMethods(availablePayments);
        setProductId(availableProducts[0] ? String(getProductId(availableProducts[0])) : '');
        setPaymentMethodId(availablePayments[0] ? String(getPaymentMethodId(availablePayments[0])) : '');
      })
      .catch(loadError => {
        if (active) setOptionsError(loadError.message || 'Không thể tải sản phẩm và phương thức thanh toán.');
      })
      .finally(() => {
        if (active) setOptionsLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const query = customerQuery.trim();
    if (customer || query.length < 2) {
      setCustomers([]);
      setCustomerSearchError('');
      setSearchingCustomers(false);
      return undefined;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchingCustomers(true);
      setCustomerSearchError('');
      try {
        const result = await searchCustomers(query);
        if (!Array.isArray(result)) throw new Error('Kết quả tìm khách hàng không hợp lệ.');
        if (active) setCustomers(result);
      } catch (searchError) {
        if (active) {
          setCustomers([]);
          setCustomerSearchError(searchError.message || 'Không thể tìm khách hàng.');
        }
      } finally {
        if (active) setSearchingCustomers(false);
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [customerQuery, customer]);

  const totalAmount = useMemo(
    () => items.reduce((total, item) => total + item.unitPrice * item.quantity, 0),
    [items]
  );
  const selectedProduct = products.find(product => String(getProductId(product)) === productId);

  const selectCustomer = selected => {
    setCustomer(selected);
    setCustomerQuery('');
    setCustomers([]);
    setRecipientName(selected.fullName || '');
    setPhone(selected.phone || '');
    setAddress(selected.address || '');
    setCity(selected.city || '');
    setError('');
  };

  const addProduct = () => {
    const amount = Number(quantity);
    const id = getProductId(selectedProduct);
    if (!selectedProduct || !Number.isSafeInteger(amount) || amount <= 0 || amount > selectedProduct.quantity) {
      setError('Chọn sản phẩm còn hàng và nhập số lượng nguyên không vượt quá tồn kho.');
      return;
    }
    setItems(current => {
      const existing = current.find(item => item.productId === id);
      if (existing) {
        const combined = existing.quantity + amount;
        if (combined > selectedProduct.quantity) {
          setError(`Tồn kho ${selectedProduct.name} chỉ còn ${selectedProduct.quantity} sản phẩm.`);
          return current;
        }
        return current.map(item => item.productId === id ? { ...item, quantity: combined } : item);
      }
      return [...current, {
        productId: id,
        name: selectedProduct.name,
        unitPrice: selectedProduct.price,
        stock: selectedProduct.quantity,
        quantity: amount,
      }];
    });
    setQuantity('1');
    setError('');
  };

  const changeItemQuantity = (productIdToChange, value) => {
    if (value === '') return;
    const amount = Number(value);
    setItems(current => current.map(item => item.productId === productIdToChange
      && Number.isSafeInteger(amount) && amount >= 1 && amount <= item.stock
      ? { ...item, quantity: amount }
      : item));
  };

  const submit = async event => {
    event.preventDefault();
    if (savingRef.current) return;
    if (!customer || getCustomerId(customer) == null) {
      setError('Vui lòng tìm và chọn một khách hàng hợp lệ.');
      return;
    }
    if (items.length === 0 || items.some(item => (
      !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > item.stock
    ))) {
      setError('Đơn hàng cần có sản phẩm với số lượng hợp lệ trong giới hạn tồn kho.');
      return;
    }
    if (!paymentMethodId || !recipientName.trim() || !phone.trim() || !address.trim() || !city.trim()) {
      setError('Vui lòng nhập người nhận, số điện thoại, địa chỉ, tỉnh/thành và phương thức thanh toán.');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError('');
    try {
      const created = await createOrderApi({
        customerId: Number(getCustomerId(customer)),
        paymentMethod: paymentMethodId,
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        note: note.trim(),
        items: items.map(item => ({ productId: item.productId, quantity: item.quantity })),
        idempotencyKey: idempotencyKey.current,
      });
      onCreated(created);
    } catch (submitError) {
      setError(submitError.message || 'Không thể tạo đơn hàng.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Backdrop onMouseDown={event => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <Dialog role="dialog" aria-modal="true" aria-labelledby="create-order-title">
        <header>
          <div>
            <span>QUẢN LÝ ĐƠN HÀNG</span>
            <h2 id="create-order-title">Tạo đơn hàng</h2>
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose} disabled={saving}>×</button>
        </header>

        <form onSubmit={submit}>
          <section className="customer-section">
            <h3>Khách hàng *</h3>
            {customer ? (
              <div className="selected-customer">
                <div><strong>{customer.fullName}</strong><span>{customer.phone} · {customer.email}</span></div>
                <button type="button" onClick={() => { setCustomer(null); setCustomerQuery(''); }}>Đổi khách hàng</button>
              </div>
            ) : (
              <>
                <input
                  aria-label="Tìm khách hàng"
                  placeholder="Tìm theo tên, số điện thoại hoặc email"
                  value={customerQuery}
                  onChange={event => setCustomerQuery(event.target.value)}
                />
                {searchingCustomers && <p role="status">Đang tìm khách hàng...</p>}
                {customerSearchError && <p className="error" role="alert">{customerSearchError}</p>}
                {!searchingCustomers && !customerSearchError && customerQuery.trim().length >= 2 && customers.length === 0 && (
                  <p>Không tìm thấy khách hàng phù hợp.</p>
                )}
                {customers.length > 0 && (
                  <ul className="customer-results">
                    {customers.map(result => (
                      <li key={getCustomerId(result)}>
                        <button type="button" onClick={() => selectCustomer(result)}>
                          <strong>{result.fullName}</strong>
                          <span>{result.phone} · {result.email}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {customerQuery.trim().length < 2 && <p>Nhập tối thiểu 2 ký tự để tìm khách hàng.</p>}
              </>
            )}
          </section>

          <section>
            <h3>Sản phẩm *</h3>
            {optionsLoading && <p role="status">Đang tải sản phẩm và phương thức thanh toán...</p>}
            {optionsError && <p className="error" role="alert">{optionsError}</p>}
            {!optionsLoading && !optionsError && products.length === 0 && <p>Không có sản phẩm còn hàng.</p>}
            <div className="product-picker">
              <select aria-label="Chọn sản phẩm" value={productId} onChange={event => setProductId(event.target.value)} disabled={optionsLoading || products.length === 0}>
                {products.map(product => (
                  <option key={getProductId(product)} value={getProductId(product)}>
                    {product.name} — {formatCurrency(product.price)} (tồn {product.quantity})
                  </option>
                ))}
              </select>
              <input
                aria-label="Số lượng sản phẩm thêm"
                type="number"
                min="1"
                step="1"
                max={selectedProduct?.quantity}
                value={quantity}
                onChange={event => setQuantity(event.target.value)}
              />
              <button type="button" onClick={addProduct} disabled={!selectedProduct}>Thêm</button>
            </div>

            {items.length > 0 && (
              <div className="order-items">
                <div className="item-head"><span>Sản phẩm</span><span>Đơn giá</span><span>Số lượng</span><span>Thành tiền</span><span /></div>
                {items.map(item => (
                  <div className="item-row" key={item.productId}>
                    <strong>{item.name}</strong>
                    <span>{formatCurrency(item.unitPrice)}</span>
                    <input
                      aria-label={`Số lượng ${item.name}`}
                      type="number"
                      min="1"
                      max={item.stock}
                      step="1"
                      value={item.quantity}
                      onChange={event => changeItemQuantity(item.productId, event.target.value)}
                    />
                    <span>{formatCurrency(item.unitPrice * item.quantity)}</span>
                    <button type="button" aria-label={`Xóa ${item.name}`} onClick={() => setItems(current => current.filter(line => line.productId !== item.productId))}>×</button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="delivery-grid">
            <label>Người nhận *<input value={recipientName} onChange={event => setRecipientName(event.target.value)} /></label>
            <label>Số điện thoại *<input value={phone} onChange={event => setPhone(event.target.value)} /></label>
            <label>Địa chỉ *<input value={address} onChange={event => setAddress(event.target.value)} /></label>
            <label>Tỉnh/thành phố *<input value={city} onChange={event => setCity(event.target.value)} /></label>
            <label>Phương thức thanh toán *
              <select value={paymentMethodId} onChange={event => setPaymentMethodId(event.target.value)} disabled={optionsLoading}>
                <option value="">Chọn phương thức</option>
                {paymentMethods.map(method => (
                  <option key={getPaymentMethodId(method)} value={getPaymentMethodId(method)}>{method.name}</option>
                ))}
              </select>
            </label>
            <label>Ghi chú<input value={note} onChange={event => setNote(event.target.value)} /></label>
          </section>

          <div className="total"><span>Tổng tiền sản phẩm</span><strong>{formatCurrency(totalAmount)}</strong></div>
          {error && <p className="error" role="alert">{error}</p>}
          <footer>
            <button type="button" className="secondary" onClick={onClose} disabled={saving}>Đóng</button>
            <button type="submit" className="primary" disabled={saving || optionsLoading}>
              {saving ? 'Đang tạo đơn...' : 'Tạo đơn hàng'}
            </button>
          </footer>
        </form>
      </Dialog>
    </Backdrop>
  );
}

const Backdrop = styled.div`
  position: fixed; inset: 0; z-index: 2600; display: grid; place-items: center;
  padding: 18px; background: rgba(15, 23, 42, .62);
`;

const Dialog = styled.section`
  width: min(100%, 980px); max-height: 94vh; overflow: hidden; border-radius: 14px;
  background: #fff; color: #242424; box-shadow: 0 24px 70px rgba(0,0,0,.25);
  header { display:flex; justify-content:space-between; align-items:center; padding:18px 22px; border-bottom:1px solid #eee; }
  header span { color:#9a7a13; font-size:11px; font-weight:800; letter-spacing:1px; }
  h2 { margin:5px 0 0; font-size:22px; } h3 { margin:0 0 10px; font-size:15px; }
  header button { border:0; background:#f3f4f6; border-radius:50%; width:34px; height:34px; font-size:22px; cursor:pointer; }
  form { max-height:calc(94vh - 76px); overflow:auto; padding:20px 22px; }
  section { margin-bottom:22px; }
  input, select { width:100%; min-width:0; padding:10px 11px; border:1px solid #d5d7dc; border-radius:7px; color:#242424; background:white; }
  p { color:#667085; font-size:13px; margin:8px 0; }
  .error { color:#b42318; }
  .selected-customer { display:flex; justify-content:space-between; align-items:center; padding:12px; border:1px solid #c9ab4c; border-radius:8px; background:#fffdf4; gap:12px; }
  .selected-customer div, .customer-results button { display:flex; flex-direction:column; gap:4px; text-align:left; }
  .selected-customer span, .customer-results span { color:#667085; font-size:13px; }
  .selected-customer button, .product-picker button { border:1px solid #d5d7dc; border-radius:7px; padding:9px 12px; background:#fff; cursor:pointer; }
  .customer-results { list-style:none; padding:0; margin:8px 0 0; max-height:180px; overflow:auto; border:1px solid #e5e7eb; border-radius:8px; }
  .customer-results li + li { border-top:1px solid #eee; }
  .customer-results button { width:100%; border:0; padding:10px 12px; background:white; cursor:pointer; }
  .customer-results button:hover { background:#fffbed; }
  .product-picker { display:grid; grid-template-columns:1fr 100px auto; gap:8px; }
  .order-items { margin-top:14px; border:1px solid #eee; border-radius:8px; overflow:auto; }
  .item-head, .item-row { min-width:680px; display:grid; grid-template-columns:2fr 1.2fr 100px 1.2fr 35px; gap:10px; align-items:center; padding:9px 11px; }
  .item-head { background:#f8f8f8; font-size:12px; font-weight:700; color:#667085; }
  .item-row + .item-row { border-top:1px solid #eee; }
  .item-row input { padding:7px; }
  .item-row button { border:0; background:transparent; color:#b42318; font-size:20px; cursor:pointer; }
  .delivery-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .delivery-grid label { display:grid; gap:6px; font-size:13px; font-weight:600; }
  .total { display:flex; justify-content:space-between; border-top:1px solid #eee; padding:15px 0; font-size:16px; }
  .total strong { color:#8a6c0a; }
  footer { display:flex; justify-content:flex-end; gap:9px; }
  footer button { border-radius:7px; padding:10px 15px; border:1px solid #d5d7dc; cursor:pointer; }
  footer .primary { color:white; background:#8a6c0a; border-color:#8a6c0a; }
  footer .secondary { background:white; }
  footer button:disabled { opacity:.6; cursor:not-allowed; }
  @media(max-width:600px) { .delivery-grid { grid-template-columns:1fr; } .product-picker { grid-template-columns:1fr 80px; } .product-picker button { grid-column:1 / -1; } }
`;
