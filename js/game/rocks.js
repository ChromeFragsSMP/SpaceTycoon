// Verstreute Proben auf der Oberfläche. Die Lage ergibt sich aus dem Ort, gespeichert wird nur, was schon weg ist.
import { TAU, hash2, mod, wrapPi } from '../core/util.js';
import { biomeId, isWater, thOf } from '../data/bodies.js';
import { SAMPLES_OF, FINDS } from '../data/samples.js';

const CELL = 11;
const seedOf = (b) => { let s = 7; for (const c of b.id) s = (s * 33 + c.charCodeAt(0)) | 0; return s; };

/** Steine im Umkreis von range Metern um th. */
export function rocksNear(b, th, range, taken) {
  const list = SAMPLES_OF[b.id]; if (!list) return [];
  const circ = TAU * b.R, n = Math.max(8, Math.floor(circ / CELL)), sd = seedOf(b), c = Math.floor(mod(th, TAU) / TAU * n), k = Math.ceil(range / CELL), out = [];
  for (let i = c - k; i <= c + k; i++) {
    const q = mod(i, n); if (taken?.[q]) continue;
    const h = hash2(sd, q); if (h > 0.62) continue;
    const t = wrapPi((q + 0.2 + 0.6 * hash2(sd + 1, q)) / n * TAU);
    if (b.id === 'erde' && Math.abs(wrapPi(t + Math.PI / 2)) * b.R < 45) continue;
    const bio = biomeId(b, t), l = list.filter((s) => !s.bio || s.bio.includes(bio)); if (!l.length) continue;
    const w = l.map((s) => [0, 6, 1.7, 0.5][s.rar]), sum = w.reduce((a, x) => a + x, 0); let r = hash2(sd + 2, q) * sum, j = 0;
    while (r > w[j] && j < l.length - 1) r -= w[j++];
    out.push({ cell: q, th: t, s: l[j], size: 0.32 + 0.3 * hash2(sd + 3, q), rot: hash2(sd + 4, q) * TAU, wet: isWater(b, t) });
  }
  return out;
}

/** Das Fundstück eines Himmelskörpers, falls es noch dort liegt. */
export function findNear(b, th, range, S) {
  const f = FINDS[b.id]; if (!f || S.finds[b.id] || S.held?.[b.id]) return null;
  const t = thOf(f.deg);
  return Math.abs(wrapPi(t - th)) * b.R < range ? { find: f, th: t } : null;
}
