import { sortOrdersByStatus } from './orderSorting';

test('sorts orders by progress, puts cancelled orders last, and keeps newer orders first per status', () => {
  const orders = [
    { orderId: 7, status: 'CANCELLED' },
    { orderId: 6, status: 'COMPLETED' },
    { orderId: 5, status: 'DELIVERED' },
    { orderId: 4, status: 'SHIPPING' },
    { orderId: 3, status: 'PROCESSING' },
    { orderId: 2, status: 'CONFIRMED' },
    { orderId: 1, status: 'PENDING' },
    { orderId: 8, status: 'CANCELLED' },
  ];

  expect(sortOrdersByStatus(orders).map(order => order.orderId)).toEqual([1, 2, 3, 4, 5, 6, 8, 7]);
});

test('sorts the same order status by newest creation date first without mutating input', () => {
  const orders = [
    { orderId: 1, status: 'PENDING', createdAt: '2026-01-01T10:00:00' },
    { orderId: 2, status: 'PENDING', createdAt: '2026-02-01T10:00:00' },
  ];

  expect(sortOrdersByStatus(orders).map(order => order.orderId)).toEqual([2, 1]);
  expect(orders.map(order => order.orderId)).toEqual([1, 2]);
});
