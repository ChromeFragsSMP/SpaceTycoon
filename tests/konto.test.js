// Konto und Abgleich: ohne Netz, mit einem nachgebauten Dienst.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Abgleich, bespielt, summe } from '../js/konto/abgleich.js';
import { Dienst, Fehler, adresse, pruefe } from '../js/konto/dienst.js';
import { newState, newSandbox, parse } from '../js/game/state.js';

/** Ein Konto auf dem Server, von mehreren Geräten benutzt */
class Server {
  constructor() { this.docs = new Map(); this.t = 0; this.netz = true; this.wer = {}; this.schluckt = false; }
  weg() { if (!this.netz) throw new Fehler('netz', 'Keine Verbindung'); }
  get bereit() { return true; }
  async anmelden(name) { this.weg(); return { uid: 'u-' + name, name, frisch: 'f', marke: 'm', bis: Date.now() + 36e5 }; } async anlegen(n) { return this.anmelden(n); } async erneuern(a) { return { ...a, bis: Date.now() + 36e5 }; }
  async holen(a, p) { this.weg(); const d = this.docs.get(a.uid + p); return d ? { ...d } : null; }
  async ablegen(a, p, daten, geraet, zeit) { this.weg(); const k = a.uid + p, d = this.docs.get(k); if ((d?.zeit ?? null) !== (zeit ?? null)) throw new Fehler('streit', 'anders'); const z = 'z' + ++this.t; this.docs.set(k, { daten, geraet, zeit: z }); if (this.schluckt) throw new Fehler('netz', 'Antwort verloren'); return z; }
  async entfernen(a, p) { this.docs.delete(a.uid + p); } async loeschen() { this.tot = true; }
}
const stand = (geld, box = false) => { const S = box ? newSandbox(3) : newState(3); S.ut = 1000; if (!box) S.money = geld; S.stats.starts = geld; return JSON.stringify(S); }, geld = (t) => JSON.parse(t).stats.starts;
function geraet(server, wahl = () => { throw new Error('Unerwartete Frage'); }) {
  const L = { normal: null, sandbox: null }, alt = {}, neu = [], fragen = []; let zettel = null;
  const a = new Abgleich(server, { lies: (p) => L[p], schreib: (p, t) => { L[p] = t; }, pruef: parse, sichere: (p, t) => { alt[p] = t; }, zettel: () => zettel && JSON.parse(zettel), merke: (z) => { zettel = JSON.stringify(z); } }, { frage: async (p, S, dort) => { fragen.push([p, dort]); return wahl(p, S, dort); }, neu: (p) => neu.push(p), uhr: () => 1 }); return { a, L, alt, neu, fragen, zettel: () => JSON.parse(zettel) };
}

