import { apiRequest } from './api';

export const getAdmins = () => apiRequest('/admins');

export const createAdmin = (adminData) => apiRequest('/admins/create', {
  method: 'POST',
  body: JSON.stringify(adminData),
});

export const updateAdmin = (id, adminData) => apiRequest(`/admins/update/${encodeURIComponent(id)}`, {
  method: 'PUT',
  body: JSON.stringify(adminData),
});

export const deleteAdmin = (id) => apiRequest(`/admins/${encodeURIComponent(id)}`, {
  method: 'DELETE',
});

export const updateAdminStatus = (id, active) => apiRequest(`/admins/${encodeURIComponent(id)}/status`, {
  method: 'PUT',
  body: JSON.stringify({ active }),
});
