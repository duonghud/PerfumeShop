import { useEffect, useState } from 'react';
import { getProducts } from '../api/products/getProducts';
import { useToast } from '../components/ToastProvider';

export default function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const toast = useToast();

  useEffect(() => {
    let active = true;
    getProducts()
      .then((data) => {
        if (!active) return;
        setProducts(data);
        setApiError('');
      })
      .catch((error) => {
        if (!active) return;
        setApiError(error.message || 'Không thể tải danh sách sản phẩm.');
        toast.error(error.message || 'Không thể tải danh sách sản phẩm.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [toast]);

  const status = loading ? 'loading' : apiError ? 'error' : products.length ? 'success' : 'empty';

  return { products, loading, apiError, status };
}
