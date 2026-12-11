import { useEffect, useMemo, useRef } from 'react';

type CosmicKind = 'dust' | 'star4' | 'star6' | 'flare' | 'trail';

interface CosmicEntity {
  kind: CosmicKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseAlpha: number;
  rgb: string;
  glowRgb: string;
  depth: number;
  twinkleSpeed: number;
  twinklePhase: number;
  ephemeral: boolean;
  appearSpeed: number;
  appearPhase: number;
  rotation: number;
  rotSpeed: number;
  driftPhase: number;
  wasVisible: boolean;
  trailLength?: number;
}

interface SpiralStrand {
  id: string;
  d: string;
  stroke: string;
  width: number;
  opacity: number;
  glow?: boolean;
  glowOpacity?: number;
  dashArray?: string;
}

const COSMIC_PALETTE: { rgb: string; glowRgb: string }[] = [
  { rgb: '255, 255, 255', glowRgb: '226, 232, 255' }, // Pure soft starlight white
  { rgb: '243, 232, 255', glowRgb: '192, 132, 252' }, // Pale lavender
  { rgb: '224, 231, 255', glowRgb: '40, 123, 255' },  // Electric celestial blue
  { rgb: '255, 214, 240', glowRgb: '255, 60, 172' },  // Neon pink starlight
  { rgb: '219, 234, 254', glowRgb: '168, 85, 247' },  // Violet-blue mist
];

const NEON_GREEN_ACCENT = { rgb: '205, 255, 226', glowRgb: '57, 255, 136' };

/**
 * Generates an organic multi-turn spiral path using smooth Catmull-Rom -> Cubic Bezier
 * conversion so closely spaced parallel spiral arms bend and twist fluidly without jagged edges.
 */
function buildOrganicSpiralPath(opts: {
  cx: number;
  cy: number;
  startRadius: number;
  radiusGrowth: number;
  turns: number;
  startAngle: number;
  waveAmp: number;
  waveFreq: number;
  twistPhase: number;
  steps?: number;
}): string {
  const {
    cx,
    cy,
    startRadius,
    radiusGrowth,
    turns,
    startAngle,
    waveAmp,
    waveFreq,
    twistPhase,
    steps = 92,
  } = opts;

  const pts: { x: number; y: number }[] = [];
  const totalAngle = turns * Math.PI * 2;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = startAngle + t * totalAngle;
    // Organic elliptical squash & fluid harmonic twist
    const harmonic =
      Math.sin(t * Math.PI * waveFreq + twistPhase) * waveAmp * (0.35 + t * 0.75) +
      Math.cos(t * Math.PI * (waveFreq * 0.5) - twistPhase * 0.7) * (waveAmp * 0.45);
    const r = startRadius + t * radiusGrowth + harmonic;
    const ellipX = 1.12;
    const ellipY = 0.86;
    pts.push({
      x: cx + Math.cos(angle) * r * ellipX,
      y: cy + Math.sin(angle) * r * ellipY,
    });
  }

  if (pts.length < 2) return '';

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

function drawCurvedStar(
  ctx: CanvasRenderingContext2D,
  points: number,
  outerRadius: number,
  innerRatio: number,
  alternateMinor = false,
) {
  ctx.beginPath();
  const totalSteps = points;
  const innerRadius = outerRadius * innerRatio;

  for (let i = 0; i < totalSteps; i++) {
    const angle = (i * Math.PI * 2) / totalSteps;
    const nextAngle = ((i + 1) * Math.PI * 2) / totalSteps;
    const midAngle = (angle + nextAngle) / 2;

    const r1 = alternateMinor && i % 2 === 1 ? outerRadius * 0.72 : outerRadius;
    const r2 = alternateMinor && (i + 1) % 2 === 1 ? outerRadius * 0.72 : outerRadius;

    const x1 = Math.cos(angle) * r1;
    const y1 = Math.sin(angle) * r1;
    const cx = Math.cos(midAngle) * innerRadius;
    const cy = Math.sin(midAngle) * innerRadius;
    const x2 = Math.cos(nextAngle) * r2;
    const y2 = Math.sin(nextAngle) * r2;

    if (i === 0) {
      ctx.moveTo(x1, y1);
    }
    ctx.quadraticCurveTo(cx, cy, x2, y2);
  }
  ctx.closePath();
}

