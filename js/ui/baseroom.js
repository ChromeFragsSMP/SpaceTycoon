import { h } from './dom.js'; export class BaseRoom { constructor(app) { this.el = h('main.raum', app.bar('BaseRoom')); } }
