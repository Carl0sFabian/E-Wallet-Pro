import { CardBrand, CardTheme } from '../models/models';

export const onlyDigits = (value: string): string => (value || '').replace(/\D+/g, '');

export function isLuhnValid(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

export function detectBrand(value: string): CardBrand {
  const d = onlyDigits(value);
  if (/^4/.test(d)) return 'visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(d)) return 'mastercard';
  if (/^3[47]/.test(d)) return 'amex';
  if (/^3(0[0-5]|[68])/.test(d)) return 'diners';
  if (/^(6011|65|64[4-9])/.test(d)) return 'discover';
  return 'other';
}

export function formatCard(value: string): string {
  const d = onlyDigits(value).slice(0, 19);
  if (detectBrand(d) === 'amex') {
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ');
  }
  return d.replace(/(.{4})/g, '$1 ').trim();
}

export const lastFour = (value: string): string => onlyDigits(value).slice(-4);

export function maskCard(value: string): string {
  const d = onlyDigits(value);
  if (!d) return '•••• •••• •••• ••••';
  const last = d.slice(-4);
  if (detectBrand(d) === 'amex') return `•••• •••••• •${last}`;
  return `•••• •••• •••• ${last}`;
}

export function normalizeExpiry(value: string): string {
  const d = onlyDigits(value).slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}/${d.slice(2)}`;
}

export function parseExpiry(value: string): { month: number; year: number } | null {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value || '');
  if (!match) return null;
  return { month: Number(match[1]), year: 2000 + Number(match[2]) };
}

export function expiryEnd(value: string): Date | null {
  const p = parseExpiry(value);
  if (!p) return null;
  return new Date(p.year, p.month, 0, 23, 59, 59);
}

export function isExpiryValid(value: string): boolean {
  const end = expiryEnd(value);
  return !!end && end.getTime() >= Date.now();
}

export function isExpired(value: string): boolean {
  const end = expiryEnd(value);
  return !!end && end.getTime() < Date.now();
}

export function daysToExpiry(value: string): number | null {
  const end = expiryEnd(value);
  if (!end) return null;
  return Math.ceil((end.getTime() - Date.now()) / 86400000);
}

export const BRAND_LABEL: Record<CardBrand, string> = {
  visa: 'VISA',
  mastercard: 'Mastercard',
  amex: 'AMEX',
  diners: 'Diners',
  discover: 'Discover',
  other: 'Tarjeta'
};

export const THEMES: { id: CardTheme; label: string; from: string; to: string }[] = [
  { id: 'indigo', label: 'Índigo', from: '#4338ca', to: '#0ea5a4' },
  { id: 'teal', label: 'Turquesa', from: '#0f766e', to: '#22d3ee' },
  { id: 'sunset', label: 'Atardecer', from: '#f97316', to: '#e11d48' },
  { id: 'graphite', label: 'Grafito', from: '#1f2937', to: '#4b5563' },
  { id: 'rose', label: 'Rosa', from: '#be185d', to: '#8b5cf6' },
  { id: 'forest', label: 'Bosque', from: '#166534', to: '#65a30d' }
];

export const themeGradient = (id: CardTheme): string => {
  const t = THEMES.find((x) => x.id === id) ?? THEMES[0];
  return `linear-gradient(135deg, ${t.from} 0%, ${t.to} 100%)`;
};
