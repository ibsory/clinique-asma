# API de rendez-vous — Clinique Asma

API Node.js / Express pour recevoir et gérer les demandes de rendez-vous du
site. Conçue pour être simple à déployer, sûre par défaut et facilement
remplaçable par PostgreSQL.

---

## 1. Stack

| Élément | Choix | Pourquoi |
|---|---|---|
| Runtime | Node.js ≥ 20 (ESM) | `node --watch`, `node --test`, `Intl` fiable |
| Framework | Express 4 | Standard, lisible, écosystème mature |
| Sécurité | `helmet`, `cors`, `express-rate-limit` | En-têtes, origines, anti-abus |
| Stockage par défaut | Fichier JSON atomique | Zéro dépendance, suffisant pour démarrer |
| Stockage cible | PostgreSQL (schéma fourni) | Intégrité, concurrence, reporting |

```
backend/
├── server.js
├── src/
│   ├── app.js                  # Express, sécurité, middlewares
│   ├── routes/appointments.js  # Endpoints
│   └── lib/
│       ├── hours.js            # Horaires, créneaux, fuseau Dakar
│       ├── validation.js       # Validation & normalisation
│       └── store.js            # Persistance (JSON, interface à réimplémenter)
├── db/schema.sql               # Schéma PostgreSQL + index anti-double-booking
├── appointment.schema.json     # JSON Schema (requête + entité stockée)
├── test/validation.test.js     # Tests unitaires (node:test)
└── .env.example
```

---

## 2. Démarrage

```bash
cd backend
cp .env.example .env
npm install
npm run dev        # http://localhost:4000
npm test           # 9 tests de validation / horaires
```

Variables d'environnement :

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `4000` | Port HTTP |
| `ALLOWED_ORIGINS` | *(vide = toutes)* | Origines CORS autorisées, séparées par des virgules |
| `ADMIN_TOKEN` | *(vide = admin désactivé)* | Jeton `x-admin-token` pour la consultation |
| `CLINIC_TIMEZONE` | `Africa/Dakar` | Fuseau utilisé pour « maintenant » |
| `STORE_FILE` | `./data/appointments.json` | Fichier de stockage JSON |

> **Production** : définissez toujours `ALLOWED_ORIGINS` et `ADMIN_TOKEN`
> (`openssl rand -hex 32`). Sans `ADMIN_TOKEN`, les routes d'administration
> renvoient `503`.

---

## 3. Endpoints

### `GET /api/health`

```json
{ "status": "ok", "service": "clinique-asma-api", "time": "2026-12-09T10:00:00.000Z" }
```

### `GET /api/appointments/meta`

Retourne les spécialités, le pas des créneaux, la date du jour et le fuseau.

### `GET /api/appointments/availability?date=YYYY-MM-DD&doctor=Dr.%20Oumou`

```json
{
  "date": "2026-12-10",
  "slotMinutes": 30,
  "slots": [
    { "time": "08:00", "available": true },
    { "time": "08:30", "available": false },
    { "time": "09:00", "available": true }
  ]
}
```

- Dimanche → `200` avec `slots: []` et `reason: "closed_sunday"`.
- Date invalide ou hors horizon (90 jours) → `400`.
- Les créneaux déjà réservés et les créneaux passés (< 60 min) sont `false`.

### `POST /api/appointments`

Corps (voir `appointment.schema.json`) :

```json
{
  "specialty": "dentaire",
  "doctor": "Dr. Oumou",
  "date": "2026-12-10",
  "time": "09:30",
  "patient": {
    "firstName": "Aminata",
    "lastName": "Diop",
    "phone": "77 000 00 00",
    "email": "aminata@example.com"
  },
  "reason": "Douleur dentaire",
  "consent": true,
  "source": "site-web",
  "locale": "fr-SN"
}
```

Réponse `201` :

```json
{
  "reference": "ASMA-261210-F4F976",
  "status": "pending",
  "appointment": {
    "specialty": "dentaire",
    "doctor": "Dr. Oumou",
    "date": "2026-12-10",
    "time": "09:30",
    "patient": { "firstName": "Aminata", "lastName": "Diop" }
  },
  "message": "Votre demande a bien été enregistrée. Le secrétariat vous rappelle pour confirmer le rendez-vous."
}
```

Erreurs :

| Code | Cas | Corps |
|---|---|---|
| `422` | Champs invalides | `{ "error": "...", "fields": { "phone": "..." } }` |
| `409` | Créneau pris ou passé | `{ "error": "...", "code": "slot_taken" \| "slot_in_past" }` |
| `429` | Plus de 5 demandes / 10 min / IP | `{ "error": "Trop de demandes..." }` |

### `GET /api/appointments?date=YYYY-MM-DD` *(admin)*

En-tête `x-admin-token: <ADMIN_TOKEN>`. Sans `date`, renvoie tout.

### `PATCH /api/appointments/:reference/status` *(admin)*

