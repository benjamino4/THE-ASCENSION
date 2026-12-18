import obsidianPackTextureUrl from '../assets/images/obsidian_pack_texture_1797594325227.jpg';

let cachedPackDataUrl: string | null = null;
let cachedCardBackDataUrl: string | null = null;

const TEX_W = 240;
const TEX_H = 336;

function createCanvas2d(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for obsidian pack textures.');
  }
  return { canvas, ctx };
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<readonly [number, number]>,
) {
  ctx.beginPath();
  points.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

export function createObsidianPackTextureDataUrl(): string {
  if (obsidianPackTextureUrl) return obsidianPackTextureUrl;
  if (cachedPackDataUrl) return cachedPackDataUrl;

  const { canvas, ctx } = createCanvas2d();

  // 1. Deep Obsidian Foil Base Gradient
  const bodyGrad = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
  bodyGrad.addColorStop(0, '#14082C');
  bodyGrad.addColorStop(0.28, '#281154');
  bodyGrad.addColorStop(0.55, '#0F0622');
  bodyGrad.addColorStop(0.84, '#1F0C42');
  bodyGrad.addColorStop(1, '#05020C');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 14, TEX_W, TEX_H - 28);

  // Subtle vertical foil micro-sheen stripes
  ctx.save();
  for (let x = 10; x < TEX_W; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255, 255, 255, 0.03)' : 'rgba(139, 92, 246, 0.04)';
    ctx.fillRect(x, 16, 2, TEX_H - 32);
  }
  ctx.restore();

  // Top-left warm amber-gold foil bloom & bottom-right royal violet bounce
  const warmBloom = ctx.createRadialGradient(34, 52, 4, 34, 52, 165);
  warmBloom.addColorStop(0, 'rgba(253, 230, 138, 0.28)');
  warmBloom.addColorStop(0.45, 'rgba(245, 158, 11, 0.12)');
  warmBloom.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = warmBloom;
  ctx.fillRect(0, 14, TEX_W, TEX_H - 28);

  const violetBloom = ctx.createRadialGradient(TEX_W - 28, TEX_H - 48, 8, TEX_W - 28, TEX_H - 48, 160);
  violetBloom.addColorStop(0, 'rgba(168, 85, 247, 0.34)');
  violetBloom.addColorStop(0.6, 'rgba(109, 40, 217, 0.12)');
  violetBloom.addColorStop(1, 'rgba(109, 40, 217, 0)');
  ctx.fillStyle = violetBloom;
  ctx.fillRect(0, 14, TEX_W, TEX_H - 28);

  // Diagonal foil wrapper crease lines
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, 42);
  ctx.lineTo(TEX_W - 12, 290);
  ctx.moveTo(TEX_W - 18, 52);
  ctx.lineTo(20, 272);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(2, 1, 7, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(12, 44);
  ctx.lineTo(TEX_W - 12, 292);
  ctx.stroke();
  ctx.restore();

  // Outer foil beveled border
  ctx.strokeStyle = '#6D28D9';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 18, TEX_W - 8, TEX_H - 36);
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(6.5, 20.5, TEX_W - 13, TEX_H - 41);

  // 2. Top & Bottom Serrated Metallic Foil Crimps
  const drawCrimpBand = (y: number, isTop: boolean) => {
    const crimpGrad = ctx.createLinearGradient(0, y, TEX_W, y);
    crimpGrad.addColorStop(0, '#4C1D95');
    crimpGrad.addColorStop(0.24, '#C084FC');
    crimpGrad.addColorStop(0.5, '#FEF3C7');
    crimpGrad.addColorStop(0.76, '#A855F7');
    crimpGrad.addColorStop(1, '#3B0764');

    const toothW = 12;
    const steps = Math.floor(TEX_W / toothW);
    ctx.fillStyle = '#090315';
    ctx.fillRect(0, y + (isTop ? 5 : 0), TEX_W, 13);

    // Sawtooth edge triangles
    ctx.fillStyle = crimpGrad;
    ctx.beginPath();
    if (isTop) {
      ctx.moveTo(0, y + 18);
      for (let i = 0; i < steps; i += 1) {
        const x0 = i * toothW;
        ctx.lineTo(x0 + toothW * 0.5, y);
        ctx.lineTo(x0 + toothW, y + 7);
      }
      ctx.lineTo(TEX_W, y + 18);
    } else {
      ctx.moveTo(0, y);
      for (let i = 0; i < steps; i += 1) {
        const x0 = i * toothW;
        ctx.lineTo(x0 + toothW * 0.5, y + 18);
        ctx.lineTo(x0 + toothW, y + 11);
      }
      ctx.lineTo(TEX_W, y);
    }
    ctx.closePath();
    ctx.fill();

    // Vertical metallic crimp ribs
    ctx.strokeStyle = 'rgba(10, 4, 24, 0.55)';
    ctx.lineWidth = 1.5;
    for (let x = 6; x < TEX_W; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, y + (isTop ? 6 : 1));
      ctx.lineTo(x, y + (isTop ? 17 : 12));
      ctx.stroke();
    }

    // Gold seam line under crimp
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(2, isTop ? y + 17 : y - 2, TEX_W - 4, 2);
  };

  drawCrimpBand(0, true);
  drawCrimpBand(TEX_H - 18, false);

  // 3. Recessed Inner Octagonal Seal Frame (with dark AO shadow)
  const octOuter: ReadonlyArray<readonly [number, number]> = [
    [36, 36],
    [TEX_W - 36, 36],
    [TEX_W - 18, 56],
    [TEX_W - 18, TEX_H - 56],
    [TEX_W - 36, TEX_H - 36],
    [36, TEX_H - 36],
    [18, TEX_H - 56],
    [18, 56],
  ];
  const octInner: ReadonlyArray<readonly [number, number]> = [
    [42, 44],
    [TEX_W - 42, 44],
    [TEX_W - 26, 62],
    [TEX_W - 26, TEX_H - 62],
    [TEX_W - 42, TEX_H - 44],
    [42, TEX_H - 44],
    [26, TEX_H - 62],
    [26, 62],
  ];

  // Outer drop shadow
  ctx.save();
  ctx.translate(3, 4);
  drawPolygonPath(ctx, octOuter);
  ctx.fillStyle = 'rgba(2, 1, 8, 0.85)';
  ctx.fill();
  ctx.restore();

  // Gold bezel rim
  drawPolygonPath(ctx, octOuter);
  const goldRimGrad = ctx.createLinearGradient(20, 36, TEX_W - 20, TEX_H - 36);
  goldRimGrad.addColorStop(0, '#FEF3C7');
  goldRimGrad.addColorStop(0.45, '#F59E0B');
  goldRimGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = '#090314';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = goldRimGrad;
  ctx.stroke();

  // Recessed interior well
  drawPolygonPath(ctx, octInner);
  const wellGrad = ctx.createLinearGradient(0, 44, 0, TEX_H - 44);
  wellGrad.addColorStop(0, '#090418');
  wellGrad.addColorStop(0.5, '#170B33');
  wellGrad.addColorStop(1, '#070212');
  ctx.fillStyle = wellGrad;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
  ctx.stroke();

  // 4. Center Monarch Gate Crest & Seal Lines
  const cx = TEX_W / 2;
  const cy = TEX_H / 2 - 6;

  // Radial rune circle
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Diamond Monarch Sigil
  const diamondOuter: ReadonlyArray<readonly [number, number]> = [
    [cx, cy - 48],
    [cx + 40, cy],
    [cx, cy + 48],
    [cx - 40, cy],
  ];
  drawPolygonPath(ctx, diamondOuter);
  const sigilGrad = ctx.createLinearGradient(cx - 40, cy - 48, cx + 40, cy + 48);
  sigilGrad.addColorStop(0, '#7C3AED');
  sigilGrad.addColorStop(0.5, '#4C1D95');
  sigilGrad.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = sigilGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FDE68A';
  ctx.stroke();

  // Inner Cyan-Gold Core
  const diamondCore: ReadonlyArray<readonly [number, number]> = [
    [cx, cy - 26],
    [cx + 21, cy],
    [cx, cy + 26],
    [cx - 21, cy],
  ];
  drawPolygonPath(ctx, diamondCore);
  const coreGrad = ctx.createLinearGradient(cx, cy - 26, cx, cy + 26);
  coreGrad.addColorStop(0, '#FEF3C7');
  coreGrad.addColorStop(0.5, '#F59E0B');
  coreGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = coreGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#090314';
  ctx.stroke();

  // Eye-slit rune inside core
  ctx.fillStyle = '#67E8F9';
  ctx.beginPath();
  ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090314';
  ctx.fillRect(cx - 1.4, cy - 5, 2.8, 10);

  // Corner diamond studs
  const studs: ReadonlyArray<readonly [number, number]> = [
    [34, 62],
    [TEX_W - 34, 62],
    [34, TEX_H - 62],
    [TEX_W - 34, TEX_H - 62],
  ];
  studs.forEach(([sx, sy]) => {
    drawPolygonPath(ctx, [
      [sx, sy - 5],
      [sx + 5, sy],
      [sx, sy + 5],
      [sx - 5, sy],
    ]);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
  });

  // 5. Foil Embossed Pack Title Plate
  ctx.fillStyle = 'rgba(5, 2, 12, 0.9)';
  ctx.fillRect(40, 56, TEX_W - 80, 22);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(40, 56, TEX_W - 80, 22);

  ctx.fillStyle = '#FEF3C7';
  ctx.font = '900 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OBSIDIAN RUNE', cx, 67);

  ctx.fillStyle = 'rgba(5, 2, 12, 0.92)';
  ctx.fillRect(46, TEX_H - 80, TEX_W - 92, 22);
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
  ctx.strokeRect(46, TEX_H - 80, TEX_W - 92, 22);

  ctx.fillStyle = '#67E8F9';
  ctx.font = '900 9px system-ui, -apple-system, sans-serif';
  ctx.fillText('ASCENSION · 2 VESSELS', cx, TEX_H - 69);

  cachedPackDataUrl = canvas.toDataURL('image/png');
  return cachedPackDataUrl;
}

