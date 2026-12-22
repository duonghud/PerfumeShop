import { getProductImageUrl, getProductImages, normalizeProduct } from './normalizeProduct';

jest.mock('../api', () => ({ API_BASE_URL: 'https://api.example.test/api' }));

describe('product image normalization', () => {
  test('resolves an image path from the API host', () => {
    expect(getProductImageUrl({
      images: [{ imagePath: '/uploads/perfume.jpg' }],
    })).toBe('https://api.example.test/uploads/perfume.jpg');
  });

  test('uses supported direct image fields and leaves missing images empty', () => {
    expect(normalizeProduct({ image_url: 'uploads/direct.jpg' }).img)
      .toBe('https://api.example.test/uploads/direct.jpg');
    expect(normalizeProduct({ images: [] }).img).toBe('');
  });

  test('normalizes saved gallery images and includes a separate legacy image once', () => {
    const images = getProductImages({
    images: [
      { imageId: 4, imageUrl: '/images/4/content' },
      { imageId: 5, imageUrl: '/images/5/content' },
    ],
    imageUrl: '/images/4/content',
    });

    expect(images).toEqual([
      {
        imageId: 4,
        imageUrl: 'https://api.example.test/images/4/content',
        contentSha256: '',
        displayOrder: 0,
        legacy: false,
      },
      {
        imageId: 5,
        imageUrl: 'https://api.example.test/images/5/content',
        contentSha256: '',
        displayOrder: 1,
        legacy: false,
      },
    ]);
  });

  test('sorts by persisted order and removes gallery and legacy copies by SHA-256', () => {
    const duplicateHash = 'abc123';
    const images = getProductImages({
      images: [
        { imageId: 9, imageUrl: '/images/9/content', displayOrder: 1, contentSha256: 'def456' },
        { imageId: 8, imageUrl: '/images/8/content', displayOrder: 0, contentSha256: duplicateHash },
        { imageId: 10, imageUrl: '/images/10/content', displayOrder: 2, contentSha256: duplicateHash },
      ],
      imageUrl: '/perfumes/2/image',
      legacyImageSha256: duplicateHash,
    });

    expect(images.map(image => image.imageId)).toEqual([8, 9]);
  });

  test('maps the admin product response and detail fields for the customer storefront', () => {
    const product = normalizeProduct({
      perfumeId: 31,
      name: 'Perfume One',
      price: 1250000,
      quantity: 8,
      perfumeType: { name: 'Eau de Parfum' },
      perfumeDetail: {
        brand: 'Maison',
        gender: 'Nữ',
        volume: 50,
        concentration: 'EDP',
        description: 'Mô tả do admin nhập.',
        fragrance: { name: 'Hoa cỏ' },
      },
      images: [
        { imageId: 11, imageUrl: '/images/11/content' },
        { imageId: 12, imageUrl: '/images/12/content' },
      ],
    });

    expect(product).toMatchObject({
      id: 31,
      name: 'Perfume One',
      price: 1250000,
      discount: 1250000,
      quantity: 8,
      brand: 'Maison',
      gender: 'Nữ',
      category: 'Nữ',
      typeName: 'Eau de Parfum',
      ml: 50,
      concentration: 'EDP',
      description: 'Mô tả do admin nhập.',
      fragrance: 'Hoa cỏ',
      img: 'https://api.example.test/images/11/content',
    });
    expect(product.images).toHaveLength(2);
  });

  test('treats fractional and out-of-range stock values as unavailable', () => {
    expect(normalizeProduct({ perfumeId: 1, quantity: 1.5 }).quantity).toBe(0);
    expect(normalizeProduct({ perfumeId: 2, quantity: 2147483648 }).quantity).toBe(0);
    expect(normalizeProduct({ perfumeId: 3, quantity: 2147483647 }).quantity).toBe(2147483647);
  });

  test('does not invent product details missing from the backend response', () => {
    const product = normalizeProduct({ perfumeId: 32, name: 'Perfume Two', price: 100000 });

    expect(product.brand).toBe('');
    expect(product.gender).toBe('');
    expect(product.ml).toBeNull();
    expect(product.description).toBe('');
  });
});
