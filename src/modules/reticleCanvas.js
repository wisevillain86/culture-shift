/**
 * Full-viewport HTML5 Canvas 2D Telemetry Reticle Overlay
 * Draws animated corner crosshairs, coordinates, subtle radar pulses,
 * and a non-blocking cursor-reactive reticle.
 */
export function initReticleCanvas(canvas) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let active = true;

  const pointer = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.5,
    tx: window.innerWidth * 0.5,
    ty: window.innerHeight * 0.5,
    inside: false,
    engaged: false
  };

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, width <= 768 ? 1.5 : 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();

  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.inside = e.pointerType === 'mouse';
      const target = e.target;
      pointer.engaged = Boolean(target && target.closest && target.closest('a, button, .cap-card, .service-module'));
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    pointer.inside = false;
  });

  document.addEventListener('visibilitychange', () => {
    active = document.visibilityState === 'visible';
  });

  function drawCornerBracket(x, y, dx, dy, len) {
    ctx.beginPath();
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
    ctx.stroke();
  }

  function draw(now) {
    rafId = requestAnimationFrame(draw);
    if (!active || document.body.classList.contains('is-gate-locked')) return;

    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);

    const pad = width < 640 ? 14 : 26;
    const len = width < 640 ? 14 : 20;

    // Corner telemetry brackets
    ctx.strokeStyle = 'rgba(98, 214, 200, 0.32)';
    ctx.lineWidth = 1;
    drawCornerBracket(pad, pad, 1, 1, len);
    drawCornerBracket(width - pad, pad, -1, 1, len);
    drawCornerBracket(pad, height - pad, 1, -1, len);
    drawCornerBracket(width - pad, height - pad, -1, -1, len);

    // Subtle micro-crosshairs at horizontal mid-edges (desktop)
    if (width >= 900) {
      ctx.strokeStyle = 'rgba(245, 242, 236, 0.16)';
      const midY = height * 0.5;
      [pad + 6, width - pad - 6].forEach((cx) => {
        ctx.beginPath();
        ctx.moveTo(cx - 5, midY);
        ctx.lineTo(cx + 5, midY);
        ctx.moveTo(cx, midY - 5);
        ctx.lineTo(cx, midY + 5);
        ctx.stroke();
      });

      // Corner coordinate readout
      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(245, 242, 236, 0.34)';
      const xCoord = String(Math.round(pointer.x)).padStart(4, '0');
      const yCoord = String(Math.round(pointer.y)).padStart(4, '0');
      ctx.fillText(`X:${xCoord} Y:${yCoord}`, pad + 8, height - pad - 8);

      const pulseAlpha = 0.25 + Math.sin(t * 2.2) * 0.12;
      ctx.fillStyle = `rgba(98, 214, 200, ${pulseAlpha.toFixed(3)})`;
      ctx.textAlign = 'right';
      ctx.fillText('TELEMETRY // LOCKED', width - pad - 8, height - pad - 8);
      ctx.textAlign = 'left';
    }

    // Cursor-reactive kinetic reticle (desktop mouse only)
    if (pointer.inside && !reducedMotion && width >= 900) {
      pointer.x += (pointer.tx - pointer.x) * 0.18;
      pointer.y += (pointer.ty - pointer.y) * 0.18;

      const baseR = pointer.engaged ? 22 : 14;
      const pulse = Math.sin(t * 4) * 1.5;
      const r = baseR + pulse;

      ctx.save();
      ctx.translate(pointer.x, pointer.y);

      ctx.strokeStyle = pointer.engaged ? 'rgba(36, 91, 255, 0.78)' : 'rgba(98, 214, 200, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, r, t * 0.9, t * 0.9 + Math.PI * 1.35);
      ctx.stroke();

      // Tiny center crosshair
      ctx.strokeStyle = pointer.engaged ? 'rgba(233, 220, 127, 0.85)' : 'rgba(245, 242, 236, 0.45)';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 4);
      ctx.stroke();

      ctx.restore();
    }
  }

  rafId = requestAnimationFrame(draw);

  return {
    destroy: () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    }
  };
}
