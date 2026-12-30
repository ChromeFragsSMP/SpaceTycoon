// Das Sonnensystem im Maßstab 1:20. Schwerkraft wie in echt, Strecken und Radien ein Zwanzigstel:
// So dauert ein Start zwei Minuten statt zehn, und der Mond ist trotzdem ein weiter Weg.
//
// Winkel: theta = -90° ist oben. Größeres theta heißt am Bildschirm "nach rechts", das ist auch die Flugrichtung
// aller Himmelskörper. "Grad" in den Zonen zählt ab oben (0) im Uhrzeigersinn.
import { P, mix } from '../core/tokens.js';
import { TAU, smooth, mod, noise1, hash2, wrapPi } from '../core/util.js';

const RAW = [
  {
    id: 'sonne', name: 'Sonne', parent: null, R: 34800e3, g: 274, a: 0, ph: 0, star: true,
    col: [P.gold5, P.gold4, P.gold3], dot: P.gold4,
    info: 'Hält alles zusammen. Landung nur nachts empfohlen, und selbst dann nicht.',
  },
  {
    id: 'merkur', name: 'Merkur', parent: 'sonne', R: 122e3, g: 3.7, a: 2.895e9, ph: 0.9, mult: 6, sun: 6.7,
    col: [P.stein, mix(P.fels3, P.fels4), P.fels2], dot: P.fels4,
    info: 'Tagsüber 430 °C, nachts minus 180 °C. Kleidung im Zwiebellook.',
    terr: { L: [60e3, 500], M: [7e3, 110], S: [420, 5], X: [31, 0.28], cr: [[9e3, 0.75, 0.1], [700, 0.7, 0.1], [70, 0.5, 0.11]] },
    zones: [[70, 'krater'], [150, 'ebene'], [180, 'pol'], [290, 'caloris'], [360, 'krater']],
    biomes: {
      krater: { name: 'Kraterland', h0: 200, k: 1.2, col: [P.stein, mix(P.fels3, P.fels4), P.fels2] },
      ebene: { name: 'Glatte Ebene', h0: -100, k: 0.35, col: [P.fels4, P.fels3, P.fels2] },
      caloris: { name: 'Caloris-Becken', h0: -300, k: 0.5, col: [mix(P.fels4, P.sand4), mix(P.fels3, P.sand3), mix(P.fels2, P.sand2)] },
      pol: { name: 'Polare Schattenkrater', h0: -200, k: 1, ice: 0.6, col: [P.stahl4, mix(P.fels3, P.stahl3), mix(P.stahl1, P.stahl2)] },
    },
  },
  {
    id: 'venus', name: 'Venus', parent: 'sonne', R: 302.6e3, g: 8.87, a: 5.41e9, ph: 3.9, mult: 7, sun: 0.25,
    col: [P.sand5, P.sand4, mix(P.sand3, P.rost3)], dot: P.sand4,
    info: '460 °C, Schwefelsäurewolken und ein Druck wie in 900 Metern Wassertiefe. Der Abendstern hat gute PR.',
    atmo: { h: 55e3, H: 6.5e3, rho0: 14, T: 735, sky: [mix(P.sand4, P.rost4), P.sand4], haze: P.haut4, clouds: mix(P.sand4, P.sand5) },
    evaLimit: 100,
    terr: { L: [110e3, 700], M: [12e3, 120], S: [500, 4], X: [36, 0.25], cr: [[30e3, 0.3, 0.08]] },
    zones: [[90, 'tiefland'], [140, 'tessera'], [260, 'tiefland'], [310, 'vulkan'], [360, 'tiefland']],
    biomes: {
      tiefland: { name: 'Lavatiefland', h0: 0, k: 0.5, col: [P.rost4, P.rost3, P.haut1] },
      tessera: { name: 'Tessera-Hochland', h0: 900, k: 1.6, col: [mix(P.sand4, P.rost4), mix(P.sand3, P.rost3), P.sand1] },
      vulkan: { name: 'Vulkanschilde', h0: 500, k: 1, col: [mix(P.sand3, P.rost3), P.rost2, P.rost1] },
    },
  },
  {
    id: 'erde', name: 'Erde', parent: 'sonne', R: 318.55e3, g: 9.81, a: 7.48e9, ph: 1.2, mult: 0.3, sun: 0.7,
    col: [P.see5, P.see4, mix(P.see2, P.see3)], dot: mix(P.see4, P.see5),
    info: 'Heimat. Einziger bekannter Ort mit Kaffee.',
    atmo: { h: 35e3, H: 4.8e3, rho0: 1.225, T: 288, sky: [P.see4, mix(P.see5, P.see6)], haze: P.see5, clouds: P.creme },
    liquid: { name: 'Meer', col: [P.see4, P.see3, mix(P.see2, P.see3)] },
    terr: { L: [140e3, 160], M: [9e3, 45], S: [600, 4], X: [40, 0.2], cr: [] },
    zones: [[1.1, 'kosmodrom'], [70, 'ozean'], [120, 'steppe'], [165, 'gebirge'], [230, 'ozean'], [285, 'wueste'], [322, 'wald'], [358, 'heide'], [360, 'kosmodrom']],
    biomes: {
      kosmodrom: { name: 'Startgelände', h0: 12, k: 0.05, col: [mix(P.fels4, P.moos4), P.moos3, mix(P.fels2, P.moos2)], plants: 'gras' },
      ozean: { name: 'Ozean', h0: -900, k: 1, col: [mix(P.fels4, P.sand4), mix(P.sand2, P.sand3), P.sand1] },
      steppe: { name: 'Steppe', h0: 220, k: 0.8, col: [P.sand4, mix(P.sand2, P.sand3), P.sand1], plants: 'gras' },
      gebirge: { name: 'Gebirge', h0: 1900, k: 6, col: [P.stahl5, mix(P.fels3, P.fels4), mix(P.fels2, P.stahl2)], plants: 'tanne' },
      wueste: { name: 'Wüste', h0: 260, k: 1.2, col: [P.sand4, P.sand3, P.sand2], plants: 'kaktus' },
      wald: { name: 'Wald', h0: 180, k: 1, col: [P.moos3, mix(P.moos2, P.moos3), mix(P.moos1, P.moos2)], plants: 'tanne' },
      heide: { name: 'Heide', h0: 60, k: 0.6, col: [P.sand3, P.sand2, P.sand1], plants: 'gras' },
    },
  },
  {
    id: 'mond', name: 'Mond', parent: 'erde', R: 86.85e3, g: 1.62, a: 1.922e7, ph: 2.2, mult: 1, sun: 1,
    col: [mix(P.fels5, P.stahl5), P.fels4, mix(P.fels2, P.fels3)], dot: mix(P.stahl4, P.stahl5),
    info: 'Ein Tag Anreise, kein Wetter, keine Nachbarn. Ideal für einen Zweitwohnsitz.',
    terr: { L: [50e3, 420], M: [6e3, 80], S: [420, 4], X: [30, 0.22], cr: [[8e3, 0.6, 0.1], [600, 0.65, 0.1], [64, 0.5, 0.11]] },
    zones: [[42, 'mare'], [98, 'hochland'], [120, 'pol'], [205, 'hochland'], [232, 'tycho'], [262, 'hochland'], [335, 'mare'], [360, 'hochland']],
    biomes: {
      mare: { name: 'Mare Tranquillitatis', h0: -200, k: 0.4, col: [mix(P.fels4, P.stahl4), mix(P.fels3, P.stahl3), P.fels2] },
      hochland: { name: 'Hochland', h0: 260, k: 1.1, col: [mix(P.fels5, P.stahl5), mix(P.fels4, P.stahl4), mix(P.fels2, P.fels3)] },
      tycho: { name: 'Tycho-Krater', h0: -120, k: 1.4, col: [P.papier, mix(P.fels4, P.fels5), P.fels3] },
      pol: { name: 'Südpol', h0: 50, k: 1.2, ice: 1, col: [mix(P.stahl4, P.stahl5), mix(P.stahl3, P.stahl4), P.stahl2] },
    },
  },
  {
    id: 'mars', name: 'Mars', parent: 'sonne', R: 169.5e3, g: 3.72, a: 1.14e10, ph: 1.95, mult: 3.2, sun: 0.45,
    col: [mix(P.rost4, P.rost5), mix(P.rost3, P.rost4), P.rost2], dot: P.rost4,
    info: 'Rostig, kalt, staubig. Wird seit hundert Jahren als Immobilie der Zukunft beworben.',
    atmo: { h: 26e3, H: 5e3, rho0: 0.055, T: 210, sky: [P.sand3, mix(P.fels5, P.rost5)], haze: mix(P.rost4, P.rost5), clouds: P.sand5 },
    terr: { L: [80e3, 900], M: [8e3, 90], S: [500, 4.5], X: [34, 0.25], cr: [[14e3, 0.4, 0.09], [900, 0.35, 0.09]] },
    zones: [[62, 'ebene'], [100, 'duenen'], [140, 'canyon'], [190, 'ebene'], [222, 'olympus'], [275, 'ebene'], [312, 'polkappe'], [360, 'delta']],
    biomes: {
      ebene: { name: 'Utopia Planitia', h0: 0, k: 0.5, ice: 0.5, col: [P.rost4, P.rost3, mix(P.rost1, P.rost2)] },
      duenen: { name: 'Dünenfeld', h0: 100, k: 0.7, col: [P.haut4, mix(P.rost3, P.rost4), P.rost2] },
      canyon: { name: 'Valles Marineris', h0: -2200, k: 1.4, col: [P.rost4, mix(P.rost2, P.rost3), P.rot1] },
      olympus: { name: 'Olympus Mons', h0: 4200, k: 0.9, col: [P.rost4, mix(P.rost2, P.rost3), P.rost1] },
      polkappe: { name: 'Polkappe', h0: 300, k: 0.5, ice: 1.6, col: [P.creme, P.fels5, mix(P.fels3, P.sand3)] },
      delta: { name: 'Jezero-Delta', h0: -400, k: 0.6, ice: 0.7, col: [mix(P.sand4, P.rost4), mix(P.sand3, P.rost3), mix(P.fels2, P.rost2)] },
    },
  },
  {
    id: 'phobos', name: 'Phobos', parent: 'mars', R: 5e3, g: 0.1, a: 469e3, ph: 0.4, soi: 22e3, mult: 3.6, sun: 0.45,
    col: [mix(P.fels3, P.fels4), P.fels3, mix(P.fels1, P.fels2)], dot: mix(P.fels3, P.fels4),
    info: 'Wer hier zu kräftig hüpft, ist weg. Fällt in 50 Millionen Jahren auf den Mars.',
    terr: { L: [5200, 220], M: [900, 25], S: [160, 1.6], X: [22, 0.15], cr: [[1500, 0.6, 0.12], [240, 0.5, 0.11]] },
    zones: [[200, 'rillen'], [300, 'stickney'], [360, 'rillen']],
    biomes: {
      rillen: { name: 'Rillenland', h0: 0, k: 1, col: [P.fels4, P.sand2, mix(P.fels1, P.fels2)] },
      stickney: { name: 'Stickney-Krater', h0: -260, k: 0.7, ice: 0.3, col: [P.fels4, P.fels3, P.fels2] },
    },
  },
  {
    id: 'deimos', name: 'Deimos', parent: 'mars', R: 3e3, g: 0.08, a: 1173e3, ph: 3.4, soi: 18e3, mult: 3.6, sun: 0.45,
    col: [P.fels4, P.fels3, P.fels2], dot: P.fels4,
    info: 'Der kleinere Marsmond. Auf Karten oft mit einem Fettfleck verwechselt.',
    terr: { L: [3600, 130], M: [700, 14], S: [140, 1], X: [20, 0.1], cr: [[900, 0.4, 0.1]] },
    zones: [[360, 'staub']],
    biomes: { staub: { name: 'Staubmantel', h0: 0, k: 1, ice: 0.2, col: [P.stein, mix(P.fels3, P.sand3), P.fels2] } },
  },
  {
    id: 'ceres', name: 'Ceres', parent: 'sonne', R: 23.6e3, g: 0.28, a: 2.07e10, ph: 4.6, mult: 5, sun: 0.13,
    col: [P.fels4, P.fels3, mix(P.fels1, P.fels2)], dot: mix(P.fels3, P.fels4),
    info: 'Größter Brocken im Asteroidengürtel. Besteht zu einem guten Teil aus Eis und schlechter Laune.',
    terr: { L: [16e3, 260], M: [3e3, 45], S: [300, 2.6], X: [26, 0.18], cr: [[4200, 0.6, 0.1], [420, 0.5, 0.1]] },
    zones: [[120, 'kruste'], [165, 'occator'], [250, 'kruste'], [285, 'ahuna'], [360, 'kruste']],
    biomes: {
      kruste: { name: 'Dunkle Kruste', h0: 0, k: 1, ice: 1, col: [mix(P.fels3, P.fels4), mix(P.fels2, P.fels3), mix(P.fels1, P.fels2)] },
      occator: { name: 'Occator-Krater', h0: -250, k: 0.7, ice: 1.4, col: [P.papier, P.fels4, mix(P.fels2, P.fels3)] },
      ahuna: { name: 'Ahuna Mons', h0: 380, k: 1.2, ice: 1.2, col: [mix(P.fels4, P.fels5), mix(P.fels3, P.stahl3), P.fels2] },
    },
  },
  {
    id: 'jupiter', name: 'Jupiter', parent: 'sonne', R: 3495e3, g: 24.8, a: 3.8925e10, ph: 5.4, mult: 8, gas: true, sun: 0.04,
    col: [P.sand5, mix(P.sand4, P.rost4), P.haut2], dot: P.sand4,
    info: 'Kein Boden, dafür seit Jahrhunderten Sturm. Vom Aussteigen wird abgeraten.',
    atmo: { h: 220e3, H: 26e3, rho0: 3, T: 165, sky: [P.haut3, P.sand5], haze: P.rost5, clouds: P.creme },
  },
  {
    id: 'io', name: 'Io', parent: 'jupiter', R: 91e3, g: 1.8, a: 2.1085e7, ph: 0.6, mult: 9, sun: 0.04,
    col: [P.gold4, P.gold3, P.sand2], dot: P.gold4,
    info: 'Vierhundert aktive Vulkane. Riecht vermutlich nach Silvester.',
    terr: { L: [60e3, 400], M: [7e3, 110], S: [460, 4], X: [32, 0.25], cr: [] },
    zones: [[110, 'schwefel'], [160, 'loki'], [280, 'schwefel'], [320, 'pele'], [360, 'schwefel']],
    biomes: {
      schwefel: { name: 'Schwefelebene', h0: 0, k: 0.6, col: [P.gold4, P.gold3, P.sand2] },
      loki: { name: 'Loki Patera', h0: -300, k: 0.5, col: [mix(P.sand2, P.sand3), P.gold1, mix(P.fels1, P.rost1)] },
      pele: { name: 'Pele-Vulkan', h0: 900, k: 1.6, col: [P.rost4, P.rot2, P.rot1] },
    },
  },
  {
    id: 'europa', name: 'Europa', parent: 'jupiter', R: 78e3, g: 1.31, a: 3.3555e7, ph: 2.9, mult: 9, sun: 0.04,
    col: [P.papier, mix(P.fels4, P.fels5), mix(P.fels3, P.rost3)], dot: P.papier,
    info: 'Unter dem Eis liegt ein Ozean. Was darin schwimmt, weiß niemand. Noch nicht.',
    terr: { L: [40e3, 160], M: [5e3, 45], S: [380, 5], X: [28, 0.3], cr: [] },
    zones: [[130, 'eis'], [190, 'chaos'], [300, 'eis'], [330, 'risse'], [360, 'eis']],
    biomes: {
      eis: { name: 'Eisebene', h0: 0, k: 0.6, ice: 2.4, col: [P.creme, P.fels5, mix(P.fels3, P.sand3)] },
      chaos: { name: 'Conamara Chaos', h0: 60, k: 2, ice: 2.4, col: [P.papier, mix(P.fels4, P.sand4), P.sand2] },
      risse: { name: 'Rotbraune Risse', h0: -80, k: 1.2, ice: 2, col: [P.haut4, mix(P.sand3, P.rost3), mix(P.fels2, P.rost2)] },
    },
  },
  {
    id: 'ganymed', name: 'Ganymed', parent: 'jupiter', R: 131.7e3, g: 1.43, a: 5.352e7, ph: 4.4, mult: 8, sun: 0.04,
    col: [mix(P.fels4, P.fels5), mix(P.fels3, P.fels4), P.fels2], dot: P.stein,
    info: 'Größter Mond des Sonnensystems, größer als Merkur. Hat trotzdem keinen Planetenstatus beantragt.',
    terr: { L: [70e3, 320], M: [6e3, 85], S: [430, 4], X: [30, 0.24], cr: [[9e3, 0.4, 0.09], [700, 0.4, 0.09]] },
    zones: [[140, 'furchen'], [230, 'dunkel'], [360, 'furchen']],
    biomes: {
      furchen: { name: 'Furchenland', h0: 60, k: 1.2, ice: 1.6, col: [P.fels5, P.fels4, mix(P.fels2, P.sand2)] },
      dunkel: { name: 'Galileo Regio', h0: -100, k: 0.8, ice: 1.2, col: [mix(P.fels3, P.fels4), mix(P.fels2, P.fels3), mix(P.fels1, P.sand1)] },
    },
  },
  {
    id: 'kallisto', name: 'Kallisto', parent: 'jupiter', R: 120.5e3, g: 1.24, a: 9.4135e7, ph: 1.3, mult: 8, sun: 0.04,
    col: [mix(P.fels3, P.fels4), mix(P.fels2, P.sand2), mix(P.fels1, P.sand1)], dot: mix(P.fels3, P.sand3),
    info: 'Die am dichtesten verkraterte Oberfläche weit und breit. Hier ist seit vier Milliarden Jahren nichts passiert.',
    terr: { L: [70e3, 260], M: [6e3, 60], S: [430, 4], X: [30, 0.22], cr: [[9e3, 0.95, 0.09], [1200, 0.9, 0.1], [90, 0.7, 0.1]] },
    zones: [[250, 'krater'], [310, 'valhalla'], [360, 'krater']],
    biomes: {
      krater: { name: 'Kraterwüste', h0: 0, k: 1, ice: 1.4, col: [P.fels4, mix(P.fels2, P.fels3), mix(P.fels1, P.sand1)] },
      valhalla: { name: 'Valhalla-Becken', h0: -120, k: 0.6, ice: 1.6, col: [P.fels5, P.fels4, P.fels2] },
    },
  },
  {
    id: 'saturn', name: 'Saturn', parent: 'sonne', R: 2911e3, g: 10.4, a: 7.17e10, ph: 0.2, mult: 10, gas: true, rings: true, sun: 0.012,
    col: [P.sand5, P.sand4, mix(P.sand2, P.sand3)], dot: mix(P.sand4, P.sand5),
    info: 'Die Ringe bestehen aus Eis und sind stellenweise nur zehn Meter dick. Bitte nicht drauftreten.',
    atmo: { h: 260e3, H: 40e3, rho0: 1.2, T: 134, sky: [mix(P.sand3, P.sand4), P.sand5], haze: mix(P.sand4, P.sand5), clouds: P.creme },
  },
  {
    id: 'enceladus', name: 'Enceladus', parent: 'saturn', R: 12.6e3, g: 0.113, a: 1.19e7, ph: 2.1, soi: 130e3, mult: 11, sun: 0.012,
    col: [P.creme, P.see6, mix(P.stahl4, P.see4)], dot: P.creme,
    info: 'Sprüht am Südpol Wasser ins All. Weltgrößter Springbrunnen, kein Eintritt.',
    terr: { L: [9e3, 130], M: [1800, 26], S: [240, 2], X: [24, 0.14], cr: [[2600, 0.25, 0.08]] },
    zones: [[150, 'schnee'], [215, 'tiger'], [360, 'schnee']],
    biomes: {
      schnee: { name: 'Schneeebene', h0: 0, k: 0.8, ice: 3, col: [P.creme, P.see6, P.stahl4] },
      tiger: { name: 'Tigerstreifen', h0: -120, k: 1.5, ice: 3, col: [P.see6, P.see5, P.see4] },
    },
  },
  {
    id: 'titan', name: 'Titan', parent: 'saturn', R: 128.7e3, g: 1.35, a: 6.1095e7, ph: 5, mult: 10, sun: 0.004,
    col: [P.gold3, P.gold2, P.gold1], dot: P.gold3,
    info: 'Dichte Luft, Methanregen, Seen. Mit angeschnallten Flügeln könnte man hier fliegen.',
    atmo: { h: 50e3, H: 8e3, rho0: 5.4, T: 94, sky: [P.gold2, P.gold3], haze: P.rost4, clouds: P.gold4 },
    liquid: { name: 'Methansee', col: [mix(P.sand1, P.sand2), mix(P.fels1, P.sand1), P.kohle] },
    terr: { L: [70e3, 170], M: [7e3, 45], S: [520, 3.5], X: [34, 0.22], cr: [] },
    zones: [[85, 'duenen'], [140, 'xanadu'], [200, 'kraken'], [330, 'duenen'], [360, 'xanadu']],
    biomes: {
      duenen: { name: 'Shangri-La-Dünen', h0: 160, k: 0.7, ice: 1, col: [mix(P.sand3, P.rost3), P.gold1, P.rost1] },
      xanadu: { name: 'Xanadu', h0: 340, k: 1.3, ice: 1.4, col: [mix(P.sand4, P.rost4), P.sand2, P.sand1] },
      kraken: { name: 'Kraken Mare', h0: -420, k: 1, ice: 1, col: [P.sand2, P.sand1, mix(P.fels1, P.rost1)] },
    },
  },
  {
    id: 'uranus', name: 'Uranus', parent: 'sonne', R: 1268e3, g: 8.87, a: 1.436e11, ph: 3.1, mult: 12, gas: true, sun: 0.003,
    col: [P.see6, mix(P.see5, P.see6), P.petrol4], dot: P.see6,
    info: 'Liegt auf der Seite und rollt um die Sonne. Man lässt ihn.',
    atmo: { h: 200e3, H: 28e3, rho0: 1.2, T: 76, sky: [P.petrol5, P.see6], haze: mix(P.see5, P.see6), clouds: P.creme },
  },
  {
    id: 'miranda', name: 'Miranda', parent: 'uranus', R: 11.8e3, g: 0.079, a: 6.495e6, ph: 1.7, soi: 120e3, mult: 13, sun: 0.003,
    col: [mix(P.fels5, P.stahl5), mix(P.stahl3, P.stahl4), P.stahl2], dot: mix(P.stahl4, P.stahl5),
    info: 'Hat die höchste Klippe des Sonnensystems. Ein Sturz dauert zwölf Minuten, der Aufprall ist trotzdem unhöflich.',
    terr: { L: [8e3, 420], M: [1700, 55], S: [230, 2.4], X: [24, 0.16], cr: [[2300, 0.4, 0.1]] },
    zones: [[140, 'corona'], [190, 'verona'], [360, 'corona']],
    biomes: {
      corona: { name: 'Coronae', h0: 0, k: 0.9, ice: 2, col: [P.stahl5, P.fels4, P.schiefer] },
      verona: { name: 'Verona Rupes', h0: -500, k: 1.4, ice: 2, col: [P.creme, P.stahl4, mix(P.stahl2, P.stahl3)] },
    },
  },
  {
    id: 'neptun', name: 'Neptun', parent: 'sonne', R: 1231e3, g: 11.15, a: 2.2475e11, ph: 4.0, mult: 13, gas: true, sun: 0.001,
    col: [P.see5, P.see4, P.see3], dot: P.see4,
    info: 'Windgeschwindigkeiten bis 2.000 km/h. Die Wäsche trocknet schnell, ist dann aber fort.',
    atmo: { h: 200e3, H: 25e3, rho0: 1.4, T: 72, sky: [P.see3, P.see5], haze: P.see4, clouds: P.see6 },
  },
  {
    id: 'triton', name: 'Triton', parent: 'neptun', R: 67.7e3, g: 0.78, a: 1.774e7, ph: 0.8, mult: 14, sun: 0.001,
    col: [P.papier, P.beere3, P.fels3], dot: P.fels5,
    info: 'Stickstoffgeysire bei minus 235 °C. Der letzte Mond vor dem Ende der Landkarte.',
    terr: { L: [40e3, 200], M: [4500, 55], S: [380, 3.6], X: [28, 0.22], cr: [[7e3, 0.15, 0.08]] },
    zones: [[150, 'melone'], [260, 'eiskappe'], [360, 'melone']],
    biomes: {
      melone: { name: 'Melonenland', h0: 0, k: 1.3, ice: 2, col: [P.fels5, P.fels4, mix(P.fels2, P.fels3)] },
      eiskappe: { name: 'Rosa Eiskappe', h0: 80, k: 0.6, ice: 2.6, col: [P.creme, P.rot5, P.fels3] },
    },
  },
  {
    id: 'pluto', name: 'Pluto', parent: 'sonne', R: 59.4e3, g: 0.62, a: 2.9533e11, ph: 5.7, mult: 15, sun: 0.0006,
    col: [P.sand5, mix(P.fels4, P.rost4), mix(P.fels2, P.rost2)], dot: mix(P.fels5, P.rost5),
    info: '2006 vom Planeten zum Zwergplaneten degradiert. Er hat das Herz trotzdem behalten.',
    terr: { L: [36e3, 380], M: [4200, 65], S: [360, 3.6], X: [28, 0.2], cr: [[6e3, 0.3, 0.09], [500, 0.3, 0.09]] },
    zones: [[95, 'cthulhu'], [190, 'sputnik'], [230, 'berge'], [360, 'cthulhu']],
    biomes: {
      sputnik: { name: 'Sputnik Planitia', h0: -300, k: 0.15, ice: 3, col: [P.creme, mix(P.fels5, P.sand5), mix(P.fels3, P.sand3)] },
      cthulhu: { name: 'Dunkle Hochebene', h0: 200, k: 1, ice: 1.4, col: [mix(P.sand3, P.rost3), P.gold1, P.rost1] },
      berge: { name: 'Hillary Montes', h0: 700, k: 3, ice: 2.4, col: [P.papier, P.fels4, mix(P.fels2, P.sand2)] },
    },
  },
];

