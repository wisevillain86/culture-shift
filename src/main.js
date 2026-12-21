import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initShiftCube } from './modules/shiftCube.js';
import { initReticleCanvas } from './modules/reticleCanvas.js';
import { initEntryGate } from './modules/entryGate.js';
import { initMethodology } from './modules/methodology.js';
import { initServiceModal } from './modules/serviceModal.js';
import { initShiftEmblem } from './modules/emblem.js';
import { initAmbientAudio } from './modules/ambientAudio.js';

gsap.registerPlugin(ScrollTrigger);

/* 1. Mobile 100vh Viewport Clipping Fix (--vh custom property) */
function syncViewportUnit() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}
syncViewportUnit();
window.addEventListener('resize', syncViewportUnit, { passive: true });
window.addEventListener('orientationchange', syncViewportUnit, { passive: true });

/* 2. Lenis Smooth Scroll Engine synchronized with GSAP ScrollTrigger */
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: 'vertical',
  gestureOrientation: 'vertical',
  smoothWheel: true,
  wheelMultiplier: 1,
  touchMultiplier: 1.5
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

/* 3. Ambient Background Video Hardening */
function initBackgroundVideo() {
  const bgVideo = document.getElementById('bg-loop-video');
  if (!bgVideo) return;

  const tryPlay = () => {
    const p = bgVideo.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Retry on first user interaction if Safari low-power mode blocks autoplay
        const unlock = () => {
          bgVideo.play().catch(() => {});
          window.removeEventListener('pointerdown', unlock);
          window.removeEventListener('keydown', unlock);
        };
        window.addEventListener('pointerdown', unlock, { once: true, passive: true });
        window.addEventListener('keydown', unlock, { once: true, passive: true });
      });
    }
  };
  tryPlay();
}

/* 4. Magnetic CTA Pills & 3D Depth Card Tilt Physics */
function initTactileInteractions() {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isTouch || reducedMotion) return;

  // Magnetic pills
  document.querySelectorAll('.magnetic-target').forEach((el) => {
    const strength = 0.22;
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = 'translate3d(0, 0, 0)';
    });
  });

  // 3D depth tilt cards (02 // Capabilities)
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 9;
      const rotX = (0.5 - py) * 9;

      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      card.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-6px)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
    });
  });
}

/* 5. GSAP Scroll Reveals & Active Beat Telemetry Sync */
function initScrollAnimations() {
  const navItems = Array.from(document.querySelectorAll('.beat-nav__item'));
  const dockBeatEl = document.getElementById('dock-beat');
  const dockProgressEl = document.getElementById('dock-progress');

  // Smooth anchor scrolling via Lenis
  document.querySelectorAll('a[href^="#beat-"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.1 });
    });
  });

  // Track active beat across all 5 beats
  document.querySelectorAll('.beat').forEach((section) => {
    const beatId = section.dataset.beatId;
    const beatLabel = section.dataset.beatLabel;

    ScrollTrigger.create({
      trigger: section,
      start: 'top 52%',
      end: 'bottom 52%',
      onEnter: () => setActiveBeat(beatId, beatLabel),
      onEnterBack: () => setActiveBeat(beatId, beatLabel)
    });
  });

  function setActiveBeat(beatId, beatLabel) {
    navItems.forEach((item) => {
      item.classList.toggle('is-active', item.dataset.beat === beatId);
    });
    if (dockBeatEl && beatId && beatLabel) {
      dockBeatEl.textContent = `${beatId} // ${beatLabel.split(' // ')[0]}`;
    }
  }

  // Overall scroll progress telemetry
  ScrollTrigger.create({
    trigger: '#main-content',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      if (dockProgressEl) {
        const pct = Math.round(self.progress * 100);
        dockProgressEl.textContent = `${String(pct).padStart(2, '0')}%`;
      }
    }
  });

  // Reveal headings & content blocks cleanly without layout shift
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    document.querySelectorAll('.beat:not(#beat-01) .reveal-up').forEach((el) => {
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true
        }
      });
    });

    document.querySelectorAll('.capabilities-grid, .services-grid').forEach((grid) => {
      const cards = grid.querySelectorAll('.reveal-card');
      gsap.from(cards, {
        y: 34,
        opacity: 0,
        duration: 0.72,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: grid,
          start: 'top 84%',
          once: true
        }
      });
    });
  }
}

