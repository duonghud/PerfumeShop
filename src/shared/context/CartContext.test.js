import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { CartProvider, useCart } from './CartContext';
import { ToastProvider } from '../components/ToastProvider';
import { AuthProvider } from './AuthContext';

function CartProbe() {
  const { items, addItem, setItemQuantity } = useCart();
  const product = { id: 7, name: 'Perfume', quantity: 2, price: 100000, discount: 100000 };

  return (
    <>
      <button onClick={() => addItem(product, 4)}>Add more than stock</button>
      <button onClick={() => addItem(product, 1.5)}>Add fractional quantity</button>
      <button onClick={() => setItemQuantity(7, 5)}>Set more than stock</button>
      <button onClick={() => setItemQuantity(7, 1.5)}>Set fractional quantity</button>
      <button onClick={() => setItemQuantity(7, -1)}>Set negative quantity</button>
      <button onClick={() => setItemQuantity(7, '')}>Set empty quantity</button>
      <output aria-label="Cart quantity">{items[0]?.qty || 0}</output>
    </>
  );
}

describe('CartProvider stock limits', () => {
  beforeEach(() => {
    localStorage.removeItem('synpe_cart');
  });

  test('caps added and edited quantities at available inventory and notifies the customer', () => {
    render(
      <ToastProvider>
        <CartProvider>
          <CartProbe />
        </CartProvider>
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add more than stock' }));
    expect(screen.getByLabelText('Cart quantity')).toHaveTextContent('2');
    expect(screen.getByText('Chỉ còn 2 sản phẩm "Perfume" có thể thêm vào giỏ.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Set more than stock' }));
    expect(screen.getByLabelText('Cart quantity')).toHaveTextContent('2');
    expect(screen.getByText('"Perfume" chỉ còn 2 sản phẩm trong kho. Giỏ hàng đã được giới hạn.')).toBeInTheDocument();
  });

  test('does not add a product while a guest is unauthenticated', () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <CartProbe />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add more than stock' }));
    expect(screen.getByLabelText('Cart quantity')).toHaveTextContent('0');
    expect(screen.getByText('Vui lòng đăng nhập trước khi thêm sản phẩm vào giỏ hàng.')).toBeInTheDocument();
  });

  test('rejects fractional and empty quantities instead of rounding or removing the item', () => {
    render(
      <ToastProvider>
        <CartProvider>
          <CartProbe />
        </CartProvider>
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add fractional quantity' }));
    expect(screen.getByLabelText('Cart quantity')).toHaveTextContent('0');
    expect(screen.getByText('Vui lòng nhập số lượng là số nguyên dương.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add more than stock' }));
    fireEvent.click(screen.getByRole('button', { name: 'Set fractional quantity' }));
    fireEvent.click(screen.getByRole('button', { name: 'Set negative quantity' }));
    fireEvent.click(screen.getByRole('button', { name: 'Set empty quantity' }));
    expect(screen.getByLabelText('Cart quantity')).toHaveTextContent('2');
    expect(screen.getAllByText('Vui lòng nhập số lượng là số nguyên.').length).toBeGreaterThan(0);
  });
});
