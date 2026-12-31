// Zusammenbau: Teile in den Stapel einfügen, herausnehmen, ersetzen. Rechnet nur mit Entwurfszeilen [Teil, x, y, gespiegelt].
// Der Stapel ist die Mittelachse. Was seitlich daran hängt (Flossen, Beine, Booster), gehört zu seinem Stapelteil und wandert mit.
import { PARTS } from '../data/parts.js';
import { Vessel, findLinks, makePart } from '../sim/vessel.js';

const def = (r) => PARTS[r[0]], mid = (r) => r[1] + def(r).w / 2;
const over = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
export const hits = (a, b) => { const p = def(a), q = def(b); return over(a[1], a[1] + p.w, b[1], b[1] + q.w) > 0 && over(a[2], a[2] + p.h, b[2], b[2] + q.h) > 0; };
const adjacent = (rows) => { const adj = rows.map(() => []); for (const l of findLinks(rows.map(makePart))) { adj[l.a].push(l.b); adj[l.b].push(l.a); } return adj; };
const up = (r, dy) => [r[0], r[1], r[2] + dy, r[3]];
const ground = (rows) => { const y = rows.length ? Math.min(...rows.map((r) => r[2])) : 0; return rows.map((r) => up(r, -y)); };

/** Ist das Teil Glied des Mittelstapels? */
export const inStack = (r) => !def(r).side && Math.abs(mid(r)) < 0.01;
/** Nummern der Stapelteile von unten nach oben */
export const column = (rows) => rows.map((_, i) => i).filter((i) => inStack(rows[i])).sort((a, b) => rows[a][2] - rows[b][2]);

/** Zu jedem Teil das Stapelteil, an dem es hängt (-1: an keinem) */
export function owners(rows) {
  const adj = adjacent(rows), own = rows.map(() => -1), q = column(rows); for (const i of q) own[i] = i;
  for (let k = 0; k < q.length; k++) for (const j of adj[q[k]]) if (own[j] < 0) { own[j] = own[q[k]]; q.push(j); }
  return own;
}

/** Seitenteile behalten, solange sie irgendwo halten und nirgends anecken */
function keep(rows, extra) {
  const ok = extra.filter((e) => !rows.some((r) => hits(e, r))), all = [...rows, ...ok], own = owners(all);
  return all.filter((_, i) => i < rows.length || own[i] >= 0);
}

/** Lässt sich die Gruppe (erstes Teil im Stapel, Rest seitlich) an Fuge k einsetzen? Fuge 0 liegt ganz unten. Liefert die neuen Zeilen oder null. */
export function insert(rows, group, k) {
  const col = column(rows), d = def(group[0]), low = rows[col[k - 1]], high = rows[col[k]];
  if (d.side || low && !(def(low).att.includes('T') && d.att.includes('B')) || high && !(def(high).att.includes('B') && d.att.includes('T'))) return null;
  const y = low ? low[2] + def(low).h : high ? high[2] : 0, own = owners(rows), above = new Set(col.slice(k));
  const out = rows.map((r, i) => (above.has(own[i]) ? up(r, d.h) : [...r])), add = group.map((r) => [r[0], r[1] - group[0][1] - d.w / 2, r[2] - group[0][2] + y, r[3]]);
  return add.some((a) => out.some((r) => hits(a, r))) || clash(out) > clash(rows) ? null : [...out, ...add];
}
const clash = (rows) => rows.reduce((n, a, i) => n + rows.filter((b, j) => j > i && hits(a, b)).length, 0);

/** Stapelteil samt Anhang herausnehmen; was darüber saß, rückt nach. lost: Seitenteile, die dabei keinen Platz mehr fanden. */
export function take(rows, i) {
  const own = owners(rows), y = rows[i][2], h = def(rows[i]).h, col = column(rows), above = new Set(col.filter((j) => rows[j][2] > y));
  const group = [i, ...rows.map((_, j) => j).filter((j) => j !== i && own[j] === i)].map((j) => [...rows[j]]), rest = rows.map((r, j) => [above.has(own[j]) ? up(r, -h) : [...r], j]).filter(([, j]) => own[j] !== i);
  const core = rest.filter(([, j]) => own[j] === j || own[j] < 0).map(([r]) => r), side = rest.filter(([, j]) => own[j] !== j && own[j] >= 0).map(([r]) => r), out = [];
  for (const s of side) if (!core.some((r) => hits(s, r)) && !out.some((r) => hits(s, r))) out.push(s);
  const all = keep(core, out); return { group, rest: ground(all), lost: rest.length - all.length }; // ohne Halt bleibt nichts hängen
}

/** Endgültig entfernen: Der Stapel schließt sich, Seitenteile bleiben, wo sie noch Halt finden. */
export function removePart(rows, i) {
  const { group, rest } = take(rows, i), shift = rows.length && Math.min(...rows.map((r) => r[2]));
  return ground(keep(rest, group.slice(1).map((r) => up(r, -shift))));
}

/** Ein Stapelteil gegen ein anderes tauschen; Seitenteile rücken an die neue Wand. */
export function replacePart(rows, i, id) {
  const k = column(rows).indexOf(i), { group, rest } = take(rows, i), d = PARTS[id], old = def(group[0]), base = insert(rest, [[id, -d.w / 2, 0, false]], k); if (!base) return null;
  const at = base.at(-1), side = group.slice(1).map((r) => [r[0], r[1] + Math.sign(mid(r)) * (d.w - old.w) / 2, r[2] - group[0][2] + at[2], r[3]]);
  return ground(keep(base, side));
}

