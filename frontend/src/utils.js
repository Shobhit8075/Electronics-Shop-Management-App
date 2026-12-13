export const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const dateLabel = (value) =>
  value
    ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
    : '—';

export const listenForSearch = (callback) => {
  const handleSearch = (event) => callback(event.detail || '');
  window.addEventListener('shop-search', handleSearch);
  return () => window.removeEventListener('shop-search', handleSearch);
};
