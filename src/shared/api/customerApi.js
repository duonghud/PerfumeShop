import { apiRequest } from './api';

export const getCustomers = () => apiRequest('/customers');

export const searchCustomers = (query) => apiRequest(`/customers/search?query=${encodeURIComponent(query)}`);

export const getCustomerById = (customerId) =>
  apiRequest(`/customers/${encodeURIComponent(customerId)}`);

export const getMyCustomerProfile = () => apiRequest('/customers/me');

export const updateMyCustomerProfile = (profile) =>
  apiRequest('/customers/me', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });

export const createCustomer = (customer) => apiRequest('/customers/create', {
  method: 'POST',
  body: JSON.stringify(customer),
});

export const updateCustomer = (customerId, customer) =>
  apiRequest(`/customers/update/${encodeURIComponent(customerId)}`, {
    method: 'PUT',
    body: JSON.stringify(customer),
  });

export const deleteCustomer = (customerId) =>
  apiRequest(`/customers/${encodeURIComponent(customerId)}`, {
    method: 'DELETE',
  });

export const updateCustomerStatus = (customerId, active) =>
  apiRequest(`/customers/${encodeURIComponent(customerId)}/status`, {
    method: 'PUT',
    body: JSON.stringify({ active }),
  });
