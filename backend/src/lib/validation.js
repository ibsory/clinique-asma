/**
 * Validation et normalisation de la demande de rendez-vous.
 * Aucune dépendance externe : le schéma JSON de référence est dans
 * backend/appointment.schema.json.
 */

import { buildSlotGrid, isSunday, isWithinHorizon, isValidISODate } from './hours.js';

export const SPECIALTIES = [
  'gynecologie',
  'dentaire',
  'dermatologie',
  'pediatrie',
  'cardiologie',
  'generale'
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Sénégal : mobile 7x xxx xx xx ou fixe 3x xxx xx xx (avec ou sans +221).
const PHONE_RE = /^(?:221)?(?:7[05678]\d{7}|3[03]\d{7})$/;

const cleanText = (value, maxLength) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
};

const cleanMultiline = (value, maxLength) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
};

export const normalizePhone = (value) => {
  const digits = String(value || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (digits.startsWith('221')) return `+${digits}`;
  return `+221${digits}`;
};

/**
 * Valide et normalise le corps de POST /api/appointments.
 * @returns {{ valid: boolean, errors: Record<string,string>, value?: object }}
 */
export function validateAppointment(input, { now = new Date() } = {}) {
  const errors = {};
  const body = input && typeof input === 'object' ? input : {};
  const patient = body.patient && typeof body.patient === 'object' ? body.patient : {};

  // Protection anti-spam : champ piège invisible côté formulaire.
  if (body.website) errors.form = 'Demande refusée.';

  const specialty = cleanText(body.specialty, 40).toLowerCase();
  if (!SPECIALTIES.includes(specialty)) {
    errors.specialty = 'Spécialité inconnue.';
  }

  const date = cleanText(body.date, 10);
  if (!isValidISODate(date)) {
    errors.date = 'Date invalide (format attendu : AAAA-MM-JJ).';
  } else if (isSunday(date)) {
    errors.date = 'La clinique est fermée le dimanche.';
  } else if (!isWithinHorizon(date)) {
    errors.date = 'Choisissez une date dans les 90 prochains jours.';
  }

  const time = cleanText(body.time, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    errors.time = 'Heure invalide (format attendu : HH:MM).';
  } else if (isValidISODate(date) && !isSunday(date) && !buildSlotGrid(date).includes(time)) {
    errors.time = "Ce créneau ne fait pas partie des horaires d'ouverture.";
  }

  const doctor = body.doctor == null ? null : cleanText(body.doctor, 80) || null;

  const firstName = cleanText(patient.firstName, 60);
  if (firstName.length < 2) errors.firstName = 'Indiquez votre prénom.';

  const lastName = cleanText(patient.lastName, 60);
  if (lastName.length < 2) errors.lastName = 'Indiquez votre nom.';

  const rawPhone = cleanText(patient.phone, 30);
  const phoneDigits = rawPhone.replace(/[^\d]/g, '');
  if (!PHONE_RE.test(phoneDigits)) {
    errors.phone = 'Numéro invalide (ex. +221 77 000 00 00).';
  }

  const email = patient.email ? cleanText(patient.email, 120).toLowerCase() : null;
  if (email && !EMAIL_RE.test(email)) {
    errors.email = 'Adresse e-mail invalide.';
  }

  const reason = body.reason ? cleanMultiline(body.reason, 600) : null;

  if (body.consent !== true) {
    errors.consent = "L'accord sur l'utilisation des données est requis.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    value: {
      specialty,
      date,
      time,
      doctor,
      reason,
      patient: {
        firstName,
        lastName,
        phone: normalizePhone(phoneDigits),
        email
      },
      consent: true,
      source: cleanText(body.source, 40) || 'site-web',
      locale: cleanText(body.locale, 12) || 'fr-SN'
    }
  };
}