```json
{ "status": "confirmed" }
```

Statuts : `pending`, `confirmed`, `cancelled`, `completed`, `no_show`.

---

## 4. Modèle de données

| Champ | Type | Notes |
|---|---|---|
| `id` | string | `apt_…` (JSON) ou UUID (PostgreSQL) |
| `reference` | string | `ASMA-YYMMDD-XXXXXX`, communiquée au patient |
| `status` | enum | Voir ci-dessus |
| `specialty` | enum | `gynecologie`, `dentaire`, `dermatologie`, `pediatrie`, `cardiologie`, `generale` |
| `doctor` | string \| null | `null` = premier disponible |
| `date` / `time` | date / time | Heure locale de Dakar |
| `patient.firstName` / `lastName` | string | 2–60 caractères |
| `patient.phone` | string | Normalisé `+221…` |
| `patient.email` | string \| null | Optionnel |
| `reason` | string \| null | ≤ 600 car., peut contenir une donnée de santé |
| `consent` | bool | Doit être `true` |
| `source`, `locale` | string | Traçabilité marketing / langue |
| `createdAt`, `updatedAt` | ISO 8601 | Générés côté serveur |

### Règles métier

1. **Dimanche fermé** — refusé à la validation et contraint en base
   (`EXTRACT(DOW …) <> 0`).
2. **Horizon 90 jours** — ni passé, ni trop loin.
3. **Pas de créneau passé** — marge de 60 minutes.
4. **Anti double réservation** — index unique partiel en base ; vérification
   applicative renvoyant `409` avant écriture.
5. **Un créneau « peu importe le praticien »** bloque le créneau pour tous ;
   un créneau avec praticien ne bloque que ce praticien.
6. **Pas de données de santé dans les logs** — seul le statut HTTP et
   l'identifiant technique sont journalisés.

---

## 5. Sécurité & vie privée

- `helmet` : en-têtes de sécurité, `x-powered-by` désactivé.
- `cors` : liste blanche d'origines, en-têtes limités.
- `express-rate-limit` : 5 créations / 10 min / IP.
- Corps limité à **16 ko**.
- Champ piège `website` (honeypot) contre les robots.
- Jeton admin en en-tête, jamais dans l'URL.
- Écriture atomique (`writeFile` + `rename`) et file d'attente interne pour
  éviter les corruptions et les doubles réservations.
- Aucune donnée de santé n'est nécessaire : le motif est facultatif et le
  consentement explicite est obligatoire.
- Conservation recommandée : **3 mois** pour les demandes non confirmées,
  durée légale pour les dossiers patients.

---

## 6. Passer à PostgreSQL

1. Créer la base et exécuter `db/schema.sql`.
2. Réimplémenter `src/lib/store.js` avec `pg` :

```js
import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export const createStore = () => ({
  all: async () => (await pool.query('select * from appointments order by created_at desc')).rows,
  byDate: async (date) => (await pool.query('select * from appointments where appointment_date = $1', [date])).rows,
  findConflicts: async ({ date, time, doctor }) => (await pool.query(
    `select 1 from appointments
      where appointment_date = $1 and appointment_time = $2
        and status in ('pending','confirmed','completed')
        and ($3::text is null or doctor is null or doctor = $3)`,
    [date, time, doctor]
  )).rows,
  create: async (payload) => (await pool.query(
    `insert into appointments
      (reference, specialty, doctor, appointment_date, appointment_time,
       first_name, last_name, phone, email, reason, consent, source, locale)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     returning *`,
    [/* … */]
  )).rows[0]
});
```

3. La contrainte `appointments_unique_slot` garantit l'unicité même en cas de
   requêtes simultanées ; l'API doit intercepter l'erreur `23505` pour renvoyer
   `409`.

---

## 7. Déploiement

**Option A — même domaine (recommandé)**
Nginx / Caddy sert le site statique et proxifie `/api` vers Express :

```nginx
location /api/ {
  proxy_pass http://127.0.0.1:4000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

**Option B — plateforme managée**
Render / Railway / Fly.io : build `npm ci`, start `npm start`, variables d'env
ci-dessus, disque persistant si `STORE_FILE` est utilisé (sinon PostgreSQL).

**Santé & supervision**
- Sonde : `GET /api/health`.
- Sauvegarder le fichier JSON (ou la base) quotidiennement.
- Surveiller les `429` (spam) et les `409` (concurrence anormale).

---

## 8. Tests

```bash
npm test
```

Couvre : validation nominale, dimanche, spécialité inconnue, téléphone invalide,
consentement manquant, créneau hors horaires, génération des créneaux, créneaux
passés, cohérence du fuseau Dakar.

Tests d'intégration suggérés avant lancement :
1. Demande valide → `201` + référence.
2. Même créneau → `409`.
3. Disponibilité mise à jour après réservation.
4. Accès admin sans jeton → `401`, sans configuration → `503`.
5. 6 demandes consécutives → `429`.
