import {
  createPaymentMethod,
  deletePaymentMethod,
  getPaymentMethod,
  getPaymentMethods,
  updatePaymentMethod,
} from './paymentMethodApi';

const originalFetch = global.fetch;

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => 'text/plain' },
    text: async () => 'OK',
  });
});

afterEach(() => {
  global.fetch = originalFetch;
  localStorage.clear();
});

test('uses the payment-method controller mappings for CRUD', async () => {
  await getPaymentMethods();
  await getPaymentMethod(12);
  await createPaymentMethod({ name: 'COD' });
  await updatePaymentMethod(12, { name: 'Bank transfer' });
  await deletePaymentMethod(12);

  expect(global.fetch.mock.calls.map(([url, options]) => [url, options.method || 'GET'])).toEqual([
    ['http://localhost:8080/payment_methods', 'GET'],
    ['http://localhost:8080/payment_methods/12', 'GET'],
    ['http://localhost:8080/payment_methods/create', 'POST'],
    ['http://localhost:8080/payment_methods/update/12', 'PUT'],
    ['http://localhost:8080/payment_methods/12', 'DELETE'],
  ]);
  expect(JSON.parse(global.fetch.mock.calls[2][1].body)).toEqual({ name: 'COD' });
  expect(JSON.parse(global.fetch.mock.calls[3][1].body)).toEqual({ name: 'Bank transfer' });
});
