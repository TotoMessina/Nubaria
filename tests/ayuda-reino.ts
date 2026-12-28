import type { Juego } from '../src/motor/juego';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { lugaresPara } from '../src/paquetes/plaza/reglas';
import { dondeLiza, rincon } from '../src/paquetes/reino/torneo';

export const r = crearRegistro(paquetes);
const nada = { hidden: false, innerHTML: '', append() {}, classList: { toggle() {} }, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), querySelector: () => ({ textContent: '', innerHTML: '', style: {} }) };
(globalThis as { document?: unknown }).document = { createElement: () => nada, getElementById: () => null };


/** Un juego con lo justo para los torneos. */
export const armar = (m: Mundo) => {
  const golpeables = new Set<Golpeable>(), dicho: string[] = [];
  const jugador = { pos: [48.5, 11, 70.5] as Vec3, vel: [0, 0, 0] as Vec3, yaw: 0, pitch: 0, montura: null as unknown, girar(a: number, b: number) { this.yaw += a; this.pitch += b; }, empujar() {}, get ojos(): Vec3 { return [this.pos[0], this.pos[1] + 1.55, this.pos[2]]; }, get mirada(): Vec3 { const c = Math.cos(this.pitch); return [Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; } };
  const j = { registro: r, mundo: m, datos: {}, esNoche: false, cubierto: false, golpeables, interactuables: new Set<Interactuable>(), jugador, entrada: { coloca: false }, avisar: (t: string) => dicho.push(t), render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } } };
  return { j, juego: j as unknown as Juego };
};

/** Que en esa ciudad entren el heraldo, el rival de espada y la pasarela. Devuelve lo que falla. */
export const fallas = (m: Mundo, c: Ciudad): string[] => {
  const p = lugaresPara(m, c.centro, c.puertas, 9).at(-1), mal: string[] = [];
  if (!p) return ['heraldo'];
  if (!rincon(m, [p[0] + 0.5, p[1], p[2] + 0.5], () => 0.5)) mal.push('espada');
  const { pos: [x, y, z], rumbo } = dondeLiza(m, c.centro, 48, 8);
  if (y >= c.centro[1] + 45) mal.push('muy alta');
  for (let a = -24; a <= 24; a++) for (let b = -4; b <= 4; b++) for (let h = -1; h < 4; h++) { const [k, q] = rumbo ? [x + a, z + b] : [x + b, z + a]; if (m.dentro(k, y + h, q) && m.get(k, y + h, q)) return [...mal, 'pasarela']; }
  return mal;
};
