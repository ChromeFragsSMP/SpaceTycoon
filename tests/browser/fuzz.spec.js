// Zufallsspiel mit festen Saaten. Eigene Saaten: SAATEN=7,8,9 ZUEGE=600 npx playwright test fuzz
import { test, expect, neu } from './spiel.js';
import { reich } from './staende.js';
import { zufallsspiel } from './fuzz.js';

const SAATEN = (process.env.SAATEN ?? '101,202,303').split(',').map(Number), ZUEGE = Number(process.env.ZUEGE ?? 260);
for (const saat of SAATEN) for (const lage of ['neues Spiel', 'Sandbox', 'laufende Agentur']) test(`Zufallsspiel mit Saat ${saat}: ${lage}`, async ({ seite: page }, info) => {
  test.setTimeout(400000); await neu(page, { seed: saat, sandbox: lage === 'Sandbox', hilfe: true }); if (lage === 'laufende Agentur') await reich(page, { hilfe: true });
  const r = await zufallsspiel(page, saat * 31 + lage.length, ZUEGE, { datei: process.env.PROTOKOLL ? `${process.env.PROTOKOLL}-${saat}-${lage[0]}.txt` : null }); await info.attach('zuege.txt', { body: r.log.join('\n'), contentType: 'text/plain' });
  expect(r.funde, `Letzte Züge:\n${r.log.slice(-12).join('\n')}`).toEqual([]); expect(r.log.length).toBe(ZUEGE);
});
