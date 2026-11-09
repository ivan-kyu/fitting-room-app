import sharp from "sharp";

const FROM = 212; // backdrop pixels this light start lifting...
const TO = 240; // ...and are pure white from here
const NEUTRAL = 20; // max channel spread for "white-ish grey" (keeps cream and beige garments out)

/**
 * Lifts the studio backdrop of a Look to pure white so it sits straight on the paper
 * (rendered with mix-blend-multiply). Only light, neutral pixels connected to the image
 * border are touched, so white or cream garments inside the figure keep their tones.
 * Returns WebP.
 */
export async function whitenBackdrop(input: Uint8Array): Promise<{ bytes: Uint8Array; mediaType: string }> {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const isBackdrop = (p: number) => {
    const r = data[p * 3], g = data[p * 3 + 1], b = data[p * 3 + 2];
    return Math.min(r, g, b) > FROM && Math.max(r, g, b) - Math.min(r, g, b) <= NEUTRAL;
  };

  // Flood fill from every border pixel through backdrop-like pixels.
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const push = (p: number) => {
    if (!seen[p] && isBackdrop(p)) {
      seen[p] = 1;
      queue[tail++] = p;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }

  for (let i = 0; i < tail; i++) {
    const o = queue[i] * 3;
    const t = Math.min(1, (Math.min(data[o], data[o + 1], data[o + 2]) - FROM) / (TO - FROM));
    const lift = t * t * (3 - 2 * t); // smoothstep: soft floor shadows stay soft
    for (let c = 0; c < 3; c++) data[o + c] = Math.round(data[o + c] + (255 - data[o + c]) * lift);
  }

  // Backdrop the figure encloses (between arm and body) is not border-connected: lift any
  // almost-white neutral pixel too. At this level a garment highlight barely changes.
  for (let o = 0; o < data.length; o += 3) {
    const lo = Math.min(data[o], data[o + 1], data[o + 2]);
    if (lo >= TO && Math.max(data[o], data[o + 1], data[o + 2]) - lo <= NEUTRAL) data[o] = data[o + 1] = data[o + 2] = 255;
  }

  const bytes = await sharp(data, { raw: info }).webp({ quality: 90 }).toBuffer();
  return { bytes: new Uint8Array(bytes), mediaType: "image/webp" };
}