export const BODIES = {};
export const BODY_LIST = [];

for (const b of RAW) {
  b.mu = b.g * b.R * b.R;
  b.children = [];
  b.landable = !b.star && !b.gas;
  BODIES[b.id] = b;
  BODY_LIST.push(b);
  if (b.parent) {
    const p = BODIES[b.parent];
    b.par = p;
    p.children.push(b);
    b.n = Math.sqrt(p.mu / b.a ** 3); // Bahnwinkelgeschwindigkeit
    b.period = TAU / b.n;
    b.vOrb = Math.sqrt(p.mu / b.a);
    b.soi ??= b.a * (b.mu / p.mu) ** 0.4;
  } else {
    b.par = null; b.n = 0; b.soi = Infinity;
  }
  b.depth = b.par ? b.par.depth + 1 : 0;
  b.maxTerr = maxTerrain(b);
  // Höhe, ab der im Schienenmodus (Kepler) geflogen werden darf
  b.safeAlt = b.atmo ? b.atmo.h : b.maxTerr + Math.min(400, b.R * 0.02);
  // Übliche niedrige Umlaufbahn
  b.lowOrbit = b.atmo ? b.atmo.h * 1.3 : Math.max(b.safeAlt * 1.6, Math.min(12e3, b.R * 0.14));
}

