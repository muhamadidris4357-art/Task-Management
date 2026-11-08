import crypto from 'crypto';

export function generateCompanyCode(): string {
  // 8-character uppercase alphanumeric code
  return crypto.randomBytes(6).toString('hex').toUpperCase();
}

export function validateCompanyCode(code: string): boolean {
  // 6-20 alphanumeric characters, uppercase
  return /^[A-Z0-9]{6,20}$/.test(code.toUpperCase());
}
