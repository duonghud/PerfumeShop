import { apiRequest } from '../api';
import { createProductFormData } from './productFormData';

export function createProduct(product, file) {
  return apiRequest('/perfumes/create', {
    method: 'POST',
    body: createProductFormData(product, file),
  });
}
