// Hält die Spielstände dieses Geräts und des Kontos gleich.
//
// Grundsatz: Fortschritt verschwindet nie stillschweigend. Für jeden Platz ist gemerkt, welche Fassung zuletzt auf beiden
// Seiten gleich war. Hat sich seither nur eine Seite geändert, wird sie übernommen. Haben sich beide geändert, entscheidet der Mensch.
// Was dabei ersetzt wird, bleibt als Sicherung auf dem Gerät. Ohne Bildschirm und ohne Netz prüfbar, beides kommt von außen.
export const PLAETZE = ['normal', 'sandbox'], ZETTEL = 'space-tycoon.konto', PAUSE = 45000, GRENZE = 900000;

/** Kurze Prüfsumme (cyrb53), nur zum Vergleichen */
export function summe(t) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
/** Prüfsumme dessen, was zählt. Gelesene Hinweise, Einstellungen und der Zeitstempel der Abwesenheit sind kein Fortschritt und nie Anlass zum Streit. */
export function kern(t) { try { const { hints, set, zuletzt, ...S } = JSON.parse(t); void hints; void set; void zuletzt; return summe(JSON.stringify(S)); } catch { return summe(t); } }
/** Hat in diesem Stand schon jemand etwas getan? */
export const bespielt = (S) => !!S && !!(S.stats?.starts || S.ut || S.fp || S.draft || S.designs?.length || !S.sandbox && S.tech?.length);

export class Abgleich {
  /**
   * lager: { lies(platz), schreib(platz, text), pruef(text) → Stand oder null, zettel() , merke(obj) , sichere(platz, text) }
   * frage(platz, hier, dort): Promise mit 'hier', 'dort' oder null für später. neu(platz): Der Stand auf dem Gerät wurde ersetzt.
   */
  constructor(dienst, lager, { frage, neu, zeige = () => {}, darfFragen = () => true, geraet = 'Gerät', uhr = (fn, ms) => setTimeout(fn, ms) } = {}) {
    Object.assign(this, { dienst, lager, frage, neu, zeige, darfFragen, geraet, uhr }); this.lage = 'ruhe'; this.reihe = Promise.resolve(); this.offen = 0; this.wecker = null; this.ruhig = false; this.vertagt = false;
  }
  get zettel() { const z = this.lager.zettel(); return z?.ausweis?.uid ? z : null; }
  get name() { return this.zettel?.ausweis.name ?? null; }
  melde(lage, text = '') { this.lage = lage; this.text = text; this.zeige(lage, text); }

  // ---------- Anmeldung ----------
  /** von: wem die Stände auf diesem Gerät gehören. Kommt dieselbe Person zurück, gilt ihr alter Zettel weiter. Bei einer anderen sind sie fremd und werden nicht ungefragt übernommen. */
  setz(ausweis) { const alt = this.lager.zettel() ?? {}, selbst = alt.von === ausweis.uid; this.lager.merke({ ausweis, von: ausweis.uid, plaetze: selbst ? alt.plaetze ?? {} : {}, fremd: selbst ? alt.fremd ?? [] : alt.von ? [...PLAETZE] : [] }); }
  eigen(platz) { const z = this.zettel; if (z?.fremd?.includes(platz)) { z.fremd = z.fremd.filter((x) => x !== platz); this.lager.merke(z); } }
  async anlegen(name, wort) { this.setz(await this.dienst.anlegen(name, wort)); }
  async anmelden(name, wort) { this.setz(await this.dienst.anmelden(name, wort)); }
  async neuesWort(alt, neu) { this.setz(await this.dienst.neuesWort(this.name, alt, neu)); }
  abmelden() { clearTimeout(this.wecker); this.wecker = null; const z = this.lager.zettel(); this.lager.merke({ von: z?.von ?? null, plaetze: z?.plaetze ?? {}, fremd: z?.fremd ?? [] }); this.melde('ruhe'); }
  async loeschen(wort) {
    const a = await this.dienst.anmelden(this.name, wort); clearTimeout(this.wecker); this.ruhig = true; // ab jetzt nichts mehr hochladen
    try { await this.reihe; for (const p of PLAETZE) await this.dienst.entfernen(a, p); await this.dienst.loeschen(a.marke); this.lager.merke({ von: null }); this.melde('ruhe'); } finally { this.ruhig = false; }
  }
  async ausweis() {
    const a = this.zettel?.ausweis; if (!a) throw Object.assign(new Error('Nicht angemeldet'), { art: 'abgemeldet' });
    if (a.bis - Date.now() > 60000) return a; const n = await this.dienst.erneuern(a); if (this.zettel?.ausweis.uid === a.uid) this.setz(n); return n;
  }

