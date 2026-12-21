/**
 * 60fps Live Tactical Schematic Visualizer for 03 // Methodology
 * Renders interactive, audio-reactive Canvas 2D telemetry diagrams for:
 *  - insight: Live 360-deg sonar radar sweep, phosphor trail, pulsing target lock-ons
 *  - system:  Live modular node architecture with glowing data packets & central SHIFT core
 *  - impact:  Live exponential breakout velocity curve, streaming particles & spectrum strip
 */
export function initMethodologyCanvas(container, { getAudioEnergy } = {}) {
  if (!container) return null;

  container.innerHTML = '';
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = 420;
  let height = 280;
  let dpr = 1;
  let currentPhase = 'insight';
  let isVisible = true;
  let rafId = null;

  const pointer = { x: 0.5, y: 0.5, active: false };

  canvas.addEventListener(
    'pointermove',
    (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointer.active = true;
    },
    { passive: true }
  );

  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  function resize() {
    const rect = container.getBoundingClientRect();
    width = Math.max(260, rect.width);
    height = Math.max(200, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.05 }
  );
  io.observe(container);

  function drawMicroGrid(accentRgb) {
    const step = 28;
    ctx.strokeStyle = `rgba(${accentRgb}, 0.06)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  function drawCornerBrackets(x, y, size, color) {
    const l = size * 0.45;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    // TL
    ctx.moveTo(x - size, y - size + l);
    ctx.lineTo(x - size, y - size);
    ctx.lineTo(x - size + l, y - size);
    // TR
    ctx.moveTo(x + size - l, y - size);
    ctx.lineTo(x + size, y - size);
    ctx.lineTo(x + size, y - size + l);
    // BR
    ctx.moveTo(x + size, y + size - l);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x + size - l, y + size);
    // BL
    ctx.moveTo(x - size + l, y + size);
    ctx.lineTo(x - size, y + size);
    ctx.lineTo(x - size, y + size - l);
    ctx.stroke();
  }

  /* ------------------------------------------------------------------------
     PHASE 01 // SHIFT INSIGHT — Live 360° Cultural Sonar Radar
     ------------------------------------------------------------------------ */
  const radarNodes = [
    { angle: -0.68, dist: 0.68, color: '#E9DC7F', label: 'OPPORTUNITY NODE', metric: '+94% SIGNAL' },
    { angle: 2.55, dist: 0.56, color: '#245BFF', label: 'FRICTION ZONE', metric: 'HIGH TENSION' },
    { angle: 0.72, dist: 0.5, color: '#E58640', label: 'CULTURAL DELTA', metric: 'GAP LOCKED' },
    { angle: -2.1, dist: 0.82, color: '#AF7BC4', label: 'WHITE SPACE', metric: 'UNCLAIMED' }
  ];

  function drawInsightRadar(t, energy) {
    drawMicroGrid('98, 214, 200');

    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.min(width, height) * 0.41;

    // Ambient volumetric core glow
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 1.15);
    glow.addColorStop(0, `rgba(98, 214, 200, ${(0.18 + energy.bass * 0.16).toFixed(3)})`);
    glow.addColorStop(0.55, 'rgba(36, 91, 255, 0.06)');
    glow.addColorStop(1, 'rgba(13, 15, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Expanding sonar ping wave
    const pingPhase = (t * 0.42) % 1;
    ctx.strokeStyle = `rgba(98, 214, 200, ${((1 - pingPhase) * 0.45).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, pingPhase * maxR), 0, Math.PI * 2);
    ctx.stroke();

    // Concentric range rings + degree ticks
    [0.33, 0.66, 1.0].forEach((ratio, idx) => {
      ctx.save();
      ctx.strokeStyle = `rgba(98, 214, 200, ${idx === 2 ? 0.32 : 0.2})`;
      ctx.lineWidth = 1;
      if (idx === 2) ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * ratio, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Outer compass ticks
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const inner = maxR * (i % 3 === 0 ? 0.94 : 0.97);
      const outer = maxR * 1.03;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(98, 214, 200, 0.45)' : 'rgba(245, 242, 236, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }

    // Crosshairs
    ctx.strokeStyle = 'rgba(245, 242, 236, 0.12)';
    ctx.beginPath();
    ctx.moveTo(cx - maxR * 1.12, cy);
    ctx.lineTo(cx + maxR * 1.12, cy);
    ctx.moveTo(cx, cy - maxR * 1.12);
    ctx.lineTo(cx, cy + maxR * 1.12);
    ctx.stroke();

    // Rotating phosphor radar sweep
    const sweepAngle = (t * 1.15) % (Math.PI * 2);
    const trailSteps = 18;
    const trailArc = 0.85;
    for (let i = 0; i < trailSteps; i++) {
      const a0 = sweepAngle - ((i + 1) / trailSteps) * trailArc;
      const a1 = sweepAngle - (i / trailSteps) * trailArc;
      const alpha = (1 - i / trailSteps) * (0.24 + energy.mid * 0.14);
      ctx.fillStyle = `rgba(98, 214, 200, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, a0, a1);
      ctx.closePath();
      ctx.fill();
    }

    // Bright leading sweep needle
    ctx.strokeStyle = '#62D6C8';
    ctx.lineWidth = 1.75;
    ctx.shadowColor = '#62D6C8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepAngle) * maxR, cy + Math.sin(sweepAngle) * maxR);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Nodes with sweep-triggered ping glow & tactical lock-on brackets
    ctx.font = '500 9px "JetBrains Mono", monospace';
    radarNodes.forEach((node) => {
      const nx = cx + Math.cos(node.angle) * maxR * node.dist;
      const ny = cy + Math.sin(node.angle) * maxR * node.dist;

      // Distance from sweep needle
      let diff = (sweepAngle - node.angle) % (Math.PI * 2);
      if (diff < 0) diff += Math.PI * 2;
      const freshPing = Math.max(0, 1 - diff / 1.8);

      // Ping halo
      if (freshPing > 0.05) {
        ctx.strokeStyle = node.color;
        ctx.globalAlpha = freshPing * 0.65;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(nx, ny, 6 + (1 - freshPing) * 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Target lock-on bracket for Opportunity Node or hovered node
      const hoverDist = pointer.active
        ? Math.hypot(pointer.x * width - nx, pointer.y * height - ny)
        : 999;
      if (node.label === 'OPPORTUNITY NODE' || hoverDist < 34) {
        drawCornerBrackets(nx, ny, 11 + energy.bass * 3, node.color);
      }

      // Node core dot
      ctx.fillStyle = node.color;
      ctx.shadowColor = node.color;
      ctx.shadowBlur = 10 + freshPing * 8;
      ctx.beginPath();
      ctx.arc(nx, ny, 4 + freshPing * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Label callout
      const alignRight = nx > cx + 25;
      const tx = alignRight ? nx + 14 : nx - 14;
      ctx.textAlign = alignRight ? 'left' : 'right';
      ctx.fillStyle = node.color;
      ctx.fillText(node.label, tx, ny - 2);
      ctx.fillStyle = 'rgba(245, 242, 236, 0.52)';
      ctx.fillText(node.metric, tx, ny + 9);
    });

    // Center emitter dot
    ctx.fillStyle = '#62D6C8';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
  }

  /* ------------------------------------------------------------------------
     PHASE 02 // SHIFT SYSTEM — Live Modular Architecture & Data Packets
     ------------------------------------------------------------------------ */
  function drawSystemMatrix(t, energy) {
    drawMicroGrid('36, 91, 255');

    const topY = height * 0.24;
    const coreY = height * 0.72;
    const cx = width * 0.5;

    const modules = [
      { x: width * 0.19, y: topY, label: 'IDENTITY', sub: 'TOKENS', color: '#245BFF' },
      { x: width * 0.5, y: topY, label: 'MOTION', sub: '60FPS', color: '#AF7BC4' },
      { x: width * 0.81, y: topY, label: 'WEBGL', sub: '3D CORE', color: '#62D6C8' }
    ];

    const boxW = Math.min(104, width * 0.25);
    const boxH = 54;

    // Animated circuit paths + flowing data packets
    modules.forEach((mod, idx) => {
      const startX = mod.x;
      const startY = mod.y + boxH / 2;
      const midY = (startY + coreY - 30) * 0.52;
      const endX = cx + (idx - 1) * 44;
      const endY = coreY - 30;

      ctx.strokeStyle = `${mod.color}66`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(startX, midY);
      ctx.lineTo(endX, midY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Streaming glowing data packet along the circuit
      const p = (t * 0.62 + idx * 0.33) % 1;
      let px, py;
      if (p < 0.35) {
        const s = p / 0.35;
        px = startX;
        py = startY + (midY - startY) * s;
      } else if (p < 0.7) {
        const s = (p - 0.35) / 0.35;
        px = startX + (endX - startX) * s;
        py = midY;
      } else {
        const s = (p - 0.7) / 0.3;
        px = endX;
        py = midY + (endY - midY) * s;
      }

      ctx.fillStyle = mod.color;
      ctx.shadowColor = mod.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, py, 3.6 + energy.bass * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Module Card
      ctx.fillStyle = 'rgba(23, 25, 31, 0.9)';
      ctx.strokeStyle = mod.color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(mod.x - boxW / 2, mod.y - boxH / 2, boxW, boxH, 9);
      ctx.fill();
      ctx.stroke();

      // Top accent bar
      ctx.fillStyle = mod.color;
      ctx.fillRect(mod.x - boxW / 2 + 10, mod.y - boxH / 2, boxW - 20, 2);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F5F2EC';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText(mod.label, mod.x, mod.y - 2);
      ctx.fillStyle = mod.color;
      ctx.font = '400 8px "JetBrains Mono", monospace';
      ctx.fillText(mod.sub, mod.x, mod.y + 13);
    });

    // Central Unified Shift Core Hub
    const coreW = Math.min(250, width * 0.64);
    const coreH = 60;
    const pulseGlow = 12 + energy.bass * 18;

    ctx.save();
    ctx.shadowColor = '#245BFF';
    ctx.shadowBlur = pulseGlow;
    ctx.fillStyle = 'rgba(20, 24, 36, 0.95)';
    ctx.strokeStyle = '#245BFF';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.roundRect(cx - coreW / 2, coreY - coreH / 2, coreW, coreH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Live heartbeat wave inside core
    ctx.strokeStyle = 'rgba(98, 214, 200, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = -coreW * 0.38; x <= coreW * 0.38; x += 4) {
      const wave = Math.sin(x * 0.08 + t * 5.2) * (3 + energy.mid * 7);
      const sx = cx + x;
      const sy = coreY + 12 + wave;
      if (x === -coreW * 0.38) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5F2EC';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText('UNIFIED SHIFT SYSTEM // SYNC', cx, coreY - 6);
    ctx.textAlign = 'left';
  }

  /* ------------------------------------------------------------------------
     PHASE 03 // SHIFT IMPACT — Live Breakout Velocity Curve & Audio Spectrum
     ------------------------------------------------------------------------ */
  function drawImpactVelocity(t, energy) {
    drawMicroGrid('146, 229, 113');

    const padX = 32;
    const baseY = height - 46;
    const topY = 34;
    const spanX = width - padX * 2;
    const spanY = baseY - topY;

    // Horizontal reference guidelines
    [0.25, 0.5, 0.75, 1.0].forEach((r) => {
      const y = baseY - spanY * r;
      ctx.strokeStyle = 'rgba(245, 242, 236, 0.08)';
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(width - padX, y);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Category Baseline (flat orange dashed)
    ctx.strokeStyle = 'rgba(229, 134, 64, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padX, baseY - 12);
    ctx.lineTo(width - padX, baseY - 30);
    ctx.stroke();
    ctx.setLineDash([]);

    // Exponential Shift Breakout Curve
    const curveY = (u) => {
      const lift = Math.pow(u, 1.78) * (spanY * 0.88);
      const ripple = Math.sin(u * 10 - t * 3.4) * (1.5 + energy.mid * 4);
      return baseY - 12 - lift + ripple * u;
    };

    // Gradient Fill under curve
    const grad = ctx.createLinearGradient(0, topY, 0, baseY);
    grad.addColorStop(0, `rgba(146, 229, 113, ${(0.34 + energy.bass * 0.16).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(146, 229, 113, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      ctx.lineTo(padX + u * spanX, curveY(u));
    }
    ctx.lineTo(padX + spanX, baseY);
    ctx.closePath();
    ctx.fill();

    // Glowing Curve Stroke
    ctx.strokeStyle = '#92E571';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = '#92E571';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const x = padX + u * spanX;
      const y = curveY(u);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Streaming energy particle riding the breakout curve
    const pu = (t * 0.45) % 1;
    const px = padX + pu * spanX;
    const py = curveY(pu);
    ctx.fillStyle = '#E9DC7F';
    ctx.shadowColor = '#E9DC7F';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Apex beacon
    const apexX = padX + spanX;
    const apexY = curveY(1);
    drawCornerBrackets(apexX, apexY, 10 + energy.bass * 3, '#E9DC7F');
    ctx.fillStyle = '#E9DC7F';
    ctx.beginPath();
    ctx.arc(apexX, apexY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#92E571';
    ctx.fillText('SHIFT BREAKOUT // +284%', apexX - 16, apexY + 3);
    ctx.fillStyle = '#E58640';
    ctx.fillText('CATEGORY BASELINE', apexX - 6, baseY - 36);
    ctx.textAlign = 'left';

    // Bottom Live Audio-Reactive Spectrum Strip
    const barCount = 28;
    const barGap = 4;
    const barW = (spanX - barGap * (barCount - 1)) / barCount;
    for (let i = 0; i < barCount; i++) {
      const raw = energy.bins
        ? energy.bins[Math.min(energy.bins.length - 1, i + 2)] / 255
        : 0.25 + Math.abs(Math.sin(t * 3.2 + i * 0.45)) * 0.55;
      const bh = Math.max(3, raw * 24);
      const bx = padX + i * (barW + barGap);
      ctx.fillStyle = i > barCount * 0.65 ? '#E9DC7F' : '#92E571';
      ctx.globalAlpha = 0.5 + raw * 0.5;
      ctx.fillRect(bx, height - 10 - bh, barW, bh);
    }
    ctx.globalAlpha = 1;
  }

  function render(now) {
    rafId = requestAnimationFrame(render);
    if (!isVisible) return;

    const t = now * 0.001;
    const energy = getAudioEnergy ? getAudioEnergy(t) : { bass: 0.2, mid: 0.2, high: 0.15, overall: 0.2, bins: null };

    ctx.clearRect(0, 0, width, height);

    if (currentPhase === 'insight') {
      drawInsightRadar(t, energy);
    } else if (currentPhase === 'system') {
      drawSystemMatrix(t, energy);
    } else {
      drawImpactVelocity(t, energy);
    }
  }

  rafId = requestAnimationFrame(render);

  return {
    setPhase: (phase) => {
      currentPhase = phase;
    },
    destroy: () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    }
  };
}