function maxTerrain(b) {
  if (!b.terr) return 0;
  const t = b.terr;
  let m = 0;
  for (const z of Object.values(b.biomes)) {
    m = Math.max(m, z.h0 + z.k * (t.L[1] + t.M[1] * 1.3 + t.S[1] + t.X[1]));
  }
  for (const [L, , dep] of t.cr) m += L * 0.36 * dep * 0.28 * 1.2; // Kraterränder
  return m + 20;
}

/** Position und Geschwindigkeit relativ zum Mutterkörper. */
export function bodyRel(b, t, out = {}) {
  if (!b.par) { out.x = out.y = out.vx = out.vy = 0; return out; }
  const th = b.ph + b.n * t, c = Math.cos(th), s = Math.sin(th);
  out.x = b.a * c; out.y = b.a * s;
  out.vx = -b.vOrb * s; out.vy = b.vOrb * c;
  return out;
}

/** Position relativ zur Sonne. */
export function bodyAbs(b, t, out = { x: 0, y: 0 }) {
  let x = 0, y = 0;
  const tmp = {};
  while (b.par) { bodyRel(b, t, tmp); x += tmp.x; y += tmp.y; b = b.par; }
  out.x = x; out.y = y;
  return out;
}

export function density(b, alt) {
  const a = b.atmo;
  if (!a || alt >= a.h) return 0;
  const f = alt > a.h * 0.7 ? 1 - smooth(a.h * 0.7, a.h, alt) : 1;
  return a.rho0 * Math.exp(-Math.max(alt, b.gas ? -60e3 : -100) / a.H) * f;
}

