const API = import.meta.env.VITE_API_URL || 'http://localhost/boarding-house-system/backend/api/index.php';

export async function request(path, options = {}) {
  const token = localStorage.getItem('bh_token');

  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API}/${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({
    error: 'Invalid server response'
  }));

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

