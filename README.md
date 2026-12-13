# Clinique Asma — Site vitrine & prise de rendez-vous

Site web premium, responsive et orienté conversion pour la **Clinique Asma**,
clinique pluridisciplinaire située à **Zac Mbao, à 50 m du rond-point Sipres,
Dakar (Sénégal)**.

- **Front-end** : HTML5 sémantique, Tailwind CSS v4 compilé, JavaScript natif (aucune dépendance runtime).
- **Back-end fourni** : API Node.js / Express pour les demandes de rendez-vous, avec schéma de données PostgreSQL.
- **SEO local** : balisage `MedicalClinic`, `Physician` et `FAQPage`, pages légales, `robots.txt`, `sitemap.xml`.

---

## 1. Ce qui est inclus

### Expérience & design
- Préchargeur, header collant qui se compacte, barre de progression de lecture.
- Hero « vivant » : nappe de lumière animée, halo respirant autour du portrait, composition en léger flottement, reflet qui balaie la photo et le titre, cœur du badge qui bat, lumière suivant le curseur sur desktop ; badges de confiance et statut d'ouverture en temps réel (heure de Dakar).
- 6 cartes de spécialités avec **filtres** (Femme / Famille / Bien-être / Tous).
- **Fiches détaillées** de chaque spécialité dans une modale accessible.
- Section « La clinique » avec collage photo, compteurs animés et parcours patient.
- Cartes praticiennes avec inclinaison 3D au survol.
- Carrousel de témoignages (autoplay, pause au survol, navigation clavier, swipe mobile).
- Galerie en défilement continu + lightbox (flèches, Échap).
- FAQ en accordéon accessible (`aria-expanded`).
- Bandeau CTA final, footer complet avec carte Google Maps **chargée au clic** (confidentialité).
- Boutons flottants WhatsApp / retour en haut, barre d'actions mobile fixe.
- Modale de rendez-vous en **3 étapes** avec créneaux dynamiques, récapitulatif live et écran de confirmation.
- Animations respectant `prefers-reduced-motion`, contenu visible sans JavaScript.

### SEO & conformité
- Titres, descriptions, canonical, Open Graph et Twitter Cards.
- Données structurées JSON-LD (`MedicalClinic`, `Physician`, `FAQPage`).
- `robots.txt`, `sitemap.xml` (avec images), `mentions-legales.html`, `politique-confidentialite.html`.
- Aucun cookie publicitaire ; la carte Google n'est contactée qu'après consentement actif (clic).

---

## 2. Arborescence

```
clinique-asma/
├── index.html                     # Page principale (one-page)
├── mentions-legales.html
├── politique-confidentialite.html
├── robots.txt
├── sitemap.xml
├── src/input.css                  # Thème Tailwind v4 (tokens)
├── assets/
│   ├── css/tailwind.css           # Généré — ne pas éditer à la main
│   ├── css/theme.css              # Composants & animations sur mesure
│   ├── js/main.js                 # Toutes les interactions
│   └── img/                       # Photos locales + favicon + OG image
├── scripts/serve.js               # Serveur statique local (zéro dépendance)
├── backend/                       # API Express + schéma SQL + tests
├── docs/
│   ├── ARCHITECTURE-SEO.md
│   └── BACKEND.md
└── package.json
```

---

## 3. Démarrage rapide

Prérequis : **Node.js 20+**.

```bash
# 1. Dépendances du front (Tailwind)
npm install

# 2. Compiler le CSS (obligatoire après toute modification de classes)
npm run build:css

# 3. Prévisualiser le site
npm run serve          # http://localhost:4173
```

Pendant le développement du style :

```bash
npm run dev:css        # recompile à chaque sauvegarde
```

### Lancer l'API de rendez-vous

```bash
cd backend
cp .env.example .env   # Windows : copy .env.example .env
npm install
npm run dev            # http://localhost:4000
```

Détails de l'API : [`docs/BACKEND.md`](docs/BACKEND.md).

---

## 4. Brancher le formulaire sur l'API

Par défaut, le site fonctionne en **mode démonstration** : la demande est simulée
côté navigateur (aucune donnée envoyée). Pour activer la vraie API, ouvrez
`assets/js/main.js` et modifiez :

