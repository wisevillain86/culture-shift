const MUTE_KEY = 'cs_audio_muted';
const VOL_KEY = 'cs_audio_vol';
const DEFAULT_VOLUME = 0.92;

/**
 * Ambient Background Audio Controller + Web Audio AnalyserNode
 * Plays ./assets/shift-theme.mp3 on loop with smooth fade-in/out,
 * autoplay-policy gesture unlock, tab-visibility pause/resume,
 * HUD dock equalizer toggle, and real-time audio-reactive energy readout.
 */
export function initAmbientAudio({ onStateChange } = {}) {
  const audio = document.getElementById('bg-audio');
  const toggleBtn = document.getElementById('btn-toggle-audio');
  const stateEl = document.getElementById('audio-state');
  const volSlider = document.getElementById('audio-volume-slider');

  if (!audio) return null;

  audio.loop = true;
  audio.volume = 0;

  let targetVolume = DEFAULT_VOLUME;
  try {
    const savedVol = parseFloat(sessionStorage.getItem(VOL_KEY));
    if (Number.isFinite(savedVol) && savedVol >= 0.05 && savedVol <= 1) {
      targetVolume = savedVol;
    }
  } catch {}
  if (volSlider) volSlider.value = String(Math.round(targetVolume * 100));

  let userMuted = false;
  try {
    userMuted = sessionStorage.getItem(MUTE_KEY) === '1';
  } catch {
    userMuted = false;
  }

  let isPlaying = false;
  let autoplayBlocked = false;
  let fadeRaf = null;
  let wasPlayingBeforeHide = false;

  // Web Audio API Analyser (lazily created on first play)
  let audioCtx = null;
  let analyser = null;
  let freqData = null;

  function ensureAnalyser() {
    if (analyser) {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
      const source = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      analyser = null;
    }
  }

  function updateUI() {
    const active = isPlaying && !userMuted;
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(active));
      toggleBtn.classList.toggle('is-playing', active);
    }
    if (stateEl) {
      stateEl.textContent = active ? 'ON' : 'OFF';
    }
    onStateChange?.({ playing: active, blocked: autoplayBlocked && !userMuted, muted: userMuted });
  }

  function fadeVolume(target, durationMs = 900, onDone) {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const startVol = audio.volume;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));

      if (progress < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        onDone?.();
      }
    }

    fadeRaf = requestAnimationFrame(step);
  }

  async function startAudio({ reset = false, fadeMs = 950 } = {}) {
    if (userMuted) {
      updateUI();
      return false;
    }

    try {
      ensureAnalyser();
      if (reset) {
        try {
          audio.currentTime = 0;
        } catch {}
      }
      await audio.play();
      isPlaying = true;
      autoplayBlocked = false;
      updateUI();
      fadeVolume(targetVolume, fadeMs);
      return true;
    } catch {
      isPlaying = false;
      autoplayBlocked = true;
      updateUI();
      return false;
    }
  }

  function pauseAudio() {
    if (!isPlaying && audio.paused) {
      updateUI();
      return;
    }
    isPlaying = false;
    updateUI();
    fadeVolume(0, 420, () => {
      if (!isPlaying) audio.pause();
    });
  }

  const unlockOnGesture = () => {
    if (userMuted || isPlaying) return;
    startAudio().then((ok) => {
      if (ok) removeGestureListeners();
    });
  };

  function removeGestureListeners() {
    window.removeEventListener('pointerdown', unlockOnGesture, true);
    window.removeEventListener('keydown', unlockOnGesture, true);
    window.removeEventListener('touchstart', unlockOnGesture, true);
  }

  window.addEventListener('pointerdown', unlockOnGesture, true);
  window.addEventListener('keydown', unlockOnGesture, true);
  window.addEventListener('touchstart', unlockOnGesture, true);

  toggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isPlaying && !userMuted) {
      userMuted = true;
      try {
        sessionStorage.setItem(MUTE_KEY, '1');
      } catch {}
      pauseAudio();
    } else {
      userMuted = false;
      try {
        sessionStorage.removeItem(MUTE_KEY);
      } catch {}
      startAudio();
    }
  });

  volSlider?.addEventListener('input', (e) => {
    e.stopPropagation();
    const val = Math.max(0, Math.min(1, Number(volSlider.value) / 100));
    targetVolume = Math.max(0.05, val);
    try {
      sessionStorage.setItem(VOL_KEY, String(targetVolume));
    } catch {}
    if (val === 0) {
      userMuted = true;
      pauseAudio();
    } else {
      userMuted = false;
      if (fadeRaf) {
        cancelAnimationFrame(fadeRaf);
        fadeRaf = null;
      }
      audio.volume = val;
      if (!isPlaying) startAudio({ fadeMs: 200 });
      else updateUI();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      wasPlayingBeforeHide = isPlaying && !userMuted;
      if (wasPlayingBeforeHide) audio.pause();
    } else if (wasPlayingBeforeHide && !userMuted) {
      audio.play().catch(() => {});
    }
  });

  /**
   * Returns normalized { bass, mid, high, overall, bins } for live visualizers.
   * Falls back to a smooth procedural rhythm when audio is muted/idle.
   */
  function getAudioEnergy(nowSec = performance.now() * 0.001) {
    if (analyser && freqData && isPlaying && !audio.paused) {
      analyser.getByteFrequencyData(freqData);
      let bassSum = 0;
      let midSum = 0;
      let highSum = 0;
      for (let i = 0; i < 8; i++) bassSum += freqData[i];
      for (let i = 8; i < 24; i++) midSum += freqData[i];
      for (let i = 24; i < 48; i++) highSum += freqData[i];

      const bass = bassSum / (8 * 255);
      const mid = midSum / (16 * 255);
      const high = highSum / (24 * 255);
      const overall = bass * 0.5 + mid * 0.35 + high * 0.15;
      return { bass, mid, high, overall, bins: freqData, live: true };
    }

    // Subtle procedural heartbeat when muted so HUD visualizers stay kinetic
    const bass = 0.22 + Math.sin(nowSec * 2.4) * 0.12;
    const mid = 0.18 + Math.cos(nowSec * 3.1) * 0.09;
    const high = 0.14 + Math.sin(nowSec * 4.7) * 0.07;
    return { bass, mid, high, overall: (bass + mid + high) / 3, bins: null, live: false };
  }

  updateUI();
  startAudio();

  return {
    ensurePlaying: (opts) => {
      if (!userMuted && !isPlaying) return startAudio(opts);
      return Promise.resolve(isPlaying);
    },
    restartFromStart: () => {
      if (userMuted) return Promise.resolve(false);
      return startAudio({ reset: true, fadeMs: 700 });
    },
    enableAndPlayFromStart: () => {
      userMuted = false;
      try {
        sessionStorage.removeItem(MUTE_KEY);
      } catch {}
      return startAudio({ reset: true, fadeMs: 650 });
    },
    getAudioEnergy
  };
}
