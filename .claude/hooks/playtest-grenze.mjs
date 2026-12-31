// Schranke für die Playtester: spielen, eigene Bilder ansehen, eigenen Bericht schreiben. Alles andere wird abgelehnt, auch das Lesen
// von Quelltext, Fehlerliste, Git-Verlauf und fremden Berichten. Aufruf als PreToolUse-Hook: node playtest-grenze.mjs <Rolle>
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const rolle = process.argv[2], pruefer = rolle === 'reviewer', WURZEL = fileURLToPath(new URL('../..', import.meta.url)), nein = (warum) => { console.error('Abgelehnt: ' + warum); process.exit(2); };
let e; try { e = JSON.parse(readFileSync(0, 'utf8')); } catch { nein('Eingabe nicht lesbar'); }
const { tool_name: werkzeug, tool_input: w = {}, cwd = WURZEL } = e, pfad = (p) => relative(WURZEL, resolve(cwd, p ?? '')).split(sep).join('/'), bilder = (p) => resolve(cwd, p ?? '').startsWith(join(tmpdir(), 'playtest') + sep);
const eigener = new RegExp(pruefer ? '^playtest-reports/summary\\.md$' : `^playtest-reports/${rolle}-\\d{4}-\\d\\d-\\d\\d\\.md$`);

if (werkzeug === 'Bash') {
  // Nur das Spielwerkzeug, auch mehrere Befehle nacheinander. Umleitungen, Rohre und eingesetzte Befehle sind außen vor.
  // Was in einfachen Anführungszeichen steht, ist nur Eingabe. Gemischt mit " oder \\ gilt das nicht, dann wird alles geprüft.
  const roh = String(w.command ?? '').trim(), c = /["\\]/.test(roh) ? roh : roh.replace(/'[^']*'/g, 'Text');
  if (/[|<>`$]|(^|[^&])&([^&]|$)/.test(c)) nein('nur das Spielwerkzeug, ohne Umleitung und Verkettung mit anderen Programmen');
  for (const teil of c.split(/&&|;|\n/).map((x) => x.trim()).filter(Boolean)) if (!/^node (\.\/)?tools\/spielen\.mjs [a-z0-9-]+ [a-z]+( |$)/.test(teil) && !/^sleep \d{1,2}$/.test(teil) && teil !== 'date' && teil !== 'date +%F' && !(teil.startsWith('cd ') && resolve(cwd, teil.slice(3).trim().replace(/^["']|["']$/g, '')) === resolve(WURZEL))) nein(`„${teil.slice(0, 60)}“. Erlaubt ist nur: node tools/spielen.mjs …`);
} else if (werkzeug === 'Read') {
  const p = pfad(w.file_path); if (!(p === 'docs/playtest-briefing.md' || bilder(w.file_path) || eigener.test(p) || pruefer && p.startsWith('playtest-reports/'))) nein('Sie sehen nur das Briefing, Ihre Bilder und Ihren Bericht');
} else if (werkzeug === 'Write' || werkzeug === 'Edit') {
  if (!eigener.test(pfad(w.file_path))) nein(`Schreiben dürfen Sie nur ${pruefer ? 'playtest-reports/summary.md' : `playtest-reports/${rolle}-JJJJ-MM-TT.md`}`);
} else if (!(pruefer && ['Glob', 'Grep'].includes(werkzeug) && pfad(w.path ?? '.').startsWith('playtest-reports'))) nein(`${werkzeug} gehört nicht zum Auftrag`);