/** Druck als Vielfaches des irdischen Meeresspiegels, oberhalb von 1 gedämpft. */
export function pressure(b, rho) {
  const p = rho / 1.225;
  return p > 1 ? 1 + 0.15 * (p - 1) : p;
}

// ---------- Gelände ----------
/** Eingeebnete Flächen (Startplatz, Basen): bodyId -> [{ th, half, blend, h }] */
export const SITES = {};
export const LAUNCH_THETA = -Math.PI / 2;

export function addSite(bodyId, th, half = 60, blend = 90, h = null) {
  const list = (SITES[bodyId] ??= []);
  const same = list.find((s) => Math.abs(wrapPi(s.th - th)) * BODIES[bodyId].R < 5);
  if (same) return same;
  const site = { th, half, blend, h: h ?? groundRaw(BODIES[bodyId], th) };
  list.push(site);
  return site;
}

export function clearSites() {
  for (const k of Object.keys(SITES)) delete SITES[k];
  addSite('erde', LAUNCH_THETA, 420, 500, 12);
}

export const degOf = (th) => mod((th + Math.PI / 2) * 360 / TAU, 360);
export const thOf = (deg) => wrapPi(deg * TAU / 360 - Math.PI / 2);

/** Breite der Überblendung zwischen zwei Zonen in Grad: je größer der Höhenunterschied, desto länger die Rampe. */
export function blendWidth(b, i, j) {
  const zs = b.zones, w = (k) => zs[k][0] - (k ? zs[k - 1][0] : 0);
  const A = zs[i][1], B = zs[j][1];
  if (b.id === 'erde' && (A === 'kosmodrom' || B === 'kosmodrom')) return 0.35;
  const dh = Math.abs(b.biomes[A].h0 - b.biomes[B].h0);
  return Math.min(Math.max(1.6, dh * 6.5 / (b.R * Math.PI / 180)), w(i) / 2, w(j) / 2);
}

