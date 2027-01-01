import crypto from 'node:crypto';

export function generateReportId(): string {
  const year = new Date().getFullYear();
  const num = crypto.randomInt(100000, 999999);
  return `VH-${year}-${num}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}
