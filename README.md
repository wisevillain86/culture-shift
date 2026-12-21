# CULTURE SHIFT — SHIFT DYNAMICS

> **"DON'T FOLLOW. CREATE THE SHIFT."**

An Awwwards-grade, GPU-accelerated cinematic web experience engineered with Vite, Native ES Modules, Three.js, GSAP 3 + ScrollTrigger, Lenis smooth scroll, Canvas 2D telemetry reticles, and `lottie-web` with inline SVG fallbacks.

## Architecture (5-Beat Narrative + Entry Gate)

- **00 // Entry Gate (`#intro-gate`)** — Fullscreen `shift-intro.mp4` viewport interceptor (`muted`, `playsinline`, `autoplay`) with `SKIP [ESC]`, `ENTER SITE`, `REPLAY INTRO`, Safari low-power fallback, `sessionStorage` (`cs_intro_seen`), and synchronized Lenis scroll locking.
- **01 // Cover** — Electric Blue focal headline (`#245BFF`), magnetic CTA pills, looping ambient background video (`shift-background-loop.mp4` at 20% opacity with `mix-blend-mode: screen`), and an interactive off-center 3×3×3 beveled Three.js **SHIFT CUBE**.
- **02 // Agency Capabilities** — 4 elevated 3D tilt-depth cards (`Brand Identity`, `Advertising Campaigns`, `Marketing Strategy`, `Digital Production`) with Controlled Chaos accent highlights.
- **03 // Methodology** — Interactive telemetry switcher (`01 // Shift Insight`, `02 // Shift System`, `03 // Shift Impact`) with live SVG tactical schematics.
- **04 // Services & Outcomes** — 4 inspectable discipline modules opening a futuristic display terminal modal with concrete deliverables, empirical outcome metrics, and `ESC` dismissal.
- **05 // Start a Shift** — High-contrast closing engagement hub targeting `hello@cultureshift.agency` with scope selector pills and one-click address copy.

## Development & Production Build

```bash
npm install
npm run dev
npm run build
```

## Deployment (Vercel / GitHub)

Includes `vercel.json` preconfigured with SPA rewrites, `Accept-Ranges: bytes`, `Content-Type: video/mp4`, and immutable caching for video and font assets.

```bash
npx vercel --scope wise2
npx vercel --prod --scope wise2
```
