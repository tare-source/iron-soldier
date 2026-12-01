// Barcode scanning for packaged food. The photo is read on the device; only the barcode number is sent to
// Open Food Facts (a free, public food database) to look up the nutrition values per 100 g.
import { S } from './store.js';
import { isNative } from './native.js';

/** Valid EAN-8, UPC-A (12), EAN-13 or GTIN-14 with a correct check digit. */
export function validCode(code) {
  const c = String(code || '').replace(/\D/g, '');
  if (![8, 12, 13, 14].includes(c.length)) return false;
  const digits = c.split('').map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((a, d, i) => a + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

let zx = null;
function loadZXing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  if (zx) return zx;
  zx = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/zxing.min.js', import.meta.url).href;
    s.onload = () => resolve(window.ZXing);
    s.onerror = () => { zx = null; reject(new Error('The barcode reader could not be loaded.')); };
    document.head.appendChild(s);
  });
  return zx;
}

function canvasFrom(img, max) {
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Read a food barcode from a photo. Returns the digits, or null when none is found. */
export async function decodePhoto(file) {
  const img = await createImageBitmap(file);
  try {
    // Not inside the Android app: its WebView's detector needs Google Play Services wiring and crashes the app.
    if ('BarcodeDetector' in window && !isNative()) {
      try {
        const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        const found = await det.detect(img);
        const hit = found.map((x) => x.rawValue).find(validCode);
        if (hit) return hit;
      } catch { /* fall through to the bundled reader */ }
    }
    const Z = await loadZXing();
    const hints = new Map();
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
    hints.set(Z.DecodeHintType.TRY_HARDER, true);
    const reader = new Z.MultiFormatReader();
    reader.setHints(hints);
    // A few sizes and two thresholding methods; most photos decode on the first try.
    const tries = [[1280, Z.HybridBinarizer], [1280, Z.GlobalHistogramBinarizer], [800, Z.HybridBinarizer], [1920, Z.HybridBinarizer]];
    for (const [max, Bin] of tries) {
      try {
        const text = reader.decode(new Z.BinaryBitmap(new Bin(new Z.HTMLCanvasElementLuminanceSource(canvasFrom(img, max)))), hints).getText();
        if (validCode(text)) return text;
      } catch { /* not found at this size */ }
    }
    return null;
  } finally {
    img.close?.();
  }
}

const round1 = (v) => Math.round(v * 10) / 10;

/** A food you already saved under this barcode. */
export const savedFood = (code) => S.foods.find((f) => f.barcode === code) || null;

/**
 * Look up a barcode in Open Food Facts. Only the barcode is sent.
 * Returns { found: true, food } with values per 100 g, { found: false } or { error }.
 */
export async function lookup(code) {
  if (!validCode(code)) return { error: 'That is not a valid product barcode. Check the digits.' };
  if (!navigator.onLine) return { error: 'You are offline. Connect to look up a new product, or enter the values from the label.' };
  let res;
  try {
    res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,product_name_en,generic_name,brands,nutriments,serving_size,serving_quantity`, { headers: { Accept: 'application/json' } });
  } catch {
    return { error: 'Open Food Facts could not be reached. Try again, or enter the values from the label.' };
  }
  if (res.status === 404) return { found: false };
  if (!res.ok) return { error: `Open Food Facts answered with an error (${res.status}). Try again later.` };
  const j = await res.json();
  if (j.status !== 1 || !j.product) return { found: false };
  const p = j.product;
  const n = p.nutriments || {};
  const kcal = n['energy-kcal_100g'] ?? (n.energy_100g != null ? n.energy_100g / 4.184 : null);
  const name = (p.product_name_en || p.product_name || p.generic_name || '').trim();
  const brand = (p.brands || '').split(',')[0].trim();
  const food = {
    name: [brand, name].filter(Boolean).join(' ').slice(0, 80),
    kcal: kcal != null ? Math.round(kcal) : null,
    p: n.proteins_100g != null ? round1(n.proteins_100g) : null,
    c: n.carbohydrates_100g != null ? round1(n.carbohydrates_100g) : null,
    f: n.fat_100g != null ? round1(n.fat_100g) : null,
    barcode: code,
    serving: p.serving_quantity > 0 ? { g: Math.round(p.serving_quantity), label: '1 serving' } : null,
  };
  const complete = [food.kcal, food.p, food.c, food.f].every((v) => v != null) && !!food.name;
  if (!food.name && [food.kcal, food.p, food.c, food.f].every((v) => v == null)) return { found: false };
  return { found: true, complete, food };
}
