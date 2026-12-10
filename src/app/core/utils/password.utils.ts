export interface PasswordStrength {
  score: number;
  label: string;
  color: 'danger' | 'warning' | 'success' | 'medium';
}

export function passwordStrength(value: string): PasswordStrength {
  const v = value || '';
  let score = 0;
  if (v.length >= 10) score++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;
  if (/\d/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  if (!v) return { score: 0, label: '', color: 'medium' };
  if (score <= 1) return { score, label: 'Débil', color: 'danger' };
  if (score <= 3) return { score, label: 'Aceptable', color: 'warning' };
  return { score, label: 'Fuerte', color: 'success' };
}

export function isPasswordValid(value: string): boolean {
  const v = value || '';
  return v.length >= 10 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v);
}
