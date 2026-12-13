import { Router } from 'express';
import {
  buildSlotGrid,
  isSlotInFuture,
  isSunday,
  isValidISODate,
  isWithinHorizon,
  nowInClinic
} from '../lib/hours.js';
import { createStore, APPOINTMENT_STATUS } from '../lib/store.js';
import { validateAppointment, SPECIALTIES } from '../lib/validation.js';

/**
 * Routes /api/appointments
 *
 * GET  /availability?date=YYYY-MM-DD&doctor=...   → créneaux libres
 * POST /                                          → créer une demande
 * GET  /?date=YYYY-MM-DD (admin)                  → lister (x-admin-token)
 * PATCH /:reference/status (admin)                → changer le statut
 */
export function appointmentsRouter({ store = createStore(), adminToken = process.env.ADMIN_TOKEN } = {}) {
  const router = Router();

  const requireAdmin = (req, res, next) => {
    if (!adminToken) {
      return res.status(503).json({ error: "Administration non configurée (ADMIN_TOKEN absent)." });
    }
    if (req.get('x-admin-token') !== adminToken) {
      return res.status(401).json({ error: 'Accès refusé.' });
    }
    return next();
  };

  router.get('/availability', async (req, res, next) => {
    try {
      const date = String(req.query.date || '');
      const doctor = req.query.doctor ? String(req.query.doctor).slice(0, 80) : null;

      if (!isValidISODate(date)) {
        return res.status(400).json({ error: 'Paramètre date invalide (AAAA-MM-JJ).' });
      }
      if (isSunday(date)) {
        return res.json({ date, slots: [], reason: 'closed_sunday' });
      }
      if (!isWithinHorizon(date)) {
        return res.status(400).json({ error: 'Date hors de la période de réservation (90 jours).' });
      }

      const booked = await store.byDate(date);
      const taken = new Set(
        booked
          .filter((item) => item.status !== APPOINTMENT_STATUS.CANCELLED)
          .filter((item) => !doctor || !item.doctor || item.doctor === doctor)
          .map((item) => item.time)
      );

      const slots = buildSlotGrid(date).map((time) => ({
        time,
        available: !taken.has(time) && isSlotInFuture(date, time)
      }));

      return res.json({ date, slotMinutes: 30, slots });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const result = validateAppointment(req.body);
      if (!result.valid) {
        return res.status(422).json({
          error: 'Merci de vérifier les champs indiqués.',
          fields: result.errors
        });
      }

      const payload = result.value;

      if (!isSlotInFuture(payload.date, payload.time)) {
        return res.status(409).json({
          error: 'Ce créneau vient de passer. Choisissez un autre horaire.',
          code: 'slot_in_past'
        });
      }

      const conflicts = await store.findConflicts(payload);
      if (conflicts.length > 0) {
        return res.status(409).json({
          error: "Ce créneau n'est plus disponible. Merci d'en choisir un autre.",
          code: 'slot_taken',
          slots: buildSlotGrid(payload.date)
        });
      }

      const record = await store.create(payload);

      return res.status(201).json({
        reference: record.reference,
        status: record.status,
        appointment: {
          specialty: record.specialty,
          doctor: record.doctor,
          date: record.date,
          time: record.time,
          patient: {
            firstName: record.patient.firstName,
            lastName: record.patient.lastName
          }
        },
        message:
          'Votre demande a bien été enregistrée. Le secrétariat vous rappelle pour confirmer le rendez-vous.'
      });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/', requireAdmin, async (req, res, next) => {
    try {
      const date = req.query.date ? String(req.query.date) : null;
      if (date && !isValidISODate(date)) {
        return res.status(400).json({ error: 'Paramètre date invalide.' });
      }
      const records = date ? await store.byDate(date) : await store.all();
      return res.json({ count: records.length, appointments: records });
    } catch (error) {
      return next(error);
    }
  });

  router.patch('/:reference/status', requireAdmin, async (req, res, next) => {
    try {
      const allowed = Object.values(APPOINTMENT_STATUS);
      const status = String(req.body?.status || '');
      if (!allowed.includes(status)) {
        return res.status(422).json({ error: `Statut invalide. Valeurs : ${allowed.join(', ')}.` });
      }
      const record = await store.updateStatus(req.params.reference, status);
      if (!record) return res.status(404).json({ error: 'Rendez-vous introuvable.' });
      return res.json({ reference: record.reference, status: record.status });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/meta', (req, res) => {
    const now = nowInClinic();
    res.json({
      specialties: SPECIALTIES,
      slotMinutes: 30,
      today: now.date,
      timezone: process.env.CLINIC_TIMEZONE || 'Africa/Dakar'
    });
  });

  return router;
}
