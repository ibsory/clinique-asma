# Architecture, SEO & conversion — Clinique Asma

Document de référence pour la mise en ligne, le suivi et l'évolution du site
`cliniqueasma.sn`.

---

## 1. Positionnement

**Promesse** : une clinique pluridisciplinaire de proximité à Zac Mbao, qui prend
le temps d'écouter, avec un parcours de rendez-vous simple.

**Publics**
1. **Familles de Zac Mbao / Sipres / Mbao / Rufisque** — besoin de proximité, de
   pédiatrie, de médecine générale et de soins dentaires.
2. **Femmes** — suivi gynécologique, grossesse, prévention.
3. **Patients chroniques** — cardiologie, dermatologie, suivi régulier.

**Objectif principal** : générer des demandes de rendez-vous (formulaire,
téléphone, WhatsApp, itinéraire).

**Objectifs secondaires** : notoriété locale, confiance (équipe, avis, photos),
réduction des appels entrants répétitifs (FAQ).

---

## 2. Architecture de l'information

Site **one-page** + pages légales : idéal pour une clinique, car il concentre
l'autorité sur une seule URL et réduit le nombre de clics avant le rendez-vous.

| Ordre | Section | Ancre | Rôle SEO / conversion |
|---|---|---|---|
| 1 | Hero | `#accueil` | Requête principale, adresse, CTA |
| 2 | Bandeau de confiance | — | Rassurer (horaires, urgence, réponse 24 h) |
| 3 | Spécialités (6 cartes + filtres) | `#specialites` | Requêtes « dentiste », « gynécologue »… |
| 4 | La clinique | `#clinique` | Preuve, parcours patient, chiffres |
| 5 | L'équipe | `#equipe` | Entité `Physician`, E-E-A-T |
| 6 | Avis patients | `#avis` | Preuve sociale |
| 7 | Galerie | `#decouvrir` | Ambiance, confiance |
| 8 | FAQ | `#faq` | `FAQPage`, longue traîne |
| 9 | CTA final | — | Dernière conversion |
| 10 | Footer / contact | `#contact` | NAP, carte, horaires |

**Évolutions recommandées** (phase 2) : pages dédiées par spécialité
(`/dentiste-zac-mbao`, `/gynecologue-zac-mbao`…), page « Équipe », articles de
prévention, page « Avis ».

---

## 3. Mots-clés

| Type | Requêtes cibles | Page |
|---|---|---|
| Principal | `clinique Zac Mbao`, `clinique Asma Dakar` | Accueil |
| Secondaires | `médecin Zac Mbao`, `dentiste Zac Mbao`, `gynécologue Dakar`, `pédiatre Zac Mbao` | Accueil + futures pages |
| Locaux | `clinique près rond-point Sipres`, `médecin Mbao`, `dentiste Rufisque` | Accueil, JSON-LD `areaServed` |
| Longue traîne | `prendre rendez-vous dentiste Zac Mbao`, `clinique ouverte samedi Dakar` | FAQ |
| Marque | `Clinique Asma`, `Dr. Oumou dentiste`, `Dr. Ngoné médecin` | Accueil, équipe |

**Title** (58 car.) :
`Clinique Asma — Médecin & Dentiste à Zac Mbao, Dakar`

**Meta description** (156 car.) :
`Clinique Asma à Zac Mbao, près du rond-point Sipres à Dakar : dentiste, gynécologie, pédiatrie, dermatologie, cardiologie et médecine générale. Prenez rendez-vous.`

Règles éditoriales :
- un seul `<h1>` (« Votre santé, avec attention. ») ;
- un `<h2>` par section, `<h3>` pour les cartes ;
- texte en français, ton rassurant, phrases courtes ;
- chaque spécialité nomme la zone géographique dans son environnement proche.

---

## 4. Données structurées (JSON-LD)

Deux blocs dans `index.html` :

1. **`MedicalClinic`** — nom, adresse postale, coordonnées GPS, téléphone, e-mail,
   horaires (`openingHoursSpecification`), spécialités (`medicalSpecialty`),
   zones desservies (`areaServed`), fondatrices (`founder` → `Physician`).
2. **`FAQPage`** — 4 questions/réponses visibles dans la section FAQ.

**Choix assumé : aucun `aggregateRating`.** Le site affiche des avis illustratifs
(noms et initiales) ; publier une note agrégée non vérifiable expose à une
pénalité manuelle Google. ì ajouter uniquement avec de vrais avis Google
vérifiables et une note calculée honnêtement.

ì compléter avant mise en ligne :
- `geo` exact (relevé sur place ou Google Maps) ;
- `logo` et `image` aux bonnes dimensions ;
- `sameAs` vers la fiche Google Business Profile et les réseaux sociaux officiels ;
- `NINEA` / identifiants dans les mentions légales.

---

## 5. SEO local

**NAP** (Nom, Adresse, Téléphone) strictement identique sur :
- le site (header, footer, JSON-LD) ;
- la fiche **Google Business Profile** ;
- annuaires locaux et réseaux sociaux.

