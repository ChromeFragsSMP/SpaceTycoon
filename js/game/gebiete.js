// Landegebiete: die Gegenden eines Himmelskörpers als Reiseziel, mit einer ebenen Stelle darin.
import { biomeId, blendWidth, flatSpot, isWater, slope, surface, thOf } from '../data/bodies.js';
import { wrapPi } from '../core/util.js';

/** Alle Gegenden, zwischen denen sich wählen lässt. Ein Himmelskörper mit nur einer Gegend bietet keine Wahl. */
export const gebiete = (b) => (b.landable && b.id !== 'erde' && Object.keys(b.biomes ?? {}).length > 1 ? Object.entries(b.biomes).map(([id, z]) => ({ id, name: z.name, z })) : []);

/** Landestelle im Gebiet: eben, fern vom Rand und mit Abstand zu allem, was dort schon steht. In dichter Luft zählt zuerst der Abstand zum Rand, denn der Schirm treibt. */
export function landestelle(S, b, id) {
  const voll = [...S.bases, ...S.ships.filter((s) => s.landed).map((s) => ({ body: s.body, th: s.landed.th }))].filter((x) => x.body === b.id), dick = b.atmo?.rho0 > 0.6, n = b.zones.length; let best = null, bs = Infinity;
  b.zones.forEach(([bis, z], i) => {
    if (z !== id) return; const von = i ? b.zones[i - 1][0] : 0, rand = (j) => (b.zones[j][1] === id ? 0 : blendWidth(b, Math.min(i, j), Math.max(i, j))), a = von + rand((i - 1 + n) % n), e = bis - rand((i + 1) % n), mitte = (a + e) / 2, halb = (e - a) / 2;
    for (let k = -60; k <= 60; k++) {
      const t = thOf(mitte + halb * 0.9 * k / 60); let s = 0, lo = 1e9, hi = -1e9;
      for (let q = -3; q <= 3; q++) { const u = t + q * 45 / b.R, h = surface(b, u); lo = Math.min(lo, h); hi = Math.max(hi, h); s += Math.abs(slope(b, u, 6)); }
      const c = s / 7 * 57 + (hi - lo) / 12 + Math.abs(k) / 60 * (dick ? 12 : 1.5) - halb * (dick ? 0.3 : 0) + (isWater(b, t) ? 6 : 0) + (voll.some((x) => Math.abs(wrapPi(x.th - t)) * b.R < 300) ? 1e3 : 0);
      if (c < bs) { bs = c; best = t; }
    }
  });
  if (best === null) return null; const fein = flatSpot(b, best, 130); return biomeId(b, fein) === id ? fein : best;
}
