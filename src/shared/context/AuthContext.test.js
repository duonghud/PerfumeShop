import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { createOrderApi } from '../api/api';

const originalFetch = global.fetch;

function AuthActions() {
  const { user, customerLogin } = useAuth();

  return (
    <>
      <button onClick={() => customerLogin('buyer@example.com', 'secret123')}>Log in</button>
      <span>{user?.accountType || 'signed out'}</span>
      <button onClick={() => createOrderApi({ items: [] }).catch(() => {})}>Create order</button>
    </>
  );
}

afterEach(() => {
  global.fetch = originalFetch;
  localStorage.clear();
  sessionStorage.clear();
});

test('uses the customer login token for order requests in the active session', async () => {
  global.fetch = jest.fn().mockImplementation((url) => {
    const body = url.endsWith('/auth/customer/login')
      ? JSON.stringify({
        token: 'customer-session-token',
        customer: {
          customerId: 7,
          fullName: 'Buyer',
          phone: '0901234567',
          email: 'buyer@example.com',
          role: 'CUSTOMER',
        },
      })
      : JSON.stringify({ orderId: 12, items: [] });

    return Promise.resolve({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => body,
    });
  });

  render(
    <AuthProvider>
      <AuthActions />
    </AuthProvider>
  );

  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  await waitFor(() => expect(screen.getByText('customer')).toBeInTheDocument());
  expect(JSON.parse(localStorage.getItem('synpe_customer_user'))).toMatchObject({
    accountType: 'customer',
    customerId: 7,
    email: 'buyer@example.com',
  });
  expect(sessionStorage.getItem('synpe_session_type')).toBe('customer');

  fireEvent.click(screen.getByRole('button', { name: 'Create order' }));
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
  const [url, options] = global.fetch.mock.calls[1];
  expect(url).toBe('http://localhost:8080/orders/create');
  expect(options.headers.get('Authorization')).toBe('Bearer customer-session-token');
  expect(localStorage.getItem('synpe_customer_token')).toBe('customer-session-token');
});

test('clears the in-memory customer session when an authenticated request gets 401', async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => JSON.stringify({
        token: 'customer-session-token',
        customer: { customerId: 7, email: 'buyer@example.com' },
      }),
    })
    .mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: { get: () => 'text/plain' },
      text: async () => 'Unauthorized',
    });

  render(
    <AuthProvider>
      <AuthActions />
    </AuthProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  await waitFor(() => expect(screen.getByText('customer')).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Create order' }));
  await waitFor(() => expect(screen.getByText('signed out')).toBeInTheDocument());
  expect(localStorage.getItem('synpe_customer_token')).toBeNull();
  expect(localStorage.getItem('synpe_customer_user')).toBeNull();
  expect(sessionStorage.getItem('synpe_session_type')).toBeNull();
});
