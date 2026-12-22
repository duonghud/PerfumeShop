import {
  apiRequest,
  cancelMyOrderApi,
  createOrderApi,
  customerRegisterApi,
  getAdminOrdersApi,
  getMyOrdersApi,
  createIdempotencyKey,
  hideOrderFromAdminApi,
  restoreOrderForAdminApi,
  updateOrderStatusApi,
} from './api';
import { createAdmin, updateAdmin } from './adminApi';
import { deleteCustomer, updateCustomerStatus } from './customerApi';
import { searchCustomers } from './customerApi';
import { updateAdminStatus } from './adminApi';

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  localStorage.clear();
  sessionStorage.clear();
});

test('attaches the current bearer token without overriding a multipart boundary', async () => {
  localStorage.setItem('synpe_token', 'Bearer current-token');
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => '{"saved":true}',
  });

  await apiRequest('/products', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer stale-token',
      'Content-Type': 'multipart/form-data',
    },
    body: new FormData(),
  });

  const [, options] = global.fetch.mock.calls[0];
  expect(options.headers.get('Authorization')).toBe('Bearer current-token');
  expect(options.headers.has('Content-Type')).toBe(false);
});

test('preserves the HTTP status when the backend rejects a request', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    status: 403,
    headers: { get: () => 'text/plain' },
    text: async () => 'Forbidden',
  });

  await expect(apiRequest('/admins')).rejects.toMatchObject({
    message: 'HTTP 403: Forbidden',
    status: 403,
  });
});

test('accepts a successful plain-text or malformed JSON response', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 201,
    headers: { get: () => 'application/json' },
    text: async () => 'Admin đã được tạo',
  });

  await expect(apiRequest('/admins/create', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Admin test' }),
  })).resolves.toBe('Admin đã được tạo');
});

test('parses JSON even when the backend labels the response as plain text', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => 'text/plain' },
    text: async () => '{"token":"fresh-token"}',
  });

  await expect(apiRequest('/auth/login', { skipAuth: true })).resolves.toEqual({
    token: 'fresh-token',
  });
});

test('allows public authentication requests to omit a stale bearer token', async () => {
  localStorage.setItem('token', 'expired-token');
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => '{"token":"fresh-token"}',
  });

  await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@example.com', password: 'secret' }),
    skipAuth: true,
  });

  const [, options] = global.fetch.mock.calls[0];
  expect(options.headers.has('Authorization')).toBe(false);
});

test('registers customers through the public customer endpoint without a stale bearer token', async () => {
  localStorage.setItem('synpe_token', 'expired-token');
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => '{"message":"Đăng ký thành công"}',
  });

  await customerRegisterApi('Test User', '0912345678', 'customer@example.com', 'secret123');

  const [url, options] = global.fetch.mock.calls[0];
  expect(url).toBe('http://localhost:8080/auth/customer/register');
  expect(options.headers.has('Authorization')).toBe(false);
  expect(JSON.parse(options.body)).toEqual({
    name: 'Test User',
    fullName: 'Test User',
    phone: '0912345678',
    email: 'customer@example.com',
    password: 'secret123',
  });
});

test('uses the backend order routes with the expected methods and request bodies', async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 201,
      headers: { get: () => 'application/json' },
      text: async () => '{"orderId":12}',
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => '[]',
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => '{"orderId":12,"status":"CONFIRMED"}',
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => '{"orderId":12,"status":"CANCELLED","cancelledBy":"CUSTOMER"}',
    });

  await createOrderApi({
    recipientName: 'Buyer',
    phone: '0901234567',
    address: '1 Main street',
    city: 'Hanoi',
    paymentMethod: 'cod',
    items: [{ productId: 7, quantity: 2 }],
  });
  await getMyOrdersApi();
  await updateOrderStatusApi(12, 'CONFIRMED');
  await cancelMyOrderApi(12);

  expect(global.fetch.mock.calls.map(([url, options]) => [url, options.method || 'GET'])).toEqual([
    ['http://localhost:8080/orders/create', 'POST'],
    ['http://localhost:8080/orders/my', 'GET'],
    ['http://localhost:8080/orders/12/status', 'PUT'],
    ['http://localhost:8080/orders/my/12/cancel', 'PUT'],
  ]);
  const createOrderRequest = JSON.parse(global.fetch.mock.calls[0][1].body);
  expect(createOrderRequest).toMatchObject({
    recipientName: 'Buyer',
    phone: '0901234567',
    address: '1 Main street',
    city: 'Hanoi',
    paymentMethod: 'cod',
    items: [{ productId: 7, quantity: 2 }],
    idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
  expect(createOrderRequest.shippingMethod).toBeUndefined();
});

