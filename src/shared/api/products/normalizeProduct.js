import { API_BASE_URL } from '../api';

function getImageCandidate(value) {
  if (Array.isArray(value)) return getImageCandidate(value[0]);
  if (typeof value === 'string') return value.trim();
  if (!value || typeof value !== 'object') return '';

  const imageFields = [
    value.imageUrl,
    value.image_url,
    value.imagePath,
    value.image_path,
    value.filePath,
    value.path,
    value.url,
  ];
  return imageFields.map(getImageCandidate).find(Boolean) || '';
}

export function getProductImageUrl(raw = {}) {
  const detail = raw.perfumeDetail || raw.detail || {};
  const candidates = [
    raw.images,
    raw.imageList,
    raw.imageUrl,
    raw.image_url,
    raw.imagePath,
    raw.image_path,
    raw.img,
    raw.image,
    detail.images,
    detail.imageList,
    detail.imageUrl,
    detail.image_url,
    detail.imagePath,
    detail.image,
  ];

  const value = candidates.map(getImageCandidate).find(Boolean);
  if (!value || /^(data:|blob:)/i.test(value)) return value || '';

  try {
    const apiOrigin = new URL(API_BASE_URL).origin;
    return new URL(value.replace(/\\/g, '/'), `${apiOrigin}/`).toString();
  } catch {
    return value;
  }
}

export function getProductImages(raw = {}, { deduplicate = true } = {}) {
  const savedImages = Array.isArray(raw.images)
    ? raw.images.map((image, index) => ({
      imageId: image.imageId ?? image.id ?? null,
      imageUrl: getProductImageUrl({ img: getImageCandidate(image) }),
      contentSha256: image.contentSha256 || image.sha256 || '',
      displayOrder: Number.isFinite(Number(image.displayOrder)) ? Number(image.displayOrder) : index,
      legacy: false,
    })).filter(image => image.imageUrl)
      .sort((left, right) => left.displayOrder - right.displayOrder
        || Number(left.imageId ?? Number.MAX_SAFE_INTEGER) - Number(right.imageId ?? Number.MAX_SAFE_INTEGER))
    : [];
  if (!deduplicate) {
    const legacyImageUrl = getProductImageUrl({ ...raw, images: [] });
    if (legacyImageUrl && !savedImages.some(image => image.imageUrl === legacyImageUrl)) {
      savedImages.push({
        imageId: null,
        imageUrl: legacyImageUrl,
        contentSha256: raw.legacyImageSha256 || '',
        displayOrder: savedImages.length,
        legacy: true,
      });
    }
    return savedImages;
  }

  const uniqueImages = [];
  const seenImageHashes = new Set();
  const seenImageUrls = new Set();
  savedImages.forEach(image => {
    if (image.contentSha256 && seenImageHashes.has(image.contentSha256)) return;
    if (seenImageUrls.has(image.imageUrl)) return;
    if (image.contentSha256) seenImageHashes.add(image.contentSha256);
    seenImageUrls.add(image.imageUrl);
    uniqueImages.push(image);
  });
  const legacyImageUrl = getProductImageUrl({ ...raw, images: [] });
  const legacyImageSha256 = raw.legacyImageSha256 || '';
  if (legacyImageUrl && !uniqueImages.some(image => image.imageUrl === legacyImageUrl)
    && (!legacyImageSha256 || !seenImageHashes.has(legacyImageSha256))) {
    uniqueImages.push({
      imageId: null,
      imageUrl: legacyImageUrl,
      contentSha256: legacyImageSha256,
      displayOrder: uniqueImages.length,
      legacy: true,
    });
  }
  return uniqueImages;
}

export function normalizeProduct(raw = {}) {
  const detail = raw.perfumeDetail || raw.detail || {};
  const price = Number(raw.price ?? detail.price ?? 0);
  const type = raw.perfumeType || raw.type || {};
  const images = getProductImages(raw);
  const quantity = Number(raw.quantity ?? raw.stock ?? 0);
  const validQuantity = Number.isSafeInteger(quantity) && quantity >= 0 && quantity <= 2147483647;
  const gender = detail.gender || raw.gender || '';

  return {
    ...raw,
    id: Number(raw.id ?? raw.perfumeId ?? raw.perfume_id ?? raw.productId),
    name: raw.name || raw.perfumeName || raw.productName || raw.title || detail.name || '',
    brand: detail.brand || raw.brand?.name || raw.brandName || raw.brand || raw.manufacturer || '',
    category: gender,
    gender,
    typeName: type.name || type.typeName || raw.category || raw.categoryName || '',
    price,
    discount: price,
    quantity: validQuantity ? quantity : 0,
    ml: raw.ml ?? raw.volume ?? detail.volume ?? null,
    concentration: detail.concentration || raw.concentration || '',
    description: detail.description || raw.description || '',
    fragrance: detail.fragrance?.name || raw.fragrance?.name || '',
    images,
    img: images[0]?.imageUrl || '',
  };
}

export function unwrapProducts(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.perfumes)) return data.perfumes;
  throw new Error('API trả về dữ liệu sản phẩm không đúng định dạng.');
}