/** Zone unter einem Winkel, mit Überblendung zum Nachbarn. */
function zoneAt(b, th) {
  const d = degOf(th), zs = b.zones, n = zs.length;
  let i = 0;
  while (i < n - 1 && d >= zs[i][0]) i++;
  const from = i ? zs[i - 1][0] : 0, to = zs[i][0], cur = b.biomes[zs[i][1]];
  if (n > 1) {
    const p = (i - 1 + n) % n, q = (i + 1) % n, bp = blendWidth(b, p, i), bq = blendWidth(b, i, q);
    if (d - from < bp && zs[p][1] !== zs[i][1]) return [cur, b.biomes[zs[p][1]], smooth(0, 1, 0.5 + (d - from) / bp / 2), zs[i][1]];
    if (to - d < bq && zs[q][1] !== zs[i][1]) return [cur, b.biomes[zs[q][1]], smooth(0, 1, 0.5 + (to - d) / bq / 2), zs[i][1]];
  }
  return [cur, cur, 1, zs[i][1]];
}

export function biomeId(b, th) { return b.zones ? zoneAt(b, th)[3] : null; }
export function biomeAt(b, th) { return b.zones ? b.biomes[zoneAt(b, th)[3]] : null; }
export const zoneMix = zoneAt;

const SEEDS = new Map();
const seedOf = (b) => { let s = SEEDS.get(b.id); if (!s) { s = 0; for (const c of b.id) s = (s * 31 + c.charCodeAt(0)) | 0; SEEDS.set(b.id, s); } return s; };