function drawCrossFlare(
  ctx: CanvasRenderingContext2D,
  size: number,
  alpha: number,
  rgb: string,
  glowRgb: string,
) {
  const haloRadius = size * 1.45;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloRadius);
  halo.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha * 0.92)})`);
  halo.addColorStop(0.22, `rgba(${rgb}, ${alpha * 0.55})`);
  halo.addColorStop(0.52, `rgba(${glowRgb}, ${alpha * 0.22})`);
  halo.addColorStop(1, `rgba(${glowRgb}, 0)`);

  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  const rayLength = size * 2.15;
  const rayHalfWidth = Math.max(0.7, size * 0.085);

  const drawNeedle = (len: number, thickness: number, rayAlpha: number) => {
    const grad = ctx.createLinearGradient(-len, 0, len, 0);
    grad.addColorStop(0, `rgba(${glowRgb}, 0)`);
    grad.addColorStop(0.32, `rgba(${rgb}, ${rayAlpha * 0.45})`);
    grad.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(1, rayAlpha)})`);
    grad.addColorStop(0.68, `rgba(${rgb}, ${rayAlpha * 0.45})`);
    grad.addColorStop(1, `rgba(${glowRgb}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(0, -thickness, len, 0);
    ctx.quadraticCurveTo(0, thickness, -len, 0);
    ctx.closePath();
    ctx.fill();
  };

  drawNeedle(rayLength, rayHalfWidth, alpha * 0.95);
  ctx.save();
  ctx.rotate(Math.PI / 2);
  drawNeedle(rayLength * 0.88, rayHalfWidth, alpha * 0.92);
  ctx.restore();

  ctx.save();
  ctx.rotate(Math.PI / 4);
  drawNeedle(rayLength * 0.42, rayHalfWidth * 0.65, alpha * 0.45);
  ctx.rotate(Math.PI / 2);
  drawNeedle(rayLength * 0.42, rayHalfWidth * 0.65, alpha * 0.45);
  ctx.restore();
}

export function AmbientUniverse() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glowPrimaryRef = useRef<HTMLDivElement | null>(null);
  const glowSecondaryRef = useRef<HTMLDivElement | null>(null);
  const vortexPrimaryLayerRef = useRef<HTMLDivElement | null>(null);
  const vortexSecondaryLayerRef = useRef<HTMLDivElement | null>(null);
  const waveLayerRef = useRef<HTMLDivElement | null>(null);

  // Precompute dense, closely-spaced organic spiral energy fields
  const primaryVortexStrands = useMemo<SpiralStrand[]>(() => {
    const count = 17;
    return Array.from({ length: count }, (_, i) => {
      const norm = i / (count - 1);
      const isGreenAccent = i === 5 || i === 13;
      const isGlowingStrand = i === 2 || i === 5 || i === 9 || i === 14;
      const stroke = isGreenAccent
        ? 'url(#spiralNeonGreen)'
        : i % 2 === 0
          ? 'url(#spiralPinkBlue)'
          : 'url(#spiralVioletCyan)';

      return {
        id: `pv-${i}`,
        d: buildOrganicSpiralPath({
          cx: 720,
          cy: 720,
          startRadius: 85 + i * 24,
          radiusGrowth: 390 + i * 16,
          turns: 1.55 + (i % 3) * 0.14,
          startAngle: -0.45 + i * 0.11,
          waveAmp: 28 + (i % 4) * 9,
          waveFreq: 3.2,
          twistPhase: i * 0.24,
        }),
        stroke,
        width: isGlowingStrand ? 1.15 : 0.65 + (i % 3) * 0.16,
        opacity: isGreenAccent ? 0.42 : 0.2 + Math.sin(norm * Math.PI) * 0.26,
        glow: isGlowingStrand,
        glowOpacity: isGreenAccent ? 0.2 : 0.22,
      };
    });
  }, []);

  const secondaryVortexStrands = useMemo<SpiralStrand[]>(() => {
    const count = 14;
    return Array.from({ length: count }, (_, i) => {
      const norm = i / (count - 1);
      const isGreenAccent = i === 8;
      const isGlowingStrand = i === 3 || i === 8 || i === 11;
      const stroke = isGreenAccent
        ? 'url(#spiralNeonGreenAlt)'
        : i % 2 === 0
          ? 'url(#spiralVioletCyan)'
          : 'url(#spiralPinkBlue)';

      return {
        id: `sv-${i}`,
        d: buildOrganicSpiralPath({
          cx: 660,
          cy: 660,
          startRadius: 95 + i * 26,
          radiusGrowth: 360 + i * 15,
          turns: 1.38 + (i % 2) * 0.16,
          startAngle: 2.1 + i * 0.13,
          waveAmp: 34 + (i % 3) * 10,
          waveFreq: 2.8,
          twistPhase: 1.2 + i * 0.29,
        }),
        stroke,
        width: isGlowingStrand ? 1.1 : 0.6 + (i % 3) * 0.15,
        opacity: isGreenAccent ? 0.36 : 0.17 + Math.sin(norm * Math.PI) * 0.24,
        glow: isGlowingStrand,
        glowOpacity: isGreenAccent ? 0.16 : 0.18,
      };
    });
  }, []);

  const sweepingRibbonStrands = useMemo<SpiralStrand[]>(() => {
    const count = 13;
    return Array.from({ length: count }, (_, i) => {
      const offset = (i - 6) * 18;
      const bend = (i - 6) * 14;
      const isGreen = i === 4 || i === 10;
      const isGlow = i === 2 || i === 4 || i === 7 || i === 11;
      return {
        id: `wr-${i}`,
        d: `M -140 ${410 + offset * 0.9} C 220 ${130 + offset * 1.15}, 520 ${640 - bend * 0.8}, 860 ${320 + offset * 0.75} C 1140 ${60 + bend * 0.9}, 1410 ${540 + offset * 0.9}, 1780 ${210 - offset * 0.6}`,
        stroke: isGreen
          ? 'url(#ribbonGreenAccent)'
          : i % 2 === 0
            ? 'url(#ribbonPinkBlue)'
            : 'url(#ribbonBlueViolet)',
        width: isGlow ? 1.2 : 0.65 + (i % 3) * 0.14,
        opacity: isGreen ? 0.34 : 0.16 + (1 - Math.abs(i - 6) / 7) * 0.24,
        glow: isGlow,
        glowOpacity: isGreen ? 0.18 : 0.2,
      };
    });
  }, []);

  useEffect(() => {
    const mediaQuery =
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReduced =
      (mediaQuery?.matches ?? false) ||
      document.documentElement.getAttribute('data-reduced-motion') === 'true';

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 768;
    const dustCount = isMobile ? 24 : 46;
    const star4Count = isMobile ? 16 : 32;
    const star6Count = isMobile ? 8 : 16;
    const flareCount = isMobile ? 3 : 6;
    const trailCount = isMobile ? 2 : 5;

    const createEntity = (kind: CosmicKind, idx: number): CosmicEntity => {
      // Reserve ~12% subtle neon green accent specks/trails/sparkles
      const useGreenAccent =
        (kind === 'dust' && idx % 9 === 0) ||
        (kind === 'star4' && idx % 11 === 0) ||
        (kind === 'trail' && idx % 2 === 0);

      const paletteItem = useGreenAccent
        ? NEON_GREEN_ACCENT
        : COSMIC_PALETTE[
            kind === 'flare'
              ? idx % 4
              : Math.floor(Math.random() * COSMIC_PALETTE.length)
          ];

      const driftAngle = Math.random() * Math.PI * 2;
      const depth =
        kind === 'flare'
          ? 0.85 + Math.random() * 0.35
          : kind === 'star6'
            ? 0.55 + Math.random() * 0.55
            : kind === 'star4'
              ? 0.38 + Math.random() * 0.72
              : kind === 'trail'
                ? 0.6 + Math.random() * 0.45
                : 0.2 + Math.random() * 0.65;

      const baseSpeed =
        kind === 'trail'
          ? 0.32 + Math.random() * 0.26
          : kind === 'dust'
            ? 0.08 + Math.random() * 0.14
            : kind === 'flare'
              ? 0.025 + Math.random() * 0.045
              : 0.04 + Math.random() * 0.09;

      const size =
        kind === 'flare'
          ? 7.5 + Math.random() * 4.5
          : kind === 'star6'
            ? 4.2 + Math.random() * 4.2
            : kind === 'star4'
              ? 2.8 + Math.random() * 4.4
              : kind === 'trail'
                ? 1.2 + Math.random() * 0.7
                : 0.75 + Math.random() * 1.15;

      const ephemeral =
        kind === 'star4'
          ? Math.random() < 0.42
          : kind === 'star6'
            ? Math.random() < 0.35
            : kind === 'flare'
              ? Math.random() < 0.5
              : kind === 'trail';

      return {
        kind,
        x: Math.random() * width,
        y: Math.random() * height,
        vx: Math.cos(driftAngle) * baseSpeed,
        vy: Math.sin(driftAngle) * baseSpeed,
        size,
        baseAlpha: useGreenAccent
          ? kind === 'trail'
            ? 0.46
            : 0.44
          : kind === 'flare'
            ? 0.52 + Math.random() * 0.32
            : kind === 'star6'
              ? 0.42 + Math.random() * 0.4
              : kind === 'star4'
                ? 0.34 + Math.random() * 0.46
                : kind === 'trail'
                  ? 0.38 + Math.random() * 0.22
                  : 0.2 + Math.random() * 0.34,
        rgb: paletteItem.rgb,
        glowRgb: paletteItem.glowRgb,
        depth,
        twinkleSpeed: 0.45 + Math.random() * 1.45,
        twinklePhase: Math.random() * Math.PI * 2,
        ephemeral,
        appearSpeed: kind === 'trail' ? 0.26 + Math.random() * 0.2 : 0.18 + Math.random() * 0.28,
        appearPhase: Math.random() * Math.PI * 2,
        rotation: kind === 'flare' ? (Math.random() - 0.5) * 0.18 : Math.random() * Math.PI,
        rotSpeed: kind === 'flare' || kind === 'trail' ? 0 : (Math.random() - 0.5) * 0.06,
        driftPhase: Math.random() * Math.PI * 2,
        wasVisible: true,
        trailLength: kind === 'trail' ? 28 + Math.random() * 26 : undefined,
      };
    };

    const entities: CosmicEntity[] = [
      ...Array.from({ length: dustCount }, (_, i) => createEntity('dust', i)),
      ...Array.from({ length: star4Count }, (_, i) => createEntity('star4', i)),
      ...Array.from({ length: star6Count }, (_, i) => createEntity('star6', i)),
      ...Array.from({ length: flareCount }, (_, i) => createEntity('flare', i)),
      ...Array.from({ length: trailCount }, (_, i) => createEntity('trail', i)),
    ];

    const target = { x: width * 0.55, y: height * 0.35 };
    const current = { x: width * 0.55, y: height * 0.35 };

    const handlePointerMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      target.x = e.clientX;
      target.y = e.clientY;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const attrReduced =
        document.documentElement.getAttribute('data-reduced-motion') === 'true';
      const reduceMotionNow = prefersReduced || attrReduced;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = now / 1000;

      current.x += (target.x - current.x) * 0.055;
      current.y += (target.y - current.y) * 0.055;

      const normX = (current.x / Math.max(width, 1) - 0.5) * 2;
      const normY = (current.y / Math.max(height, 1) - 0.5) * 2;

      if (!reduceMotionNow) {
        if (glowPrimaryRef.current) {
          glowPrimaryRef.current.style.transform = `translate3d(${current.x - 360}px, ${current.y - 360}px, 0)`;
        }
        if (glowSecondaryRef.current) {
          glowSecondaryRef.current.style.transform = `translate3d(${width - current.x * 0.4 - 280}px, ${height * 0.65 - current.y * 0.25 - 280}px, 0)`;
        }
        if (vortexPrimaryLayerRef.current) {
          vortexPrimaryLayerRef.current.style.transform = `translate3d(${normX * -14}px, ${normY * -10}px, 0)`;
        }
        if (vortexSecondaryLayerRef.current) {
          vortexSecondaryLayerRef.current.style.transform = `translate3d(${normX * 16}px, ${normY * 12}px, 0)`;
        }
        if (waveLayerRef.current) {
          waveLayerRef.current.style.transform = `translate3d(${normX * -10}px, ${normY * -8}px, 0)`;
        }
      }

      ctx.clearRect(0, 0, width, height);

      for (const item of entities) {
        if (!reduceMotionNow) {
          const meanderX = Math.sin(elapsed * 0.35 + item.driftPhase) * 0.032;
          const meanderY = Math.cos(elapsed * 0.28 + item.driftPhase) * 0.032;
          item.x += (item.vx + meanderX) * item.depth * (dt * 60);
          item.y += (item.vy + meanderY) * item.depth * (dt * 60);
          item.rotation += item.rotSpeed * dt;

          if (item.y < -36) item.y = height + 36;
          if (item.y > height + 36) item.y = -36;
          if (item.x < -36) item.x = width + 36;
          if (item.x > width + 36) item.x = -36;
        }

        const rawTwinkle = Math.sin(elapsed * item.twinkleSpeed + item.twinklePhase);
        const twinkleFactor = reduceMotionNow
          ? 0.82
          : 0.45 + 0.55 * Math.pow((rawTwinkle + 1) * 0.5, 1.45);

        let lifecycle = 1;
        if (item.ephemeral && !reduceMotionNow) {
          const wave = Math.sin(elapsed * item.appearSpeed + item.appearPhase);
          lifecycle = Math.pow(Math.max(0, wave), 1.6);
          if (lifecycle < 0.008 && item.wasVisible) {
            item.x = Math.random() * width;
            item.y = Math.random() * height;
            item.wasVisible = false;
          } else if (lifecycle >= 0.05) {
            item.wasVisible = true;
          }
        }

        const alpha = item.baseAlpha * twinkleFactor * lifecycle;
        if (alpha <= 0.015) continue;

        const px = reduceMotionNow ? item.x : item.x + normX * -10 * item.depth;
        const py = reduceMotionNow ? item.y : item.y + normY * -8 * item.depth;

        if (item.kind === 'trail') {
          const angle = Math.atan2(item.vy, item.vx);
          const len = item.trailLength || 36;
          const tx = px - Math.cos(angle) * len;
          const ty = py - Math.sin(angle) * len;

          const trailGrad = ctx.createLinearGradient(tx, ty, px, py);
          trailGrad.addColorStop(0, `rgba(${item.glowRgb}, 0)`);
          trailGrad.addColorStop(0.65, `rgba(${item.glowRgb}, ${alpha * 0.45})`);
          trailGrad.addColorStop(1, `rgba(${item.rgb}, ${alpha * 0.95})`);

          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = item.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px, py);
          ctx.stroke();

          const headGlow = ctx.createRadialGradient(px, py, 0, px, py, item.size * 4);
          headGlow.addColorStop(0, `rgba(255,255,255, ${alpha})`);
          headGlow.addColorStop(0.45, `rgba(${item.glowRgb}, ${alpha * 0.5})`);
          headGlow.addColorStop(1, `rgba(${item.glowRgb}, 0)`);
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(px, py, item.size * 4, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        if (item.kind === 'dust') {
          const glowR = item.size * 3.1;
          const grad = ctx.createRadialGradient(px, py, 0, px, py, glowR);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.9})`);
          grad.addColorStop(0.35, `rgba(${item.rgb}, ${alpha * 0.45})`);
          grad.addColorStop(1, `rgba(${item.glowRgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, glowR, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const dynamicScale = reduceMotionNow ? 1 : 0.88 + twinkleFactor * 0.22;
        const scaledSize = item.size * dynamicScale;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(item.rotation);

        if (item.kind === 'flare') {
          drawCrossFlare(ctx, scaledSize, alpha, item.rgb, item.glowRgb);
        } else {
          const glowRadius = scaledSize * 1.9;
          const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
          halo.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.55})`);
          halo.addColorStop(0.35, `rgba(${item.glowRgb}, ${alpha * 0.28})`);
          halo.addColorStop(1, `rgba(${item.glowRgb}, 0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
          ctx.fill();

          const numPoints = item.kind === 'star6' ? 6 : 4;
          drawCurvedStar(
            ctx,
            numPoints,
            scaledSize,
            item.kind === 'star6' ? 0.16 : 0.14,
            item.kind === 'star6',
          );

          const starFill = ctx.createRadialGradient(0, 0, 0, 0, 0, scaledSize);
          starFill.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha * 1.15)})`);
          starFill.addColorStop(0.55, `rgba(${item.rgb}, ${alpha * 0.9})`);
          starFill.addColorStop(1, `rgba(${item.glowRgb}, ${alpha * 0.5})`);
          ctx.fillStyle = starFill;
          ctx.fill();
        }

        ctx.restore();
      }

      if (!reduceMotionNow) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleReducedMotionChange = () => {
      prefersReduced = mediaQuery?.matches ?? false;
      window.cancelAnimationFrame(rafId);
      drawFrame(performance.now());
    };

    mediaQuery?.addEventListener('change', handleReducedMotionChange);
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      mediaQuery?.removeEventListener('change', handleReducedMotionChange);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#050508]"
    >
      {/* Layer 1: Deep Cinematic Atmospheric Nebula Clouds (Pink, Electric Blue, Violet, subtle Neon Green) */}
      <div
        className="absolute -top-[18%] -right-[10%] w-[78vw] max-w-[1040px] h-[78vw] max-h-[1040px] rounded-full blur-[150px] animate-nebula-drift-a will-change-transform"
        style={{
          background:
            'radial-gradient(circle at 42% 45%, rgba(255, 60, 172, 0.24) 0%, rgba(168, 85, 247, 0.17) 36%, rgba(40, 123, 255, 0.08) 64%, transparent 78%)',
        }}
      />

      <div
        className="absolute -bottom-[22%] -left-[12%] w-[82vw] max-w-[1100px] h-[82vw] max-h-[1100px] rounded-full blur-[160px] animate-nebula-drift-b will-change-transform"
        style={{
          background:
            'radial-gradient(circle at 55% 48%, rgba(40, 123, 255, 0.24) 0%, rgba(126, 91, 239, 0.16) 40%, rgba(255, 60, 172, 0.07) 66%, transparent 80%)',
        }}
      />

      {/* Subtle Neon Green Atmospheric Accent Mist (sparingly weighted) */}
      <div
        className="absolute top-[36%] left-[12%] w-[44vw] max-w-[560px] h-[44vw] max-h-[560px] rounded-full blur-[155px] animate-nebula-pulse will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(57, 255, 136, 0.09) 0%, rgba(40, 123, 255, 0.06) 48%, transparent 74%)',
        }}
      />

      {/* Mouse-interpolated Interactive Atmospheric Lighting */}
      <div
        ref={glowPrimaryRef}
        className="absolute top-0 left-0 w-[720px] h-[720px] rounded-full opacity-22 blur-[130px] will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 60, 172, 0.36) 0%, rgba(168, 85, 247, 0.24) 38%, rgba(40, 123, 255, 0.12) 64%, transparent 78%)',
        }}
      />
      <div
        ref={glowSecondaryRef}
        className="hidden md:block absolute top-0 left-0 w-[560px] h-[560px] rounded-full opacity-18 blur-[135px] will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(40, 123, 255, 0.4) 0%, rgba(57, 255, 136, 0.09) 48%, transparent 76%)',
        }}
      />

      {/* Layer 2: Primary Massive Rotating Abstract Cosmic Vortex Spiral (Top-Right / Center-Right) */}
      <div
        ref={vortexPrimaryLayerRef}
        className="absolute -top-[28vh] -right-[18vw] w-[112vmax] h-[112vmax] max-w-[1620px] max-h-[1620px] opacity-85 will-change-transform"
      >
        <div className="w-full h-full animate-spiral-cw animate-neon-breathe will-change-transform">
          <svg
            viewBox="0 0 1440 1440"
            fill="none"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="spiralPinkBlue" x1="140" y1="200" x2="1280" y2="1220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FF3CAC" stopOpacity="0.06" />
                <stop offset="28%" stopColor="#FF3CAC" stopOpacity="0.72" />
                <stop offset="56%" stopColor="#A855F7" stopOpacity="0.78" />
                <stop offset="84%" stopColor="#287BFF" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#287BFF" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="spiralVioletCyan" x1="1260" y1="220" x2="180" y2="1240" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#287BFF" stopOpacity="0.05" />
                <stop offset="32%" stopColor="#287BFF" stopOpacity="0.72" />
                <stop offset="65%" stopColor="#A855F7" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#FF3CAC" stopOpacity="0.08" />
              </linearGradient>
              <linearGradient id="spiralNeonGreen" x1="220" y1="1120" x2="1220" y2="300" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#287BFF" stopOpacity="0.04" />
                <stop offset="38%" stopColor="#39FF88" stopOpacity="0.58" />
                <stop offset="72%" stopColor="#287BFF" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#A855F7" stopOpacity="0.04" />
              </linearGradient>
              <filter id="spiralSoftGlow" x="-12%" y="-12%" width="124%" height="124%">
                <feGaussianBlur stdDeviation="4.5" />
              </filter>
            </defs>

            {primaryVortexStrands.map((strand) => (
              <g key={strand.id}>
                {strand.glow && (
                  <path
                    d={strand.d}
                    stroke={strand.stroke}
                    strokeWidth={strand.width * 4.2}
                    strokeOpacity={strand.glowOpacity ?? 0.18}
                    strokeLinecap="round"
                    filter="url(#spiralSoftGlow)"
                  />
                )}
                <path
                  d={strand.d}
                  stroke={strand.stroke}
                  strokeWidth={strand.width}
                  strokeOpacity={strand.opacity}
                  strokeLinecap="round"
                />
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Layer 3: Counter-Rotating Secondary Spiral Energy Vortex (Bottom-Left) */}
      <div
        ref={vortexSecondaryLayerRef}
        className="absolute -bottom-[34vh] -left-[22vw] w-[104vmax] h-[104vmax] max-w-[1500px] max-h-[1500px] opacity-80 will-change-transform"
      >
        <div className="w-full h-full animate-spiral-ccw will-change-transform">
          <svg
            viewBox="0 0 1320 1320"
            fill="none"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="spiralNeonGreenAlt" x1="160" y1="260" x2="1140" y2="1080" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FF3CAC" stopOpacity="0.05" />
                <stop offset="44%" stopColor="#39FF88" stopOpacity="0.54" />
                <stop offset="82%" stopColor="#287BFF" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#287BFF" stopOpacity="0.04" />
              </linearGradient>
              <filter id="spiralSoftGlowSecondary" x="-12%" y="-12%" width="124%" height="124%">
                <feGaussianBlur stdDeviation="4.5" />
              </filter>
            </defs>

            {secondaryVortexStrands.map((strand) => (
              <g key={strand.id}>
                {strand.glow && (
                  <path
                    d={strand.d}
                    stroke={strand.stroke}
                    strokeWidth={strand.width * 4}
                    strokeOpacity={strand.glowOpacity ?? 0.16}
                    strokeLinecap="round"
                    filter="url(#spiralSoftGlowSecondary)"
                  />
                )}
                <path
                  d={strand.d}
                  stroke={strand.stroke}
                  strokeWidth={strand.width}
                  strokeOpacity={strand.opacity}
                  strokeLinecap="round"
                />
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Layer 4: Multi-Strand Parallel Flowing Energy Wave Ribbons Across Full Viewport */}
      <div
        ref={waveLayerRef}
        className="absolute inset-x-[-8%] top-[16vh] h-[76vh] opacity-75 will-change-transform"
      >
        <svg
          viewBox="0 0 1640 720"
          fill="none"
          preserveAspectRatio="none"
          className="w-full h-full animate-wave-flow-slow will-change-transform"
        >
          <defs>
            <linearGradient id="ribbonPinkBlue" x1="-100" y1="360" x2="1740" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF3CAC" stopOpacity="0.04" />
              <stop offset="28%" stopColor="#FF3CAC" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#A855F7" stopOpacity="0.62" />
              <stop offset="82%" stopColor="#287BFF" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#287BFF" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id="ribbonBlueViolet" x1="-100" y1="220" x2="1740" y2="480" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#287BFF" stopOpacity="0.04" />
              <stop offset="32%" stopColor="#287BFF" stopOpacity="0.55" />
              <stop offset="68%" stopColor="#A855F7" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#FF3CAC" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="ribbonGreenAccent" x1="-100" y1="320" x2="1740" y2="260" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#287BFF" stopOpacity="0.03" />
              <stop offset="45%" stopColor="#39FF88" stopOpacity="0.52" />
              <stop offset="78%" stopColor="#287BFF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#287BFF" stopOpacity="0.03" />
            </linearGradient>
            <filter id="spiralSoftGlowRibbon" x="-10%" y="-15%" width="120%" height="130%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>

          {sweepingRibbonStrands.map((strand) => (
            <g key={strand.id}>
              {strand.glow && (
                <path
                  d={strand.d}
                  stroke={strand.stroke}
                  strokeWidth={strand.width * 4.5}
                  strokeOpacity={strand.glowOpacity ?? 0.16}
                  strokeLinecap="round"
                  filter="url(#spiralSoftGlowRibbon)"
                />
              )}
              <path
                d={strand.d}
                stroke={strand.stroke}
                strokeWidth={strand.width}
                strokeOpacity={strand.opacity}
                strokeLinecap="round"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Subtle Edge Contrast Vignette so foreground UI remains razor sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(5, 5, 8, 0.08) 0%, rgba(5, 5, 8, 0.36) 72%, rgba(5, 5, 8, 0.65) 100%)',
        }}
      />

      {/* Layer 5: Multi-depth Cosmic Star Sparkles, Cross Flares & Rare Neon Green Trails Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
