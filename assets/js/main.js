/* ==========================================================================
   Clinique Asma — interactions & micro-animations
   Aucune dépendance externe. Compatible file:// et hébergement statique.
   ========================================================================== */
(() => {
  'use strict';

  // Le hero se révèle à la fin du préchargeur (filet de sécurité : 3,2 s).
  const root = document.documentElement;
  window.setTimeout(() => root.classList.add('is-ready'), 3200);

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     Configuration — à adapter à la mise en production
     ------------------------------------------------------------------------ */
  const CONFIG = {
    apiBase: '/api',
    // Passer à false une fois l'API Node/Express branchée (voir /backend).
    // En mode démonstration, la demande de rendez-vous est simulée côté client.
    DEMO_MODE: true,
    phone: '+221330000000',
    whatsapp: '221770000000'
  };

  const FR_DATE = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const pad = (n) => String(n).padStart(2, '0');

  /* ------------------------------------------------------------------------
     1. Préchargeur
     ------------------------------------------------------------------------ */
  const preloader = $('#preloader');
  const dismissPreloader = () => {
    preloader?.classList.add('is-done');
    // Laisse le voile disparaître avant de lancer l'entrée du hero.
    window.setTimeout(() => root.classList.add('is-ready'), 430);
  };

  window.addEventListener('load', () => window.setTimeout(dismissPreloader, 320));
  // Filet de sécurité : ne jamais bloquer la page si une ressource traîne.
  window.setTimeout(dismissPreloader, 3200);

  /* ------------------------------------------------------------------------
     2. Année du footer
     ------------------------------------------------------------------------ */
  $$('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* ------------------------------------------------------------------------
     3. Header collant, barre de progression, retour en haut
     ------------------------------------------------------------------------ */
  const header = $('#siteHeader');
  const progress = $('#scrollProgress');
  const backToTop = $('#backToTop');
  const navLinks = $$('.nav-link');

  const sections = ['accueil', 'specialites', 'clinique', 'equipe', 'avis', 'faq', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const pageScroll = () => {
    const y = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    header?.classList.toggle('is-stuck', y > 10);
    if (progress) progress.style.transform = `scaleX(${docHeight > 0 ? Math.min(y / docHeight, 1) : 0})`;
    backToTop?.classList.toggle('is-visible', y > 700);

    // Lien de navigation actif
    let current = sections[0];
    sections.forEach((section) => {
      if (section.offsetTop - 150 <= y) current = section;
    });
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', current && link.getAttribute('href') === `#${current.id}`);
    });
  };

  let scrollQueued = false;
  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(() => {
      pageScroll();
      scrollQueued = false;
    });
  }, { passive: true });

  pageScroll();

  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ------------------------------------------------------------------------
     4. Menu mobile
     ------------------------------------------------------------------------ */
  const mobileMenu = $('#mobileMenu');
  const burger = $('#burger');
  const menuClose = $('#menuClose');

  const openMenu = () => {
    if (!mobileMenu) return;
    mobileMenu.classList.add('is-open');
    mobileMenu.removeAttribute('inert');
    mobileMenu.setAttribute('aria-hidden', 'false');
    burger?.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('menu-open');
    window.setTimeout(() => menuClose?.focus(), 120);
  };

  const closeMenu = (restoreFocus = false) => {
    if (!mobileMenu) return;
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    mobileMenu.setAttribute('inert', '');
    burger?.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('menu-open');
    if (restoreFocus) burger?.focus();
  };

  if (mobileMenu) mobileMenu.setAttribute('inert', '');

  burger?.addEventListener('click', () => {
    if (mobileMenu?.classList.contains('is-open')) closeMenu(true);
    else openMenu();
  });
  menuClose?.addEventListener('click', () => closeMenu(true));
  $$('[data-menu-link]').forEach((link) => {
    link.addEventListener('click', () => closeMenu(false));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileMenu?.classList.contains('is-open')) closeMenu(true);
  });

  const syncMenuOnResize = () => {
    if (window.innerWidth >= 1024 && mobileMenu?.classList.contains('is-open')) closeMenu(false);
  };
  window.addEventListener('resize', syncMenuOnResize);

  /* ------------------------------------------------------------------------
     5. Révélations au défilement
     ------------------------------------------------------------------------ */
  const revealItems = $$('[data-reveal]');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealItems.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     6. Compteurs animés
     ------------------------------------------------------------------------ */
  const animateCounter = (el) => {
    const target = Number(el.dataset.counter || 0);
    if (!target) return;

    if (reduceMotion) {
      el.textContent = new Intl.NumberFormat('fr-FR').format(target);
      return;
    }

    const duration = 1500;
    const start = performance.now();
    const formatter = new Intl.NumberFormat('fr-FR');

    const tick = (now) => {
      const progressValue = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progressValue, 3);
      el.textContent = formatter.format(Math.round(target * eased));
      if (progressValue < 1) window.requestAnimationFrame(tick);
    };

    window.requestAnimationFrame(tick);
  };

  const counters = $$('[data-counter]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => counterObserver.observe(el));
  } else {
    counters.forEach((el) => {
      el.textContent = new Intl.NumberFormat('fr-FR').format(Number(el.dataset.counter || 0));
    });
  }

  /* ------------------------------------------------------------------------
     7. Statut d'ouverture (heure de Dakar)
     ------------------------------------------------------------------------ */
  const HOURS = {
    0: null,               // dimanche
    1: [8 * 60, 20 * 60],  // lundi
    2: [8 * 60, 20 * 60],
    3: [8 * 60, 20 * 60],
    4: [8 * 60, 20 * 60],
    5: [8 * 60, 20 * 60],  // vendredi
    6: [9 * 60, 17 * 60]   // samedi
  };
  const DAY_NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

  const formatMinutes = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? `${h}h` : `${h}h${pad(m)}`;
  };

  const getDakarNow = () => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Dakar', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      day: weekdayMap[values.weekday] ?? new Date().getDay(),
      minutes: (Number(values.hour) % 24) * 60 + Number(values.minute)
    };
  };

  const updateOpenStatus = () => {
    const { day, minutes } = getDakarNow();
    const today = HOURS[day];
    let open = false;
    let label = '';

    if (today) {
      const [opens, closes] = today;
      if (minutes >= opens && minutes < closes) {
        open = true;
        label = `Ouvert · jusqu'à ${formatMinutes(closes)}`;
      } else if (minutes < opens) {
        label = `Fermé · ouvre à ${formatMinutes(opens)}`;
      }
    }

    if (!open && !label) {
      // Cherche la prochaine ouverture dans les 7 prochains jours.
      for (let offset = 1; offset <= 7; offset += 1) {
        const next = HOURS[(day + offset) % 7];
        if (next) {
          label = `Fermé · ouvre ${DAY_NAMES[(day + offset) % 7]} à ${formatMinutes(next[0])}`;
          break;
        }
      }
      if (!label) label = 'Fermé';
    }

    $$('[data-open-status]').forEach((el) => { el.textContent = label; });
    $$('[data-open-dot]').forEach((el) => el.classList.toggle('is-closed', !open));
  };

  updateOpenStatus();
  window.setInterval(updateOpenStatus, 60_000);

  /* ------------------------------------------------------------------------
     8. Parallaxe douce du hero
     ------------------------------------------------------------------------ */
  const heroVisual = $('#heroVisual');
  const heroSection = heroVisual?.closest('.hero');

  if (heroVisual && heroSection && finePointer && !reduceMotion) {
    let lightX = 62;
    let lightY = 30;
    let targetX = lightX;
    let targetY = lightY;
    let lightFrame = 0;

    const paintLight = () => {
      lightX += (targetX - lightX) * 0.14;
      lightY += (targetY - lightY) * 0.14;
      heroSection.style.setProperty('--lx', `${lightX.toFixed(2)}%`);
      heroSection.style.setProperty('--ly', `${lightY.toFixed(2)}%`);
      lightFrame = Math.abs(targetX - lightX) + Math.abs(targetY - lightY) > 0.2
        ? window.requestAnimationFrame(paintLight)
        : 0;
    };

    const queueLight = () => {
      if (!lightFrame) lightFrame = window.requestAnimationFrame(paintLight);
    };

    heroSection.addEventListener('pointermove', (event) => {
      const rect = heroSection.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      heroVisual.style.setProperty('--mx', x.toFixed(3));
      heroVisual.style.setProperty('--my', y.toFixed(3));
      heroSection.style.setProperty('--mx', x.toFixed(3));
      heroSection.style.setProperty('--my', y.toFixed(3));
      targetX = ((event.clientX - rect.left) / rect.width) * 100;
      targetY = ((event.clientY - rect.top) / rect.height) * 100;
      queueLight();
    });

    heroSection.addEventListener('pointerleave', () => {
      heroVisual.style.setProperty('--mx', '0');
      heroVisual.style.setProperty('--my', '0');
      heroSection.style.setProperty('--mx', '0');
      heroSection.style.setProperty('--my', '0');
      targetX = 62;
      targetY = 30;
      queueLight();
    });
  }

  /* ------------------------------------------------------------------------
     8b. Halo lumineux qui suit le curseur sur les cartes de spécialité
     ------------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    $$('[data-service-card]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--sx', `${x.toFixed(1)}%`);
        card.style.setProperty('--sy', `${y.toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--sx', '50%');
        card.style.setProperty('--sy', '0%');
      });
    });
  }

  /* ------------------------------------------------------------------------
     8c. Parallaxe douce du collage « La clinique »
     ------------------------------------------------------------------------ */
  const parallaxItems = $$('[data-parallax]');

  if (parallaxItems.length && finePointer && !reduceMotion) {
    let parallaxFrame = 0;

    const updateParallax = () => {
      parallaxFrame = 0;
      const viewport = window.innerHeight;

      parallaxItems.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -80 || rect.top > viewport + 80) return;

        const progress = (rect.top + rect.height / 2 - viewport / 2) / viewport;
        const shift = progress * Number(el.dataset.parallax || 0) * 160;
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      });
    };

    window.addEventListener('scroll', () => {
      if (!parallaxFrame) parallaxFrame = window.requestAnimationFrame(updateParallax);
    }, { passive: true });
    window.addEventListener('resize', updateParallax);
    updateParallax();
  }

  /* ------------------------------------------------------------------------
     9. Inclinaison 3D des cartes équipe
     ------------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty('--rx', (x * 6).toFixed(2));
        card.style.setProperty('--ry', (y * -5).toFixed(2));
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0');
        card.style.setProperty('--ry', '0');
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. Filtres des spécialités
     ------------------------------------------------------------------------ */
  const filterChips = $$('[data-filter]');
  const serviceCards = $$('[data-service-card]');
  const serviceCount = $('#serviceCount');

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filterChips.forEach((item) => item.setAttribute('aria-pressed', 'false'));
      chip.setAttribute('aria-pressed', 'true');

      const filter = chip.dataset.filter;
      let visible = 0;

      serviceCards.forEach((card) => {
        const tags = (card.dataset.tags || '').split(' ');
        const matches = filter === 'all' || tags.includes(filter);
        card.classList.toggle('is-filtered-out', !matches);

        if (matches) {
          visible += 1;
          card.classList.remove('is-entering');
          void card.offsetWidth;
          card.classList.add('is-entering');
        }
      });

      if (serviceCount) serviceCount.textContent = String(visible);
    });
  });

  /* ------------------------------------------------------------------------
     11. Modale « spécialité »
     ------------------------------------------------------------------------ */
  const SERVICES = {
    gynecologie: {
      title: 'Gynécologie',
      kicker: 'Santé de la femme',
      icon: '#i-venus',
      accent: '#d9579b',
      doctor: 'Praticienne partenaire',
      lead: "Un accompagnement attentif à chaque étape de la vie de la femme : adolescence, désir d'enfant, grossesse, ménopause.",
      points: [
        'Suivi de grossesse et consultations prénatales',
        'Consultations gynécologiques et prévention',
        'Dépistage et suivi des infections',
        "Accompagnement de la fertilité et de la ménopause"
      ]
    },
    dentaire: {
      title: 'Cabinet dentaire',
      kicker: 'Santé bucco-dentaire',
      icon: '#i-tooth',
      accent: '#0fa99a',
      doctor: 'Dr. Oumou',
      lead: "Des soins doux et précis, avec des explications claires avant chaque acte. La peur du dentiste n'est pas une fatalité.",
      points: [
        'Soins conservateurs et détartrage',
        'Traitement des caries et des infections',
        "Prothèses et esthétique du sourire",
        "Dentisterie de l'enfant et de l'adulte"
      ]
    },
    dermatologie: {
      title: 'Dermatologie',
      kicker: 'Santé de la peau',
      icon: '#i-sun',
      accent: '#d99a2b',
      doctor: 'Praticien(ne) partenaire',
      lead: 'Acné, eczéma, allergies ou taches : un diagnostic précis et un traitement adapté à votre peau.',
      points: [
        'Consultation dermatologique',
        'Acné, eczéma et psoriasis',
        'Allergies et réactions cutanées',
        'Conseils de soins et dépistage'
      ]
    },
    pediatrie: {
      title: 'Pédiatrie',
      kicker: "Santé de l'enfant",
      icon: '#i-baby',
      accent: '#2f9fdc',
      doctor: 'Dr. Ngoné ou praticien(ne) partenaire',
      lead: 'Un suivi régulier et bienveillant pour grandir sereinement, avec des parents rassurés.',
      points: [
        'Suivi de croissance et développement',
        'Vaccinations et prévention',
        'Infections et maladies courantes',
        'Conseils nutrition et sommeil'
      ]
    },
    cardiologie: {
      title: 'Cardiologie',
      kicker: 'Santé du cœur',
      icon: '#i-heart-pulse',
      accent: '#dd5a63',
      doctor: 'Praticien(ne) partenaire',
      lead: 'Prévenir plutôt que subir : un bilan cardiovasculaire complet et un suivi personnalisé.',
      points: [
        'Consultation de cardiologie',
        'Bilan et dépistage cardiovasculaire',
        "Suivi de l'hypertension artérielle",
        "Prévention et conseils d'hygiène de vie"
      ]
    },
    generale: {
      title: 'Médecine générale',
      kicker: 'Votre médecin de famille',
      icon: '#i-stethoscope',
      accent: '#5872e8',
      doctor: 'Dr. Ngoné',
      lead: "Un interlocuteur de confiance pour les petits maux, les suivis longs et l'orientation vers le bon spécialiste.",
      points: [
        'Consultation de médecine générale',
        'Suivi des maladies chroniques',
        'Certificats et documents médicaux',
        'Orientation vers les spécialités'
      ]
    }
  };

  const serviceDialog = $('#serviceDialog');
  const servicePanel = $('#servicePanel');
  const serviceIcon = $('#serviceDialogIcon use');
  const serviceKicker = $('#serviceDialogKicker');
  const serviceTitle = $('#serviceDialogTitle');
  const serviceLead = $('#serviceDialogLead');
  const serviceList = $('#serviceDialogList');
  const serviceDoctor = $('#serviceDialogDoctor');
  const serviceBook = $('#serviceDialogBook');

  const openService = (id) => {
    const service = SERVICES[id];
    if (!service || !serviceDialog) return;

    servicePanel?.style.setProperty('--accent', service.accent);
    serviceIcon?.setAttribute('href', service.icon);
    if (serviceIcon) serviceIcon.style.color = service.accent;
    if (serviceKicker) serviceKicker.textContent = service.kicker;
    if (serviceTitle) serviceTitle.textContent = service.title;
    if (serviceLead) serviceLead.textContent = service.lead;
    if (serviceDoctor) serviceDoctor.textContent = service.doctor;
    if (serviceBook) serviceBook.dataset.specialty = id;
    if (serviceList) {
      serviceList.innerHTML = service.points.map((point) => (
        `<li class="flex items-start gap-2.5">
          <svg class="icon mt-0.5 h-4 w-4 flex-none" style="color:${service.accent}" aria-hidden="true"><use href="#i-check"/></svg>
          <span>${point}</span>
        </li>`
      )).join('');
    }

    serviceDialog.showModal();
    document.documentElement.classList.add('has-dialog');
  };

  $$('[data-service]').forEach((button) => {
    button.addEventListener('click', () => openService(button.dataset.service));
  });

  $$('[data-specialty-link]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      openService(link.dataset.specialtyLink);
    });
  });

  serviceBook?.addEventListener('click', () => {
    const specialty = serviceBook.dataset.specialty;
    serviceDialog?.close();
    openBooking({ specialty });
  });

  /* ------------------------------------------------------------------------
     12. Témoignages (slider accessible)
     ------------------------------------------------------------------------ */
  const slider = $('#testimonialSlider');
  const track = $('#testimonialTrack');
  const slides = track ? $$('.slide', track) : [];
  const prevButton = $('#testimonialPrev');
  const nextButton = $('#testimonialNext');
  const dotsContainer = $('#testimonialDots');
  const testimonialShell = $('.testimonial-shell');

  let slideIndex = 0;
  let autoplayTimer = null;

  const renderDots = () => {
    if (!dotsContainer || !slides.length) return;
    dotsContainer.innerHTML = slides.map((_, index) => (
      `<button type="button" class="slider-dot${index === 0 ? ' is-active' : ''}" role="tab" aria-label="Témoignage ${index + 1}" aria-selected="${index === 0}" data-dot="${index}"></button>`
    )).join('');

    $$('.slider-dot', dotsContainer).forEach((dot) => {
      dot.addEventListener('click', () => {
        goToSlide(Number(dot.dataset.dot));
        restartAutoplay();
      });
    });
  };

  const goToSlide = (index) => {
    if (!slides.length) return;
    slideIndex = (index + slides.length) % slides.length;
    if (track) track.style.transform = `translateX(-${slideIndex * 100}%)`;
    $$('.slider-dot', dotsContainer || document).forEach((dot, i) => {
      dot.classList.toggle('is-active', i === slideIndex);
      dot.setAttribute('aria-selected', String(i === slideIndex));
    });
  };

  const stopAutoplay = () => {
    if (autoplayTimer) window.clearInterval(autoplayTimer);
    autoplayTimer = null;
  };

  const startAutoplay = () => {
    if (reduceMotion || slides.length < 2) return;
    stopAutoplay();
    autoplayTimer = window.setInterval(() => goToSlide(slideIndex + 1), 7000);
  };

  const restartAutoplay = () => {
    stopAutoplay();
    startAutoplay();
  };

  prevButton?.addEventListener('click', () => { goToSlide(slideIndex - 1); restartAutoplay(); });
  nextButton?.addEventListener('click', () => { goToSlide(slideIndex + 1); restartAutoplay(); });

  testimonialShell?.addEventListener('mouseenter', stopAutoplay);
  testimonialShell?.addEventListener('mouseleave', startAutoplay);
  testimonialShell?.addEventListener('focusin', stopAutoplay);
  testimonialShell?.addEventListener('focusout', startAutoplay);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAutoplay();
    else startAutoplay();
  });

  if (slider) {
    let pointerStartX = null;

    slider.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return;
      pointerStartX = event.clientX;
    });

    slider.addEventListener('pointerup', (event) => {
      if (pointerStartX === null) return;
      const delta = event.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(delta) < 40) return;
      goToSlide(slideIndex + (delta < 0 ? 1 : -1));
      restartAutoplay();
    });

    slider.addEventListener('pointercancel', () => { pointerStartX = null; });
  }

  renderDots();
  startAutoplay();

  /* ------------------------------------------------------------------------
     13. Fermeture générique des modales
     ------------------------------------------------------------------------ */
  const syncDialogState = () => {
    document.documentElement.classList.toggle('has-dialog', $$('dialog[open]').length > 0);
  };

  $$('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => button.closest('dialog')?.close());
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', syncDialogState);
  });

  /* ------------------------------------------------------------------------
     14. Toasts
     ------------------------------------------------------------------------ */
  const toastEl = $('#toast');
  const toastMessage = $('#toastMessage');
  let toastTimer = null;

  function toast(message) {
    if (!toastEl || !toastMessage) return;
    toastMessage.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 3600);
  }

  $$('[data-placeholder-link]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      toast("Lien à connecter : ajoutez l'URL officielle de la clinique.");
    });
  });

  /* ------------------------------------------------------------------------
     15. Prise de rendez-vous (wizard 3 étapes)
     ------------------------------------------------------------------------ */
  const bookingDialog = $('#bookingDialog');
  const bookingForm = $('#bookingForm');
  const bookingFormWrap = $('#bookingFormWrap');
  const bookingProgress = bookingFormWrap ? $('ol', bookingFormWrap) : null;
  const bookingSuccess = $('#bookingSuccess');
  const specialtySelect = $('#bookingSpecialty');
  const doctorSelect = $('#bookingDoctor');
  const dateInput = $('#bookingDate');
  const timeSlots = $('#timeSlots');
  const slotsHint = $('#slotsHint');
  const bookingNextButton = $('#bookingNext');
  const bookingBackButton = $('#bookingBack');
  const bookingSubmitButton = $('#bookingSubmit');
  const stepIndicators = $$('[data-step-indicator]');
  const stepPanels = $$('.booking-step');

  const SPECIALTY_LABELS = {
    gynecologie: 'Gynécologie',
    dentaire: 'Cabinet dentaire',
    dermatologie: 'Dermatologie',
    pediatrie: 'Pédiatrie',
    cardiologie: 'Cardiologie',
    generale: 'Médecine générale'
  };

  const DOCTORS = {
    gynecologie: ['Praticienne partenaire'],
    dentaire: ['Dr. Oumou'],
    dermatologie: ['Praticien(ne) partenaire'],
    pediatrie: ['Dr. Ngoné', 'Praticien(ne) partenaire'],
    cardiologie: ['Praticien(ne) partenaire'],
    generale: ['Dr. Ngoné']
  };

  let currentStep = 1;
  let selectedTime = '';
  let submitting = false;
  let slotRequestId = 0;

  const toISODate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const parseISODate = (value) => new Date(`${value}T12:00:00`);
  const capitalize = (value) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : value);

  const today = new Date();
  const todayISO = toISODate(today);
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 90);

  if (dateInput) {
    dateInput.min = todayISO;
    dateInput.max = toISODate(maxDate);
  }

  const setFieldError = (fieldId, message) => {
    const field = document.getElementById(fieldId);
    const error = document.querySelector(`[data-error-for="${fieldId}"]`);
    field?.classList.toggle('is-invalid', Boolean(message));
    field?.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (error) error.textContent = message || '';
  };

  const clearErrors = (fields) => fields.forEach((id) => setFieldError(id, ''));

  const populateDoctors = () => {
    if (!doctorSelect) return;
    const previous = doctorSelect.value;
    const list = DOCTORS[specialtySelect?.value] || [];
    doctorSelect.innerHTML = '<option value="">Peu importe / à définir</option>' +
      list.map((name) => `<option value="${name}">${name}</option>`).join('');
    if (list.includes(previous)) doctorSelect.value = previous;
  };

  const updateSummary = () => {
    const dateValue = dateInput?.value || '';
    const specialtyLabel = specialtySelect?.value ? SPECIALTY_LABELS[specialtySelect.value] : 'À définir';
    const doctorLabel = doctorSelect?.value || 'À définir';
    const dateLabel = dateValue ? capitalize(FR_DATE.format(parseISODate(dateValue))) : 'À définir';
    const timeLabel = selectedTime ? selectedTime.replace(':', 'h') : 'À définir';

    const values = {
      specialty: specialtyLabel,
      doctor: doctorLabel,
      date: dateLabel,
      time: timeLabel
    };

    Object.entries(values).forEach(([key, value]) => {
      $$(`[data-summary="${key}"]`).forEach((el) => { el.textContent = value; });
    });
  };

  const showStep = (stepNumber, focusField = false) => {
    currentStep = stepNumber;

    stepPanels.forEach((panel) => {
      panel.classList.toggle('is-active', Number(panel.dataset.step) === stepNumber);
    });

    stepIndicators.forEach((indicator) => {
      const index = Number(indicator.dataset.stepIndicator);
      indicator.classList.toggle('is-active', index === stepNumber);
      indicator.classList.toggle('is-done', index < stepNumber);
    });

    bookingBackButton?.classList.toggle('invisible', stepNumber === 1);
    bookingNextButton?.classList.toggle('hidden', stepNumber === 3);
    bookingSubmitButton?.classList.toggle('hidden', stepNumber !== 3);

    updateSummary();

    if (focusField) {
      const panel = stepPanels.find((item) => Number(item.dataset.step) === stepNumber);
      const firstField = panel ? $('input:not([type="checkbox"]), select, textarea', panel) : null;
      window.setTimeout(() => firstField?.focus({ preventScroll: true }), 120);
    }
  };

  const getSlotTimes = (dateValue) => {
    const date = parseISODate(dateValue);
    const day = date.getDay();
    if (day === 0) return [];

    const [opens, closes] = day === 6 ? [9 * 60, 17 * 60] : [8 * 60, 20 * 60];
    const times = [];
    for (let minutes = opens; minutes < closes; minutes += 30) {
      times.push(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`);
    }
    return times;
  };

  const hashString = (value) => {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash * 31 + value.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  };

  const slotIsAvailable = (dateValue, time) => {
    const seed = hashString(`${dateValue}-${time}`);
    if (seed % 7 === 0 || seed % 13 === 0) return false;

    if (dateValue === todayISO) {
      const now = new Date();
      const minutes = now.getHours() * 60 + now.getMinutes() + 60;
      const [hours, mins] = time.split(':').map(Number);
      if (hours * 60 + mins <= minutes) return false;
    }
    return true;
  };

  const renderSlots = (slots) => {
    if (!timeSlots) return;
    if (!slots.length) {
      timeSlots.innerHTML = `
        <div class="col-span-full rounded-xl bg-sand px-4 py-5 text-center">
          <p class="text-[0.78rem] font-semibold text-ink">Aucun créneau ce jour-là.</p>
          <p class="mt-1 text-[0.7rem] text-mist">Appelez-nous, nous chercherons une solution avec vous.</p>
          <a href="tel:${CONFIG.phone}" class="mt-2 inline-flex text-[0.74rem] font-semibold text-brand-700">+221 33 000 00 00</a>
        </div>`;
      slotsHint.textContent = 'Aucun créneau disponible';
      return;
    }

    const availableCount = slots.filter((slot) => slot.available).length;
    slotsHint.textContent = availableCount === 1 ? '1 créneau disponible' : `${availableCount} créneaux disponibles`;

    timeSlots.innerHTML = slots.map((slot) => `
      <button type="button" class="slot-btn" data-time="${slot.time}" ${slot.available ? '' : 'disabled'} aria-pressed="false">
        ${slot.time.replace(':', 'h')}
      </button>`).join('');
  };

  const localSlots = (dateValue) => getSlotTimes(dateValue).map((time) => ({
    time,
    available: slotIsAvailable(dateValue, time)
  }));

  const loadSlots = async (dateValue) => {
    if (!timeSlots) return;
    const requestId = ++slotRequestId;
    selectedTime = '';
    updateSummary();
    setFieldError('bookingTime', '');

    if (!dateValue) {
      timeSlots.innerHTML = '<p class="col-span-full rounded-xl bg-sand px-4 py-6 text-center text-[0.76rem] text-mist">Choisissez une date pour voir les horaires.</p>';
      slotsHint.textContent = "Sélectionnez d'abord une date";
      return;
    }

    const date = parseISODate(dateValue);
    if (date.getDay() === 0) {
      renderSlots([]);
      return;
    }

    if (CONFIG.DEMO_MODE) {
      renderSlots(localSlots(dateValue));
      return;
    }

    timeSlots.innerHTML = '<p class="col-span-full rounded-xl bg-sand px-4 py-6 text-center text-[0.76rem] text-mist">Chargement des créneaux…</p>';

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1800);

    try {
      const query = new URLSearchParams({ date: dateValue, specialty: specialtySelect?.value || '' });
      const response = await fetch(`${CONFIG.apiBase}/appointments/availability?${query}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Availability unavailable');
      const data = await response.json();
      if (requestId !== slotRequestId) return;
      renderSlots(Array.isArray(data.slots) && data.slots.length ? data.slots : localSlots(dateValue));
    } catch (error) {
      if (requestId !== slotRequestId) return;
      renderSlots(localSlots(dateValue));
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const validateStep = (stepNumber) => {
    let valid = true;

    if (stepNumber === 1) {
      if (!specialtySelect?.value) {
        setFieldError('bookingSpecialty', 'Veuillez choisir une spécialité.');
        valid = false;
      } else {
        setFieldError('bookingSpecialty', '');
      }
    }

    if (stepNumber === 2) {
      const dateValue = dateInput?.value || '';
      if (!dateValue) {
        setFieldError('bookingDate', 'Veuillez choisir une date.');
        valid = false;
      } else {
        const date = parseISODate(dateValue);
        if (date.getDay() === 0) {
          setFieldError('bookingDate', 'La clinique est fermée le dimanche.');
          valid = false;
        } else if (dateValue < todayISO) {
          setFieldError('bookingDate', 'Veuillez choisir une date à venir.');
          valid = false;
        } else {
          setFieldError('bookingDate', '');
        }
      }

      if (!selectedTime) {
        setFieldError('bookingTime', 'Veuillez sélectionner un créneau horaire.');
        valid = false;
      } else {
        setFieldError('bookingTime', '');
      }
    }

    if (stepNumber === 3) {
      const firstName = ($('#firstName')?.value || '').trim();
      const lastName = ($('#lastName')?.value || '').trim();
      const phone = ($('#phone')?.value || '').trim();
      const email = ($('#email')?.value || '').trim();
      const consent = $('#consent');
      const digits = phone.replace(/\D/g, '');

      const checks = [
        ['firstName', firstName.length >= 2, 'Indiquez votre prénom.'],
        ['lastName', lastName.length >= 2, 'Indiquez votre nom.'],
        ['phone', /^(221)?(7[05678]\d{7}|3[03]\d{7})$/.test(digits), 'Indiquez un numéro valide (ex. +221 77 000 00 00).'],
        ['email', !email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email), 'Vérifiez votre adresse e-mail.'],
        ['consent', Boolean(consent?.checked), "Merci d'accepter l'utilisation de vos informations."]
      ];

      checks.forEach(([field, ok, message]) => {
        setFieldError(field, ok ? '' : message);
        if (!ok) valid = false;
      });
    }

    return valid;
  };

  const resetBooking = () => {
    bookingForm?.reset();
    selectedTime = '';
    slotRequestId += 1;
    if (dateInput) dateInput.value = '';
    if (timeSlots) {
      timeSlots.innerHTML = '<p class="col-span-full rounded-xl bg-sand px-4 py-6 text-center text-[0.76rem] text-mist">Choisissez une date pour voir les horaires.</p>';
    }
    if (slotsHint) slotsHint.textContent = "Sélectionnez d'abord une date";

    $$('.field-error').forEach((el) => { el.textContent = ''; });
    $$('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    $$('.slot-btn').forEach((el) => el.classList.remove('is-selected'));

    bookingForm?.classList.remove('hidden');
    bookingProgress?.classList.remove('hidden');
    bookingSuccess?.classList.add('hidden');

    populateDoctors();
    showStep(1);
    updateSummary();
  };

  function openBooking(options = {}) {
    if (!bookingDialog) return;
    resetBooking();

    if (options.specialty && SPECIALTY_LABELS[options.specialty]) {
      if (specialtySelect) specialtySelect.value = options.specialty;
      populateDoctors();
    }
    if (options.doctor && doctorSelect) {
      const exists = Array.from(doctorSelect.options).some((option) => option.value === options.doctor);
      if (!exists) {
        doctorSelect.insertAdjacentHTML('beforeend', `<option value="${options.doctor}">${options.doctor}</option>`);
      }
      doctorSelect.value = options.doctor;
    }

    updateSummary();
    bookingDialog.showModal();
    document.documentElement.classList.add('has-dialog');
  }

  $$('[data-open-booking]').forEach((button) => {
    button.addEventListener('click', () => {
      openBooking({
        specialty: button.dataset.specialty || '',
        doctor: button.dataset.doctor || ''
      });
    });
  });

  specialtySelect?.addEventListener('change', () => {
    populateDoctors();
    setFieldError('bookingSpecialty', '');
    updateSummary();
    if (dateInput?.value) loadSlots(dateInput.value);
  });

  doctorSelect?.addEventListener('change', updateSummary);

  dateInput?.addEventListener('change', () => {
    setFieldError('bookingDate', '');
    loadSlots(dateInput.value);
    updateSummary();
  });

  timeSlots?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-time]');
    if (!button || button.disabled) return;

    selectedTime = button.dataset.time;
    $$('.slot-btn', timeSlots).forEach((slot) => {
      const isSelected = slot === button;
      slot.classList.toggle('is-selected', isSelected);
      slot.setAttribute('aria-pressed', String(isSelected));
    });
    setFieldError('bookingTime', '');
    updateSummary();
  });

  bookingNextButton?.addEventListener('click', () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < 3) showStep(currentStep + 1, true);
  });

  bookingBackButton?.addEventListener('click', () => {
    if (currentStep > 1) showStep(currentStep - 1, true);
  });

  bookingForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting || !validateStep(3)) return;

    const payload = {
      specialty: specialtySelect?.value || '',
      doctor: doctorSelect?.value || null,
      date: dateInput?.value || '',
      time: selectedTime,
      patient: {
        firstName: ($('#firstName')?.value || '').trim(),
        lastName: ($('#lastName')?.value || '').trim(),
        phone: ($('#phone')?.value || '').trim(),
        email: ($('#email')?.value || '').trim() || null
      },
      reason: ($('#message')?.value || '').trim() || null,
      consent: Boolean($('#consent')?.checked),
      source: 'site-web',
      locale: 'fr-SN'
    };

    const originalLabel = bookingSubmitButton?.innerHTML || '';
    submitting = true;
    if (bookingSubmitButton) {
      bookingSubmitButton.disabled = true;
      bookingSubmitButton.classList.add('opacity-70');
      bookingSubmitButton.textContent = 'Envoi en cours…';
    }

    try {
      if (!CONFIG.DEMO_MODE) {
        const response = await fetch(`${CONFIG.apiBase}/appointments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || 'Envoi impossible');
        }
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 850));
      }

      showBookingSuccess(payload);
    } catch (error) {
      toast(`L'envoi a échoué. Appelez-nous au ${CONFIG.phone.replace('+221', '+221 ')}.`);
    } finally {
      submitting = false;
      if (bookingSubmitButton) {
        bookingSubmitButton.disabled = false;
        bookingSubmitButton.classList.remove('opacity-70');
        bookingSubmitButton.innerHTML = originalLabel;
      }
    }
  });

  const showBookingSuccess = (payload) => {
    if (!bookingSuccess) return;

    const name = payload.patient.firstName;
    const specialtyLabel = SPECIALTY_LABELS[payload.specialty] || payload.specialty;
    const dateLabel = capitalize(FR_DATE.format(parseISODate(payload.date)));

    const nameEl = $('#successName');
    const specialtyEl = $('#successSpecialty');
    const dateEl = $('#successDate');
    const timeEl = $('#successTime');

    if (nameEl) nameEl.textContent = name;
    if (specialtyEl) specialtyEl.textContent = specialtyLabel;
    if (dateEl) dateEl.textContent = dateLabel;
    if (timeEl) timeEl.textContent = payload.time.replace(':', 'h');

    bookingForm?.classList.add('hidden');
    bookingProgress?.classList.add('hidden');
    bookingSuccess.classList.remove('hidden');

    const panel = bookingDialog ? $('.dialog-panel', bookingDialog) : null;
    if (panel) panel.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    bookingSuccess.focus?.();
  };

  bookingDialog?.addEventListener('close', () => {
    window.setTimeout(resetBooking, 180);
  });

  // Pré-remplissage depuis une campagne ou un lien WhatsApp : /?rdv=1&specialite=dentaire
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('rdv') === '1') {
    const requestedSpecialty = urlParams.get('specialite') || '';
    window.setTimeout(() => {
      openBooking({ specialty: SERVICES[requestedSpecialty] ? requestedSpecialty : '' });
    }, 700);
  }

  /* ------------------------------------------------------------------------
     16. Galerie & lightbox
     ------------------------------------------------------------------------ */
  const lightbox = $('#lightboxDialog');
  const lightboxImage = $('#lightboxImage');
  const lightboxCaption = $('#lightboxCaption');
  const galleryButtons = $$('.marquee-group:first-child [data-lightbox]');
  let lightboxIndex = 0;

  const showLightboxImage = (index) => {
    if (!galleryButtons.length || !lightboxImage) return;
    lightboxIndex = (index + galleryButtons.length) % galleryButtons.length;
    const button = galleryButtons[lightboxIndex];
    const image = $('img', button);
    lightboxImage.src = button.dataset.full || image?.src || '';
    lightboxImage.alt = image?.alt || button.dataset.caption || 'Photo de la Clinique Asma';
    if (lightboxCaption) lightboxCaption.textContent = button.dataset.caption || 'Clinique Asma';
  };

  galleryButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      showLightboxImage(index);
      lightbox?.showModal();
      document.documentElement.classList.add('has-dialog');
    });
  });

  $('#lightboxPrev')?.addEventListener('click', () => showLightboxImage(lightboxIndex - 1));
  $('#lightboxNext')?.addEventListener('click', () => showLightboxImage(lightboxIndex + 1));

  lightbox?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') showLightboxImage(lightboxIndex - 1);
    if (event.key === 'ArrowRight') showLightboxImage(lightboxIndex + 1);
  });

  /* ------------------------------------------------------------------------
     17. FAQ (accordéon accessible)
     ------------------------------------------------------------------------ */
  const faqItems = $$('.faq-item');

  faqItems.forEach((item) => {
    const question = $('.faq-question', item);
    question?.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');

      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        $('.faq-question', other)?.setAttribute('aria-expanded', 'false');
      });

      if (!isOpen) {
        item.classList.add('is-open');
        question.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ------------------------------------------------------------------------
     18. Carte Google Maps « click-to-load »
     ------------------------------------------------------------------------ */
  $$('[data-load-map]').forEach((button) => {
    button.addEventListener('click', () => {
      const shell = button.closest('.map-shell');
      if (!shell || shell.classList.contains('is-loaded')) return;

      const iframe = document.createElement('iframe');
      iframe.className = 'map-frame';
      iframe.title = 'Carte de localisation de la Clinique Asma à Zac Mbao, Dakar';
      iframe.src = button.dataset.src || '';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      iframe.setAttribute('allowfullscreen', '');

      shell.appendChild(iframe);
      shell.classList.add('is-loaded');

      const placeholder = $('.map-placeholder', shell);
      if (placeholder) {
        placeholder.setAttribute('inert', '');
        placeholder.setAttribute('aria-hidden', 'true');
      }
    });
  });

  /* ------------------------------------------------------------------------
     19. Petites attentions
     ------------------------------------------------------------------------ */
  // Lien de réservation directe depuis les cartes de spécialité du footer.
  $$('a[href^="tel:"]').forEach((link) => {
    link.addEventListener('click', () => {
      // Laisse le système gérer l'appel ; rien à bloquer.
    });
  });

  // Astuce typographique : resserre le point final des grands titres
  // (l'avance du point est très large dans Plus Jakarta Sans).
  $$('h1, h2, h3').forEach((heading) => {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let lastNode = null;
    while (walker.nextNode()) {
      if (walker.currentNode.textContent.trim()) lastNode = walker.currentNode;
    }
    if (!lastNode) return;

    const text = lastNode.textContent;
    const match = text.match(/^(.*)\.(\s*)$/s);
    if (!match) return;

    const dot = document.createElement('span');
    dot.className = 'tight-dot';
    dot.textContent = '.';
    lastNode.textContent = match[1];
    lastNode.parentNode.insertBefore(dot, lastNode.nextSibling);
  });

  // Si les images locales ne sont pas encore disponibles, évite un espace vide disgracieux.
  $$('img').forEach((image) => {
    image.addEventListener('error', () => {
      image.style.opacity = '0';
    });
  });

})();
