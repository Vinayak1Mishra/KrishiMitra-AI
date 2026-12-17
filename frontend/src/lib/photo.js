/** Shrinks a photo in the browser. It uploads fast on a village connection and stays under Vercel's 4.5 MB limit. */
export async function shrinkPhoto(file, max = 1280) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return await toJpeg(canvas);
  } catch {
    return file; // let the server explain what is wrong with it
  } finally {
    URL.revokeObjectURL(url);
  }
}

const toJpeg = (canvas) => new Promise((ok, fail) => {
  canvas.toBlob((b) => (b ? ok(new File([b], 'photo.jpg', { type: 'image/jpeg' })) : fail(new Error('encode'))), 'image/jpeg', 0.88);
});

// Small seeded random, so a sample looks the same every time
const seeded = (n) => () => {
  n = (n * 16807) % 2147483647;
  return n / 2147483647;
};

function grain(ctx, w, h, rnd, amount) {
  const px = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < px.data.length; i += 4) {
    const d = (rnd() - 0.5) * amount;
    px.data[i] += d; px.data[i + 1] += d; px.data[i + 2] += d;
  }
  ctx.putImageData(px, 0, 0);
}

/** A drawn leaf for trying the leaf check without a photo. kind: 'healthy' | 'yellow' | 'brown' */
export function drawSampleLeaf(kind) {
  const W = 640, H = 480, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rnd = seeded({ healthy: 11, yellow: 23, brown: 37 }[kind]);
  ctx.fillStyle = '#CBD3CF';
  ctx.fillRect(0, 0, W, H);

  const outline = new Path2D('M40 250 C120 70 380 20 605 225 C420 440 150 450 40 250 Z');
  const g = ctx.createLinearGradient(0, 60, 0, 430);
  g.addColorStop(0, '#4C9A3C');
  g.addColorStop(1, '#2F7530');
  ctx.fillStyle = g;
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);
  if (kind === 'yellow') {
    for (let i = 0; i < 95; i += 1) {
      ctx.fillStyle = `rgba(${222 + rnd() * 20},${196 + rnd() * 18},${48 + rnd() * 30},.85)`;
      ctx.beginPath();
      ctx.ellipse(rnd() * W, rnd() * H, 12 + rnd() * 24, 8 + rnd() * 13, rnd() * 3, 0, 7);
      ctx.fill();
    }
  }
  if (kind === 'brown') {
    for (let i = 0; i < 34; i += 1) {
      const x = 60 + rnd() * 520, y = 80 + rnd() * 320, r = 9 + rnd() * 20;
      for (const [k, colour] of [[1.35, 'rgba(205,180,60,.75)'], [1, '#8A5526'], [0.6, '#6B3D1B'], [0.28, '#8A5526']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(x, y, r * k, r * k * 0.85, 0.4, 0, 7);
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = 'rgba(205,230,170,.75)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(40, 250); ctx.quadraticCurveTo(330, 225, 605, 225); ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 1; i < 9; i += 1) {
    const x = 40 + i * 60;
    ctx.beginPath(); ctx.moveTo(x, 243 - i); ctx.quadraticCurveTo(x + 45, 160, x + 110, 70); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 243 - i); ctx.quadraticCurveTo(x + 45, 330, x + 110, 420); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#2F7530';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(42, 250); ctx.lineTo(0, 262); ctx.stroke();
  grain(ctx, W, H, rnd, 26);
  return toJpeg(c);
}

/** A drawn tray of tomatoes for trying the counter without a photo. */
export function drawSampleTray() {
  const W = 720, H = 480, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rnd = seeded(5);
  ctx.fillStyle = '#D9D2C3';
  ctx.fillRect(0, 0, W, H);
  const colours = [['#F2604A', '#B8231A'], ['#F2604A', '#B8231A'], ['#F6A83C', '#C87412'], ['#F2604A', '#B8231A'], ['#F2604A', '#B8231A'], ['#F2604A', '#B8231A'], ['#F2604A', '#B8231A'], ['#F6A83C', '#C87412']];
  colours.forEach(([light, dark], i) => {
    const x = 110 + (i % 4) * 166 + rnd() * 10, y = 130 + Math.floor(i / 4) * 215 + rnd() * 14, r = 62 + rnd() * 8;
    ctx.fillStyle = 'rgba(60,45,30,.28)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + r * 0.82, r * 0.95, r * 0.3, 0, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.92, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.16, r * 0.1, -0.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#3F7A2E';
    for (let k = 0; k < 5; k += 1) {
      ctx.save(); ctx.translate(x, y - r * 0.6); ctx.rotate((k / 5) * 6.283);
      ctx.beginPath(); ctx.ellipse(0, r * 0.17, r * 0.06, r * 0.2, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  });
  grain(ctx, W, H, rnd, 16);
  return toJpeg(c);
}
