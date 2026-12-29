// Eigener Symbolsatz, 24er-Raster. Linien in Textfarbe; .v = gefüllt.
// Art Rules (style-guide.md): Farben, Radien, Striche und Dauern kommen aus tokens.js. Verläufe nur für Licht, Himmel, Füllstand, nie als Schmuck.
// Leuchten darf nur, was eingeschaltet ist. Teilchen brauchen eine Ursache, Details eine Funktion. Die Silhouette entscheidet. Symbole: 24er-Raster, 2 px, runde Enden.
const I = {
  // Forschung und Aufträge
  stufen: '<path d="M8 21v-5h8v5M8 13V9l4-6 4 6v4z"/><path d="M6 14.5h12" stroke-dasharray="2 2"/>',
  kamera: '<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="3.6"/><path d="M8 7l1.4-2.5h5.2L16 7"/>',
  satellit: '<rect x="9.3" y="8.5" width="5.4" height="7" rx="1"/><path d="M9.3 12H7.5M14.7 12h1.8M1.5 9.5h6v5h-6zM16.5 9.5h6v5h-6zM4.5 9.5v5M19.5 9.5v5M12 8.5V6M9.5 4.5a3.5 3.5 0 0 0 5 0"/>',
  triebwerk: '<path d="M9 3h6v5l3.5 9h-13L9 8z"/><path d="M8 8h8M9.5 20.5h5M11 17v3.5M13 17v3.5"/>',
  tank: '<rect x="6.5" y="4" width="11" height="16" rx="2"/><path d="M6.5 9h11M6.5 15h11"/>',
  bein: '<path d="M12 3v7M12 10L5 20M12 10l7 10M3 20h4.5M16.500 20H21M8.300 15.300h7.400"/>',
  flamme: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500C10 8.500 11.500 6 12 3z"/><path d="M12 13c.500 2 2 2.500 2 4a2 2 0 0 1-4 0c0-1.500 1.500-2 2-4z"/>',
  stein: '<path d="M4 16l3-8 6-3 6 4 1.500 7-4 4H8z"/><path d="M7 8l5 4 7-3M12 12l-1 8"/>',
  booster: '<path d="M6 20V9l3-5 3 5v11zM15 20v-8l2.500-4 2.500 4v8z"/><path d="M6 14h6M15 15h5"/>',
  komet: '<circle cx="8" cy="16" r="4"/><path d="M11 13l9-9M9.500 11.500L15 5M12.500 15L19 9.500"/>',
  crew: '<circle cx="12" cy="9" r="5.500"/><path d="M8.500 8.500a3.600 3 0 0 1 7 0v1.500a3.600 3 0 0 1-7 0zM5 21c0-4 3-6 7-6s7 2 7 6"/>',
  basis: '<path d="M3 19h18M5 19v-3a7 7 0 0 1 14 0v3M12 9V4M12 4l4 1.500L12 7M10 19v-4h4v4"/>',
  rover: '<circle cx="7" cy="17.500" r="2.500"/><circle cx="17" cy="17.500" r="2.500"/><path d="M4 15l1-4h13l2 4M9 11V7h4l1.500 4M17 11V5M15.500 5h3"/>',
  tropfen: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M9 14.500a3 3 0 0 0 2.500 3"/>',
  station: '<circle cx="12" cy="12" r="3"/><path d="M9 12H4M15 12h5M2 9h4v6H2zM18 9h4v6h-4zM12 9V4M12 15v5M9.500 4h5M9.500 20h5"/>',
  atom: '<ellipse cx="12" cy="12" rx="9.500" ry="4"/><ellipse cx="12" cy="12" rx="9.500" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.500" ry="4" transform="rotate(120 12 12)"/><circle class="v" cx="12" cy="12" r="1.500"/>',
  reaktor: '<path d="M7 20c1.500-4 1.500-8 0-13h10c-1.500 5-1.500 9 0 13z"/><path d="M8.300 13h7.400M9 4c1-1.500 2 .500 3-1s2 .500 3-1"/>',
  hammer: '<path d="M4 20l8.500-8.500M10 6l5-3 5.500 5.500-3 5zM12.500 8.500l3 3"/>',
  blatt: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-13 13"/><path d="M5 19c3-4 6-7 10-9"/>',
  zapfsaeule: '<path d="M5 20V5a1.500 1.500 0 0 1 1.500-1.500h6A1.500 1.500 0 0 1 14 5v15M3.500 20h12M7.500 7h4v3.500h-4zM14 12h2v5a1.700 1.700 0 0 0 3.400 0V9L17 6.500"/>',
  ion: '<path d="M4 8h5v8H4zM9 10h2v4H9z"/><path d="M13 9.500h8M13 12h6M13 14.500h8"/>',
  gas: '<circle cx="8" cy="9" r="3.500"/><circle cx="16" cy="11" r="2.500"/><circle cx="11" cy="17" r="2.800"/>',
  koffer: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
  hoehe: '<path d="M12 21V4M7 9l5-5 5 5M4 21h16"/>',
  tempo: '<path d="M4 17a8.500 8.500 0 1 1 16 0"/><path d="M12 15l4-5"/><circle class="v" cx="12" cy="15" r="1.600"/>',
  thermo: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7"/><circle class="v" cx="12" cy="17.500" r="1.500"/>',
  flagge: '<path d="M6 21V4M6 4.500c4-2 7 2 12 0v8c-5 2-8-2-12 0"/>',
  kiste: '<rect x="4" y="7" width="16" height="13" rx="1"/><path d="M4 11h16M10 11v4h4v-4M7 7V4h10v3"/>',
  // Bedienung
  zurueck: '<path d="M14 5l-7 7 7 7"/>', vor: '<path d="M10 5l7 7-7 7"/>', zu: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', haken: '<path d="M5 13l4.500 4.500L19 7"/>', schloss: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  runter: '<path d="M5 9l7 7 7-7"/>', hoch: '<path d="M5 15l7-7 7 7"/>', menue: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  geld: '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500a4.500 4.500 0 1 0 0 7M6.500 11h6M6.500 13.500h5"/>',
  fp: '<path d="M10 3v6L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8.500 3h7M7.500 15h9"/>',
  kalender: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10.500h16M8 3.500V8M16 3.500V8"/>', uhr: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  regler: '<path d="M5 4v7M5 15v5M12 4v3M12 11v9M19 4v9M19 17v3"/><circle cx="5" cy="13" r="2"/><circle cx="12" cy="9" r="2"/><circle cx="19" cy="15" r="2"/>',
  ton: '<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', stumm: '<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4zM16 9.500l5 5M21 9.500l-5 5"/>',
  karte: '<circle cx="12" cy="12" r="2.500"/><ellipse cx="12" cy="12" rx="9.500" ry="5.500" transform="rotate(-25 12 12)"/><circle class="v" cx="19.800" cy="7.600" r="1.700"/>',
  schirm: '<path d="M3 11a9 7.500 0 0 1 18 0c-2-1.500-4-1.500-6 0-2-1.500-4-1.500-6 0-2-1.500-4-1.500-6 0zM3 11l9 9.500M21 11l-9 9.500M9 11l3 9.500 3-9.500"/>',
  helm: '<path d="M4 13a8 8 0 1 1 16 0v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M7.500 12.500a4.500 3.500 0 0 1 9 0V14a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/>',
  strom: '<path d="M13 3L6 13.500h5L10.500 21 18 10h-5.500z"/>', apfel: '<path d="M12 8c-3-2-7-.500-7 4.500C5 17 8 21 10 21c1 0 1.300-.500 2-.500s1 .500 2 .500c2 0 5-4 5-8.500C19 7.500 15 6 12 8zM12 8c0-2 1-4 3-4.500"/>',
  bett: '<path d="M3 19v-9M3 16h18v3M21 16v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="12.500" r="1.800"/>', leute: '<circle cx="9" cy="8.500" r="3.500"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M15.500 5.500a3.500 3.500 0 0 1 0 6.500M17 14.500c2.500.500 4 2.500 4 5.500"/>',
  play: '<path class="v" d="M7 4.500l12 7.500-12 7.500z"/>', pause: '<path class="v" d="M6 5h4v14H6zM14 5h4v14h-4z"/>', schnell: '<path class="v" d="M3 5.500l8.500 6.500L3 18.500zM12 5.500l8.500 6.500-8.500 6.500z"/>',
  undo: '<path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>', redo: '<path d="M16 5l4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h5"/>',
  spiegel: '<path d="M12 3v18" stroke-dasharray="2.500 2.500"/><path d="M9 7v10l-6 0zM15 7v10l6 0z"/>', speichern: '<path d="M5 4h11l4 4v12H5zM8 4v5h7V4M8 20v-6h9v6"/>', laden: '<path d="M3 19V6h6l2 2h9v3M3 19l3-8h16l-3 8z"/>', muell: '<path d="M4.500 7h15M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5"/>', kopie: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500v.200"/>', warn: '<path d="M12 4L2.500 20h19zM12 10v5M12 17.300v.200"/>', ziel: '<circle cx="12" cy="12" r="7.500"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  orden: '<path d="M8 3l4 6 4-6"/><circle cx="12" cy="15" r="5.500"/><path d="M12 12l1 2 2.200.300-1.600 1.500.400 2.200-2-1.100-2 1.100.400-2.200-1.600-1.500 2.200-.300z"/>', museum: '<path d="M3 9l9-5 9 5zM5 9v9M9.700 9v9M14.300 9v9M19 9v9M3 20.500h18"/>', post: '<path d="M6 3h9l4 4v14H6zM9 10h7M9 13.500h7M9 17h4"/>',
  rakete: '<path d="M12 2.500c3.500 3 4 7.500 3.500 13h-7C8 10 8.500 5.500 12 2.500zM8.300 12L5 16v3l3.800-2M15.700 12L19 16v3l-3.800-2M10.500 18.500L12 22l1.500-3.500"/><circle cx="12" cy="9" r="1.700"/>',
  hand: '<path d="M8 12V6a1.500 1.500 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2.500 7-6 7-3 0-4.500-1.500-7-6.500-.800-1.600 1-2.700 2-1.500z"/>', links: '<path d="M9 4L4 9l5 5M4 9h9a6 6 0 0 1 6 6v4"/>', rechts: '<path d="M15 4l5 5-5 5M20 9h-9a6 6 0 0 0-6 6v4"/>',
  jet: '<path d="M8 4h8v9H8zM10 13l-1.500 4M14 13l1.500 4M9 20l1-2M15 20l-1-2M12 14v5"/>', sprung: '<path d="M4 20c3-11 13-11 16 0M16 15l4 5 1.500-6"/>', bergen: '<path d="M12 3v11M7.500 9.500L12 14l4.500-4.500M4 15v5h16v-5"/>', abzug: '<path d="M9 4H4v16h5M13 8l5 4-5 4M18 12H8"/>', auge: '<path d="M2.500 12C5 7.500 8.500 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-6 6.500-9.500 6.500S5 16.500 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', knoten: '<circle cx="12" cy="12" r="3"/><path d="M12 9V3M12 21v-6M9 12H3M21 12h-6M10 5l2-2 2 2"/>', lupe: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5.500 5.500"/>', rund: '<circle cx="12" cy="12" r="8.500" stroke-dasharray="4 2.500"/><circle class="v" cx="12" cy="12" r="2.500"/>', haus: '<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-6h4v6"/>', landen: '<path d="M12 3v9M8 8.500l4 4 4-4M4 20h16M7 16.500h10"/>', umlauf: '<circle cx="12" cy="12" r="4"/><path d="M20.500 12A8.500 8.500 0 1 1 17 5.100M17 1.800v3.600h-3.600"/>', funk: '<path d="M12 12v9M8.500 21h7M8 8a5.500 5.500 0 0 0 0 8M16 8a5.500 5.500 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/><circle class="v" cx="12" cy="12" r="1.500"/>', erz: '<path d="M12 3l7 5-2.500 11h-9L5 8zM5 8h14M12 3L9 8l3 11M12 3l3 5-3 11"/>', vollbild: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', stern: '<path class="v" d="M12 3l2.700 6 6.300.700-4.700 4.300 1.300 6.500L12 17.200 6.400 20.500l1.300-6.500L3 9.700 9.300 9z"/>', tauschen: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>', stift: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
};
const cache = new Map();
/** Liefert ein SVG-Element. */
export function icon(name, size = 20, cls = '') {
  let t = cache.get(name); if (!t) { t = document.createElement('template'); t.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${I[name] ?? I.info}</svg>`; cache.set(name, t); }
  const e = t.content.firstChild.cloneNode(true); e.style.width = e.style.height = size + 'px'; if (cls) e.classList.add(...cls.split(' ')); return e;
}
