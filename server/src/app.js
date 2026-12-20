import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import healthRoutes from './routes/health.js';
import schemeRoutes from './routes/schemes.js';
import assessmentRoutes from './routes/assessments.js';
import chatRoutes from './routes/chat.js';
import userRoutes from './routes/users.js';
import adminRoutes from './routes/admin.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Trust first proxy when deployed (Render/Railway/Nginx)
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS configuration supporting comma-separated origins
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Logging & body parsing
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// General API rate limit
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again shortly.' },
});

// Tighter rate limit for AI endpoints
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI request limit reached. Please wait a minute and try again.' },
});

app.use('/api', generalLimiter);

// Routes
app.get('/', (_req, res) => {
  res.json({
    name: 'Eligify AI API',
    description: 'Smart Welfare Eligibility Assessment Platform (Vedullanarava, Duvvada CSP)',
    health: '/api/health',
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/schemes', schemeRoutes);
app.use('/api/assessments', aiLimiter, assessmentRoutes);
app.use('/api/chat', aiLimiter, chatRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
