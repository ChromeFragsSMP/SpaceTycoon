// Konto: anmelden, anlegen, verwalten. Der Abgleich selbst steckt in js/konto/abgleich.js, hier sind Fenster und Knöpfe.
import { h, btn, dialog, fill, toast, tabs, confirmBox, icon } from './dom.js';
import { sfx } from '../core/audio.js';
import { fmtDate, fmtMoney } from '../core/util.js';
import { parse, read, write, wipe, watch } from '../game/state.js';
import { achievements } from '../data/story.js';
import { Dienst, pruefe, KURZ } from '../konto/dienst.js';
import { Abgleich, ZETTEL, PLAETZE } from '../konto/abgleich.js';

const LAGE = { ruhe: 'Noch nicht abgeglichen', laeuft: 'Wird abgeglichen', gleich: 'Auf dem neuesten Stand', offline: 'Keine Verbindung, wird nachgeholt', streit: 'Zwei verschiedene Stände', fehler: 'Abgleich fehlgeschlagen', abgemeldet: 'Bitte neu anmelden' };
const NAME = { normal: 'Spiel', sandbox: 'Sandbox' }, box = (p) => p === 'sandbox';
/** Womit wird gespielt? Steht beim Vergleich zweier Stände dabei. */
export function geraet(ua = navigator.userAgent, finger = navigator.maxTouchPoints) { return /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || /Macintosh/.test(ua) && finger > 1 ? 'iPad' : /Android/.test(ua) ? 'Android-Gerät' : /Windows/.test(ua) ? 'Windows-PC' : /Macintosh/.test(ua) ? 'Mac' : /Linux|CrOS/.test(ua) ? 'Linux-PC' : 'Gerät'; }
const wann = (iso) => { const d = new Date(iso); return Number.isNaN(+d) ? '' : d.toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' Uhr'; };

/** Ablage auf dem Gerät: Spielstände als Text, dazu ein Zettel mit Anmeldung und letzter gemeinsamer Fassung */
let merker = null;
const lager = {
  lies: (p) => read(box(p)), pruef: parse, schreib: (p, t) => { if (t === null) wipe(box(p)); else write(box(p), t); }, sichere: (p, t) => write(box(p), t, true),
  zettel() { try { const t = localStorage.getItem(ZETTEL); return t ? JSON.parse(t) : merker; } catch { return merker; } },
  merke(z) { merker = z; try { localStorage.setItem(ZETTEL, JSON.stringify(z)); } catch { /* dann gilt die Anmeldung bis zum Schließen */ } },
};

export class Konto {
  constructor(app) {
    this.app = app; this.dienst = new Dienst(); this.schau = new Set();
    this.a = new Abgleich(this.dienst, lager, { geraet: geraet(), frage: (p, S, dort) => this.frage(p, S, dort), neu: (p) => app.adopt(box(p)), darfFragen: () => app.name !== 'flug', zeige: (lage, text) => { for (const f of [...this.schau]) f(lage, text); if (lage === 'abgemeldet') toast(text + '.', 'warn'); } });
    watch.saved = (p) => { try { if (this.da) this.a.beruehrt(p); } catch (e) { console.error(e); } }; // das Speichern auf dem Gerät darf daran nie scheitern
  }
  /** Auf claude.ai darf die Seite keine fremden Server ansprechen, dort bleibt es beim Spielstand im Browser. */
  get da() { return this.dienst.bereit && !/(^|\.)claude(usercontent)?\.(ai|com)$/.test(location.hostname); }
  gleiche() { return this.da ? this.a.gleiche() : Promise.resolve(false); }
  eilig() { if (this.da) this.a.eilig(); }
  warte() { return this.da ? this.a.warte() : Promise.resolve(); }

  /** Knopf fürs Titelbild. Ohne eingerichtetes Projekt gibt es keinen. */
  knopf(cls = '') { if (!this.da) return null; const n = this.a.name; return btn(n ?? 'Anmelden', () => this.oeffne(), { ic: 'crew', cls: cls + ' kontoknopf', tip: n ? 'Konto und Abgleich' : 'Mit einem Konto geht der Spielstand auf jedem Gerät weiter' }); }
  zeile() { if (!this.da) return null; const n = this.a.name; return h('div.zeile', icon('crew', 20), h('span', n ? ['Angemeldet als ', h('b', n)] : 'Mit einem Konto geht der Spielstand auf jedem Gerät weiter.'), h('span.luft'), btn(n ? 'Konto' : 'Anmelden', () => this.oeffne(), { cls: 'klein' })); }
  oeffne() { if (this.a.name) this.verwalten(); else this.anmelden(); }
  /** Titelbild neu zeichnen, damit Name und Stand stimmen */
  titel() { const app = this.app; if (app.name === 'titel') app.calm(() => { if (app.name === 'titel' && !app.g) app.go('titel'); }); }

