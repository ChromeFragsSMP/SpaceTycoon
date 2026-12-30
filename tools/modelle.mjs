// Baut Modelle mit Blender: npm run modelle, npm run modelle -- tl8 spatz, npm run modelle -- --schnell (ohne Backen, nur Form)
// Blender wird über die Umgebungsvariable BLENDER gefunden, sonst im PATH. Zwei Läufe zugleich, Backen braucht alle Kerne.
import { spawn, spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stil } from './stil-blender.mjs';

const root = new URL('../', import.meta.url), ordner = ['raketen', 'bauten', 'besatzung'].map((o) => new URL(`assets/blender/${o}/`, root)), blender = process.env.BLENDER || 'blender', roh = process.argv.slice(2), z = roh.indexOf('--ziel'), mehr = [...roh.filter((a) => a.startsWith('--') && a !== '--ziel'), ...(z < 0 ? [] : ['--ziel', resolve(roh[z + 1] ?? '.')])], arg = roh.filter((_, i) => z < 0 || (i !== z && i !== z + 1));
const wo = Object.fromEntries(ordner.flatMap((o) => readdirSync(o).filter((f) => f.endsWith('.py')).map((f) => [f.slice(0, -3), new URL(f, o)]))), alle = Object.keys(wo), ids = arg.filter((a) => !a.startsWith('--')), fremd = ids.filter((i) => !alle.includes(i));
if (fremd.length) { console.error(`Unbekannt: ${fremd.join(', ')}. Vorhanden: ${alle.join(', ')}`); process.exit(1); }
if (spawnSync(blender, ['--version']).status !== 0) { console.error('Blender nicht gefunden. Pfad angeben, zum Beispiel: BLENDER="/Applications/Blender.app/Contents/MacOS/Blender" npm run modelle'); process.exit(1); }
writeFileSync(new URL('assets/blender/stil.json', root), stil());
const offen = ids.length ? ids : alle; let fehler = 0;
const einer = async () => { for (let id; (id = offen.shift());) await new Promise((fertig) => { let log = ''; const p = spawn(blender, ['--background', '--factory-startup', '--python-exit-code', '1', '--python', fileURLToPath(wo[id]), '--', ...mehr]); for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log += d; }); p.on('close', (c) => { const z = log.split('\n').filter((l) => /^\[|WARNUNG|Error/.test(l)); console.log(c ? `[${id}] FEHLER\n${log.slice(-1500)}` : z.filter((l) => /fertig|WARNUNG/.test(l)).join('\n')); if (c) fehler++; fertig(); }); }); };
await Promise.all([einer(), einer()]); process.exit(fehler ? 1 : 0);