export function createObsidianCardBackDataUrl(): string {
  if (cachedCardBackDataUrl) return cachedCardBackDataUrl;

  const { canvas, ctx } = createCanvas2d();

  // Deep obsidian-indigo card body with radial nebula gradient
  const bgGrad = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
  bgGrad.addColorStop(0, '#17143A');
  bgGrad.addColorStop(0.5, '#0B0920');
  bgGrad.addColorStop(1, '#050411');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  const nebula = ctx.createRadialGradient(TEX_W * 0.48, TEX_H * 0.46, 8, TEX_W * 0.48, TEX_H * 0.46, 140);
  nebula.addColorStop(0, 'rgba(76, 29, 149, 0.52)');
  nebula.addColorStop(0.55, 'rgba(30, 13, 66, 0.25)');
  nebula.addColorStop(1, 'rgba(5, 4, 17, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Fine paper/grain weave micro-pattern
  ctx.fillStyle = 'rgba(199, 210, 254, 0.04)';
  for (let y = 0; y < TEX_H; y += 6) {
    ctx.fillRect(0, y, TEX_W, 1);
  }
  for (let x = 0; x < TEX_W; x += 6) {
    ctx.fillRect(x, 0, 1, TEX_H);
  }

  const cx = TEX_W / 2;
  const cy = TEX_H / 2;

  // Faint arcane watermark rings
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.18)';
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Thin corner filigree ornaments + tiny bronze-gold rivets (no thick border frames)
  const drawCornerFiligree = (x: number, y: number, dx: number, dy: number) => {
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 24);
    ctx.lineTo(x, y + dy * 4);
    ctx.quadraticCurveTo(x, y, x + dx * 4, y);
    ctx.lineTo(x + dx * 24, y);
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(x + dx * 7, y + dy * 7, 2, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCornerFiligree(14, 14, 1, 1);
  drawCornerFiligree(TEX_W - 14, 14, -1, 1);
  drawCornerFiligree(14, TEX_H - 14, 1, -1);
  drawCornerFiligree(TEX_W - 14, TEX_H - 14, -1, -1);

  // Sculpted central Monarch/Gate sigil with bottom-right cast shadow
  ctx.fillStyle = 'rgba(2, 1, 8, 0.88)';
  ctx.beginPath();
  ctx.arc(cx + 3, cy + 4, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0B071B';
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawPolygonPath(ctx, [
    [cx, cy - 68],
    [cx + 50, cy],
    [cx, cy + 68],
    [cx - 50, cy],
  ]);
  ctx.fillStyle = '#120C29';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Core gem inside Gate Eye
  ctx.fillStyle = '#4C1D95';
  ctx.strokeStyle = '#C084FC';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawPolygonPath(ctx, [
    [cx, cy - 12],
    [cx + 6, cy],
    [cx, cy + 12],
    [cx - 6, cy],
  ]);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Diagonal curved glossy sheen polygon across upper half
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(TEX_W, 0);
  ctx.lineTo(TEX_W, 42);
  ctx.quadraticCurveTo(TEX_W * 0.45, 76, 0, 128);
  ctx.closePath();
  ctx.fill();

  cachedCardBackDataUrl = canvas.toDataURL('image/png');
  return cachedCardBackDataUrl;
}
