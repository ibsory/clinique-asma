/**
 * Stockage des rendez-vous.
 *
 * Implémentation par défaut : fichier JSON (zéro dépendance, idéal pour un
 * déploiement de démonstration ou une clinique à faible volume).
 *
 * Pour passer à PostgreSQL, réimplémenter les méthodes ci-dessous avec un
 * pool `pg` : le schéma de référence se trouve dans backend/db/schema.sql.
 */

import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_FILE = process.env.STORE_FILE || './data/appointments.json';

export const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
  NO_SHOW: 'no_show'
};

const ACTIVE_STATUSES = new Set([
  APPOINTMENT_STATUS.PENDING,
  APPOINTMENT_STATUS.CONFIRMED,
  APPOINTMENT_STATUS.COMPLETED
]);

const reference = (date) => {
  const compact = date.replaceAll('-', '').slice(2);
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `ASMA-${compact}-${suffix}`;
};

export function createStore(filePath = DEFAULT_FILE) {
  const absolutePath = path.resolve(process.cwd(), filePath);
  let cache = null;
  let queue = Promise.resolve();

  const load = async () => {
    if (cache) return cache;
    try {
      const raw = await readFile(absolutePath, 'utf8');
      cache = JSON.parse(raw);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      cache = { version: 1, appointments: [] };
    }
    return cache;
  };

  const persist = async (data) => {
    await mkdir(path.dirname(absolutePath), { recursive: true });
    const tmp = `${absolutePath}.${process.pid}.tmp`;
    await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    await rename(tmp, absolutePath);
  };

  /** Sérialise les écritures pour éviter deux réservations simultanées. */
  const exclusive = (task) => {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  };

  return {
    filePath: absolutePath,

    async all() {
      const data = await load();
      return [...data.appointments];
    },

    async byDate(date) {
      const data = await load();
      return data.appointments.filter((item) => item.date === date);
    },

    async byReference(ref) {
      const data = await load();
      return data.appointments.find((item) => item.reference === ref) || null;
    },

    async findConflicts({ date, time, doctor }) {
      const data = await load();
      return data.appointments.filter((item) => {
        if (!ACTIVE_STATUSES.has(item.status)) return false;
        if (item.date !== date || item.time !== time) return false;
        // Un créneau « peu importe le praticien » bloque tout le monde ;
        // sinon seul le praticien nommé est bloqué.
        return !doctor || !item.doctor || item.doctor === doctor;
      });
    },

    async create(payload) {
      return exclusive(async () => {
        const data = await load();
        const record = {
          id: `apt_${randomBytes(8).toString('hex')}`,
          reference: reference(payload.date),
          status: APPOINTMENT_STATUS.PENDING,
          ...payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        data.appointments.push(record);
        await persist(data);
        return record;
      });
    },

    async updateStatus(ref, status) {
      return exclusive(async () => {
        const data = await load();
        const record = data.appointments.find((item) => item.reference === ref);
        if (!record) return null;
        record.status = status;
        record.updatedAt = new Date().toISOString();
        await persist(data);
        return record;
      });
    }
  };
}
