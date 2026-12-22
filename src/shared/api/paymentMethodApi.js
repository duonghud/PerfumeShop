import { apiRequest } from './api';

export const getPaymentMethods = () => apiRequest('/payment_methods');

export const getPaymentMethod = (id) => apiRequest(`/payment_methods/${encodeURIComponent(id)}`);

export const createPaymentMethod = (paymentData) => apiRequest('/payment_methods/create', {
  method: 'POST',
  body: JSON.stringify(paymentData),
});

export const updatePaymentMethod = (id, paymentData) => apiRequest(`/payment_methods/update/${encodeURIComponent(id)}`, {
  method: 'PUT',
  body: JSON.stringify(paymentData),
});

export const deletePaymentMethod = (id) => apiRequest(`/payment_methods/${encodeURIComponent(id)}`, {
  method: 'DELETE',
});
