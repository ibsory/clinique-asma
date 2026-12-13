import assert from 'node:assert/strict';
import test from 'node:test';
import { validateAppointment } from '../src/lib/validation.js';
import { buildSlotGrid, isSlotInFuture, isSunday, nowInClinic } from '../src/lib/hours.js';

const base = {
  specialty: 'dentaire',
  doctor: 'Dr. Oumou',
  date: '2026-12-10',
  time: '09:30',
  patient: {
    firstName: 'Aminata',
    lastName: 'Diop',
    phone: '77 000 00 00',
    email: 'aminata@example.com'
  },
  reason: 'Douleur dentaire',
  consent: true
};

test('accepte une demande valide et normalise le téléphone', () => {
  const result = validateAppointment(base, { now: new Date('2026-12-09T09:00:00Z') });
  assert.equal(result.valid, true);
  assert.equal(result.value.patient.phone, '+221770000000');
  assert.equal(result.value.reason, 'Douleur dentaire');
});

test('refuse le dimanche', () => {
  const result = validateAppointment({ ...base, date: '2026-12-13' }, { now: new Date('2026-12-09T09:00:00Z') });
  assert.equal(result.valid, false);
  assert.match(result.errors.date, /dimanche/);
});

test('refuse une spécialité inconnue', () => {
  const result = validateAppointment({ ...base, specialty: 'astrologie' }, { now: new Date('2026-12-09T09:00:00Z') });
  assert.equal(result.valid, false);
  assert.ok(result.errors.specialty);
});

test('refuse un numéro invalide', () => {
  const result = validateAppointment(
    { ...base, patient: { ...base.patient, phone: '12345' } },
    { now: new Date('2026-12-09T09:00:00Z') }
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.phone);
});

test('exige le consentement', () => {
  const result = validateAppointment({ ...base, consent: false }, { now: new Date('2026-12-09T09:00:00Z') });
  assert.equal(result.valid, false);
  assert.ok(result.errors.consent);
});

test('refuse un créneau hors horaires', () => {
  const result = validateAppointment({ ...base, time: '21:00' }, { now: new Date('2026-12-09T09:00:00Z') });
  assert.equal(result.valid, false);
  assert.ok(result.errors.time);
});

test('les créneaux respectent les horaires par jour', () => {
  assert.equal(buildSlotGrid('2026-12-12').length, 16); // samedi 09h–17h
  assert.equal(buildSlotGrid('2026-12-13').length, 0); // dimanche
  assert.ok(buildSlotGrid('2026-12-10').includes('08:00'));
  assert.ok(!buildSlotGrid('2026-12-10').includes('20:00'));
});

test('un créneau passé n’est plus réservable', () => {
  const now = new Date('2026-12-10T10:15:00Z');
  assert.equal(isSlotInFuture('2026-12-10', '09:00', now), false);
  assert.equal(isSlotInFuture('2026-12-10', '12:00', now), true);
  assert.equal(isSlotInFuture('2026-12-11', '08:00', now), true);
});

test('nowInClinic renvoie une date et un jour cohérents', () => {
  const now = nowInClinic(new Date('2026-12-09T12:00:00Z'));
  assert.equal(now.date, '2026-12-09');
  assert.equal(now.weekday, 3); // mercredi
  assert.equal(isSunday('2026-12-13'), true);
});
