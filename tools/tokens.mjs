// Schreibt css/tokens.css aus js/core/tokens.js. Aufruf: npm run tokens
import { writeFileSync } from 'node:fs';
import { P, ROLLE, FORM, SCHRIFT, GRAD, ABSTAND, ZEIT, SCHATTEN, SCHLEIER, al } from '../js/core/tokens.js';

const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), name = (hex) => Object.keys(P).find((k) => P[k] === hex);
const wurf = (h, farbe = al(P.kohle, SCHATTEN.alpha)) => `${h * SCHATTEN.dx}px ${h * SCHATTEN.dy}px ${h * SCHATTEN.weich}px ${farbe}`;
export function css() {
  const l = [], v = (k, x) => l.push(`  --${k}: ${x};`), used = new Set([...Object.values(ROLLE).map(name), ...Object.keys(SCHLEIER)]);
  l.push('  /* Farbtöne der Oberfläche */'); for (const k of Object.keys(P)) if (used.has(k)) v(k, P[k]);
  l.push('  /* Rollen */'); for (const [k, hex] of Object.entries(ROLLE)) v(kebab(k), `var(--${name(hex)})`);
  l.push('  /* Schleier */'); for (const [k, steps] of Object.entries(SCHLEIER)) for (const s of steps) v(`${k}-${s}`, al(P[k], s / 100));
  l.push('  /* Form */'); v('radius', FORM.radius + 'px'); v('rund', '50%'); v('haar', FORM.haar + 'px'); v('strich', FORM.strich + 'px');
  l.push('  /* Schrift */'); v('titel', SCHRIFT.titel); v('text-schrift', SCHRIFT.text); v('sperrung', SCHRIFT.sperrung + 'em'); for (const [k, x] of Object.entries(GRAD)) v('g-' + k, x + 'px');
  l.push('  /* Abstand */'); ABSTAND.forEach((x, i) => v('a' + (i + 1), x + 'px'));
  l.push('  /* Zeit */'); for (const [k, x] of Object.entries(ZEIT)) v('z-' + k, x + 'ms');
  l.push('  /* Tiefe: Mulde, Platte, schwebend. Taste mit Unterkante, Auswahlring */');
  v('mulde', `inset ${wurf(3, al(P.kohle, 0.6))}, 0 var(--haar) 0 var(--creme-10)`); v('platte', `inset 0 var(--haar) 0 var(--creme-10), 0 0 0 var(--haar) var(--kohle-40), ${wurf(6)}`); v('schwebt', `inset 0 var(--haar) 0 var(--creme-10), 0 0 0 var(--haar) var(--kohle-40), ${wurf(16)}`);
  v('taste', 'inset 0 var(--haar) 0 var(--creme-20), 0 var(--strich) 0 var(--kohle-40)'); v('taste-tief', 'inset 0 var(--strich) 0 var(--kohle-20)'); v('fuge', 'inset 0 0 0 var(--haar) var(--petrol5-40)'); v('wahl', 'inset 0 0 0 var(--strich) var(--accent)');
  return `/* Erzeugt aus js/core/tokens.js durch tools/tokens.mjs. Nicht von Hand ändern. */\n:root {\n${l.join('\n')}\n}\n`;
}
if (process.argv[1]?.endsWith('tokens.mjs')) writeFileSync(new URL('../css/tokens.css', import.meta.url), css());
