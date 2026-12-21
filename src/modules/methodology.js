import gsap from 'gsap';
import { initMethodologyCanvas } from './methodologyCanvas.js';

const PHASES = {
  insight: {
    code: 'PHASE 01 // DIAGNOSTIC TELEMETRY',
    duration: 'CYCLE: WEEKS 01–02',
    title: '01 // Shift Insight',
    accent: '#62D6C8',
    desc: 'Diagnostic listening, market friction analysis, and cultural mapping. We strip away legacy assumptions to locate the exact tension point where your brand can own the narrative.',
    schematicLabel: 'LIVE SCHEMATIC // CULTURAL RADAR-01',
    coords: 'SIGNAL SCAN // 14 CATEGORY VECTORS',
    confidence: 'CONFIDENCE: 98.4%',
    signals: [
      { label: 'DIAGNOSTIC INPUT', value: 'Audience & Category Friction Audit', tag: 'ACTIVE' },
      { label: 'CULTURAL MAPPING', value: 'White-Space Narrative Positioning', tag: 'LOCKED' },
      { label: 'COMPETITIVE DELTA', value: 'Visual & Verbal Saturation Matrix', tag: '94% FIT' },
      { label: 'PRIMARY OUTPUT', value: 'Executive Shift Thesis & Blueprint', tag: 'DELIVERABLE' }
    ]
  },
  system: {
    code: 'PHASE 02 // ARCHITECTURE & CRAFT',
    duration: 'CYCLE: WEEKS 03–06',
    title: '02 // Shift System',
    accent: '#245BFF',
    desc: 'Kinetic identity generation, system architecture, and production roadmaps. We translate strategic insight into tactile 3D design languages, motion grammar, and living digital systems.',
    schematicLabel: 'LIVE SCHEMATIC // MODULAR MATRIX-02',
    coords: 'DESIGN TOKENS // 6 ACCENT CHANNELS',
    confidence: 'SYSTEM INTEGRITY: 99.7%',
    signals: [
      { label: 'VISUAL ENGINE', value: 'Kinetic Identity & 3D Depth Tokens', tag: 'CORE' },
      { label: 'MOTION GRAMMAR', value: 'Choreographed Scroll & Micro-Physics', tag: '60FPS' },
      { label: 'PROTOTYPING', value: 'Interactive WebGL & Flagship Builds', tag: 'WEBGL' },
      { label: 'PRIMARY OUTPUT', value: 'Production-Ready Design & Code System', tag: 'SHIPPED' }
    ]
  },
  impact: {
    code: 'PHASE 03 // VELOCITY & DISRUPTION',
    duration: 'CYCLE: LAUNCH + ONGOING',
    title: '03 // Shift Impact',
    accent: '#92E571',
    desc: 'High-velocity deployment, performance tracking, and sustained market disruption. We launch with cinematic precision and instrument every touchpoint to compound cultural and commercial lift.',
    schematicLabel: 'LIVE SCHEMATIC // VELOCITY CURVE-03',
    coords: 'TELEMETRY // LIVE CONVERSION FEED',
    confidence: 'LIFT INDEX: +284%',
    signals: [
      { label: 'DEPLOYMENT', value: 'Synchronized Multi-Channel Launch', tag: 'LIVE' },
      { label: 'TELEMETRY', value: 'Real-Time Engagement & Conversion QA', tag: 'TRACKED' },
      { label: 'ITERATION', value: 'Rapid Creative Optimization Sprints', tag: 'AGILE' },
      { label: 'PRIMARY OUTPUT', value: 'Compounding Market Share & Recall', tag: '+284%' }
    ]
  }
};

/**
 * 03 // Methodology Interactive Telemetry Switcher
 */
export function initMethodology({ onPhaseChange, getAudioEnergy } = {}) {
  const shell = document.querySelector('.methodology-shell');
  const tabs = Array.from(document.querySelectorAll('.method-tab'));
  const panel = document.getElementById('method-panel');
  const badgeEl = document.getElementById('method-phase-tag');
  const durationEl = document.getElementById('method-duration');
  const titleEl = document.getElementById('method-title');
  const descEl = document.getElementById('method-desc');
  const signalsEl = document.getElementById('method-signals');
  const schematicEl = document.getElementById('method-schematic');
  const schematicLabelEl = document.getElementById('schematic-label');
  const schematicDotEl = document.getElementById('schematic-dot');
  const coordsEl = document.getElementById('schematic-coords');
  const confidenceEl = document.getElementById('schematic-confidence');

  if (!tabs.length || !panel) return;

  const visualizer = initMethodologyCanvas(schematicEl, { getAudioEnergy });

  function renderPhase(key, animate = true) {
    const data = PHASES[key];
    if (!data) return;

    tabs.forEach((tab) => {
      const isMatch = tab.dataset.phase === key;
      tab.classList.toggle('is-active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });

    panel.setAttribute('aria-labelledby', `tab-${key}`);
    if (shell) shell.style.setProperty('--phase-accent', data.accent);

    const applyContent = () => {
      badgeEl.textContent = data.code;
      badgeEl.style.color = data.accent;
      badgeEl.style.borderColor = `${data.accent}66`;
      badgeEl.style.backgroundColor = `${data.accent}1a`;

      durationEl.textContent = data.duration;
      titleEl.textContent = data.title;
      descEl.textContent = data.desc;
      schematicLabelEl.textContent = data.schematicLabel;
      coordsEl.textContent = data.coords;
      confidenceEl.textContent = data.confidence;
      confidenceEl.style.color = data.accent;

      if (schematicDotEl) {
        schematicDotEl.style.background = data.accent;
        schematicDotEl.style.boxShadow = `0 0 12px ${data.accent}`;
      }

      signalsEl.innerHTML = data.signals
        .map(
          (s) => `
          <div class="signal-box" style="--sig-accent: ${data.accent};">
            <div class="signal-box__top">
              <span class="signal-box__label">${s.label}</span>
              <span class="signal-box__tag">${s.tag}</span>
            </div>
            <span class="signal-box__value">${s.value}</span>
          </div>`
        )
        .join('');

      visualizer?.setPhase(key);
    };

    if (!animate) {
      applyContent();
      return;
    }

    gsap.to(panel, {
      opacity: 0.3,
      y: 6,
      duration: 0.15,
      ease: 'power2.in',
      onComplete: () => {
        applyContent();
        gsap.to(panel, {
          opacity: 1,
          y: 0,
          duration: 0.32,
          ease: 'power3.out'
        });
      }
    });

    onPhaseChange?.(key);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('is-active')) return;
      renderPhase(tab.dataset.phase, true);
    });
  });

  renderPhase('insight', false);
}
