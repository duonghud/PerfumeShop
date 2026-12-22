// Tất cả cấu hình và hàm gọi API tập trung tại đây.
export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:8080').replace(/\/$/, '');
export const SESSION_INVALID_EVENT = 'perfume:session-invalid';

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('synpe_user') || 'null');
  } catch {
    return null;
  }
};

const getStoredAccountType = () => {
  const sessionType = sessionStorage.getItem('synpe_session_type');
  if (sessionType === 'admin' || sessionType === 'customer') return sessionType;
  const legacyUser = getStoredUser();
  const hasScopedSession = localStorage.getItem('synpe_admin_token')
    || localStorage.getItem('synpe_customer_token');
  return hasScopedSession ? null : legacyUser?.accountType;
};

export const getToken = () => {
  const accountType = getStoredAccountType();
  if (accountType) {
    return (localStorage.getItem(`synpe_${accountType}_token`) || '')
      .replace(/^Bearer\s+/i, '')
      .trim() || null;
  }
  const hasScopedSession = localStorage.getItem('synpe_admin_token')
    || localStorage.getItem('synpe_customer_token');
  if (hasScopedSession) return null;
  const candidates = [localStorage.getItem('synpe_token'), localStorage.getItem('token')];

  return candidates
    .map((value) => typeof value === 'string' ? value.replace(/^Bearer\s+/i, '').trim() : '')
    .find(Boolean) || null;
};

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const { headers: suppliedHeaders, skipAuth = false, ...requestOptions } = options;
  const headers = new Headers(suppliedHeaders || {});
  const isFormData = typeof FormData !== 'undefined' && requestOptions.body instanceof FormData;

  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (isFormData) {
    headers.delete('Content-Type');
  } else if (requestOptions.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (skipAuth) {
    headers.delete('Authorization');
  } else if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = /^https?:\/\//i.test(path)
    ? path
    : `${API_BASE_URL}/${path.replace(/^\/+/, '')}`;

  let response;
  try {
    response = await fetch(url, { ...requestOptions, headers });
  } catch {
    throw new Error(`Không kết nối được backend tại ${API_BASE_URL}. Hãy kiểm tra Spring Boot và CORS.`);
  }

  const responseText = response.status === 204 ? '' : await response.text();
  const contentType = response.headers.get('content-type') || '';
  let data = responseText;
  const looksLikeJson = /^[\s]*[\[{]/.test(responseText);
  if (responseText && (contentType.includes('json') || looksLikeJson)) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }
  if (!responseText) data = null;

  if (!response.ok) {
    const message = data && typeof data === 'object'
      ? (data.message || data.error || data.detail || data.title)
      : data;
    if ((response.status === 401 || response.status === 423) && !skipAuth) {
      const accountType = getStoredAccountType();
      if (accountType === 'admin' || accountType === 'customer') {
        localStorage.removeItem(`synpe_${accountType}_token`);
        localStorage.removeItem(`synpe_${accountType}_user`);
        sessionStorage.removeItem('synpe_session_type');
        if (getStoredUser()?.accountType === accountType) {
          localStorage.removeItem('synpe_token');
          localStorage.removeItem('token');
          localStorage.removeItem('synpe_user');
        }
        window.dispatchEvent(new CustomEvent(SESSION_INVALID_EVENT, {
          detail: { accountType },
        }));
      }
    }
    const invalidSession = !skipAuth && (response.status === 401 || response.status === 423);
    const error = new Error(invalidSession
      ? 'Tài khoản không còn tồn tại hoặc đã bị vô hiệu hóa. Vui lòng đăng nhập lại.'
      : message
      ? `HTTP ${response.status}: ${message}`
      : `API lỗi HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

// Khớp với @PostMapping("/auth/login") nhận Map<String, String>
export async function loginApi(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }), skipAuth: true,
  });
}

// Khớp với @PostMapping("/auth/register")
export async function registerApi(name, phone, email, password) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name,
      fullName: name,
      phone,
      email,
      password,
    }),
  });
}

export async function customerLoginApi(email, password) {
  return apiRequest('/auth/customer/login', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ email, password }),
  });
}

export async function customerRegisterApi(name, phone, email, password) {
  return apiRequest('/auth/customer/register', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({
      name,
      fullName: name,
      phone,
      email,
      password,
    }),
  });
}

export const createOrderApi = (order) => apiRequest('/orders/create', {
  method: 'POST', body: JSON.stringify({
    ...order,
    idempotencyKey: order.idempotencyKey || createIdempotencyKey(),
  }),
});

export const createIdempotencyKey = () => (
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
      const random = Math.random() * 16 | 0;
      return (character === 'x' ? random : ((random & 0x3) | 0x8)).toString(16);
    })
);

export const getMyOrdersApi = () => apiRequest('/orders/my');

export const cancelMyOrderApi = (orderId) => apiRequest(`/orders/my/${encodeURIComponent(orderId)}/cancel`, {
  method: 'PUT',
});

export const getAdminOrdersApi = (includeHidden = false) => apiRequest(
  includeHidden ? '/orders?includeHidden=true' : '/orders'
);

export const updateOrderStatusApi = (orderId, status, expectedStatus) => apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, {
  method: 'PUT',
  body: JSON.stringify({ status, expectedStatus }),
});

export const hideOrderFromAdminApi = orderId => apiRequest(`/orders/${encodeURIComponent(orderId)}`, {
  method: 'DELETE',
});

export const restoreOrderForAdminApi = orderId => apiRequest(`/orders/${encodeURIComponent(orderId)}/restore`, {
  method: 'PUT',
});

export default apiRequest;