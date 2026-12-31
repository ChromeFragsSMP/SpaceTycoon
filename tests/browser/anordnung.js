// Sucht Bedienelemente und Texte, die sich überdecken, aus dem Bild ragen oder abgeschnitten sind.
export const maengel = (page) => page.evaluate(() => {
  const out = [], W = innerWidth, H = innerHeight, oben = [...document.querySelectorAll('.schleier:not(.weg)')].at(-1), wurzel = oben ?? document.body;
  const name = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} „${(e.getAttribute('aria-label') ?? e.textContent).trim().replace(/\s+/g, ' ').slice(0, 34)}“`;
  /** Sichtbarer Teil: jeder Vorfahr mit eigenem Rollbereich oder Zuschnitt verkleinert ihn */
  const rahmen = (e) => { let r = e.getBoundingClientRect(), b = { l: r.left, t: r.top, r: r.right, b: r.bottom, rollt: false }; for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const q = p.getBoundingClientRect(); if (/auto|scroll/.test(s.overflowX + s.overflowY)) b.rollt = true; b.l = Math.max(b.l, q.left); b.t = Math.max(b.t, q.top); b.r = Math.min(b.r, q.right); b.b = Math.min(b.b, q.bottom); } } return b; };
  const sicht = (e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false; };
  const knoepfe = [...wurzel.querySelectorAll('button, input, select, textarea, [role=slider]')].filter((e) => sicht(e) && !e.closest('.weg')), R = new Map(knoepfe.map((e) => [e, rahmen(e)]));
  for (const e of knoepfe) {
    const b = R.get(e); if (b.r - b.l < 4 || b.b - b.t < 4) continue; if (!b.rollt && !e.classList.contains('schild') && (b.l < -1 || b.t < -1 || b.r > W + 1 || b.b > H + 1)) out.push(`ragt aus dem Bild: ${name(e)}`);
    const x = (b.l + b.r) / 2, y = (b.t + b.b) / 2; if (x < 0 || y < 0 || x >= W || y >= H) continue; const t = document.elementFromPoint(x, y); if (t && !e.contains(t) && !t.contains(e) && !(t.tagName === 'CANVAS' && !t.contains(e) && getComputedStyle(e).pointerEvents === 'none') && !t.closest('.konrad, .banner, .meldungen') && getComputedStyle(e).pointerEvents !== 'none') out.push(`verdeckt: ${name(e)} von ${name(t)}`);
  }
  // Textkästen, die ihren Inhalt abschneiden, ohne es mit Pünktchen anzuzeigen
  for (const e of wurzel.querySelectorAll('button, h1, h2, h3, b, span, p, small, td, th, dd, dt, label')) { // Ein Kasten von einem Bildpunkt ist Absicht: Text nur für Vorleseprogramme
    if (!sicht(e) || !e.textContent.trim() || e.children.length > 3) continue; const s = getComputedStyle(e); if (s.overflowX === 'hidden' && s.textOverflow !== 'ellipsis' && e.clientWidth > 2 && e.scrollWidth > e.clientWidth + 2) out.push(`abgeschnitten: ${name(e)} ${e.scrollWidth} > ${e.clientWidth}`); }
  // Tafeln, die über dem Spielfeld liegen, dürfen einander nicht überdecken
  const tafeln = [...document.querySelectorAll('.speicher, .fass, .lagebericht, .zielkarte, .fleiste, .konsole, .bordrechner, .taten, .kartennavi, .kartenblatt, .lampen, .leiste, .flotte, .bauhinweis')].filter((e) => sicht(e) && e.getBoundingClientRect().width > 0 && e.textContent.trim());
  if (!oben) for (let i = 0; i < tafeln.length; i++) for (let k = i + 1; k < tafeln.length; k++) { const p = tafeln[i], q = tafeln[k]; if (p.contains(q) || q.contains(p)) continue; const a = p.getBoundingClientRect(), b = q.getBoundingClientRect(), w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 2 && h > 2) out.push(`überlappt um ${Math.round(w)}×${Math.round(h)}: ${name(p)} und ${name(q)}`); }
  if (document.documentElement.scrollWidth > W + 1) out.push(`Seite ist breiter als das Fenster: ${document.documentElement.scrollWidth} > ${W}`);
  return [...new Set(out)];
});
