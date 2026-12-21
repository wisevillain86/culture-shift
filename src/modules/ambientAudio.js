const MUTE_KEY = 'cs_audio_muted';
const VOL_KEY = 'cs_audio_vol_v2';
const DEFAULT_SLIDER = 0.92;
const MAX_GAIN_BOOST = 2.4; // +7.6 dB studio boost into soft limiter (zero clipping)
const START_DELAY_MS = 1500; // 1.5s cinematic delay when site/intro starts

/**
 * Ambient Background Audio Controller + Web Audio Gain Boost & Limiter + AnalyserNode
 * Plays ./assets/shift-theme.mp3 on loop with broadcast-level loudness,
 * soft dynamics limiter, autoplay-policy gesture unlock, tab-visibility pause/resume,
 * HUD dock equalizer + volume slider, and real-time audio-reactive energy readout.
 */
export function initAmbientAudio({ onStateChange } = {}) {
  const audio = document.getElementById('bg-audio');
  const toggleBtn = document.getElementById('btn-toggle-audio');
  const stateEl = document.getElementById('audio-state');
  const volSlider = document.getElementById('audio-volume-slider');

  if (!audio) return null;

  audio.loop = true;
  audio.volume = 1.0;

  let userMuted = false;
  try {
    userMuted = sessionStorage.getItem(MUTE_KEY) === '1';
  } catch {
    userMuted = false;
  }

  let sliderLevel = DEFAULT_SLIDER;
  try {
    const saved = parseFloat(sessionStorage.getItem(VOL_KEY));
    if (Number.isFinite(saved) && saved >= 0.05 && saved <= 1) {
      sliderLevel = saved;
    }
  } catch {}
  if (volSlider) volSlider.value = String(Math.round(sliderLevel * 100));

  let isPlaying = false;
  let autoplayBlocked = false;
  let fadeRaf = null;
  let startDelayTimer = null;
  let wasPlayingBeforeHide = false;

  function clearStartDelay() {
    if (startDelayTimer) {
      clearTimeout(startDelayTimer);
      startDelayTimer = null;
    }
  }

  // Web Audio API Graph: source -> gainNode (boost) -> limiter -> analyser -> destination
  let audioCtx = null;
  let gainNode = null;
  let analyser = null;
  let freqData = null;

  function ensureAudioGraph() {
    if (analyser && gainNode) {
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

      gainNode = audioCtx.createGain();
      gainNode.gain.setValueAtTime(0.001, audioCtx.currentTime);

      // Soft broadcast limiter so boosted gain stays loud & punchy without clipping
      const limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-2.5, audioCtx.currentTime);
      limiter.knee.setValueAtTime(6, audioCtx.currentTime);
      limiter.ratio.setValueAtTime(12, audioCtx.currentTime);
      limiter.attack.setValueAtTime(0.003, audioCtx.currentTime);
      limiter.release.setValueAtTime(0.12, audioCtx.currentTime);

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;

      source.connect(gainNode);
      gainNode.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(audioCtx.destination);

      freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      gainNode = null;
      analyser = null;
    }
  }

  function targetGain() {
    return Math.max(0, Math.min(MAX_GAIN_BOOST, sliderLevel * MAX_GAIN_BOOST));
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

  function applyGain(target, durationMs = 600, onDone) {
    if (gainNode && audioCtx) {
      const now = audioCtx.currentTime;
      const end = now + Math.max(0.02, durationMs / 1000);
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.linearRampToValueAtTime(Math.max(0.0001, target), end);
      audio.volume = 1.0;
      if (onDone) setTimeout(onDone, durationMs + 20);
      return;
    }

    // Fallback if Web Audio API is unavailable
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const clamped = Math.max(0, Math.min(1, target));
    const startVol = audio.volume;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      audio.volume = Math.max(0, Math.min(1, startVol + (clamped - startVol) * eased));

      if (progress < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        onDone?.();
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }

  async function startAudio({ reset = false, fadeMs = 700 } = {}) {
    clearStartDelay();
    if (userMuted) {
      updateUI();
      return false;
    }

    try {
      ensureAudioGraph();
      if (audioCtx && audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      if (reset) {
        try {
          audio.currentTime = 0;
        } catch {}
      }
      audio.volume = 1.0;
      await audio.play();
      isPlaying = true;
      autoplayBlocked = false;
      updateUI();
      applyGain(targetGain(), fadeMs);
      return true;
    } catch {
      isPlaying = false;
      autoplayBlocked = true;
      updateUI();
      return false;
    }
  }

  function pauseAudio() {
    clearStartDelay();
    if (!isPlaying && audio.paused) {
      updateUI();
      return;
    }
    isPlaying = false;
    updateUI();
    applyGain(0, 320, () => {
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
    sliderLevel = Math.max(0.05, val);
    try {
      sessionStorage.setItem(VOL_KEY, String(sliderLevel));
    } catch {}
    if (val === 0) {
      userMuted = true;
      pauseAudio();
    } else {
      userMuted = false;
      if (!isPlaying) {
        startAudio({ fadeMs: 150 });
      } else {
        applyGain(targetGain(), 60);
        updateUI();
      }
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

    const bass = 0.22 + Math.sin(nowSec * 2.4) * 0.12;
    const mid = 0.18 + Math.cos(nowSec * 3.1) * 0.09;
    const high = 0.14 + Math.sin(nowSec * 4.7) * 0.07;
    return { bass, mid, high, overall: (bass + mid + high) / 3, bins: null, live: false };
  }

  function scheduleDelayedStart({ delayMs = START_DELAY_MS, reset = true, fadeMs = 1100 } = {}) {
    clearStartDelay();
    if (userMuted) {
      updateUI();
      return;
    }
    startDelayTimer = setTimeout(() => {
      startDelayTimer = null;
      if (!userMuted && !isPlaying) {
        startAudio({ reset, fadeMs });
      }
    }, delayMs);
  }

  updateUI();
  scheduleDelayedStart({ delayMs: START_DELAY_MS, reset: true, fadeMs: 1100 });

  return {
    ensurePlaying: (opts) => {
      if (!userMuted && !isPlaying) return startAudio(opts);
      return Promise.resolve(isPlaying);
    },
    scheduleDelayedStart,
    restartFromStart: ({ delayMs = START_DELAY_MS } = {}) => {
      if (userMuted) return Promise.resolve(false);
      if (delayMs > 0) {
        pauseAudio();
        scheduleDelayedStart({ delayMs, reset: true, fadeMs: 900 });
        return Promise.resolve(true);
      }
      return startAudio({ reset: true, fadeMs: 600 });
    },
    enableAndPlayFromStart: () => {
      userMuted = false;
      try {
        sessionStorage.removeItem(MUTE_KEY);
      } catch {}
      return startAudio({ reset: true, fadeMs: 550 });
    },
    getAudioEnergy
  };
}
