export function createProductFormData(product, files) {
  const formData = new FormData();
  formData.append('product', new Blob([JSON.stringify(product)], { type: 'application/json' }));
  const isGallery = Array.isArray(files);
  const selectedFiles = isGallery ? files : files ? [files] : [];
  selectedFiles.forEach(file => formData.append(isGallery ? 'images' : 'image', file));
  return formData;
}