Actions prioritaires hors site :
1. Créer / revendiquer la fiche Google Business Profile « Clinique Asma ».
2. Catégorie principale : « Clinique médicale » ; secondaires : dentiste, gynécologue, pédiatre.
3. Ajouter 10–15 photos réelles (façade, accueil, salles, équipe).
4. Demander un avis Google après chaque consultation (QR code à l'accueil).
5. Publier des posts Google (horaires, nouvelles spécialités, prévention).
6. S'assurer que l'itinéraire pointe vers l'entrée exacte, pas seulement Zac Mbao.
7. Citations locales : Pages Jaunes Sénégal, annuaires santé, mairies, partenaires.

---

## 6. Performance

- CSS compilé et minifié par Tailwind v4 (`npm run build:css`) : ~30 ko.
- Zéro dépendance JavaScript runtime ; `main.js` chargé en `defer`.
- Images locales en JPEG, dimensions explicites, `loading="lazy"` hors hero,
  `fetchpriority="high"` sur l'image hero.
- Polices Google avec `preconnect` + `display=swap`.
- Carte Google **non chargée au chargement** (clic requis) : gain de performance
  et conformité vie privée.
- Objectifs Lighthouse : Performance ≥ 90, Accessibilité ≥ 95, SEO = 100.

Optimisations possibles si besoin :
- convertir les images en **WebP/AVIF** (`<picture>`) ;
- servir les polices en local (`woff2`) pour supprimer la dépendance Google ;
- ajouter un cache long (`Cache-Control: max-age=31536000, immutable`) sur
  `assets/` ;
- activer Brotli côté serveur.

---

## 7. Conversion

**Hiérarchie des CTA**
1. `Prendre rendez-vous` (header, hero, spécialités, CTA final, barre mobile).
2. `Appeler` (header desktop, mobile bar, footer).
3. `WhatsApp` (flottant, footer, CTA final).
4. `Ouvrir l'itinéraire` (footer, carte).

**Parcours de réservation** (3 étapes)
1. Spécialité (+ praticien optionnel).
2. Date + créneau (généré selon les horaires, dimanche bloqué, créneaux passés retirés).
3. Coordonnées + consentement → confirmation avec référence.

**Réduction de la friction**
- valeurs pré-remplies via lien : `/?rdv=1&specialite=dentaire` ;
- bouton « Consulter Dr. X » qui ouvre directement la bonne spécialité ;
- repli téléphone si aucun créneau ;
- message de confirmation rassurant (« le secrétariat vous rappelle »).

**Événements à instrumenter** (analytics respectueux, sans cookie publicitaire) :
`booking_open`, `booking_step_1/2/3`, `booking_submit`, `booking_success`,
`phone_click`, `whatsapp_click`, `directions_click`, `map_load`,
`service_filter`, `service_detail_open`.

---

## 8. Accessibilité

- Lien d'évitement, landmarks (`header`, `nav`, `main`, `footer`).
- Focus visible sur tous les éléments interactifs.
- Modales natives `<dialog>` (Échap, piège de focus natif) + fermeture au clic extérieur.
- Accordéon FAQ avec `aria-expanded` / `aria-controls`.
- Carrousel avec boutons nommés, pause au survol/focus, `prefers-reduced-motion`.
- Contenu jamais masqué définitivement si JavaScript est désactivé (`.no-js`).
- Contrastes : texte foncé sur fond clair, texte blanc sur bleu profond.

---

## 9. Feuille de route

**Phase 1 — lancement**
- Remplacer les placeholders (téléphone, e-mail, GPS, NINEA, hébergeur).
- Remplacer les photos par des visuels officiels.
- Brancher l'API (`DEMO_MODE = false`) et tester la réception des demandes.
- Créer la fiche Google Business Profile et demander les premiers avis.

**Phase 2 — 1 à 3 mois**
- Pages dédiées par spécialité (contenu unique de 600–900 mots).
- Page équipe détaillée (parcours, diplômes, langues).
- Articles de prévention (grossesse, diabète, santé bucco-dentaire, dermatologie).
- Suivi Search Console + mensurations locales (appels, itinéraires).

**Phase 3 — 3 à 6 mois**
- Avis Google intégrés (vrais avis uniquement) + `aggregateRating`.
- Prise de rendez-vous avec confirmation automatique SMS/WhatsApp.
- Version anglaise si patientèle expatriée.
- Tableau de bord interne (agenda, statuts, rappels).

---

## 10. Checklist avant mise en ligne

- [ ] Domaine et HTTPS actifs, redirection `www` → racine (ou inverse).
- [ ] `canonical`, `og:url`, `sitemap.xml`, `robots.txt` mis à jour avec le domaine réel.
- [ ] Téléphone, WhatsApp, e-mail vérifiés sur toutes les pages.
- [ ] GPS exact dans le JSON-LD et la carte.
- [ ] Mentions légales complétées (NINEA, hébergeur, directrice de publication).
- [ ] Photos officielles et droits d'image validés.
- [ ] `DEMO_MODE = false` et test réel de bout en bout (demande → rappel).
- [ ] Test mobile (iOS/Android), clavier, lecteur d'écran.
- [ ] Lighthouse ≥ 90 / 95 / 100.
- [ ] Search Console + Bing Webmaster + Google Business Profile connectés.
- [ ] Sauvegarde et politique de conservation des données en place.
