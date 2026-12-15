// format.js — small helper functions used on several pages.

// 1000 -> "₹1,000"
export function formatCurrency(value) {
  const num = Number(value);
  if (isNaN(num)) return '—';
  return num.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
}

// "circular_lending_ring" -> "circular lending ring"
export function formatLabel(text) {
  return (text || '').replace(/_/g, ' ');
}

// "2026-12-01T00:00:00.000Z" -> "2026-12-01"
export function formatDate(value) {
  return value ? String(value).split('T')[0] : '-';
}

// today's date as "YYYY-MM-DD", used as the earliest allowed due date
export function todayISO() {
  return new Date().toISOString().split('T')[0];
}