  // ---------- Abgleich ----------
  /** Alle Plätze abgleichen. Läuft immer nur einmal zur Zeit, weitere Aufrufe stellen sich an. */
  gleiche(plaetze = PLAETZE) {
    this.vertagt = false;
    if (this.ruhig || !this.dienst.bereit || !this.zettel) return Promise.resolve(false); this.offen++; clearTimeout(this.wecker); this.wecker = null;
    const lauf = this.reihe.then(async () => { if (this.ruhig || !this.zettel) return false; this.melde('laeuft'); try { let gut = true; for (const p of plaetze) gut = await this.platz(p) && gut; if (gut) this.melde('gleich'); else this.melde('streit', 'Zwei verschiedene Stände, bitte entscheiden'); return gut; } catch (e) { this.patzer(e); return false; } });
    this.reihe = lauf.then(() => {}, () => {}).finally(() => { this.offen--; }); return lauf;
  }
  patzer(e) {
    if (e.art === 'abgemeldet') { this.abmelden(); this.melde('abgemeldet', 'Die Anmeldung ist abgelaufen, bitte neu anmelden'); return; }
    if (!e.art) console.error(e); this.melde(e.art === 'netz' ? 'offline' : 'fehler', e.art ? e.message : 'Der Abgleich ist fehlgeschlagen');
  }
  /** Warten, bis nichts mehr läuft, höchstens ms */
  warte(ms = 4000) { return this.offen ? Promise.race([this.reihe, new Promise((r) => setTimeout(r, ms))]) : Promise.resolve(); }
  /** Das Spiel hat gespeichert: bald hochladen, aber gebündelt */
  beruehrt(platz) { if (this.ruhig || this.vertagt || !this.zettel || this.wecker || this.stand(platz) === this.zettel.plaetze[platz]?.summe) return; this.wecker = this.uhr(() => { this.wecker = null; this.gleiche(); }, PAUSE); }
  /** Das Fenster geht zu: ohne Rückfrage hochladen, was seit der letzten gemeinsamen Fassung neu ist. Klappt es nicht, holt der nächste Abgleich es nach. */
  eilig() {
    const z = this.zettel; if (!z || this.ruhig || this.offen || !this.dienst.bereit || z.ausweis.bis - Date.now() < 5000) return Promise.resolve(); clearTimeout(this.wecker); this.wecker = null;
    return this.reihe = Promise.all(PLAETZE.map(async (p) => { const b = z.plaetze[p], text = this.lager.lies(p); if (!b?.zeit || !text || text.length >= GRENZE || summe(text) === b.summe) return; this.sendet(p, text); try { this.notiere(p, await this.dienst.ablegen(z.ausweis, p, text, this.geraet, b.zeit), text); } catch { /* der nächste Abgleich sieht nach */ } })).then(() => {});
  }
  stand(platz) { const t = this.lager.lies(platz); return t ? summe(t) : null; }
  /** Vor dem Senden merken, was unterwegs ist. Geht nur die Antwort verloren, erkennt der nächste Abgleich den eigenen Stand wieder. */
  sendet(platz, text) { const z = this.zettel; if (!z) return; z.plaetze[platz] = { ...z.plaetze[platz], gesendet: summe(text) }; this.lager.merke(z); }
  notiere(platz, zeit, text) { const z = this.zettel; if (!z) return; z.plaetze[platz] = { zeit, summe: summe(text), kern: kern(text) }; this.lager.merke(z); this.eigen(platz); }

  /** Ein Platz. true: beide Seiten sind gleich. */
  async platz(p, runde = 0) {
    const a = await this.ausweis(), basis = this.zettel?.plaetze[p] ?? null, dort = await this.dienst.holen(a, p), text = this.lager.lies(p), S = text ? this.lager.pruef(text) : null;
    const eigen = !!dort && !!basis?.gesendet && summe(dort.daten) === basis.gesendet, neuDort = !!dort && dort.zeit !== basis?.zeit && !eigen, neuHier = !!text && !!S && (basis?.summe ? summe(text) !== basis.summe : bespielt(S));
    if (!dort) {
      if (!text || !S || !neuHier && !basis) return true;
      if (this.zettel?.fremd?.includes(p)) { const w = await this.waehle(p, text, null); if (!w) return false; this.eigen(p); if (w === 'dort') { this.lager.sichere(p, text); this.lager.schreib(p, null); this.neu(p); return true; } }
      return this.hoch(a, p, null, runde);
    }
    if (text && dort.daten === text) { this.notiere(p, dort.zeit, text); return true; }
    if (neuDort || !S) {
      const D = this.lager.pruef(dort.daten); if (!D) throw Object.assign(new Error('Der Stand im Konto lässt sich hier nicht lesen, bitte die Seite neu laden'), { art: 'sonst' });
      if (neuHier && kern(text) !== basis?.kern && kern(text) !== kern(dort.daten)) { const w = await this.waehle(p, text, dort); if (!w) return false; if (w === 'hier') return this.hoch(a, p, dort.zeit, runde); }
      const jetzt = this.lager.lies(p); if (jetzt) this.lager.sichere(p, jetzt); this.lager.schreib(p, dort.daten); this.notiere(p, dort.zeit, dort.daten); this.neu(p); return true;
    }
    return neuHier ? this.hoch(a, p, dort.zeit, runde) : true;
  }
  async waehle(p, text, dort) { if (!this.darfFragen()) return null; const w = await this.frage(p, this.lager.pruef(text), dort && { S: this.lager.pruef(dort.daten), zeit: dort.zeit, geraet: dort.geraet }); if (!w) this.vertagt = true; return w; }
  async hoch(a, p, zeit, runde) {
    const text = this.lager.lies(p); if (!text) return true; if (text.length >= GRENZE) throw Object.assign(new Error('Der Spielstand ist zu groß für das Konto'), { art: 'voll' });
    this.sendet(p, text); try { this.notiere(p, await this.dienst.ablegen(a, p, text, this.geraet, zeit), text); return true; } catch (e) { if (e.art === 'streit' && runde < 2) return this.platz(p, runde + 1); throw e; } // jemand war schneller: noch einmal hinsehen
  }
}
