const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_REGEX = /^[+]?[\d\s\-()]{7,18}$/;

export function cleanText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email) && email.length <= 254;
}

export function isValidMobile(mobile: string): boolean {
  const digits = mobile.replace(/\D/g, '');
  return MOBILE_REGEX.test(mobile) && digits.length >= 10 && digits.length <= 15;
}

export function isStrongPassword(password: string): boolean {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    password.length <= 128 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  );
}

export function sanitizeHttpUrl(rawUrl: string): { valid: boolean; url: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, url: '' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, url: '' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '' };
  }
}

export function sanitizeFilename(name: string): string {
  const base = name.replace(/[/\\]/g, '').replace(/[^\w.\- ()]/g, '_').trim();
  return (base || 'evidence-file').slice(0, 120);
}

export const ALLOWED_OFFER_SOURCES = [
  'WhatsApp',
  'Telegram',
  'Email',
  'Website',
  'LinkedIn',
  'Other',
] as const;

export const ALLOWED_PAYMENT_PURPOSES = [
  'Registration',
  'Interview',
  'Training',
  'Security Deposit',
  'Other',
  '',
] as const;

export const ALLOWED_COMPANY_STATUSES = [
  'verified',
  'under_review',
  'reported',
] as const;

export const ALLOWED_REPORT_STATUSES = [
  'pending',
  'under_review',
  'verified',
  'rejected',
] as const;
