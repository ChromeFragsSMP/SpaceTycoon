// Kleine Feier: Papierschnipsel fliegen vom Siegel des Glückwunschs auf und fallen. Wer weniger Bewegung wünscht, bekommt keine.
import { h } from './dom.js';
import { FEIER } from '../data/anreize.js';

export function feiere(von) {
  if (!von?.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const r = von.getBoundingClientRect(), el = document.body.appendChild(h('div.feier', { 'aria-hidden': 'true', style: { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' } }, Array.from({ length: FEIER.schnipsel }, () => h('i'))));
  // Die Streuung folgt dem Goldenen Winkel: gleichmäßig, aber ohne erkennbares Muster, und ohne den Zufall des Spiels anzurühren.
  const ab = [...el.children].map((e, i) => { const w = i * 2.39996, weit = 60 + i * 37 % 110, x = Math.cos(w) * weit, y = Math.sin(w) * weit * 0.6 - 30, d = 180 + i * 97 % 540; return e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x}px, ${y}px) rotate(${d * 0.5}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${x * 1.25}px, ${y + 150}px) rotate(${d}deg)`, opacity: 0 }], { duration: 1100 + i * 53 % 500, easing: 'ease-out' }).finished; });
  Promise.allSettled(ab).then(() => el.remove()); return el;
}