function craterField(seed, s, circ, [L, prob, dep]) {
  const n = Math.max(1, Math.round(circ / L)), l = circ / n;
  const c = Math.floor(s / l);
  let h = 0;
  for (let i = c - 1; i <= c + 1; i++) {
    const k = mod(i, n);
    if (hash2(seed, k * 3 + 1) > prob) continue;
    const r = l * (0.1 + 0.26 * hash2(seed, k * 3 + 2) ** 1.5);
    const x = Math.abs(s - (i + 0.25 + 0.5 * hash2(seed, k * 3 + 3)) * l) / r;
    if (x >= 1.7) continue;
    const d = r * dep;
    h += x < 1 ? d * (0.28 - 1.28 * (1 - x * x) ** 1.4) : d * 0.28 * (1 - (x - 1) / 0.7) ** 2;
  }
  return h;
}

function groundRaw(b, th) {
  if (!b.terr) return 0;
  const [z1, z2, w] = zoneAt(b, th);
  const h0 = z1 === z2 ? z1.h0 : z1.h0 * w + z2.h0 * (1 - w);
  const k = z1 === z2 ? z1.k : z1.k * w + z2.k * (1 - w);
  const circ = TAU * b.R, s = mod(th, TAU) * b.R, t = b.terr, seed = seedOf(b);
  let h = h0;
  const oct = (o, i, kk) => { const n = Math.max(2, Math.round(circ / o[0])); h += o[1] * kk * noise1(seed + i, s / circ * n, n); };
  oct(t.L, 1, 0.4 + 0.6 * k);
  oct(t.M, 2, k);
  oct([t.M[0] * 0.37, t.M[1] * 0.3], 3, k);
  oct(t.S, 4, Math.min(k, 2));
  oct(t.X, 5, 1);
  for (let i = 0; i < t.cr.length; i++) h += craterField(seed + 11 * (i + 1), s, circ, t.cr[i]) * (i ? 1 : Math.min(1.2, 0.4 + 0.6 * k));
  return h;
}