/** Lücken schließen und Verlorenes aussortieren, für Entwürfe mit losen Teilen */
export function tidy(rows) {
  const col = column(rows), own = owners(rows), out = []; let y = 0;
  if (!col.length) return rows;
  for (const i of col) { const low = out.at(-1); if (low && !(def(low).att.includes('T') && def(rows[i]).att.includes('B'))) continue; out.push(up(rows[i], y - rows[i][2])); y += def(rows[i]).h; out.at(-1).from = i; }
  const side = out.flatMap((r) => rows.filter((_, j) => own[j] === r.from && j !== r.from).map((q) => up(q, r[2] - rows[r.from][2]))), body = out.map((r) => [...r]), fine = []; for (const s of side) if (!fine.some((q) => hits(q, s))) fine.push(s);
  return ground(keep(body, fine));
}

// ---------- Wohin gehört ein Teil? ----------
/** Übliche Reihenfolge in einer Stufe, von unten nach oben */
const rank = (d) => (d.eng ? 0 : d.fuel ? 1 : !d.att.includes('T') ? 6 : d.crew ? 5 : d.shield ? 4 : d.probe ? 3 : 2);
/** Stufen von unten nach oben: { from, to } als Fugen, dazu was darin steckt */
export function stages(rows) {
  const col = column(rows), out = [{ from: 0, d: [] }];
  col.forEach((i, k) => { const d = def(rows[i]); if (d.dec) { out.at(-1).to = k; out.push({ from: k + 1, d: [] }); } else out.at(-1).d.push(d); }); out.at(-1).to = col.length;
  for (const s of out) { s.eng = s.d.some((d) => d.eng); s.tank = s.d.some((d) => d.fuel); s.empty = !s.d.length; } return out;
}
const within = (s, r) => { let k = s.from; s.d.forEach((d, i) => { if (rank(d) <= r) k = s.from + i + 1; }); return k; };

/** Günstigste Fuge für ein neues Stapelteil. ring: Es beginnt unten eine neue Stufe und braucht einen Trennring. */
export function bestJoint(rows, id) {
  const d = PARTS[id], S = stages(rows), top = S.at(-1), low = S[0], r = rank(d);
  if (d.dec) { const head = low.d.findIndex((x) => rank(x) >= 3); return { k: head < 0 && !low.empty && S.length === 1 ? low.to : !low.empty ? 0 : top.from + Math.max(0, top.d.findIndex((x) => rank(x) >= 3)) }; }
  if (r === 0) { const s = S.find((x) => x.tank && !x.eng) ?? S.find((x) => x.empty); if (s) return { k: s.from }; return S.some((x) => x.eng) ? { k: 0, ring: true } : { k: low.from }; }
  if (r === 1) { const s = S.find((x) => x.eng && !x.tank) ?? S.find((x) => x.empty) ?? S.find((x) => x.eng) ?? low; return { k: within(s, 1) }; }
  return { k: within(top, r) };
}
/** Nächste Fuge, die das Teil tatsächlich aufnimmt */
export function insertNear(rows, group, k) {
  const n = column(rows).length, order = Array.from({ length: n + 1 }, (_, i) => i).sort((a, b) => Math.abs(a - k) - Math.abs(b - k) || a - b);
  for (const j of order) { const out = insert(rows, group, j); if (out) return out; } return null;
}

/** Nummern der Stapelteile, die bis ans Ziel mitfliegen und dort arbeiten: die oberste Stufe mit Triebwerk. Alles darunter fällt vorher ab, der Kopf darüber sitzt hinter dem letzten Trennring. */
export function lander(rows) { const S = stages(rows), s = S.findLast((x) => x.eng) ?? S.at(-1), col = column(rows); return new Set(col.slice(s.from, s.to)); }

/** Was an den Stufen auffällt */
export function advice(rows) {
  const S = stages(rows), out = [], col = column(rows); if (S.length > 1 && S[0].empty) out.push('Unter dem untersten Trennring fehlt noch eine Stufe.');
  S.slice(0, -1).forEach((s, i) => { if (s.empty) return; if (!s.eng && !rows.some((r) => def(r).eng?.solid)) out.push(`Stufe ${i + 1} hat kein Triebwerk.`); else if (s.eng && !s.tank) out.push(`Stufe ${i + 1} hat keinen Tank.`); });
  // Messgeräte und Bohrer an einer unteren Stufe sind am Ziel nicht mehr dabei. Sitzt oben dasselbe noch einmal, ist es Absicht.
  const own = owners(rows), last = lander(rows), low = Math.min(...[...last].map((i) => rows[i][2])), gear = rows.map((r, i) => [def(r), own[i]]).filter(([d]) => d.sci || d.drill);
  for (const id of new Set(gear.map(([d]) => d.id))) { const l = gear.filter(([d]) => d.id === id); if (l.every(([, i]) => i >= 0 && !last.has(i) && rows[i][2] < low)) out.push(`„${PARTS[id].name}“ sitzt an einer unteren Stufe und fällt mit ihr ab, ehe wir am Ziel sind.`); }
  col.forEach((i, k) => { if (k && def(rows[i]).shield && !def(rows[col[k - 1]]).dec) out.push('Der Hitzeschild wirkt nur, wenn direkt darunter ein Trennring sitzt.'); }); return out;
}
export const isWhole = (rows) => rows.length > 0 && new Vessel(rows).parts.every((p) => p.seg >= 0);
