// Schreibt die Bestandstabelle in docs/modelle-blender.md aus build/models/models.json. Umrissdeckung kommt aus modelle.html. Aufruf: npm run modelltabelle
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const root = new URL('../', import.meta.url), f = new URL('docs/modelle-blender.md', root), A = '<!-- tabelle -->', E = '<!-- /tabelle -->';
export function tabelle() {
  const l = JSON.parse(readFileSync(new URL('build/models/models.json', root), 'utf8')), z = (n) => n.toLocaleString('de-DE');
  return ['| Bauteil | Datei | Dreiecke | Karten (Farbe, Normalen; Verdeckung halb so groß) | kB | Klassen | Ersetzt | Bemerkung |', '|---|---|---:|---|---:|---|---|---|', ...Object.entries(l).map(([id, e]) => `| ${e.name} | \`build/models/${e.datei}\` | ${e.stufen ? e.stufen.map(z).join(' / ') : z(e.dreiecke)} | ${e.karten.farbe.join(' × ')}${e.karten.normal ? '' : ', nur Farbe'} | ${z(e.kB)} | ${e.klassen.join(', ')} | \`${e.ersetzt.split(': ')[1]}\` | ${e.bemerkung} |`)].join('\n');
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const s = readFileSync(f, 'utf8'); writeFileSync(f, s.slice(0, s.indexOf(A) + A.length) + '\n' + tabelle() + '\n' + s.slice(s.indexOf(E))); }