/** Geländehöhe über dem Nullniveau, ohne Berücksichtigung von Wasser. */
export function terrain(b, th) {
  let h = groundRaw(b, th);
  const sites = SITES[b.id];
  if (sites) for (const s of sites) {
    const d = Math.abs(wrapPi(th - s.th)) * b.R;
    if (d < s.half + s.blend) h += (s.h - h) * (1 - smooth(s.half, s.half + s.blend, d));
  }
  return h;
}

/** Höhe, auf der etwas zu liegen kommt: Boden oder Wasseroberfläche. */
export function surface(b, th) {
  const h = terrain(b, th);
  return b.liquid && h < 0 ? 0 : h;
}
export const isWater = (b, th) => !!b.liquid && terrain(b, th) < 0;

/** Steigung als Winkel im Bogenmaß, positiv = steigt in Richtung größerem theta. */
export function slope(b, th, d = 1.5) {
  const e = d / b.R;
  return Math.atan2(surface(b, th + e) - surface(b, th - e), 2 * d);
}

/** Flachste Stelle in der Umgebung, für Landungen. */
export function flatSpot(b, th, range = 260, foot = 7) {
  let best = th, bs = Infinity;
  for (let x = -range; x <= range; x += 6) {
    const t = th + x / b.R;
    let hi = -1e9, lo = 1e9;
    for (let i = -2; i <= 2; i++) { const h = surface(b, t + i * foot / 2 / b.R); hi = Math.max(hi, h); lo = Math.min(lo, h); }
    let c = hi - lo + Math.abs(x) * 0.0011;
    if (isWater(b, t)) c += 0.6;
    if (c < bs) { bs = c; best = t; }
  }
  return best;
}

/** Ebenere Gegend in größerem Umkreis, damit der Anflug nicht an einem Vulkanhang endet. */
export function flatRegion(b, th, range = 9000) {
  range = Math.min(range, b.R * 0.35);
  let best = th, bs = Infinity;
  for (let x = -range; x <= range; x += range / 45) {
    const t = th + x / b.R; let s = 0, lo = 1e9, hi = -1e9;
    for (let i = -3; i <= 3; i++) { const h = surface(b, t + i * 45 / b.R); lo = Math.min(lo, h); hi = Math.max(hi, h); s += Math.abs(slope(b, t + i * 45 / b.R, 6)); }
    let c = s / 7 * 57 + (hi - lo) / 12 + Math.abs(x) / range * 2.2;
    if (isWater(b, t)) c += 6;
    if (c < bs) { bs = c; best = t; }
  }
  return best;
}

clearSites();