  // ---------- Formulare ----------
  /** felder: [[schlüssel, beschriftung, typ, autocomplete]] */
  formular(felder, knopf, tu, { cls = 'haupt', unten } = {}) {
    const ein = {}, warn = h('p.kontofehler', { role: 'alert', hidden: true }); let laeuft = false;
    const auge = (inp) => h('button.zu.auge', { type: 'button', 'aria-label': 'Passwort zeigen', 'aria-pressed': 'false', onclick: (e) => { const an = inp.type === 'password'; inp.type = an ? 'text' : 'password'; e.currentTarget.setAttribute('aria-pressed', String(an)); e.currentTarget.textContent = an ? 'verbergen' : 'zeigen'; } }, 'zeigen');
    const reihe = felder.map(([k, label, typ, auto]) => { const inp = ein[k] = h('input.feld', { type: typ, name: k, autocomplete: auto, autocapitalize: 'none', required: true, maxLength: typ === 'password' ? 200 : 20 }); inp.spellcheck = false; return h('label.feldzeile', h('span', label), typ === 'password' ? h('span.geheim', inp, auge(inp)) : inp); });
    const los = h('button.knopf', { type: 'submit', class: cls }, h('span', knopf)), sag = (t) => { warn.hidden = !t; warn.textContent = t ? t + '.' : ''; };
    const f = h('form.konto', { novalidate: true, onsubmit: async (e) => { e.preventDefault(); if (laeuft) return; laeuft = true; los.classList.add('aus'); sag(''); try { await tu(Object.fromEntries(Object.entries(ein).map(([k, i]) => [k, i.value]))); } catch (x) { sfx('nein'); sag(x.art || x.rat ? x.message : 'Das hat nicht geklappt'); if (!x.art && !x.rat) console.error(x); } laeuft = false; los.classList.remove('aus'); } }, reihe, warn, unten, los);
    setTimeout(() => f.querySelector('input')?.focus(), 40); return f;
  }
  static rat(t) { return Object.assign(new Error(t), { rat: true }); }

  anmelden() {
    const feld = h('div.seiten'), drin = async (neu) => { d.close(); toast(neu ? 'Konto angelegt.' : `Willkommen zurück, ${this.a.name}.`, 'gut'); await this.a.gleiche(); this.titel(); };
    const seiten = {
      rein: () => this.formular([['name', 'Name', 'text', 'username'], ['wort', 'Passwort', 'password', 'current-password']], 'Anmelden', async ({ name, wort }) => { if (!name.trim() || !wort) throw Konto.rat('Bitte Name und Passwort eintragen'); await this.a.anmelden(name, wort); drin(false); }),
      neu: () => this.formular([['name', 'Name', 'text', 'username'], ['wort', `Passwort, mindestens ${KURZ} Zeichen`, 'password', 'new-password'], ['noch', 'Passwort wiederholen', 'password', 'new-password']], 'Konto anlegen', async ({ name, wort, noch }) => { const n = pruefe(name, wort); if (n) throw Konto.rat(n); if (wort !== noch) throw Konto.rat('Die beiden Passwörter sind verschieden'); await this.a.anlegen(name, wort); drin(true); },
        { unten: h('p.klein', 'Bitte gut merken: Ohne E-Mail-Adresse lässt sich ein vergessenes Passwort nicht zurücksetzen. Gespeichert werden Name, Spielstand und Gerätetyp bei Google Firebase.') }),
    }, zeig = (id) => fill(feld, seiten[id]());
    const d = dialog({ title: 'Konto', ic: 'crew', cls: 'kontofenster', body: [tabs([['rein', 'Anmelden', 'crew'], ['neu', 'Konto anlegen', 'plus']], 'rein', zeig, 'hellreiter'), feld] }); zeig('rein'); return d;
  }

