import React, { useEffect, useRef, useState } from 'react';

export type PixelSpellKind =
  | 'slash'
  | 'shield'
  | 'arcane'
  | 'pierce'
  | 'heal'
  | 'drain'
  | 'breakthrough';

interface PixelPalette {
  core: string;
  mid: string;
  outer: string;
  spark: string;
}

const SPELL_PALETTES: Record<PixelSpellKind, PixelPalette> = {
  slash: { core: '#FFFFFF', mid: '#FB7185', outer: '#DC2626', spark: '#FDE047' },
  shield: { core: '#FFFFFF', mid: '#67E8F9', outer: '#0284C7', spark: '#34D399' },
  arcane: { core: '#FFFFFF', mid: '#D8B4FE', outer: '#7C3AED', spark: '#F0ABFC' },
  pierce: { core: '#FFFFFF', mid: '#FDBA74', outer: '#EA580C', spark: '#EF4444' },
  heal: { core: '#FFFFFF', mid: '#6EE7B7', outer: '#059669', spark: '#A7F3D0' },
  drain: { core: '#F5D0FE', mid: '#C084FC', outer: '#581C87', spark: '#F43F5E' },
  breakthrough: { core: '#FEF08A', mid: '#F97316', outer: '#991B1B', spark: '#C084FC' },
};

const TOTAL_FRAMES = 10;
const FRAME_INTERVAL_MS = 44;

function drawPixelSpriteFrame(
  ctx: CanvasRenderingContext2D,
  kind: PixelSpellKind,
  frame: number,
) {
  const pal = SPELL_PALETTES[kind];
  ctx.clearRect(0, 0, 48, 48);
  ctx.imageSmoothingEnabled = false;

  // Render on crisp 2px pixel blocks inside 48x48 frame (24x24 virtual grid)
  const px = (gx: number, gy: number, color: string, size = 2) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(gx) * 2, Math.round(gy) * 2, size, size);
  };

  const t = frame / (TOTAL_FRAMES - 1);
  const fadeOut = frame >= TOTAL_FRAMES - 2 ? 0.55 : 1;
  ctx.globalAlpha = fadeOut;

  if (kind === 'slash' || kind === 'breakthrough') {
    // Sweeping pixel crescent diagonal cut + pixel sparks
    const progress = Math.min(1, t * 1.4);
    const steps = Math.floor(progress * 16);
    for (let i = 0; i <= steps; i++) {
      const u = i / 16;
      const x = 4 + u * 16;
      const y = 19 - Math.sin(u * Math.PI) * 7 - u * 12;
      px(x, y, pal.outer, 4);
      px(x, y + 1, pal.mid, 2);
      if (i > steps - 5) {
        px(x, y, pal.core, 2);
      }
    }
    if (frame >= 2 && frame <= 7) {
      const r = frame - 1;
      px(12 - r, 12 - r, pal.spark, 2);
      px(12 + r, 12 + r, pal.spark, 2);
      px(12 + r, 12 - r, pal.core, 2);
      px(12 - r, 12 + r, pal.mid, 2);
    }
    return;
  }

  if (kind === 'pierce') {
    // Horizontal-diagonal piercing lance + cross breach burst
    const len = Math.min(18, Math.floor((frame + 2) * 2.2));
    for (let i = 0; i < len; i++) {
      const x = 3 + i;
      const y = 19 - Math.floor(i * 0.72);
      px(x, y, pal.outer, 4);
      px(x, y, pal.core, 2);
    }
    const impact = Math.min(6, frame);
    px(18 - impact, 7, pal.spark, 2);
    px(18 + impact * 0.5, 7 + impact * 0.5, pal.mid, 2);
    px(18, 7 - impact * 0.6, pal.core, 2);
    return;
  }

  if (kind === 'shield') {
    // Pixel hex barrier flare expanding & sparking
    const radius = 3 + Math.min(7, frame);
    for (let a = 0; a < 16; a++) {
      const rad = (a / 16) * Math.PI * 2;
      const x = 12 + Math.round(Math.cos(rad) * radius);
      const y = 12 + Math.round(Math.sin(rad) * radius);
      px(x, y, a % 2 === 0 ? pal.mid : pal.outer, 2);
    }
    if (frame >= 2 && frame <= 6) {
      px(12, 9, pal.core, 2);
      px(12, 11, pal.core, 2);
      px(10, 11, pal.core, 2);
      px(14, 11, pal.core, 2);
      px(12, 13, pal.spark, 2);
    }
    return;
  }

  if (kind === 'heal') {
    // Rising emerald pixel cross motes
    const lift = Math.floor(t * 9);
    const pts = [
      [8, 18 - lift],
      [12, 15 - lift],
      [16, 17 - lift],
      [10, 21 - Math.floor(lift * 0.7)],
      [15, 20 - Math.floor(lift * 0.8)],
    ];
    for (const [cx, cy] of pts) {
      if (cy >= 2 && cy <= 22) {
        px(cx, cy, pal.outer, 2);
        px(cx + 1, cy, pal.core, 2);
        px(cx - 1, cy, pal.mid, 2);
        px(cx, cy - 1, pal.spark, 2);
        px(cx, cy + 1, pal.mid, 2);
      }
    }
    return;
  }

  // 'arcane' or 'drain': expanding pixel star + orbiting runic pixels
  const ringR = 2 + frame * 0.85;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + frame * 0.45;
    const x = 12 + Math.round(Math.cos(angle) * ringR);
    const y = 12 + Math.round(Math.sin(angle) * ringR);
    px(x, y, i % 2 === 0 ? pal.mid : pal.outer, 2);
  }
  const starArm = Math.max(1, 5 - Math.floor(frame / 2));
  for (let s = -starArm; s <= starArm; s++) {
    px(12 + s, 12, s === 0 ? pal.core : pal.spark, 2);
    px(12, 12 + s, s === 0 ? pal.core : pal.mid, 2);
  }
}

export const PixelSpellFxOverlay: React.FC<{
  kind: PixelSpellKind | null;
  triggerKey: string | number;
  className?: string;
}> = ({ kind, triggerKey, className = 'w-16 h-16' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState<boolean>(false);

  useEffect(() => {
    if (!kind) {
      setActive(false);
      return;
    }
    setActive(true);
    let frame = 0;
    const drawCurrent = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawPixelSpriteFrame(ctx, kind, frame);
    };

    drawCurrent();
    const interval = window.setInterval(() => {
      frame += 1;
      if (frame >= TOTAL_FRAMES) {
        window.clearInterval(interval);
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx?.clearRect(0, 0, 48, 48);
        }
        setActive(false);
        return;
      }
      drawCurrent();
    }, FRAME_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [kind, triggerKey]);

  if (!kind || !active) return null;

  return (
    <canvas
      ref={canvasRef}
      width={48}
      height={48}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
