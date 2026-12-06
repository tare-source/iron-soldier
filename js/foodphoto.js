// Meal photo estimate: Claude looks at a photo of your food and estimates each item's weight,
// calories and macros. Uses your own Claude API key, stored only on this device. The photo is
// sent to Anthropic's API when you tap Estimate, and is not stored by the app.
import { S, setKV } from './store.js';

export const MODEL = 'claude-opus-5-5';
const MAX_EDGE = 1568; // Larger images are downscaled by the API anyway; smaller uploads are faster.

const SYSTEM = `You estimate the nutrition of food in a photo for a fitness tracking app used by someone training for muscle and fat loss.
Identify each distinct food or drink you can see. For each one estimate the served weight in grams from visual cues: a dinner plate is about 26 cm across, a fork about 19 cm, a hand about 18 cm, packaging sizes, and how high the food is piled. Then give calories, protein, carbohydrate and fat for that portion from standard food composition tables. Count cooking oil, butter, sauces and dressings you can see or that are typical for the dish as their own items.
Name items in plain English, short (for example "Grilled chicken breast", "White rice, cooked", "Olive oil (estimated)").
If the user adds a note, treat it as true: it may give the food, the amount or how it was cooked.
Rate each item's confidence: high when the food and amount are clear, medium when one of them is uncertain, low when both are.
If the photo shows no food or drink, return no items and say so in notes. Keep notes to one or two short sentences: say what was hardest to judge.`;

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          grams: { type: 'number' },
          kcal: { type: 'number' },
          protein_g: { type: 'number' },
          carbs_g: { type: 'number' },
          fat_g: { type: 'number' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
        },
        required: ['name', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'confidence'],
        additionalProperties: false,
      },
    },
    notes: { type: 'string' },
  },
  required: ['items', 'notes'],
  additionalProperties: false,
};

export const hasKey = () => !!(S.ai?.key || '').trim();
export const saveAi = (patch) => setKV('ai', { ...(S.ai || {}), ...patch });
export const looksLikeKey = (k) => /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(String(k || '').trim());

/** Downscale and re-encode the photo as JPEG; returns base64 without the data: prefix. */
export async function prepareImage(file) {
  const img = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.85));
    const data = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1]);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
    return { data, width: c.width, height: c.height, bytes: blob.size };
  } finally {
    img.close?.();
  }
}

let sdk = null;
const loadSdk = () => (sdk ||= import('./vendor/anthropic-sdk.mjs').then((m) => m.Anthropic));

const round1 = (v) => Math.max(0, Math.round(Number(v) * 10) / 10);

/**
 * Estimate a meal from a photo. Resolves to { items: [{ name, grams, kcal, p, c, f, confidence }], notes }.
 * Throws an Error with a message meant for the user when something goes wrong.
 */
export async function estimateMeal(file, note = '') {
  if (!hasKey()) throw new Error('Add your Claude API key first.');
  if (!navigator.onLine) throw new Error('You are offline. Photo estimates need an internet connection.');
  const img = await prepareImage(file);
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey: S.ai.key.trim(), dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 90_000 });
  let response;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img.data } },
          { type: 'text', text: note.trim() ? `My note about this meal: ${note.trim()}` : 'Estimate this meal.' },
        ],
      }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error('Your Claude API key was not accepted. Check it in Profile, Food photo estimates.');
    if (e instanceof Anthropic.PermissionDeniedError) throw new Error('Your API key does not have access to this model. Check your account in the Claude Console.');
    if (e instanceof Anthropic.RateLimitError) throw new Error('Too many requests right now, or your API credit has run out. Try again in a minute, or check your Claude Console billing.');
    if (e instanceof Anthropic.BadRequestError) throw new Error(`The request was not accepted: ${e.message}`);
    if (e instanceof Anthropic.APIConnectionError) throw new Error('Could not reach the Claude API. Check your connection and try again.');
    if (e instanceof Anthropic.APIError) throw new Error(`The Claude API returned an error (${e.status ?? 'unknown'}). Try again in a moment.`);
    throw e;
  }
  if (response.stop_reason === 'refusal') throw new Error('Claude did not estimate this photo. Try another photo, or log the food by hand.');
  if (response.stop_reason === 'max_tokens') throw new Error('The estimate was cut off. Try a photo with fewer foods in it.');
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  let out;
  try { out = JSON.parse(text); } catch { throw new Error('The estimate could not be read. Try again.'); }
  const items = (out.items || []).map((it) => ({
    name: String(it.name || 'Food').slice(0, 80),
    grams: Math.round(Number(it.grams) || 0),
    kcal: Math.round(Number(it.kcal) || 0),
    p: round1(it.protein_g), c: round1(it.carbs_g), f: round1(it.fat_g),
    confidence: ['high', 'medium', 'low'].includes(it.confidence) ? it.confidence : 'medium',
  })).filter((it) => it.kcal >= 0);
  return { items, notes: String(out.notes || ''), usage: response.usage || null };
}