  verwalten() {
    const lage = h('span', ''), male = (l, t) => { lage.textContent = l === 'streit' && this.app.name === 'flug' ? 'Zwei verschiedene Stände, entschieden wird nach dem Flug' : t || LAGE[l] || ''; }; male(this.a.lage, this.a.text); this.schau.add(male);
    const alt = PLAETZE.filter((p) => parse(read(box(p), true)));
    const d = dialog({ title: this.a.name, ic: 'crew', cls: 'kontofenster', onClose: () => this.schau.delete(male), body: h('div.spalte',
      h('div.zeile', icon('laden', 20), h('span', { role: 'status' }, lage), h('span.luft'), btn('Jetzt abgleichen', () => { this.app.g?.save(); this.a.gleiche(); }, { cls: 'klein haupt' })),
      h('p.klein', 'Der Spielstand wandert beim Speichern ins Konto, spätestens nach einer Minute und beim Schließen. Auf dem nächsten Gerät genügt es, sich anzumelden.'),
      alt.map((p) => h('div.zeile', icon('speichern', 20), h('span', `${NAME[p]}: ersetzter Stand, ${this.kurz(parse(read(box(p), true)))}`), h('span.luft'), btn('Einspielen', () => { d.close(); this.einspielen(p); }, { cls: 'klein' }))),
      h('hr'), h('div.zeile', btn('Passwort ändern', () => { d.close(); this.neuesWort(); }, { ic: 'stift', cls: 'klein hell' }), btn('Abmelden', () => { d.close(); this.abmelden(); }, { ic: 'zurueck', cls: 'klein hell' }), btn('Konto löschen', () => { d.close(); this.loeschen(); }, { ic: 'muell', cls: 'klein hell' }))) }); return d;
  }
  kurz(S) { if (!S) return 'unlesbar'; if (S.sandbox) { const a = achievements(S); return `${fmtDate(S.ut)}, ${a.done} von ${a.total} Erfolgen`; } return `${fmtDate(S.ut)}, ${fmtMoney(S.money)}, ${S.stats.starts} ${S.stats.starts === 1 ? 'Start' : 'Starts'}`; }
  /** Ersetzten Stand zurückholen. Der jetzige wird dafür zur Sicherung. */
  einspielen(p) { if (this.app.g?.live) { toast('Bitte erst den Flug beenden.', 'warn'); return; } confirmBox('Ersetzten Stand einspielen?', 'Er tauscht den Platz mit dem jetzigen und wandert auch ins Konto.', 'Einspielen', () => { const alt = read(box(p), true), jetzt = read(box(p)); write(box(p), alt); if (jetzt) write(box(p), jetzt, true); this.app.adopt(box(p)); this.a.gleiche(); }, { cls: 'haupt', ic: 'speichern' }); }
  neuesWort() {
    const d = dialog({ title: 'Passwort ändern', ic: 'stift', cls: 'kontofenster', body: this.formular([['alt', 'Bisheriges Passwort', 'password', 'current-password'], ['wort', `Neues Passwort, mindestens ${KURZ} Zeichen`, 'password', 'new-password'], ['noch', 'Neues Passwort wiederholen', 'password', 'new-password']], 'Ändern', async ({ alt, wort, noch }) => { const n = pruefe(this.a.name, wort); if (n) throw Konto.rat(n); if (wort !== noch) throw Konto.rat('Die beiden Passwörter sind verschieden'); await this.a.neuesWort(alt, wort); d.close(); toast('Passwort geändert. Andere Geräte müssen sich neu anmelden.', 'gut'); }) });
  }
  async abmelden() {
    this.app.g?.save(); const gut = await this.a.gleiche(), raus = (weg) => { if (weg) { for (const p of PLAETZE) { wipe(box(p)); write(box(p), '', true); } } this.a.abmelden(); toast('Abgemeldet.', 'info'); if (this.app.g && weg) { this.app.g.live = null; const g = this.app.g; this.app.g = null; g.map?.clear(); g.save = () => false; this.app.go('titel'); } else this.titel(); };
    dialog({ title: 'Abmelden?', ic: 'crew', body: h('p', gut ? 'Der Spielstand ist sicher im Konto. Auf einem fremden Gerät empfiehlt es sich, ihn hier zu entfernen.' : 'Der letzte Stand konnte nicht ins Konto übertragen werden. Er bleibt darum auf diesem Gerät.'), actions: [{ t: 'Abmelden', cls: 'haupt', fn: () => raus(false) }, gut ? { t: 'Abmelden und hier entfernen', cls: 'gefahr', fn: () => raus(true) } : null, { t: 'Abbrechen', cls: 'hell' }].filter(Boolean) });
  }
  loeschen() {
    const d = dialog({ title: 'Konto löschen?', ic: 'warn', cls: 'kontofenster', body: [h('p', 'Name und Spielstände verschwinden endgültig aus dem Konto. Der Stand auf diesem Gerät bleibt.'), this.formular([['wort', 'Passwort zur Bestätigung', 'password', 'current-password']], 'Endgültig löschen', async ({ wort }) => { await this.a.loeschen(wort); d.close(); toast('Konto gelöscht.', 'info'); this.titel(); }, { cls: 'gefahr' })] });
  }

  /** Auf zwei Geräten wurde verschieden weitergespielt. dort === null: Der Stand hier stammt von jemand anderem. */
  frage(p, S, dort) {
    return new Promise((fertig) => {
      const karte = (t, S, sub) => h('div.standkarte', h('b', t), h('span', this.kurz(S)), sub ? h('small', sub) : null);
      dialog({ title: dort ? 'Welcher Stand gilt?' : 'Diesen Stand übernehmen?', ic: 'speichern', onClose: () => setTimeout(() => fertig(null)), body: dort ? [h('p', `${NAME[p]}: Hier und auf einem anderen Gerät wurde verschieden weitergespielt.`), h('div.staende', karte('Auf diesem Gerät', S), karte('Im Konto', dort.S, `${dort.geraet}, ${wann(dort.zeit)}`)), h('p.klein', 'Bleibt der Stand aus dem Konto, liegt der hiesige weiter als Sicherung auf diesem Gerät.')] : [h('p', 'Auf diesem Gerät liegt ein Spielstand, der zu einem anderen Konto gehört.'), karte(NAME[p], S)],
        actions: [{ t: dort ? 'Dieses Gerät' : 'Übernehmen', cls: 'haupt', fn: () => fertig('hier') }, { t: dort ? 'Aus dem Konto' : 'Ohne ihn beginnen', cls: 'haupt', fn: () => fertig('dort') }, { t: 'Später', cls: 'hell' }] });
    });
  }
}
