const INLINE_SVG_FALLBACK = `
<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" width="34" height="34">
  <rect x="2" y="2" width="36" height="36" rx="9" fill="#1D2029" stroke="rgba(245,242,236,0.18)"/>
  <rect x="8" y="8" width="10" height="10" rx="2.5" fill="#245BFF">
    <animate attributeName="opacity" values="1;0.6;1" dur="3.2s" repeatCount="indefinite"/>
  </rect>
  <rect x="22" y="8" width="10" height="10" rx="2.5" fill="#62D6C8"/>
  <rect x="8" y="22" width="10" height="10" rx="2.5" fill="#E58640"/>
  <rect x="22" y="22" width="10" height="10" rx="2.5" fill="#92E571">
    <animate attributeName="opacity" values="0.7;1;0.7" dur="2.6s" repeatCount="indefinite"/>
  </rect>
</svg>
`;

/**
 * Loads optional ./lottie/shift-emblem.json via dynamic lottie-web import,
 * falling back cleanly to a crisp animated inline SVG emblem with zero initial bundle bloat.
 */
export async function initShiftEmblem(container) {
  if (!container) return;

  // Render SVG fallback immediately for zero layout shift
  container.innerHTML = INLINE_SVG_FALLBACK;

  try {
    const res = await fetch('./lottie/shift-emblem.json', { method: 'HEAD' });
    if (res.ok && res.headers.get('content-type')?.includes('json')) {
      const { default: lottie } = await import('lottie-web/build/player/lottie_light');
      container.innerHTML = '';
      lottie.loadAnimation({
        container,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path: './lottie/shift-emblem.json'
      });
    }
  } catch {
    // Keep inline SVG fallback
  }
}
