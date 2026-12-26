// Kleine Grammatik: Himmelskörper mit passendem Artikel und Fall.
import { BODIES } from './bodies.js';

const MASK = new Set(['mond', 'mars', 'merkur', 'titan', 'jupiter', 'saturn', 'uranus', 'neptun', 'pluto']), FEM = new Set(['erde', 'venus', 'sonne']);
const form = (id, fem, mask, ohne) => `${FEM.has(id) ? fem : MASK.has(id) ? mask : ohne} ${BODIES[id].name}`.trim();

export const Der = (id) => form(id, 'Die', 'Der', '');
export const den = (id) => form(id, 'die', 'den', '');
export const des = (id) => (id === 'mond' ? 'des Mondes' : form(id, 'der', 'des', 'von'));
export const zum = (id) => form(id, 'zur', 'zum', 'zu');
export const vom = (id) => form(id, 'von der', 'vom', 'von');
export const auf = (id) => form(id, 'auf der', 'auf dem', 'auf');
export const um = (id) => form(id, 'um die', 'um den', 'um');
export const an = (id) => form(id, 'an der', 'am', 'an');
export const beim = (id) => form(id, 'bei der', 'beim', 'bei');
/** Aufenthalt in der Nähe: über der Erde, am Mond, bei Phobos */
export const am = (id) => (id === 'erde' ? 'über der Erde' : form(id, 'an der', 'am', 'bei'));
