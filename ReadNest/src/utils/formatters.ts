export const FALLBACK_BOOK_IMAGE = '/images/placeholder.svg';
export const BRAND_LOGO_IMAGE = '/images/logo2.svg';
export const FALLBACK_BANNER_IMAGE = '/images/promo-banner.svg';

export const formatCurrency = (amount: number | string | undefined | null): string => {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
};

export const formatDate = (
  dateValue: string | Date | undefined | null,
  options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  },
): string => {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-IN', options);
};

export const toDateInputValue = (dateValue: string | Date | undefined | null): string => {
  if (!dateValue) return '';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().split('T')[0] ?? '';
};

export const resolveImageUrl = (
  src: string | undefined | null,
  fallback: string = FALLBACK_BOOK_IMAGE,
): string => {
  if (!src || src.trim() === '') return fallback;
  if (src === '/images/placeholder.png') return FALLBACK_BOOK_IMAGE;
  if (src === '/images/logo2.png') return BRAND_LOGO_IMAGE;
  if (src === '/images/chetan Bagat BOOk.jpg') return FALLBACK_BANNER_IMAGE;
  return src;
};
