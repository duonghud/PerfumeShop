import { apiRequest } from '../api';
import { createProductFormData } from './productFormData';

export const updateProductStatus = (id, active) => apiRequest(`/perfumes/${encodeURIComponent(id)}/status`, {
  method: 'PUT',
  body: JSON.stringify({ active }),
});

export function updateProduct(id, product, files, deleteImageIds = [], removeLegacyImage = false, imageOrder = null) {
  const query = new URLSearchParams();
  deleteImageIds.forEach(imageId => query.append('deleteImageIds', imageId));
  imageOrder?.forEach(item => query.append('imageOrder', item));
  if (removeLegacyImage) query.set('removeLegacyImage', 'true');
  const queryString = query.toString();

  return apiRequest(`/perfumes/${encodeURIComponent(id)}${queryString ? `?${queryString}` : ''}`, {
    method: 'PUT',
    body: createProductFormData(product, files),
  });
}
