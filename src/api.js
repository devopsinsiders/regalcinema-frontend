export const AUTH_API = import.meta.env.VITE_AUTH_API || 'https://regalcinema-auth.devopsinsiders.com';
export const CATALOG_API = import.meta.env.VITE_CATALOG_API || 'https://regalcinema-catalog.devopsinsiders.com';
export const WALLET_API = import.meta.env.VITE_WALLET_API || 'https://regalcinema-wallet.devopsinsiders.com';
export const BOOKING_API = import.meta.env.VITE_BOOKING_API || 'https://regalcinema-booking.devopsinsiders.com';

export async function apiFetch(url, options = {}) {
  const token = localStorage.getItem('regalcinema_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.detail || 'Something went wrong');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
}

export function formatDateFriendly(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((d - today) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}
