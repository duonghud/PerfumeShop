import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { useToast } from '../components/ToastProvider';
import { useAuth } from './AuthContext';

const CartContext = createContext();
const CART_STORAGE_KEY = 'synpe_cart';
const MAX_QUANTITY = 2147483647;

const getAvailableQuantity = (item) => {
  if (item?.quantity === undefined || item?.quantity === null || item?.quantity === '') {
    return 0;
  }
  const quantity = Number(item.quantity);
  return Number.isSafeInteger(quantity) && quantity >= 0 && quantity <= MAX_QUANTITY ? quantity : 0;
};

const loadCartState = () => {
  try {
    const savedItems = localStorage.getItem(CART_STORAGE_KEY);
    if (!savedItems) return { items: [] };

    const items = JSON.parse(savedItems);
    if (!Array.isArray(items)) {
      throw new Error('Dữ liệu giỏ hàng phải là một mảng.');
    }

    return { items };
  } catch (error) {
    console.error('Không thể khôi phục giỏ hàng từ localStorage:', error);
    return { items: [] };
  }
};

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const available = getAvailableQuantity(action.payload);
      if (available <= 0 || !Number.isSafeInteger(action.quantity) || action.quantity <= 0) return state;
      const existing = state.items.find(i => i.id === action.payload.id);
      const currentQuantity = Number.isSafeInteger(existing?.qty) && existing.qty >= 0 ? existing.qty : 0;
      const nextQuantity = Math.min(available, currentQuantity + action.quantity);
      if (existing) {
        if (nextQuantity === existing.qty) return state;
        return {
          ...state,
          items: state.items.map(i =>
            i.id === action.payload.id ? { ...i, ...action.payload, qty: nextQuantity } : i
          ),
        };
      }
      return { ...state, items: [...state.items, { ...action.payload, qty: nextQuantity }] };
    }
    case 'REMOVE_ITEM':
      return { ...state, items: state.items.filter(i => i.id !== action.payload) };
    case 'UPDATE_QTY': {
      if (!Number.isSafeInteger(action.payload.qty) || action.payload.qty < 0) return state;
      if (action.payload.qty < 1) {
        return { ...state, items: state.items.filter(i => i.id !== action.payload.id) };
      }
      const item = state.items.find(i => i.id === action.payload.id);
      if (!item) return state;
      const available = getAvailableQuantity(item);
      if (available <= 0) {
        return { ...state, items: state.items.filter(i => i.id !== action.payload.id) };
      }
      const quantity = Math.min(action.payload.qty, available);
      return {
        ...state,
        items: state.items.map(i =>
          i.id === action.payload.id ? { ...i, qty: quantity } : i
        ),
      };
    }
    case 'CLEAR_CART':
      return { ...state, items: [] };
    default:
      return state;
  }
};

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadCartState);
  const toast = useToast();
  const auth = useAuth();

  const addItem = useCallback((product, requestedQuantity = 1) => {
    if (auth?.user && auth.user.accountType !== 'customer') {
      toast.warning('Vui lòng đăng xuất tài khoản quản trị và đăng nhập bằng tài khoản khách hàng.');
      return false;
    }
    if (auth?.user === null) {
      auth.openLogin('/cart');
      toast.warning('Vui lòng đăng nhập trước khi thêm sản phẩm vào giỏ hàng.');
      return false;
    }
    const available = getAvailableQuantity(product);
    const existing = state.items.find(item => item.id === product.id);
    const inCart = existing?.qty || 0;
    const remaining = available - inCart;
    const requested = Number(requestedQuantity);
    if (!Number.isSafeInteger(requested) || requested < 1 || requested > MAX_QUANTITY) {
      toast.warning('Vui lòng nhập số lượng là số nguyên dương.');
      return false;
    }

    if (remaining <= 0) {
      toast.warning(available <= 0
        ? `${product.name || 'Sản phẩm'} hiện đã hết hàng.`
        : `Giỏ hàng đã có đủ số lượng tồn kho của ${product.name || 'sản phẩm'}.`);
      return false;
    }

    const quantity = Math.min(requested, remaining);
    dispatch({ type: 'ADD_ITEM', payload: product, quantity });
    if (quantity < requested) {
      toast.warning(`Chỉ còn ${remaining} sản phẩm "${product.name || 'sản phẩm'}" có thể thêm vào giỏ.`);
    }
    return true;
  }, [state.items, toast, auth]);

  const setItemQuantity = useCallback((productId, requestedQuantity) => {
    const item = state.items.find(current => current.id === productId);
    if (!item) return;

    if (requestedQuantity === '' || requestedQuantity === null || requestedQuantity === undefined) {
      toast.warning('Vui lòng nhập số lượng là số nguyên.');
      return;
    }
    const requested = Number(requestedQuantity);
    if (!Number.isSafeInteger(requested) || requested < 0 || requested > MAX_QUANTITY) {
      toast.warning('Vui lòng nhập số lượng là số nguyên.');
      return;
    }
    if (requested === 0) {
      dispatch({ type: 'UPDATE_QTY', payload: { id: productId, qty: requested } });
      return;
    }

    const available = getAvailableQuantity(item);
    if (available <= 0) {
      toast.warning(`${item.name || 'Sản phẩm'} hiện đã hết hàng và đã được xóa khỏi giỏ.`);
      dispatch({ type: 'REMOVE_ITEM', payload: productId });
      return;
    }

    if (requested > available) {
      toast.warning(`"${item.name || 'Sản phẩm'}" chỉ còn ${available} sản phẩm trong kho. Giỏ hàng đã được giới hạn.`);
    }
    dispatch({
      type: 'UPDATE_QTY',
      payload: { id: productId, qty: Math.min(requested, available) },
    });
  }, [state.items, toast]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.items));
    } catch (error) {
      console.error('Không thể lưu giỏ hàng vào localStorage:', error);
    }
  }, [state.items]);

  const totalItems = state.items.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = state.items.reduce((sum, i) => sum + i.discount * i.qty, 0);

  return (
    <CartContext.Provider value={{ ...state, totalItems, totalPrice, dispatch, addItem, setItemQuantity }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
