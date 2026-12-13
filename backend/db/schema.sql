-- ============================================================================
--  Clinique Asma — schéma PostgreSQL des rendez-vous
--  Cible : PostgreSQL 14+ (Supabase, Neon, Railway, serveur dédié…)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Statuts du cycle de vie d'un rendez-vous
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'appointment_status') THEN
    CREATE TYPE appointment_status AS ENUM (
      'pending',    -- demande reçue via le site, à confirmer par le secrétariat
      'confirmed',  -- confirmé par téléphone / WhatsApp
      'cancelled',  -- annulé par le patient ou la clinique
      'completed',  -- consultation réalisée
      'no_show'     -- patient absent
    );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- Table principale
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference         TEXT NOT NULL UNIQUE,

  status            appointment_status NOT NULL DEFAULT 'pending',

  -- Spécialité demandée (identifiants alignés sur le front-end)
  specialty         TEXT NOT NULL CHECK (specialty IN (
                      'gynecologie', 'dentaire', 'dermatologie',
                      'pediatrie', 'cardiologie', 'generale'
                    )),

  -- Praticien (NULL = premier disponible)
  doctor            TEXT,

  appointment_date  DATE NOT NULL,
  appointment_time  TIME NOT NULL,

  -- Identité du patient
  first_name        TEXT NOT NULL CHECK (char_length(first_name) BETWEEN 2 AND 60),
  last_name         TEXT NOT NULL CHECK (char_length(last_name) BETWEEN 2 AND 60),
  phone             TEXT NOT NULL,
  email             TEXT,

  -- Motif facultatif (peut contenir une donnée de santé)
  reason            TEXT CHECK (reason IS NULL OR char_length(reason) <= 600),

  consent           BOOLEAN NOT NULL DEFAULT FALSE,
  source            TEXT DEFAULT 'site-web',
  locale            TEXT DEFAULT 'fr-SN',

  -- Traçabilité
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- La clinique est fermée le dimanche (0 = dimanche)
  CONSTRAINT appointments_closed_sunday
    CHECK (EXTRACT(DOW FROM appointment_date) <> 0)
);

-- ----------------------------------------------------------------------------
-- Anti double réservation
-- Un même créneau ne peut être réservé qu'une fois : globalement si le
-- praticien n'est pas précisé, sinon par praticien. Les rendez-vous annulés
-- ne bloquent pas le créneau.
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS appointments_unique_slot
  ON appointments (
    appointment_date,
    appointment_time,
    COALESCE(doctor, '')
  )
  WHERE status IN ('pending', 'confirmed', 'completed');

CREATE INDEX IF NOT EXISTS appointments_by_date
  ON appointments (appointment_date, appointment_time);

CREATE INDEX IF NOT EXISTS appointments_by_status
  ON appointments (status, appointment_date);

-- ----------------------------------------------------------------------------
-- updated_at automatique
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS appointments_set_updated_at ON appointments;
CREATE TRIGGER appointments_set_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- Vue opérationnelle : agenda du jour (utilisée par le secrétariat)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_appointments_today AS
SELECT
  reference,
  status,
  specialty,
  COALESCE(doctor, 'Premier disponible') AS doctor,
  appointment_time,
  first_name || ' ' || last_name AS patient,
  phone,
  reason
FROM appointments
WHERE appointment_date = (now() AT TIME ZONE 'Africa/Dakar')::date
  AND status <> 'cancelled'
ORDER BY appointment_time;

-- ----------------------------------------------------------------------------
-- Exemple d'insertion (le back-end génère id et reference)
-- ----------------------------------------------------------------------------
-- INSERT INTO appointments
--   (reference, specialty, doctor, appointment_date, appointment_time,
--    first_name, last_name, phone, email, reason, consent)
-- VALUES
--   ('ASMA-261209-A1B2C3', 'dentaire', 'Dr. Oumou', '2026-12-10', '09:30',
--    'Aminata', 'Diop', '+221770000000', 'aminata@example.com',
--    'Douleur dentaire', TRUE);
