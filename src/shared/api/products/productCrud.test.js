import { createProduct } from './createProduct';
import { deleteProduct } from './deleteProduct';
import { getProduct } from './getProduct';
import { updateProduct, updateProductStatus } from './updateProduct';

const originalFetch = global.fetch;

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => '{"saved":true}',
  });
});

afterEach(() => {
  global.fetch = originalFetch;
  localStorage.clear();
});

test('uses the perfume controller mappings and multipart request parts', async () => {
  const product = { name: 'Test perfume', price: 100, perfumeType: { perfumeTypeId: 3 } };
  const image = new File(['image'], 'perfume.png', { type: 'image/png' });
  await createProduct(product, image);
  await updateProduct(24, product, image);
  await deleteProduct(24);

  expect(global.fetch.mock.calls.map(([url, options]) => [url, options.method])).toEqual([
    ['http://localhost:8080/perfumes/create', 'POST'],
    ['http://localhost:8080/perfumes/24', 'PUT'],
    ['http://localhost:8080/perfumes/24', 'DELETE'],
  ]);
  const createRequest = global.fetch.mock.calls[0][1];
  const updateRequest = global.fetch.mock.calls[1][1];
  expect(createRequest.body).toBeInstanceOf(FormData);
  expect(createRequest.headers.has('Content-Type')).toBe(false);
  expect(createRequest.body.get('image')).toBe(image);
  expect(updateRequest.body.get('image')).toBe(image);
  expect(createRequest.body.get('product')).toBeInstanceOf(Blob);
});

test('sends multipart product data when no image is selected', async () => {
  await createProduct({ name: 'Test perfume' });
  const request = global.fetch.mock.calls[0][1];
  expect(request.body).toBeInstanceOf(FormData);
  expect(request.body.get('product')).toBeInstanceOf(Blob);
  expect(request.body.get('image')).toBeNull();
});

test('sends each gallery image under the repeated images multipart part', async () => {
  const first = new File(['first'], 'first.png', { type: 'image/png' });
  const second = new File(['second'], 'second.webp', { type: 'image/webp' });
  await createProduct({ name: 'Gallery perfume' }, [first, second]);

  const request = global.fetch.mock.calls[0][1];
  expect(request.body.getAll('images')).toEqual([first, second]);
  expect(request.body.get('image')).toBeNull();
});

test('sends explicit image deletions as query parameters on update', async () => {
  const file = new File(['new'], 'new.png', { type: 'image/png' });
  await updateProduct(24, { name: 'Updated perfume' }, [file], [3, 5], true, ['image:7', 'new:0']);

  expect(global.fetch.mock.calls[0][0]).toBe(
    'http://localhost:8080/perfumes/24?deleteImageIds=3&deleteImageIds=5&imageOrder=image%3A7&imageOrder=new%3A0&removeLegacyImage=true',
  );
  expect(global.fetch.mock.calls[0][1].body.getAll('images')).toEqual([file]);
});

test('hides a product by changing its active status instead of deleting it', async () => {
  await updateProductStatus(24, false);

  expect(global.fetch.mock.calls[0][0]).toBe('http://localhost:8080/perfumes/24/status');
  expect(global.fetch.mock.calls[0][1].method).toBe('PUT');
  expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({ active: false });
});

test('gets a product by ID and normalizes its API response', async () => {
  global.fetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    text: async () => '{"perfumeId":24,"name":"Test perfume","price":150}',
  });

  const product = await getProduct(24);

  expect(global.fetch.mock.calls[0][0]).toBe('http://localhost:8080/perfumes/24');
  expect(product).toMatchObject({ id: 24, name: 'Test perfume', price: 150 });
});
