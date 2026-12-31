// Eine Agentur mitten im Geschäft: alles erforscht, bewohnte Mondbasis, Orbitalstation, Satelliten, Schiffe im All und am Boden.
export const reich = (page, { geld = 900, hilfe = false, sandbox = false } = {}) => page.evaluate(async ([money, tipps, sand]) => {
  const { newState, newSandbox } = await import('/js/game/state.js'), { TECHS } = await import('/js/data/techs.js'), { Game } = await import('/js/game/game.js'), { Mission } = await import('/js/game/mission.js'), B = await import('/js/game/base.js'), { BODIES } = await import('/js/data/bodies.js'), { PRESETS } = await import('/js/data/presets.js');
  const A = window.__game.app, S = sand ? newSandbox(4711) : newState(4711); if (!sand) S.money = 5000; S.tech = TECHS.map((t) => t.id); S.fp = 120; S.set.grafik = 'niedrig'; S.set.hilfe = tipps; S.ut = S.tick = 40 * 86400; S.offerUt = S.ut;
  for (const id of ['alt1', 'space', 'orbit', 'sat', 'mondnah', 'mond', 'mondbasis']) S.done[id] = 86400; S.visited.mond = 86400 * 9; S.stats.starts = 9;
  const g = new Game(S), rows = (id) => PRESETS.find((p) => p.id === id).rows; for (let i = 0; i < 9; i++) g.hire(); const leute = S.crew.map((p) => p.id);
  const b = B.makeBase(S, BODIES.mond, 0.8, 'Heimweh'); Object.assign(b.grid, { '1,0': { m: 'solar', t: 0 }, '-1,0': { m: 'solar', t: 0 }, '2,0': { m: 'garage', t: 0 }, '-2,0': { m: 'rampe', t: 0 }, '0,1': { m: 'quartier', t: 0 }, '1,1': { m: 'gewaechs', t: 0 }, '-1,1': { m: 'labor', t: 0 }, '3,0': { m: 'biergarten', t: 1 } }); Object.assign(b.res, { material: 9, vorrat: 5, wasser: 3, treibstoff: 6 }); for (const id of leute.slice(0, 4)) { b.crew.push(id); g.person(id).at = b.id; }
  const kreis = (m, k, h) => { const q = BODIES[k], r = q.R + h; Object.assign(m.f.craft, { body: q, landed: null, x: r, y: 0, vx: 0, vy: Math.sqrt(q.mu / r), rail: null }); m.left = 'erde'; };
  const eins = Mission.launch(g, rows('kiebitz'), 'Kiebitz 2', [leute[4]]); kreis(eins, 'erde', 90e3); eins.meta.orbit.push('erde'); eins.leave();
  const zwei = Mission.launch(g, rows('mondfalke'), 'Mondfalke 3', [leute[5]]); zwei.f.craft.placeOn(BODIES.mond, 2.2); zwei.left = 'mond'; zwei.f.craft.samples.push('mond.regolith'); zwei.leave();
  const st = g.foundStation(BODIES.erde, { a: BODIES.erde.R + 130e3 }, 'Nest 1'); st.crew.push(leute[6]); g.person(leute[6]).at = st.id; g.addSat(BODIES.erde, 'Piepser 1'); g.addSat(BODIES.mond, 'Piepser 2'); if (!sand) S.money = money; g.save();
  A.play(JSON.parse(JSON.stringify(S))); A.modelle('niedrig'); A.go('zentrum');
}, [geld, hilfe, sandbox]);
