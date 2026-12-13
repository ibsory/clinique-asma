import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { appointmentsRouter } from './routes/appointments.js';
import { createStore } from './lib/store.js';

const parseOrigins = (value) =>
  (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export function createApp({ store = createStore() } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  const origins = parseOrigins(process.env.ALLOWED_ORIGINS);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // même origine / outils serveur
        if (origins.length === 0 || origins.includes(origin)) return callback(null, true);
        return callback(new Error(`Origine non autorisée : ${origin}`));
      },
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-admin-token'],
      maxAge: 86400
    })
  );

  app.use(express.json({ limit: '16kb' }));

  // Limite les abus sur la création de rendez-vous (5 demandes / 10 min / IP).
  const bookingLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Trop de demandes envoyées. Merci de réessayer dans quelques minutes.' }
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'clinique-asma-api', time: new Date().toISOString() });
  });

  app.use('/api/appointments', bookingLimiter);
  app.use('/api/appointments', appointmentsRouter({ store }));

  app.use((req, res) => {
    res.status(404).json({ error: 'Route introuvable.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status >= 500) console.error('[api]', error);
    res.status(status).json({
      error: status >= 500 ? 'Erreur interne. Merci de réessayer.' : error.message
    });
  });

  return app;
}
