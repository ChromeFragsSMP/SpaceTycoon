// Werkzeug für alles, was mit WebGL zu tun hat: Kontexte zählen, wegnehmen und zurückgeben, Bilder vergleichen.
/** Vor dem Öffnen der Seite aufrufen. Danach kennt window.__gl jeden WebGL-Kontext der Seite. */
export const zaehle = (page) => page.addInitScript(() => {
  const alle = window.__gl = [], alt = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (art, ...rest) { const c = alt.call(this, art, ...rest); if (c && /^webgl/.test(art) && !alle.some((x) => x.gl === c)) alle.push({ gl: c, cv: this, weg: c.getExtension('WEBGL_lose_context') }); return c; };
  window.__lebend = () => alle.filter((x) => !x.gl.isContextLost());
});
export const lebend = (page) => page.evaluate(() => window.__lebend().length);
/** Allen lebenden Kontexten die Grafikkarte wegnehmen, wie es ein Treiberabsturz oder ein Tablet im Schlaf tut */
export const nimm = (page) => page.evaluate(async () => { const l = window.__verloren = window.__lebend(); for (const x of l) x.weg.loseContext(); await new Promise((r) => setTimeout(r, 60)); return l.length; });
/** Der Browser gibt die Kontexte zurück. Er tut das nur, wenn die Seite beim Verlust darum gebeten hat. */
export const gib = (page) => page.evaluate(async () => { for (const x of window.__verloren) x.weg.restoreContext(); await new Promise((r) => setTimeout(r, 150)); return window.__verloren.filter((x) => !x.gl.isContextLost()).length; });
/** Anteil der Bildpunkte, die sich deutlich unterscheiden */
export const unterschied = (page, a, b) => page.evaluate(async ([p, q]) => {
  const lies = async (t) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + t)).blob()), c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
  const A = await lies(p), B = await lies(q); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++; return n / (A.length / 4);
}, [a.toString('base64'), b.toString('base64')]);