```js
const CONFIG = {
  apiBase: '/api',      // ou http://localhost:4000/api en développement
  DEMO_MODE: false,     // passer à false une fois l'API déployée
  phone: '+221330000000',
  whatsapp: '221770000000'
};
```

Le front appelle alors :

- `GET  /api/appointments/availability?date=…&specialty=…`
- `POST /api/appointments`

En production, servez le site et l'API sous le **même domaine** (reverse proxy
`/api` → Express) pour éviter toute configuration CORS.

---

## 5. Personnalisation — à remplacer avant mise en ligne

| Élément | Valeur actuelle (placeholder) | Où modifier |
|---|---|---|
| Téléphone | `+221 33 000 00 00` | `index.html`, `main.js` (`CONFIG.phone`) |
| WhatsApp | `+221 77 000 00 00` | `index.html`, `main.js` (`CONFIG.whatsapp`) |
| E-mail | `contact@cliniqueasma.sn` | `index.html`, pages légales |
| Domaine | `https://cliniqueasma.sn/` | `index.html`, `robots.txt`, `sitemap.xml`, légales |
| Coordonnées GPS | `14.7456 / -17.3489` | JSON-LD dans `index.html` |
| Carte | `q=Zac Mbao Rond-point Sipres Dakar` | bloc `#mapShell` |
| NINEA / hébergeur | mentions « à compléter » | `mentions-legales.html` |
| Photos | banque d'images (Pexels) | `assets/img/` |

> **Important** : les photos actuelles sont des visuels d'illustration issus de
> banques d'images libres. Elles doivent être remplacées par des photos
> officielles de la clinique, des praticiennes et de l'équipe avant publication.

---

## 6. SEO

La stratégie complète est décrite dans [`docs/ARCHITECTURE-SEO.md`](docs/ARCHITECTURE-SEO.md) :
mots-clés, hiérarchie des titres, données structurées, SEO local, performance et
feuille de route.

Points clés :

- **Requête principale** : « clinique Zac Mbao », « médecin Zac Mbao », « dentiste Zac Mbao ».
- **Title** : `Clinique Asma – Médecin & Dentiste à Zac Mbao, Dakar`.
- **NAP** identique partout (site, JSON-LD, Google Business Profile).
- Pas de faux avis dans les données structurées : seuls de vrais avis vérifiables
  doivent être ajoutés (`aggregateRating`).

---

## 7. Accessibilité & performance

- Navigation clavier complète, focus visibles, `aria-*` sur menus, accordéons, modales.
- Contrastes vérifiés sur fonds clairs et sombres.
- Images avec `width`/`height`, `loading="lazy"` hors hero, `decoding="async"`.
- Aucune bibliothèque JS externe ; CSS compilé et minifié (~30 ko).
- Respect de `prefers-reduced-motion` et mode impression.
- Carte et réseaux sociaux chargés uniquement à la demande.

---

## 8. Déploiement

**Site statique** (Netlify, Vercel, Cloudflare Pages, serveur Nginx) :

1. `npm run build:css`
2. Publier le dossier racine (hors `node_modules/`, `src/`, `scripts/`, `backend/`).
3. Configurer le domaine et HTTPS.
4. Vérifier `/robots.txt` et `/sitemap.xml`.

**API** (Render, Railway, VPS, conteneur) :

1. Déployer `backend/`.
2. Définir `ALLOWED_ORIGINS`, `ADMIN_TOKEN`, éventuellement `STORE_FILE`.
3. Exposer le service derrière `/api` sur le même domaine que le site.

Checklist de mise en ligne : voir la fin de `docs/ARCHITECTURE-SEO.md`.

---

## 9. Note sur les noms des praticiennes

Le brief mentionnait « **Dr. Ngoné** » comme médecin généraliste fondatrice. Après
confirmation, le site utilise de façon cohérente **Dr. Oumou** (Chirurgien-Dentiste)
et **Dr. Ngoné** (Médecin Généraliste). Le fichier photo correspondant est
`assets/img/team-ngone.jpg`.

---

## 10. Licence

Contenu et identité visuelle : © Clinique Asma. Code livré pour un usage exclusif
par la clinique. Images d'illustration : Pexels (licence Pexels).