test('Anmelden auf dem zweiten Gerät bringt den Stand mit, beide Plätze getrennt', async () => {
  const s = new Server(), A = geraet(s), B = geraet(s); A.L.normal = stand(5); A.L.sandbox = stand(9, true); await A.a.anlegen('kim'); assert.equal(await A.a.gleiche(), true); assert.equal(A.a.lage, 'gleich');
  await B.a.anmelden('kim'); assert.equal(await B.a.gleiche(), true); assert.equal(B.L.normal, A.L.normal); assert.equal(B.L.sandbox, A.L.sandbox); assert.deepEqual(B.neu, ['normal', 'sandbox']);
});
test('Abwechselnd spielen geht ohne Rückfrage hin und her', async () => {
  const s = new Server(), A = geraet(s), B = geraet(s); A.L.normal = stand(1); await A.a.anlegen('kim'); await A.a.gleiche(); await B.a.anmelden('kim'); await B.a.gleiche();
  for (let i = 2; i < 8; i++) { const [X, Y] = i % 2 ? [A, B] : [B, A]; X.L.normal = stand(i); await X.a.gleiche(); await Y.a.gleiche(); assert.equal(geld(Y.L.normal), i); } const vorher = s.t; await A.a.gleiche(); assert.equal(s.t, vorher, 'Ohne Änderung wird nichts geschrieben');
});
test('Beide Seiten geändert: Es wird gefragt, der Verlierer bleibt als Sicherung', async () => {
  for (const wahl of ['hier', 'dort', null]) {
    const s = new Server(), A = geraet(s), B = geraet(s, () => wahl); A.L.normal = stand(1); await A.a.anlegen('kim'); await A.a.gleiche(); await B.a.anmelden('kim'); await B.a.gleiche(); A.L.normal = stand(20); await A.a.gleiche(); B.L.normal = stand(30); const gut = await B.a.gleiche();
    assert.equal(B.fragen.length, 1); assert.equal(gut, wahl !== null); assert.equal(geld(B.L.normal), wahl === 'dort' ? 20 : 30); assert.equal(geld(s.docs.get('u-kimnormal').daten), wahl === 'hier' ? 30 : 20); if (wahl === 'dort') assert.equal(geld(B.alt.normal), 30); if (!wahl) assert.equal(B.a.lage, 'streit');
  }
});
test('Unberührter Stand weicht dem Konto, bespielter nicht', async () => {
  const s = new Server(), A = geraet(s), B = geraet(s); A.L.normal = stand(4); await A.a.anlegen('kim'); await A.a.gleiche(); B.L.normal = JSON.stringify(newState(8)); assert.equal(bespielt(newState(8)), false); assert.equal(bespielt(newSandbox(8)), false); await B.a.anmelden('kim'); await B.a.gleiche(); assert.equal(geld(B.L.normal), 4);
});
test('Ohne Netz bleibt alles hier und wird nachgeholt', async () => {
  const s = new Server(), A = geraet(s); A.L.normal = stand(1); await A.a.anlegen('kim'); s.netz = false; assert.equal(await A.a.gleiche(), false); assert.equal(A.a.lage, 'offline'); assert.equal(geld(A.L.normal), 1); s.netz = true; assert.equal(await A.a.gleiche(), true); assert.equal(s.docs.size, 1);
});
test('Geht nur die Antwort verloren, entsteht kein falscher Streit', async () => {
  const s = new Server(), A = geraet(s); A.L.normal = stand(1); await A.a.anlegen('kim'); await A.a.gleiche(); A.L.normal = stand(2); s.schluckt = true; await A.a.eilig(); s.schluckt = false; A.L.normal = stand(3); assert.equal(await A.a.gleiche(), true); assert.equal(geld(s.docs.get('u-kimnormal').daten), 3);
});
test('Fremder Stand auf dem Gerät wandert nicht ungefragt ins nächste Konto', async () => {
  const s = new Server(), A = geraet(s, () => 'dort'); A.L.normal = stand(7); A.L.sandbox = stand(8, true); await A.a.anlegen('kim'); await A.a.gleiche(); A.a.abmelden(); assert.equal(A.a.name, null); await A.a.anlegen('robin'); assert.equal(await A.a.gleiche(), true); assert.equal(A.fragen.length, 2); assert.equal(A.L.normal, null); assert.equal(geld(A.alt.normal), 7); assert.equal(s.docs.has('u-robinnormal'), false);
  const B = geraet(s); B.L.normal = stand(1); await B.a.anlegen('toni'); await B.a.gleiche(); B.a.abmelden(); B.L.normal = null; await B.a.anmelden('toni'); await B.a.gleiche(); assert.equal(geld(B.L.normal), 1, 'Entfernter Stand kommt beim nächsten Anmelden zurück');
});
test('Unlesbares aus dem Konto überschreibt nichts', async () => {
  const s = new Server(), A = geraet(s); A.L.normal = stand(7); s.docs.set('u-kimnormal', { daten: '{kaputt', geraet: '', zeit: 'x' }); await A.a.anmelden('kim'); assert.equal(await A.a.gleiche(), false); assert.equal(A.a.lage, 'fehler'); assert.equal(geld(A.L.normal), 7); assert.equal(s.docs.get('u-kimnormal').daten, '{kaputt');
});
test('Name und Passwort werden geprüft, das Passwort steht nirgends auf dem Gerät', async () => {
  for (const n of ['ab', 'zu lang für einen Namen', 'Jörg', '-kim', 'kim-', 'a b c']) assert.ok(pruefe(n, 'sehr-geheim'), n); assert.equal(pruefe('Kim_99', 'sehr-geheim'), null); assert.ok(pruefe('Kim_99', 'kurz')); assert.ok(pruefe('Kim', 'xxkimxxxx')); assert.equal(adresse(' KIM '), 'kim@space-tycoon.invalid');
  const s = new Server(), A = geraet(s); await A.a.anlegen('kim', 'sehr-geheim'); assert.doesNotMatch(JSON.stringify(A.zettel()), /geheim/); assert.notEqual(summe('a'), summe('b'));
});
test('Dienst ordnet Antworten richtig ein und bleibt ohne Projekt aus', async () => {
  const D = (status, body) => new Dienst({ projekt: 'p', schluessel: 'k', anmeldung: 'x', erneuerung: 'x', daten: 'x' }, async () => ({ ok: status < 400, status, json: async () => body })), a = { uid: 'u', marke: 'm' }, art = async (d, f) => { try { await f(d); return 'ok'; } catch (e) { return e.art; } };
  assert.equal(new Dienst({ projekt: '', schluessel: '' }).bereit, false); assert.equal(await D(404, { error: { status: 'NOT_FOUND' } }).holen(a, 'normal'), null); assert.equal(await art(D(400, { error: { status: 'FAILED_PRECONDITION' } }), (d) => d.ablegen(a, 'normal', 'x', 'y', 'z')), 'streit'); assert.equal(await art(D(400, { error: { message: 'TOKEN_EXPIRED' } }), (d) => d.erneuern({ frisch: 'x' })), 'abgemeldet'); assert.equal(await art(D(503, null), (d) => d.holen(a, 'normal')), 'netz');
  await assert.rejects(D(400, { error: { message: 'INVALID_LOGIN_CREDENTIALS' } }).anmelden('kim', 'x'), /stimmt nicht/); const r = readFileSync(new URL('../firebase/firestore.rules', import.meta.url), 'utf8'); assert.match(r, /request\.auth\.uid == uid/); assert.doesNotMatch(r, /if true/);
});
test('Gelesene Hinweise und Einstellungen lösen keinen Streit aus', async () => {
  const s = new Server(), A = geraet(s), B = geraet(s); A.L.normal = stand(1); await A.a.anlegen('kim'); await A.a.gleiche(); await B.a.anmelden('kim'); await B.a.gleiche(); A.L.normal = stand(20); await A.a.gleiche(); const S = JSON.parse(B.L.normal); S.hints.halle = 1; S.set.ton = 0.1; B.L.normal = JSON.stringify(S); assert.equal(await B.a.gleiche(), true); assert.equal(geld(B.L.normal), 20);
});