/* 6. Hero Entrance Choreography (called when Entry Gate exits) */
let heroAnimated = false;
function playHeroEntrance() {
  if (heroAnimated) return;
  heroAnimated = true;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  gsap.from('#beat-01 .reveal-up', {
    y: 26,
    opacity: 0,
    duration: 0.85,
    stagger: 0.1,
    ease: 'power3.out',
    clearProps: 'transform,opacity'
  });
}

/* 7. Bottom HUD Dock Controls & Interactive Play Cube Arena */
function initHudControls(cubeController) {
  const crtBtn = document.getElementById('btn-toggle-crt');
  const crtStateEl = document.getElementById('crt-state');

  crtBtn?.addEventListener('click', () => {
    const active = document.body.classList.toggle('crt-active');
    crtBtn.setAttribute('aria-pressed', String(active));
    if (crtStateEl) crtStateEl.textContent = active ? 'ON' : 'OFF';
  });

  const triggerShift = () => {
    cubeController?.shiftLayer({ isUserAction: cubeController?.isPlayMode() });
  };

  document.getElementById('btn-shift-layer')?.addEventListener('click', triggerShift);
  document.getElementById('btn-cube-twist')?.addEventListener('click', triggerShift);

  // Interactive Play Cube Mode
  const playBackdrop = document.getElementById('cube-play-backdrop');
  const playHud = document.getElementById('cube-play-hud');
  const exitBtn = document.getElementById('btn-exit-play');
  const scrambleBtn = document.getElementById('btn-cube-scramble');
  const undoBtn = document.getElementById('btn-cube-undo');
  const solveBtn = document.getElementById('btn-cube-solve');

  function openPlayCube() {
    if (!cubeController || cubeController.isPlayMode()) return;
    playBackdrop.hidden = false;
    playHud.hidden = false;
    document.body.classList.add('is-modal-open');
    lenis.stop();
    cubeController.setPlayMode(true);

    requestAnimationFrame(() => {
      playBackdrop.classList.add('is-open');
      playHud.classList.add('is-open');
    });
  }

  function closePlayCube() {
    if (!cubeController || !cubeController.isPlayMode()) return;
    playBackdrop.classList.remove('is-open');
    playHud.classList.remove('is-open');
    document.body.classList.remove('is-modal-open');
    cubeController.setPlayMode(false);
    lenis.start();

    setTimeout(() => {
      playBackdrop.hidden = true;
      playHud.hidden = true;
    }, 320);
  }

  document.getElementById('btn-hero-play-cube')?.addEventListener('click', openPlayCube);
  document.getElementById('btn-badge-play-cube')?.addEventListener('click', openPlayCube);
  document.getElementById('btn-dock-play-cube')?.addEventListener('click', openPlayCube);
  exitBtn?.addEventListener('click', closePlayCube);

  scrambleBtn?.addEventListener('click', () => cubeController?.scramble(10));
  undoBtn?.addEventListener('click', () => cubeController?.undo());
  solveBtn?.addEventListener('click', () => cubeController?.solve());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cubeController?.isPlayMode()) {
      closePlayCube();
    }
  });
}

