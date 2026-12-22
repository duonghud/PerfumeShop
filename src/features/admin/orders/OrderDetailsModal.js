import React from 'react';
import styled from 'styled-components';
import { X } from 'react-bootstrap-icons';
import ProductImage from '../../../shared/components/ProductImage';

const formatCurrency = value => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
}).format(value || 0);

const formatDate = value => value ? new Date(value).toLocaleString('vi-VN') : '—';

const STATUS_LABELS = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PROCESSING: 'Đang giao hàng',
  SHIPPING: 'Đang giao hàng',
  SHIPPED: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

const CANCELLER_LABELS = {
  CUSTOMER: 'Khách hàng',
  ADMIN: 'Quản trị viên',
};

export default function OrderDetailsModal({ order, onClose }) {
  if (!order) return null;

  const status = String(order.status || 'PENDING').toUpperCase();

  return (
    <Backdrop onMouseDown={event => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <Dialog role="dialog" aria-modal="true" aria-labelledby="order-details-title">
        <header className="dialog-header">
          <div>
            <span>CHI TIẾT ĐƠN HÀNG</span>
            <h2 id="order-details-title">Đơn hàng #{order.orderId}</h2>
          </div>
          <button type="button" className="close-button" onClick={onClose} aria-label="Đóng">
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="dialog-content">
          <section className="detail-grid">
            <div><span>Ngày đặt</span><strong>{formatDate(order.createdAt)}</strong></div>
            <div><span>Trạng thái đơn</span><strong>{STATUS_LABELS[status] || status}</strong></div>
            <div><span>Khách hàng</span><strong>{order.recipientName || '—'}</strong></div>
            <div><span>Số điện thoại</span><strong>{order.phone || '—'}</strong></div>
            <div><span>Email</span><strong>{order.customerEmail || '—'}</strong></div>
            <div><span>Địa chỉ nhận hàng</span><strong>{order.address || '—'}</strong></div>
            <div><span>Phương thức thanh toán</span><strong>{order.paymentMethodName || '—'}</strong></div>
            {/* <div><span>Trạng thái thanh toán</span><strong>Chưa có dữ liệu từ backend</strong></div> */}
            {status === 'CANCELLED' && (
              <div><span>Người hủy</span><strong>{CANCELLER_LABELS[order.cancelledBy] || 'Không xác định'}</strong></div>
            )}
          </section>

          <section className="products-section">
            <h3>Sản phẩm</h3>
            {(order.items || []).length === 0 ? (
              <p className="no-items">Không có thông tin sản phẩm.</p>
            ) : (order.items || []).map((item, index) => (
              <article className="product-row" key={`${item.productId}-${index}`}>
                <ProductImage src={item.imageUrl} alt={item.name} />
                <div className="product-info">
                  <strong>{item.name || 'Sản phẩm'}</strong>
                  <span>{item.brand || 'Chưa có thương hiệu'}</span>
                  <span>Đơn giá: {formatCurrency(item.unitPrice)}</span>
                  <span>Số lượng: {item.quantity}</span>
                  {/* <span>Giảm giá: Chưa có dữ liệu từ backend</span> */}
                </div>
                <strong className="line-total">{formatCurrency(item.lineTotal)}</strong>
              </article>
            ))}
          </section>

          <section className="totals">
            <div><span>Tạm tính</span><strong>{formatCurrency(order.subtotal)}</strong></div>
            {/* <div><span>Giảm giá đơn hàng</span><strong>Chưa có dữ liệu từ backend</strong></div> */}
            <div><span>Phí vận chuyển</span><strong>{formatCurrency(order.shippingFee)}</strong></div>
            {/* <div><span>Vận chuyển</span><strong>{SHIPPING_LABELS[order.shippingMethod] || order.shippingMethod || '—'}</strong></div> */}
            <div className="grand-total"><span>Tổng thanh toán</span><strong>{formatCurrency(order.totalAmount)}</strong></div>
          </section>

          {order.note && (
            <section className="customer-note">
              <h3>Ghi chú của khách hàng</h3>
              <p>{order.note}</p>
            </section>
          )}
        </div>
      </Dialog>
    </Backdrop>
  );
}

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 2500;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.58);
`;

const Dialog = styled.section`
  width: min(100%, 860px);
  max-height: min(90vh, 900px);
  overflow: hidden;
  border-radius: 14px;
  background: #fff;
  color: #242424;
  box-shadow: 0 24px 70px rgba(0,0,0,.25);

  .dialog-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 24px;
    border-bottom: 1px solid #eee;
    span { color: #9a7a13; font-size: 11px; font-weight: 800; letter-spacing: 1.5px; }
    h2 { margin: 5px 0 0; font-size: 22px; }
  }

  .close-button {
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: 50%;
    background: #f3f4f6;
    cursor: pointer;
    font-size: 19px;
  }

  .dialog-content {
    max-height: calc(min(90vh, 900px) - 82px);
    overflow-y: auto;
    padding: 22px 24px 26px;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    padding-bottom: 22px;
    border-bottom: 1px solid #eee;
    > div { min-width: 0; display: flex; flex-direction: column; gap: 5px; }
    span { color: #777; font-size: 12px; }
    strong { overflow-wrap: anywhere; font-size: 14px; }
  }

  .products-section h3,
  .customer-note h3 { margin: 22px 0 12px; font-size: 16px; }
  .no-items { color: #777; }

  .product-row {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px solid #eee;
    img { width: 72px; height: 78px; border-radius: 8px; object-fit: cover; }
  }

  .product-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    strong { font-size: 14px; }
    span { color: #777; font-size: 12px; }
  }

  .line-total { white-space: nowrap; color: #85680d; font-size: 14px; }

  .totals {
    display: grid;
    gap: 10px;
    max-width: 460px;
    margin: 20px 0 0 auto;
    > div { display: flex; justify-content: space-between; gap: 16px; font-size: 13px; }
    span { color: #777; }
    strong { text-align: right; }
    .grand-total { padding-top: 12px; border-top: 1px solid #ddd; font-size: 16px; }
    .grand-total strong { color: #85680d; font-size: 19px; }
  }

  .customer-note {
    margin-top: 20px;
    padding: 0 14px 12px;
    border-radius: 8px;
    background: #f8f7f2;
    h3 { padding-top: 12px; }
    p { margin: 0; white-space: pre-wrap; color: #555; }
  }

  @media (max-width: 580px) {
    .dialog-header { padding: 16px; }
    .dialog-content { padding: 16px; }
    .detail-grid { grid-template-columns: 1fr; gap: 12px; }
    .product-row { grid-template-columns: 56px minmax(0, 1fr); gap: 10px; }
    .product-row img { width: 56px; height: 64px; }
    .line-total { grid-column: 2; }
  }
`;
