import { h } from './dom.js'; export class Control { constructor(app) { this.el = h('main.raum', app.bar('Control')); } }