/* 8. Beat 05 // Start a Shift Engagement Hub & Interactive Commission Brief */
function initOutroHub() {
  const scopePills = Array.from(document.querySelectorAll('.scope-pill'));
  const mailtoEl = document.getElementById('outro-mailto');
  const copyBtn = document.getElementById('btn-copy-email');
  const copyLabel = document.getElementById('copy-email-label');
  const yearEl = document.getElementById('footer-year');

  const formEl = document.getElementById('commission-form');
  const selectedDisplayEl = document.getElementById('commission-selected-display');
  const nameInput = document.getElementById('brief-name');
  const emailInput = document.getElementById('brief-email');
  const companyInput = document.getElementById('brief-company');
  const timelineInput = document.getElementById('brief-timeline');
  const notesInput = document.getElementById('brief-notes');
  const statusBox = document.getElementById('commission-status');
  const statusText = document.getElementById('commission-status-text');
  const copyBriefBtn = document.getElementById('btn-copy-brief');
  const openMailBriefEl = document.getElementById('btn-open-mail-brief');

  let activeScope = 'Shift Starter ($4,500)';
  let lastFormattedBrief = '';

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  function selectScope(scopeText, { focusForm = false } = {}) {
    activeScope = scopeText || 'Culture Shift Project';
    scopePills.forEach((p) => {
      p.classList.toggle('is-selected', p.dataset.scope === activeScope);
    });
    if (selectedDisplayEl) {
      selectedDisplayEl.textContent = activeScope;
    }
    if (mailtoEl) {
      mailtoEl.href = `mailto:hello@cultureshift.agency?subject=${encodeURIComponent(`SHIFT INQUIRY — ${activeScope}`)}`;
    }
    if (focusForm && formEl) {
      formEl.classList.add('is-highlighted');
      setTimeout(() => formEl.classList.remove('is-highlighted'), 1600);
      const target = document.getElementById('beat-05');
      if (target) lenis.scrollTo(target, { offset: 0, duration: 1.0 });
      setTimeout(() => nameInput?.focus({ preventScroll: true }), 650);
    }
  }

  scopePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      selectScope(pill.dataset.scope || 'Culture Shift Project');
    });
  });

  // Wire Beat 04 Startup & Growth Tier selection buttons directly into Beat 05 form
  document.querySelectorAll('.tier-select-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scope = btn.dataset.selectScope;
      if (scope) selectScope(scope, { focusForm: true });
    });
  });

  // Interactive Commission Form Submit
  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput?.value.trim() || '';
    const email = emailInput?.value.trim() || '';
    const company = companyInput?.value.trim() || 'Independent / Stealth';
    const timeline = timelineInput?.value || 'ASAP';
    const notes = notesInput?.value.trim() || 'No additional notes provided.';

    nameInput?.classList.toggle('is-invalid', !name);
    emailInput?.classList.toggle('is-invalid', !email || !email.includes('@'));

    if (!name || !email || !email.includes('@')) {
      if (!name) nameInput?.focus();
      else emailInput?.focus();
      return;
    }

    lastFormattedBrief = [
      `CULTURE SHIFT — COMMISSION BRIEF`,
      `Package: ${activeScope}`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Company: ${company}`,
      `Timeline: ${timeline}`,
      `Mission Brief: ${notes}`
    ].join('\n');

    const mailtoHref = `mailto:hello@cultureshift.agency?subject=${encodeURIComponent(
      `SHIFT COMMISSION — ${activeScope} (${company})`
    )}&body=${encodeURIComponent(lastFormattedBrief)}`;

    if (openMailBriefEl) openMailBriefEl.href = mailtoHref;
    if (statusText) {
      statusText.textContent = `Brief locked for ${name} (${activeScope}). Our creative directors respond within 48 hours—you can also copy your formatted brief or launch your email client below.`;
    }
    if (statusBox) {
      statusBox.hidden = false;
      statusBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  copyBriefBtn?.addEventListener('click', async () => {
    if (!lastFormattedBrief) return;
    try {
      await navigator.clipboard.writeText(lastFormattedBrief);
      copyBriefBtn.textContent = 'BRIEF COPIED ✓';
    } catch {
      copyBriefBtn.textContent = 'READY TO PASTE';
    }
    setTimeout(() => {
      copyBriefBtn.textContent = 'COPY FULL BRIEF';
    }, 2200);
  });

  copyBtn?.addEventListener('click', async () => {
    const email = 'hello@cultureshift.agency';
    try {
      await navigator.clipboard.writeText(email);
      if (copyLabel) copyLabel.textContent = 'COPIED ✓';
    } catch {
      if (copyLabel) copyLabel.textContent = email;
    }
    setTimeout(() => {
      if (copyLabel) copyLabel.textContent = 'COPY EMAIL';
    }, 2200);
  });

  return { selectScope };
}

/* Bootstrap Platform */
function bootstrap() {
  initShiftEmblem(document.getElementById('shift-emblem'));
  initBackgroundVideo();
  let gateController = null;

  const audioController = initAmbientAudio({
    onStateChange: ({ playing, blocked }) => {
      gateController?.setSoundPromptVisible(!playing && blocked);
    }
  });

  const moveCountEl = document.getElementById('cube-move-count');
  const statusTextEl = document.getElementById('cube-status-text');
  const statusDotEl = document.getElementById('cube-status-dot');
  const undoBtnEl = document.getElementById('btn-cube-undo');

  const cubeController = initShiftCube(document.getElementById('shift-cube-canvas'), {
    getAudioEnergy: audioController?.getAudioEnergy,
    onStateChange: ({ moves, canUndo, solved }) => {
      if (moveCountEl) moveCountEl.textContent = String(moves).padStart(2, '0');
      if (undoBtnEl) undoBtnEl.disabled = !canUndo;
      if (statusTextEl) {
        statusTextEl.textContent = solved
          ? 'SHIFT CUBE // SOLVED STATE'
          : 'SHIFT CUBE // ACTIVE SCRAMBLE';
      }
      if (statusDotEl) {
        statusDotEl.style.background = solved ? 'var(--c-lime)' : 'var(--c-turquoise)';
        statusDotEl.style.boxShadow = solved ? '0 0 12px var(--c-lime)' : '0 0 12px var(--c-turquoise)';
      }
    }
  });
  initReticleCanvas(document.getElementById('reticle-canvas'));

  initMethodology({
    onPhaseChange: () => cubeController?.shiftLayer({ duration: 0.65 }),
    getAudioEnergy: audioController?.getAudioEnergy
  });

  const outroHub = initOutroHub();
  initServiceModal({
    lenis,
    onCommission: (service) => {
      outroHub?.selectScope(service.scopeLabel || service.title, { focusForm: true });
    }
  });
  initTactileInteractions();
  initScrollAnimations();
  initHudControls(cubeController);

  gateController = initEntryGate({
    lenis,
    onGateOpen: ({ isReplay }) => {
      // Start soundtrack right from 00:00 with the intro sequence
      if (isReplay) {
        audioController?.restartFromStart();
      } else {
        audioController?.ensurePlaying({ reset: true, fadeMs: 800 });
      }
    },
    onEnter: () => {
      playHeroEntrance();
      // Signature twist on the 3D cube right as the slogan lands
      setTimeout(() => {
        if (!cubeController?.isPlayMode()) {
          cubeController?.shiftLayer({ axis: 'y', layer: 1, dir: 1, duration: 0.9, record: false });
        }
      }, 650);
      // Keep playing seamlessly if already started in intro; otherwise start from 00:00
      audioController?.ensurePlaying({ reset: true, fadeMs: 800 });
      ScrollTrigger.refresh();
    }
  });

  document.getElementById('btn-intro-sound')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const introVid = document.getElementById('intro-video');
    if (introVid) {
      try {
        introVid.currentTime = 0;
      } catch {}
      introVid.play().catch(() => {});
    }
    audioController?.enableAndPlayFromStart();
  });

  // Zero misalignment once Unbounded, Space Grotesk & JetBrains Mono finish loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh();
    });
  }
}

bootstrap();
