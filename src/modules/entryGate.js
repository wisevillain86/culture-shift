const SESSION_KEY = 'cs_intro_seen';

function formatTimecode(seconds) {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const hundredths = Math.floor((safe % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

/**
 * 00 // Entry Gate (#intro-gate)
 * Manages shift-intro.mp4 playback, Lenis scroll lock, sessionStorage persistence,
 * Safari low-power fallback, stall recovery watchdog, SKIP [ESC], ENTER SITE, and REPLAY INTRO.
 */
export function initEntryGate({ lenis, onEnter, onGateOpen }) {
  const gate = document.getElementById('intro-gate');
  const video = document.getElementById('intro-video');
  const tapPlayBtn = document.getElementById('intro-tap-play');
  const soundBtn = document.getElementById('btn-intro-sound');
  const skipBtn = document.getElementById('btn-skip-intro');
  const enterBtn = document.getElementById('btn-enter-site');
  const replayBtn = document.getElementById('btn-replay-intro');
  const progressBar = document.getElementById('intro-progress-bar');
  const timecodeEl = document.getElementById('intro-timecode');

  if (!gate || !video) return null;

  // Enforce muted properties in JS (required by Chrome/Safari on HTTPS origins)
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;

  let isOpen = false;
  let stallTimer = null;
  let maxTimer = null;
  let lastVideoTime = -1;

  function clearWatchdogs() {
    if (stallTimer) {
      clearInterval(stallTimer);
      stallTimer = null;
    }
    if (maxTimer) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
  }

  function startWatchdogs() {
    clearWatchdogs();
    lastVideoTime = video.currentTime || 0;
    let stalledTicks = 0;

    // Check every 1.2s if playback is advancing; recover or surface tap-to-play if stuck
    stallTimer = setInterval(() => {
      if (!isOpen) {
        clearWatchdogs();
        return;
      }
      const cur = video.currentTime || 0;
      if (Math.abs(cur - lastVideoTime) < 0.05) {
        stalledTicks += 1;
        if (stalledTicks === 2) {
          // Retry muted playback once cleanly
          video.muted = true;
          video.play().catch(() => {
            if (tapPlayBtn) tapPlayBtn.hidden = false;
          });
        } else if (stalledTicks >= 4) {
          // Never leave the user frozen on the entry screen
          dismissGate();
        }
      } else {
        stalledTicks = 0;
        lastVideoTime = cur;
        if (tapPlayBtn) tapPlayBtn.hidden = true;
      }
    }, 1200);

    // Hard upper safety ceiling (13s for a 10s intro)
    maxTimer = setTimeout(() => {
      if (isOpen) dismissGate();
    }, 13000);
  }

  function lockScroll() {
    document.body.classList.add('is-gate-locked');
    lenis?.stop();
  }

  function unlockScroll() {
    document.body.classList.remove('is-gate-locked');
    lenis?.start();
  }

  function attemptPlayback() {
    if (!video) return;
    video.muted = true;
    if (tapPlayBtn) tapPlayBtn.hidden = true;

    const tryPlay = () => {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Safari Low-Power Mode or strict autoplay policy fallback
          if (tapPlayBtn) tapPlayBtn.hidden = false;
        });
      }
    };

    if (video.readyState >= 2) {
      tryPlay();
    } else {
      video.addEventListener('canplay', tryPlay, { once: true });
      tryPlay();
    }
  }

  function openGate({ resetVideo = false, isReplay = false } = {}) {
    isOpen = true;
    gate.classList.remove('is-hidden');
    gate.setAttribute('aria-hidden', 'false');
    lockScroll();

    if (resetVideo) {
      try {
        video.currentTime = 0;
      } catch {
        // Ignore seek error before metadata loads
      }
      if (progressBar) progressBar.style.width = '0%';
    }
    attemptPlayback();
    startWatchdogs();
    onGateOpen?.({ isReplay });
  }

  function dismissGate() {
    if (!isOpen) return;
    isOpen = false;
    clearWatchdogs();
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage access errors in private browsing
    }

    gate.classList.add('is-hidden');
    gate.setAttribute('aria-hidden', 'true');
    video.pause();
    unlockScroll();
    onEnter?.();
  }

  // Video telemetry sync
  video.addEventListener('timeupdate', () => {
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
    const pct = Math.min(100, (video.currentTime / dur) * 100);
    if (progressBar) progressBar.style.width = `${pct.toFixed(1)}%`;
    if (timecodeEl) {
      timecodeEl.textContent = `${formatTimecode(video.currentTime)} / ${formatTimecode(dur)}`;
    }
  });

  video.addEventListener('ended', dismissGate);

  video.addEventListener('error', () => {
    if (timecodeEl) timecodeEl.textContent = 'STREAM READY // CLICK ENTER SITE';
    setTimeout(() => {
      if (isOpen) dismissGate();
    }, 1500);
  });

  tapPlayBtn?.addEventListener('click', () => {
    tapPlayBtn.hidden = true;
    video.muted = true;
    video.play().catch(() => dismissGate());
  });

  skipBtn?.addEventListener('click', dismissGate);
  enterBtn?.addEventListener('click', dismissGate);

  replayBtn?.addEventListener('click', () => {
    openGate({ resetVideo: true, isReplay: true });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      dismissGate();
    }
  });

  // Initial session check
  let alreadySeen = false;
  try {
    alreadySeen = sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    alreadySeen = false;
  }

  if (alreadySeen) {
    gate.classList.add('is-hidden');
    gate.setAttribute('aria-hidden', 'true');
    video.pause();
    unlockScroll();
    onEnter?.();
  } else {
    openGate({ resetVideo: true });
  }

  return {
    openGate,
    dismissGate,
    setSoundPromptVisible: (visible) => {
      if (soundBtn) soundBtn.hidden = !visible;
    }
  };
}