test('creates UUID idempotency keys', () => {
  expect(createIdempotencyKey()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test('uses the Admin hide and restore routes for soft-deleting orders', async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => '[]',
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 204,
      headers: { get: () => 'application/json' },
      text: async () => '',
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      text: async () => '{"orderId":12,"adminHidden":false}',
    });

  await getAdminOrdersApi(true);
  await hideOrderFromAdminApi(12);
  await restoreOrderForAdminApi(12);

  expect(global.fetch.mock.calls.map(([url, options]) => [url, options.method || 'GET'])).toEqual([
    ['http://localhost:8080/orders?includeHidden=true', 'GET'],
    ['http://localhost:8080/orders/12', 'DELETE'],
    ['http://localhost:8080/orders/12/restore', 'PUT'],
  ]);
});

test('invalidates only the current account session on unauthorized responses', async () => {
  sessionStorage.setItem('synpe_session_type', 'customer');
  localStorage.setItem('synpe_user', JSON.stringify({ accountType: 'customer' }));
  localStorage.setItem('synpe_customer_user', JSON.stringify({ accountType: 'customer' }));
  localStorage.setItem('synpe_customer_token', 'customer-token');
  localStorage.setItem('synpe_admin_token', 'admin-token');
  localStorage.setItem('synpe_token', 'customer-token');
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    status: 401,
    headers: { get: () => 'text/plain' },
    text: async () => 'Unauthorized',
  });
  const onInvalid = jest.fn();
  window.addEventListener('perfume:session-invalid', onInvalid);

  await expect(apiRequest('/orders/my')).rejects.toMatchObject({
    message: 'Tài khoản không còn tồn tại hoặc đã bị vô hiệu hóa. Vui lòng đăng nhập lại.',
    status: 401,
  });

  window.removeEventListener('perfume:session-invalid', onInvalid);
  expect(localStorage.getItem('synpe_customer_token')).toBeNull();
  expect(localStorage.getItem('synpe_customer_user')).toBeNull();
  expect(localStorage.getItem('synpe_admin_token')).toBe('admin-token');
  expect(localStorage.getItem('synpe_user')).toBeNull();
  expect(sessionStorage.getItem('synpe_session_type')).toBeNull();
  expect(onInvalid).toHaveBeenCalledWith(expect.objectContaining({
    detail: { accountType: 'customer' },
  }));
});

test('uses the backend admin and customer-management routes', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => '{}',
  });

  await createAdmin({ fullName: 'Admin' });
  await updateAdmin(4, { fullName: 'Admin' });
  await updateAdminStatus(4, false);
  await deleteCustomer(7);
  await updateCustomerStatus(7, false);
  await searchCustomers('Nguyen 09');

  expect(global.fetch.mock.calls.map(([url, options]) => [url, options.method])).toEqual([
    ['http://localhost:8080/admins/create', 'POST'],
    ['http://localhost:8080/admins/update/4', 'PUT'],
    ['http://localhost:8080/admins/4/status', 'PUT'],
    ['http://localhost:8080/customers/7', 'DELETE'],
    ['http://localhost:8080/customers/7/status', 'PUT'],
    ['http://localhost:8080/customers/search?query=Nguyen%2009', undefined],
  ]);
});
