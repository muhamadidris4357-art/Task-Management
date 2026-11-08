import jwt from 'jsonwebtoken';

export type Role = 'PLATFORM_OWNER' | 'COMPANY_ADMIN' | 'EMPLOYEE';

export interface JwtPayload {
  id: string;
  username: string;
  role: Role;
  companyId: string | null;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '24h' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload;
}
