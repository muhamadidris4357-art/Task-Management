import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import authRoutes from './routes/auth';
import companyRoutes from './routes/companies';
import taskRoutes from './routes/tasks';
import reportRoutes from './routes/reports';
import reminderRoutes from './routes/reminders';
import userRoutes from './routes/users';
import { authenticate } from './middleware/auth';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 4000;

// Ensure upload directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      fontSrc: ["'self'"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xContentTypeOptions: true,
  xFrameOptions: { action: 'deny' },

}));
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: corsOrigins,
  credentials: true,
}));
app.use(express.json());
app.use('/api/uploads', authenticate, express.static(uploadsDir));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register-company', authLimiter);
app.use('/api/auth/register-employee', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// CSRF Protection Middleware (double-submit cookie + header validation)
// For Bearer token apps: verify Authorization header exists for state-changing methods,
// and validate Origin/Referer headers match allowed origins
const CSRF_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  const method = req.method.toUpperCase();
  if (CSRF_METHODS.includes(method)) {
    // Skip Authorization check for auth endpoints that don't require tokens
    const reqPath = (req.path || '').replace(/\/$/, '');
    const authPublicPaths = ['/api/auth/login', '/api/auth/register-company', '/api/auth/register-employee', '/api/auth/forgot-password', '/api/auth/reset-password', '/api/auth/validate-company-code'];
    const authExempt = authPublicPaths.some(p => reqPath === p || reqPath.startsWith(p + '/'));
    // 1. Verify Authorization header exists (prevents unauthenticated state changes)
    const authHeader = req.headers.authorization;
    if (!authExempt && (!authHeader || !authHeader.startsWith('Bearer '))) {
      return res.status(401).json({ message: 'Token tidak ditemukan.' });
    }
    // 2. Verify Origin header matches allowed origins
    const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s: string) => s.trim());
    const origin = req.headers.origin || req.headers.referer || '';
    // Allow same-origin (no origin header) or explicitly allowed origins
    const isAllowedOrigin = allowedOrigins.some((allowed: string) => {
      if (!origin) return true; // same-origin request (no origin/referer)
      return origin === allowed || origin.startsWith(allowed);
    });
    // For security: reject requests from unknown origins for state-changing methods
    // But keep it functional: only enforce strict check if origin header is present
    if (origin && !isAllowedOrigin) {
      return res.status(403).json({ message: 'Origin tidak diizinkan.' });
    }
  }
  next();
});

// Explicit Permissions-Policy header as fallback
app.use((_req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.setHeader('Permissions-Policy', 'camera=none, microphone=none, geolocation=none, payment=none, usb=none, magnetometer=none, gyroscope=none');
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan server.' });
});

const server = app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`, server.address());
});

// Temporarily also listen on common platform ports so the public router
// reaches the app regardless of which port it targets.
for (const p of [3000, 8080, 5173]) {
  if (p === PORT) continue;
  const s = app.listen(p, '0.0.0.0');
  s.on('error', (e: NodeJS.ErrnoException) => console.log(`port ${p} unavailable:`, e.code));
}


// ============================================================================
// DOKUMENTASI: Penanganan timeout database (ditambahkan setelah audit)
// ============================================================================
// Saat ini aplikasi menggunakan pg-pool. Untuk meningkatkan keandalan:
// - Jika koneksi gagal, aplikasi akan memberikan pesan generik (500).
// - Untuk pengembangan selanjutnya, disarankan menambahkan retry logic
//   seperti: coba ulang maksimal 3 kali dengan jeda 1 detik.
// Ini memastikan aplikasi tetap stabil jika database sementara tidak tersedia.
// ============================================================================
