const STATUS_PRIORITY = {
  PENDING: 0,
  CONFIRMED: 1,
  PROCESSING: 2,
  SHIPPING: 3,
  SHIPPED: 3,
  DELIVERED: 4,
  COMPLETED: 5,
};

export function sortOrdersByStatus(orders) {
  return [...orders].sort((left, right) => {
    const leftStatus = String(left.status || 'PENDING').toUpperCase();
    const rightStatus = String(right.status || 'PENDING').toUpperCase();
    const leftPriority = leftStatus === 'CANCELLED' ? Number.MAX_SAFE_INTEGER : STATUS_PRIORITY[leftStatus] ?? 6;
    const rightPriority = rightStatus === 'CANCELLED' ? Number.MAX_SAFE_INTEGER : STATUS_PRIORITY[rightStatus] ?? 6;

    if (leftPriority !== rightPriority) return leftPriority - rightPriority;

    const leftDate = Date.parse(left.createdAt || '') || 0;
    const rightDate = Date.parse(right.createdAt || '') || 0;
    if (leftDate !== rightDate) return rightDate - leftDate;
    return Number(right.orderId || 0) - Number(left.orderId || 0);
  });
}
