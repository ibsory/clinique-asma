/**
 * Horaires d'ouverture et génération des créneaux.
 *
 * La clinique travaille en heure de Dakar (GMT, sans heure d'été).
 * Tous les calculs se font sur des dates « civiles » (YYYY-MM-DD) et des
 * minutes depuis minuit, pour éviter les pièges de fuseau horaire.
 */

export const TIMEZONE = process.env.CLINIC_TIMEZONE || 'Africa/Dakar';

/** 0 = dimanche … 6 = samedi. null = fermé. */
export const OPENING_HOURS = {
  0: null,
  1: [8 * 60, 20 * 60],
  2: [8 * 60, 20 * 60],
  3: [8 * 60, 20 * 60],
  4: [8 * 60, 20 * 60],
  5: [8 * 60, 20 * 60],
  6: [9 * 60, 17 * 60]
};

export const SLOT_MINUTES = 30;
export const BOOKING_HORIZON_DAYS = 90;

const pad = (value) => String(value).padStart(2, '0');

/** Date civile -> objet Date à midi UTC (le jour de semaine reste correct). */
export const parseISODate = (value) => new Date(`${value}T12:00:00Z`);

export const toISODate = (date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

export const isValidISODate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseISODate(value);
  return !Number.isNaN(date.getTime()) && toISODate(date) === value;
};

export const isSunday = (value) => parseISODate(value).getUTCDay() === 0;

export const addDays = (value, days) => {
  const date = parseISODate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toISODate(date);
};

/** « Maintenant » exprimé en date civile + minutes, dans le fuseau de la clinique. */
export const nowInClinic = (reference = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(reference);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: (Number(values.hour) % 24) * 60 + Number(values.minute),
    weekday: weekdayMap[values.weekday]
  };
};

export const formatTime = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** Liste des créneaux possibles pour une date (hors réservations). */
export const buildSlotGrid = (date) => {
  const weekday = parseISODate(date).getUTCDay();
  const hours = OPENING_HOURS[weekday];
  if (!hours) return [];

  const [opens, closes] = hours;
  const slots = [];
  for (let minutes = opens; minutes < closes; minutes += SLOT_MINUTES) {
    slots.push(formatTime(minutes));
  }
  return slots;
};

/** Un créneau est-il encore réservable (date future, heure non passée) ? */
export const isSlotInFuture = (date, time, reference = new Date()) => {
  const now = nowInClinic(reference);
  if (date > now.date) return true;
  if (date < now.date) return false;

  const [hours, minutes] = time.split(':').map(Number);
  // Marge de sécurité : on refuse les créneaux à moins de 60 min.
  return hours * 60 + minutes >= now.minutes + 60;
};

export const isWithinHorizon = (date, reference = new Date()) => {
  const today = nowInClinic(reference).date;
  return date >= today && date <= addDays(today, BOOKING_HORIZON_DAYS);
};
