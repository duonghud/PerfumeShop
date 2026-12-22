import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Trash } from 'react-bootstrap-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../../shared/context/CartContext';
import ProductImage from '../../../shared/components/ProductImage';

const fmt = value => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
}).format(value);

export default function Cart() {
  const { items, totalPrice, dispatch, setItemQuantity } = useCart();
  const navigate = useNavigate();
  const [quantityDrafts, setQuantityDrafts] = useState({});

  useEffect(() => {
    items.forEach(item => {
      if (item.quantity == null) return;
      const available = Number(item.quantity);
      if (Number.isSafeInteger(available) && item.qty > Math.max(0, available)) {
        setItemQuantity(item.id, item.qty);
      }
    });
  }, [items, setItemQuantity]);

  const updateQuantity = (item, quantity) => {
    setItemQuantity(item.id, quantity);
    setQuantityDrafts(current => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  };

  const commitQuantity = item => {
    const draft = quantityDrafts[item.id];
    if (draft === undefined) return;
    if (draft.trim() === '') {
      setQuantityDrafts(current => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
      return;
    }
    updateQuantity(item, draft);
  };

  if (items.length === 0) {
    return (
      <Page>
        <EmptyCart>
          <h1>Giỏ hàng</h1>
          <p>Giỏ hàng của bạn đang trống.</p>
          <Link to="/shop">Tiếp tục mua sắm</Link>
        </EmptyCart>
      </Page>
    );
  }

  return (
    <Page>
      <header className="cart-page-header">
        <div>
          <span>SYNP E</span>
          <h1>Giỏ hàng của bạn</h1>
        </div>
        <p>{items.reduce((sum, item) => sum + item.qty, 0)} sản phẩm</p>
      </header>

      <div className="cart-layout">
        <section className="cart-items" aria-label="Sản phẩm trong giỏ hàng">
          {items.map(item => (
            <article className="cart-item" key={item.id}>
              <Link className="cart-item-image" to={`/products/${item.id}`} aria-label={`Xem ${item.name}`}>
                <ProductImage src={item.img} alt={item.name} />
              </Link>
              <div className="cart-item-info">
                <p className="brand">{item.brand || 'Chưa cập nhật thương hiệu'}</p>
                <Link className="name" to={`/products/${item.id}`}>{item.name}</Link>
                {item.ml ? <p className="variant">{item.ml}ml</p> : null}
                {item.quantity != null && Number.isFinite(Number(item.quantity)) && (
                  <p className="stock">Còn {item.quantity} sản phẩm</p>
                )}
              </div>
              <div className="cart-item-actions">
                <strong className="unit-price">{fmt(item.discount)}</strong>
                <div className="qty-controls">
                  <button
                    type="button"
                    aria-label={`Giảm số lượng ${item.name}`}
                    onClick={() => updateQuantity(item, item.qty - 1)}
                  >−</button>
                  <input
                    type="number"
                    min="0"
                    max={item.quantity ?? undefined}
                    step="1"
                    aria-label={`Số lượng ${item.name}`}
                    value={quantityDrafts[item.id] ?? item.qty}
                    onChange={event => setQuantityDrafts(current => ({
                      ...current,
                      [item.id]: event.target.value,
                    }))}
                    onBlur={() => commitQuantity(item)}
                  />
                  <button
                    type="button"
                    aria-label={`Tăng số lượng ${item.name}`}
                    onClick={() => updateQuantity(item, item.qty + 1)}
                  >+</button>
                </div>
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => dispatch({ type: 'REMOVE_ITEM', payload: item.id })}
                  aria-label={`Xóa ${item.name}`}
                >
                  <Trash aria-hidden="true" /> Xóa
                </button>
              </div>
            </article>
          ))}
        </section>

        <aside className="cart-summary">
          <h2>Tóm tắt đơn hàng</h2>
          <div className="summary-row">
            <span>Tạm tính</span>
            <strong>{fmt(totalPrice)}</strong>
          </div>
          <div className="summary-row">
            <span>Phí vận chuyển</span>
            <strong>Chọn ở thanh toán</strong>
          </div>
          <div className="summary-total">
            <span>Tổng cộng</span>
            <strong>{fmt(totalPrice)}</strong>
          </div>
          <button type="button" className="checkout-button" onClick={() => navigate('/checkout')}>
            Tiến hành thanh toán
          </button>
          <button
            type="button"
            className="clear-button"
            onClick={() => dispatch({ type: 'CLEAR_CART' })}
          >
            Xóa toàn bộ giỏ hàng
          </button>
        </aside>
      </div>
    </Page>
  );
}

const Page = styled.main`
  max-width: 1180px;
  min-height: 70vh;
  margin: 0 auto;
  padding: 46px 24px 80px;

  .cart-page-header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 28px;
    padding-bottom: 18px;
    border-bottom: 1px solid rgba(128,128,128,0.25);

    span {
      color: #d4af37;
      font-size: 11px;
      letter-spacing: 4px;
      font-weight: 800;
    }

    h1 {
      margin: 6px 0 0;
      font-size: 30px;
    }

    p {
      color: #888;
      margin: 0 0 4px;
      font-size: 14px;
    }
  }

  .cart-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 330px;
    gap: 28px;
  }

  .cart-items,
  .cart-summary {
    border: 1px solid rgba(128,128,128,0.18);
    border-radius: 14px;
  }

  .cart-items {
    overflow: hidden;
  }

  .cart-item {
    display: grid;
    grid-template-columns: 112px minmax(0, 1fr) 180px;
    gap: 18px;
    padding: 18px;
    border-bottom: 1px solid rgba(128,128,128,0.16);

    &:last-child {
      border-bottom: 0;
    }
  }

  .cart-item-image {
    width: 112px;
    height: 126px;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 10px;
    }
  }

  .cart-item-info {
    min-width: 0;
    padding-top: 4px;

    .brand,
    .variant,
    .stock {
      color: #888;
      margin: 0 0 7px;
      font-size: 12px;
    }

    .brand {
      color: #d4af37;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .name {
      display: block;
      color: inherit;
      font-size: 17px;
      font-weight: 700;
      text-decoration: none;
      margin-bottom: 8px;

      &:hover {
        color: #d4af37;
      }
    }
  }

  .cart-item-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: space-between;
  }

  .unit-price {
    color: #d4af37;
    font-size: 16px;
  }

  .qty-controls {
    display: flex;
    align-items: center;
    border: 1px solid rgba(212,175,55,0.35);
    border-radius: 8px;
    overflow: hidden;

    button,
    input {
      height: 34px;
      border: 0;
      background: transparent;
      color: inherit;
      text-align: center;
    }

    button {
      width: 34px;
      color: #d4af37;
      cursor: pointer;
    }

    input {
      width: 52px;
      border-left: 1px solid rgba(128,128,128,0.18);
      border-right: 1px solid rgba(128,128,128,0.18);
    }
  }

  .remove-button {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0;
    border: 0;
    background: transparent;
    color: #e74c3c;
    cursor: pointer;
  }

  .cart-summary {
    align-self: start;
    padding: 22px;
    position: sticky;
    top: 105px;

    h2 {
      margin: 0 0 18px;
      font-size: 18px;
    }
  }

  .summary-row,
  .summary-total {
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }

  .summary-row {
    padding: 8px 0;
    color: #888;
    font-size: 13px;

    strong {
      color: inherit;
      text-align: right;
    }
  }

  .summary-total {
    align-items: center;
    margin-top: 10px;
    padding-top: 16px;
    border-top: 1px solid rgba(128,128,128,0.22);
    font-size: 16px;

    strong {
      color: #d4af37;
      font-size: 20px;
    }
  }

  .checkout-button,
  .clear-button {
    width: 100%;
    margin-top: 14px;
    padding: 12px;
    border-radius: 8px;
    cursor: pointer;
  }

  .checkout-button {
    border: 0;
    background: #d4af37;
    color: #111;
    font-weight: 800;
  }

  .clear-button {
    border: 1px solid rgba(128,128,128,0.28);
    background: transparent;
    color: inherit;
  }

  @media (max-width: 850px) {
    .cart-layout {
      grid-template-columns: 1fr;
    }

    .cart-summary {
      position: static;
    }
  }

  @media (max-width: 560px) {
    padding: 28px 14px 56px;

    .cart-page-header {
      align-items: flex-start;

      h1 {
        font-size: 24px;
      }
    }

    .cart-item {
      grid-template-columns: 84px minmax(0, 1fr);
    }

    .cart-item-image {
      width: 84px;
      height: 96px;
    }

    .cart-item-actions {
      grid-column: 1 / -1;
      flex-direction: row;
      align-items: center;
    }
  }
`;

const EmptyCart = styled.section`
  max-width: 600px;
  margin: 40px auto;
  padding: 70px 24px;
  text-align: center;
  border: 1px solid rgba(128,128,128,0.18);
  border-radius: 14px;

  h1 {
    color: #d4af37;
  }

  p {
    color: #888;
  }

  a {
    display: inline-block;
    margin-top: 12px;
    padding: 11px 18px;
    border-radius: 8px;
    background: #d4af37;
    color: #111;
    text-decoration: none;
    font-weight: 800;
  }
`;
