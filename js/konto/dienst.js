// Verbindung zu Firebase über die öffentlichen REST-Schnittstellen, ohne fremde Bibliothek.
// Das Passwort geht verschlüsselt an Google und wird hier nirgends gespeichert. Auf dem Gerät bleibt nur ein Schlüssel zum Erneuern der Anmeldung.
import { KONFIG } from './konfig.js';

/** Firebase kennt nur E-Mail-Adressen. Aus dem Namen wird darum eine, die es nie geben kann (.invalid ist dafür reserviert). */
const POST = '@space-tycoon.invalid';
export const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9_-]{1,18})[A-Za-z0-9]$/, KURZ = 8;
export const adresse = (name) => name.trim().toLowerCase() + POST;
/** Was stimmt an Name oder Passwort nicht? null = alles gut. */
export function pruefe(name, wort) {
  if (!NAME.test(name.trim())) return 'Der Name braucht 3 bis 20 Zeichen: Buchstaben ohne Umlaute, Ziffern, Binde- und Unterstrich in der Mitte';
  if (wort.length < KURZ) return `Das Passwort braucht mindestens ${KURZ} Zeichen`;
  if (wort.length > 200) return 'Das Passwort ist zu lang';
  if (wort.toLowerCase().includes(name.trim().toLowerCase())) return 'Das Passwort darf den Namen nicht enthalten';
  return null;
}

const TEXTE = {
  EMAIL_EXISTS: 'Diesen Namen gibt es schon', EMAIL_NOT_FOUND: 'Name oder Passwort stimmt nicht', INVALID_PASSWORD: 'Name oder Passwort stimmt nicht', INVALID_LOGIN_CREDENTIALS: 'Name oder Passwort stimmt nicht',
  WEAK_PASSWORD: 'Das Passwort ist zu einfach', TOO_MANY_ATTEMPTS_TRY_LATER: 'Zu viele Versuche, bitte in einigen Minuten noch einmal', USER_DISABLED: 'Dieses Konto ist gesperrt', OPERATION_NOT_ALLOWED: 'Konten sind zurzeit abgeschaltet',
};
/** art: netz (keine Verbindung), abgemeldet, streit (Stand wurde anderswo geändert), voll, sonst */
export class Fehler extends Error { constructor(art, text, code = '') { super(text); this.art = art; this.code = code; } }

export class Dienst {
  constructor(konfig = KONFIG, hol = (...a) => fetch(...a)) { this.k = konfig; this.hol = hol; }
  get bereit() { return !!(this.k.projekt && this.k.schluessel); }

  async ruf(url, opt = {}) {
    let r, j = null; const stop = new AbortController(), uhr = setTimeout(() => stop.abort(), 15000);
    try { r = await this.hol(url, { ...opt, signal: stop.signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' }); j = await r.json().catch(() => null); } catch { throw new Fehler('netz', 'Keine Verbindung zum Kontodienst'); } finally { clearTimeout(uhr); }
    if (r.ok) return j ?? {}; const e = j?.error ?? {}, code = String(e.message ?? '').split(/[ :]/)[0], st = e.status ?? '';
    if (r.status >= 500 || r.status === 429 && !TEXTE[code]) throw new Fehler(r.status === 429 ? 'voll' : 'netz', r.status === 429 ? 'Der Kontodienst ist für heute ausgelastet' : 'Der Kontodienst antwortet nicht', st);
    if (r.status === 404) throw new Fehler('fehlt', 'Nicht vorhanden', st);
    if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED'].includes(st)) throw new Fehler('streit', 'Der Stand wurde anderswo geändert', st);
    if (r.status === 401 || ['TOKEN_EXPIRED', 'USER_NOT_FOUND', 'INVALID_REFRESH_TOKEN', 'INVALID_ID_TOKEN', 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN'].includes(code)) throw new Fehler('abgemeldet', 'Die Anmeldung ist abgelaufen', code);
    throw new Fehler('sonst', TEXTE[code] ?? 'Der Kontodienst hat abgelehnt', code || st);
  }
  konto(tat, body) { return this.ruf(`${this.k.anmeldung}/accounts:${tat}?key=${encodeURIComponent(this.k.schluessel)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  ausweis(j, name) { return { uid: j.localId, name: j.displayName || name, frisch: j.refreshToken, marke: j.idToken, bis: Date.now() + (Number(j.expiresIn) || 3600) * 1000 }; }

  async anlegen(name, wort) { return this.ausweis(await this.konto('signUp', { email: adresse(name), password: wort, displayName: name.trim(), returnSecureToken: true }), name.trim()); }
  async anmelden(name, wort) { return this.ausweis(await this.konto('signInWithPassword', { email: adresse(name), password: wort, returnSecureToken: true }), name.trim()); }
  async neuesWort(name, alt, neu) { const a = await this.anmelden(name, alt); return this.ausweis({ displayName: a.name, localId: a.uid, ...await this.konto('update', { idToken: a.marke, password: neu, returnSecureToken: true }) }, a.name); }
  async loeschen(marke) { await this.konto('delete', { idToken: marke }); }
  async erneuern(a) {
    const j = await this.ruf(`${this.k.erneuerung}/token?key=${encodeURIComponent(this.k.schluessel)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: a.frisch }).toString() });
    return { ...a, frisch: j.refresh_token, marke: j.id_token, bis: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  }

  name(uid, platz) { return `projects/${this.k.projekt}/databases/(default)/documents${uid ? `/spieler/${uid}/staende/${platz}` : ''}`; }
  pfad(uid, platz) { return `${this.k.daten}/${this.name(uid, platz)}`; }
  /** Stand holen: { daten, geraet, zeit } oder null */
  async holen(a, platz) {
    try { const j = await this.ruf(this.pfad(a.uid, platz), { headers: { Authorization: 'Bearer ' + a.marke } }); return { daten: j.fields?.daten?.stringValue ?? '', geraet: j.fields?.geraet?.stringValue ?? '', zeit: j.updateTime }; } catch (e) { if (e.art === 'fehlt') return null; throw e; }
  }
  /** Stand ablegen, aber nur wenn dort noch die Fassung `zeit` liegt (null: noch gar keine). Gibt die neue Fassung zurück. */
  async ablegen(a, platz, daten, geraet, zeit) {
    const body = JSON.stringify({ writes: [{ update: { name: this.name(a.uid, platz), fields: { daten: { stringValue: daten }, geraet: { stringValue: geraet } } }, currentDocument: zeit ? { updateTime: zeit } : { exists: false } }] });
    // keepalive lässt die Übertragung auch das Schließen des Fensters überleben, erlaubt aber höchstens 64 kB
    try { const j = await this.ruf(`${this.k.daten}/${this.name()}:commit`, { method: 'POST', keepalive: new Blob([body]).size < 60000, headers: { Authorization: 'Bearer ' + a.marke, 'Content-Type': 'application/json' }, body }); return j.writeResults?.[0]?.updateTime ?? j.commitTime; } catch (e) { if (e.art === 'fehlt') throw new Fehler('streit', 'Der Stand im Konto wurde entfernt', e.code); throw e; }
  }
  async entfernen(a, platz) { await this.ruf(this.pfad(a.uid, platz), { method: 'DELETE', headers: { Authorization: 'Bearer ' + a.marke } }); }
}
