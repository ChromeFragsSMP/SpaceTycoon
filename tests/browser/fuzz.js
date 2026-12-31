// Der Zufallsspieler: klickt, tippt, zieht und wechselt Räume wie ein ungeduldiger Mensch, aber mit fester Saat.
// Nach jedem Zug prüft er, ob das Spiel noch heil ist. Den ganzen Lauf gibt er als Liste zurück, damit sich ein Fund nachspielen lässt.
import { appendFileSync } from 'node:fs';

export async function zufallsspiel(page, saat, zuege, { datei = null, frist = 60000 } = {}) {
  // Jeder Zug wird sofort gemeldet. Hängt die Seite, steht trotzdem fest, wobei.
  // Die Frist zählt ab dem letzten Zug, nicht ab dem Start: Ohne Grafikkarte dauert ein Blick ins Cockpit bis zu 10 s, das ist langsam, aber kein Hänger
  const live = [], los = Date.now(); let zuletzt = los; page.on('console', (m) => { if (m.type() === 'debug') { live.push(m.text()); zuletzt = Date.now(); if (datei) appendFileSync(datei, `${((Date.now() - los) / 1000).toFixed(1)} ` + m.text() + '\n'); } }); let uhr;
  const haengt = new Promise((f) => { uhr = setInterval(() => { if (Date.now() - zuletzt > frist) f({ funde: [`Seit ${frist / 1000} s kein Zug mehr. Zuletzt: ${live.slice(-3).join(' | ')}`], log: live, ende: null }); }, 1000); });
  const lauf = page.evaluate(async ([seed, n]) => {
    const { rng } = await import('/js/core/util.js'), G = window.__game, A = G.app, r = rng(seed), eins = (l) => l[Math.floor(r() * l.length)], log = [], funde = [], pause = (ms = 0) => new Promise((f) => setTimeout(f, ms));
    const TASTEN = [['a', 'KeyA'], ['d', 'KeyD'], ['w', 'KeyW'], ['s', 'KeyS'], ['e', 'KeyE'], ['q', 'KeyQ'], [' ', 'Space'], ['1', 'Digit1'], ['2', 'Digit2'], ['3', 'Digit3'], ['4', 'Digit4'], ['m', 'KeyM'], ['.', 'Period'], [',', 'Comma'], ['t', 'KeyT'], ['l', 'KeyL'], ['p', 'KeyP'], ['f', 'KeyF'], ['g', 'KeyG'], ['r', 'KeyR'], ['b', 'KeyB'], ['k', 'KeyK'], ['h', 'KeyH'], ['x', 'KeyX'], ['Enter', 'Enter'], ['Escape', 'Escape'], ['Delete', 'Delete'], ['5', 'Digit5'], ['6', 'Digit6'], ['7', 'Digit7']];
    const taste = (typ, [key, code], o = {}) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(typ, { key, code, bubbles: true, cancelable: true, ...o }));
    const zeiger = (el, typ, x, y) => el.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
    const oben = () => [...document.querySelectorAll('.schleier:not(.weg)')].at(-1);
    const sichtbar = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.right > 0 && b.bottom > 0 && b.left < innerWidth && b.top < innerHeight && (oben() ? oben().contains(e) : true); };
    // Diese Knöpfe beenden die Partie. Sie kommen vor, aber selten, sonst käme der Spieler nie ins All.
    const SELTEN = /Neu beginnen|Neues Spiel|Zum Titelbild|Einlesen|Stand einlesen|Aufgeben|Fahrzeug aufgeben|Konto|Anmelden/;
    const ZUG = {
      klick() {
        if (oben() && r() < 0.3) { taste('keydown', ['Escape', 'Escape']); return 'Fenster zu'; }
        let l = [...document.querySelectorAll('button, select, input[type=range], canvas')].filter(sichtbar); l = l.filter((e) => !SELTEN.test(e.textContent) || r() < 0.06); if (!l.length) return 'nichts zu klicken'; const e = eins(l), b = e.getBoundingClientRect(), x = b.left + b.width * r(), y = b.top + b.height * r();
        if (e.tagName === 'SELECT') { e.selectedIndex = Math.floor(r() * e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); return 'Auswahl ' + e.value; }
        if (e.type === 'range') { e.value = Math.floor(r() * 101); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return `Regler ${e.getAttribute('aria-label')} ${e.value}`; }
        const name = (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 40) || e.className; zeiger(e, 'pointerdown', x, y); zeiger(e, 'pointerup', x, y); if (e.tagName !== 'CANVAS') e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, detail: 1 })); return `Klick „${name}“`;
      },
      ziehen() { const l = [...document.querySelectorAll('canvas, .hebel, .rose')].filter(sichtbar); if (!l.length) return 'nichts zu ziehen'; const e = eins(l), b = e.getBoundingClientRect(), p = () => [b.left + b.width * r(), b.top + b.height * r()], a = p(), z = p(); zeiger(e, 'pointerdown', ...a); for (let i = 1; i < 5; i++) zeiger(e, 'pointermove', a[0] + (z[0] - a[0]) * i / 4, a[1] + (z[1] - a[1]) * i / 4); zeiger(e, 'pointerup', ...z); return 'Ziehen ' + (e.className || e.tagName); },
      rad() { const l = [...document.querySelectorAll('canvas')].filter(sichtbar); if (!l.length) return 'kein Rad'; const e = eins(l), b = e.getBoundingClientRect(); e.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: (r() - 0.5) * 900, clientX: b.left + b.width * r(), clientY: b.top + b.height * r() })); return 'Rad'; },
      async taste() { const t = eins(TASTEN); taste('keydown', t); G.stepFrames(1 + Math.floor(r() * 30), { nurRechnen: true }); taste('keyup', t); return 'Taste ' + t[0]; },
      raum() { if (A.name === 'flug' || oben()) return 'kein Raumwechsel'; const l = ['zentrum', 'halle', 'labor', 'auftraege', 'kontrolle', 'museum', 'crew']; if (!A.g) return 'kein Spiel'; if (A.g.S.bases.length) l.push('basis', 'basis'); const z = eins(l); A.go(z, z === 'basis' ? { id: eins(A.g.S.bases).id } : undefined); return 'Raum ' + z; },
      async start() { if (!A.g || A.name === 'flug' || oben()) return 'kein Start'; A.go('halle', { preset: eins(['huepfer', 'kiebitz', 'mondfalke', 'postbote', 'packesel']), launch: true }); G.stepFrames(3); A.room.launch(); return 'Start ' + A.name; },
      programm() { return 'Programm ' + (A.name === 'flug' && !oben() ? G.setAutopilot(r() < 0.8) : 'keins'); },
      async cockpit() { if (A.name !== 'flug' || oben()) return 'kein Cockpit'; return 'Ansicht ' + await G.toggleMode(); },
      warten() { G.stepFrames(60 + Math.floor(r() * 1200), { nurRechnen: true }); return 'Zeit'; },
      async sichern() { if (!A.g) return 'kein Spiel'; const S = A.g.S, vor = [S.money, S.fp, S.crew.length]; A.g.save(); const { load } = await import('/js/game/state.js'), n = load(!!S.sandbox); A.g.live = null; if (r() < 0.5) A.play(n); else { A.g.live = A.room.m ?? null; return 'gesichert'; } if (!S.sandbox && (Math.abs(A.g.S.money - vor[0]) > 1e-6 || A.g.S.fp !== vor[1] || A.g.S.crew.length !== vor[2])) funde.push(`Laden verändert den Stand: ${vor} → ${[A.g.S.money, A.g.S.fp, A.g.S.crew.length]}`); return 'geladen'; },
    };
    const GEWICHT = [['klick', 40], ['taste', 18], ['warten', 14], ['ziehen', 6], ['rad', 4], ['raum', 9], ['start', 4], ['programm', 4], ['cockpit', 2], ['sichern', 2]], summe = GEWICHT.reduce((a, x) => a + x[1], 0);
    const pruefe = (zug) => {
      const d = G.dumpState(), S = A.g?.S; for (const z of d.zahlen) funde.push(`${zug}: ${z}`); if (d.fehler) { funde.push(`${zug}: Fehler im Takt`); A.faults = 0; }
      if (!A.room?.el?.isConnected) funde.push(`${zug}: Raum ist nicht auf der Seite`);
      if (S && !S.sandbox && S.money < -1e-6) funde.push(`${zug}: Kasse im Minus ${S.money}`);
      if (S) {
        const wo = new Map(), merke = (id, ort) => { if (id.startsWith('gast:')) return; if (wo.has(id)) funde.push(`${zug}: ${id} ist zugleich ${wo.get(id)} und ${ort}`); wo.set(id, ort); };
        for (const b of S.bases) for (const id of b.crew) merke(id, b.name); for (const b of S.stations) for (const id of b.crew) merke(id, b.name); for (const s of S.ships) for (const id of s.crew) merke(id, 'Schiff ' + s.id); if (A.g.live && !A.g.live.ended) for (const id of A.g.live.f.craft.crew) merke(id, 'im Flug'); for (const b of S.bases) for (const o of b.orders) for (const id of o.crew ?? []) merke(id, 'Linienflug');
        for (const p of S.crew) if ((p.at === 'erde' || p.at === 'erholung') === wo.has(p.id)) funde.push(`${zug}: ${p.id} gilt als „${p.at}“, steckt aber ${wo.get(p.id) ?? 'nirgends'}`);
        const ids = [...S.ships, ...S.bases, ...S.stations, ...S.sats].map((x) => x.id); if (new Set(ids).size !== ids.length) funde.push(`${zug}: doppelte Kennung`);
      }
    };
    for (let i = 0; i < n && funde.length < 5; i++) {
      if (A.name === 'halle' && r() < 0.06) { document.querySelectorAll('.schleier').length || A.go('zentrum'); }
      let k = r() * summe, art; for (const [a, g] of GEWICHT) { art = a; if ((k -= g) < 0) break; } let was; console.debug(`${i} [${A.name}] ${art} …`);
      try { was = await ZUG[art](); } catch (e) { was = art; funde.push(`${art}: ${e.stack}`); }
      const zug = `${i} [${A.name}] ${was}`; log.push(zug); console.debug(zug); const still = { nurRechnen: i % 4 > 0 }, vorher = G.stepFrames(1 + Math.floor(r() * 4), still); await pause(i % 4 ? 0 : 20); if (!(G.stepFrames(1, still) > vorher)) funde.push(`${zug}: der Takt steht`); pruefe(zug);
      // Ein eingefrorener Takt zeigt sich daran, dass kein nächstes Bild mehr bestellt ist
    }
    return { funde, log, ende: G.dumpState() };
  }, [saat, zuege]);
  try { return await Promise.race([lauf, haengt]); } finally { clearInterval(uhr); lauf.catch(() => {}); }
}
