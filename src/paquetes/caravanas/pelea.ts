import * as THREE from 'three';
import { melena } from '../habitantes/cabellera';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Golpeable, Vec3 } from '../../motor/tipos';
import { en } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { pieza } from '../../render/piezas';
import { falda, frente, oscurecer, pantalon, prenda, type Ropa } from '../habitantes/persona';
import { Andador } from '../propiedades/escena';
import { caminoA, celdaDe } from '../pueblo/caminos';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo, aspecto } from '../pueblo/gente';
import type { Carreta } from './carreta';
import { mallaSaco, PISO } from './dibujo';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Chaleco y pañuelo del color de cada lado. */
const uniforme = (color: Color, tela: Color) => (p: { pelo: string }): Ropa => ({
  tela: 'lino', manga: '#e2d6bd', puno: color,
  cabeza: [melena(p.pelo, frente(0.17, 0.09, 0.035), 0.01), pieza(new THREE.TorusGeometry(0.108, 0.02, 8, 26), tela, [0, 0.165, -0.005], [1, 1.14, 1.5], [Math.PI / 2 - 0.12, 0, 0])],
  ropa: [prenda((x, y, z) => (Math.abs(Math.atan2(x, z)) < 0.22 ? '#e2d6bd' : Math.sin(y * 70) > 0.93 ? oscurecer(color, 0.75) : color), 0.017), pieza(new THREE.TorusGeometry(0.155, 0.018, 8, 30), tela, [0, 0.97, 0], [1.05, 0.8, 1.6], [Math.PI / 2, 0, 0])],
  piernas: [estampa(en(falda(0.162, 0.19, 0.16, 8), [0, 0.96, 0]), oscurecer(color, 0.8), 0.06), ...pantalon('#4a4038', '#2a2422', 0.34)],
});
function persona(n: number, nombre: string, pos: Vec3, color: Color, tela: Color): { v: Quien; figura: FiguraPoblador } {
  const datos = { ...alguienNuevo([], 62000 + n, pos, () => 0), semilla: n * 131 + 29, nombre }, v: Quien = { datos, cuerpo: { pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0, libre: true };
  return { v, figura: new FiguraPoblador(v, { ...aspecto(datos), ropa: color, pinta: uniforme(color, tela) }) };
}
const polvo = (j: Juego, p: Readonly<Vec3>, n = 6) => j.render.particulas.estallar([p[0] - 0.5, p[1] + 0.8, p[2] - 0.5], { arriba: '#e9dcc0', lado: '#8a6440' }, n);

/** Segundos que tarda en acercarse, en enganchar un saco y en irse. */
const LLEGA = 5, ENGANCHA = 6, SE_VA = 5, LEJOS = 20;
/** Alguien con sombrilla que quiere llevarse un saco del carro en marcha. */
export class Sombrillero {
  private estado: 'viene' | 'engancha' | 'huye' | 'cae' = 'viene';
  private t = 0;
  private vida: number;
  saco = false;
  pos: Vec3;
  private v: Quien;
  private figura: FiguraPoblador;
  private bolsa = mallaSaco();
  private blanco: Golpeable;
  /** Cuando se fue o se cayó. */
  fin = false;
  constructor(private j: Juego, private c: Carreta, private lado: 1 | -1, n: number, nivel: number, private avisos: { toma(): boolean; vuelve(): void; roba(): void }) {
    this.vida = 3 + Math.min(4, nivel * 0.5);
    this.pos = this.donde(1);
    const p = persona(n, 'Sombrillero', this.pos, '#5a4668', '#c9a5dd');
    this.v = p.v; this.v.animo = 'llega'; this.figura = p.figura;
    this.bolsa.position.set(0, 0.55, -0.34); this.bolsa.visible = false;
    this.figura.objeto.add(this.bolsa);
    j.render.objetos.add(this.figura.objeto);
    const yo = this;
    this.blanco = { radio: 0.75, hostil: true, get nombre() { return yo.saco ? 'Se lleva un saco' : 'Sombrillero'; }, centro: () => [this.pos[0], this.pos[1] + 1, this.pos[2]], alGolpear: (_, __, g) => this.recibir(g.dano) };
    j.golpeables.add(this.blanco);
  }
  /** `k` va de 1, lejos, a 0, al lado del carro. */
  private donde(k: number): Vec3 {
    const { pos, rumbo } = this.c, s = Math.sin(rumbo), c = Math.cos(rumbo), x = this.lado * (1.75 + k * LEJOS), z = -0.2 - k * 5;
    return [pos[0] + c * x + s * z, pos[1] + PISO - 0.1 + k * k * 8, pos[2] - s * x + c * z];
  }
  recibir(dano: number): void {
    if (this.estado === 'cae') return;
    this.vida -= Math.max(1, dano);
    polvo(this.j, this.pos);
    if (this.vida > 0) { if (this.estado === 'engancha') this.t = Math.max(0, this.t - 1.5); return; }
    if (this.saco) { this.saco = false; this.avisos.vuelve(); }
    this.bolsa.visible = false; this.estado = 'cae'; this.t = 0;
    this.j.golpeables.delete(this.blanco);
    this.figura.reaccionar('niega');
    sonar({ tono: 520, hasta: 160, dura: 0.5, onda: 'triangle', volumen: 0.08 });
  }
  actualizar(dt: number): void {
    this.t += dt;
    if (this.estado === 'viene') { this.pos = this.donde(1 - Math.min(1, this.t / LLEGA)); if (this.t >= LLEGA) { this.estado = 'engancha'; this.t = 0; } }
    else if (this.estado === 'engancha') {
      this.pos = this.donde(0); this.pos[1] += Math.sin(this.t * 3) * 0.12;
      if (this.t >= ENGANCHA) { this.saco = this.bolsa.visible = this.avisos.toma(); this.estado = 'huye'; this.t = 0; }
    } else if (this.estado === 'huye') { this.pos = this.donde(Math.min(1, this.t / SE_VA)); if (this.t >= SE_VA) { if (this.saco) this.avisos.roba(); this.fin = true; } }
    // La sombrilla lo baja despacio, y se pierde de vista.
    else { this.pos = [this.pos[0], this.pos[1] - dt * 3.5, this.pos[2]]; if (this.t > 2.6) { polvo(this.j, this.pos, 16); this.fin = true; } }
    const c = this.c.pos;
    this.v.cuerpo.pos = this.pos; this.v.cuerpo.rumbo = Math.atan2(c[0] - this.pos[0], c[2] - this.pos[2]);
    this.figura.actualizar(this.v, this.j.jugador.ojos, false, dt);
  }
  liberar(): void { this.j.golpeables.delete(this.blanco); this.j.render.objetos.remove(this.figura.objeto); this.bolsa.removeFromParent(); this.figura.liberar(); }
}

const CORRE = 3.6, PEGA = 1.7, CADA = 1.6;
/** Con esta vida o menos sólo empujan: un asalto no deja a nadie en el piso. */
export const MINIMO = 2;
/** Quien cuida la caravana, o alguien de la Bandada que te da una mano. */
export class Peleador {
  readonly a: Andador;
  vida: number;
  private v: Quien;
  private figura: FiguraPoblador;
  private blanco: Golpeable | null = null;
  private espera = 0.8;
  private piensa = 0;
  private quieto = 0;
  constructor(private j: Juego, readonly lado: 'custodia' | 'bandada', private n: number, celda: Vec3) {
    const pos: Vec3 = [celda[0] + 0.5, celda[1], celda[2] + 0.5];
    this.a = new Andador(pos);
    this.vida = lado === 'custodia' ? 7 : 9;
    const p = lado === 'custodia' ? persona(n, 'Custodia', pos, '#3f6f8c', '#e0b354') : persona(n + 40, 'De la Bandada', pos, '#2f2c3a', '#a98fd0');
    this.v = p.v; this.figura = p.figura;
    j.render.objetos.add(this.figura.objeto);
    if (lado === 'custodia') {
      this.blanco = { radio: 0.65, hostil: true, nombre: 'Custodia', centro: () => [this.a.pos[0], this.a.pos[1] + 1, this.a.pos[2]], alGolpear: (_, __, g) => this.recibir(g.dano, g.congela), atrapar: (s) => { this.quieto = Math.max(this.quieto, s); }, dormir: (s) => { this.quieto = Math.max(this.quieto, s); } };
      j.golpeables.add(this.blanco);
    }
  }
  get pelea(): boolean { return this.vida > 0; }
  recibir(dano: number, congela = 0): void {
    if (!this.pelea) return;
    this.vida -= Math.max(1, dano); this.quieto = Math.max(this.quieto, 0.5, congela);
    polvo(this.j, this.a.pos);
    if (this.vida > 0) return;
    // Se sienta y levanta las manos: por lo que le pagan, ya hizo bastante.
    if (this.blanco) this.j.golpeables.delete(this.blanco);
    this.a.ruta = [];
    this.figura.reaccionar('niega');
  }
  actualizar(dt: number, contra: readonly Peleador[]): void {
    const { a, v, j } = this, u = j.jugador, m = j.mundo;
    this.espera -= dt; this.piensa -= dt; this.quieto -= dt;
    if (!this.pelea) { v.animo = 'sentado'; v.asiento = undefined; v.rapidez = 0; this.figura.actualizar(v, u.ojos, false, dt); return; }
    const rival = [...contra].filter((q) => q.pelea).sort((p, q) => plano(p.a.pos, a.pos) - plano(q.a.pos, a.pos))[0], alJugador = this.lado === 'custodia' && (!rival || this.n % 2 === 0 || plano(u.pos, a.pos) < plano(rival.a.pos, a.pos)), meta = alJugador ? u.pos : rival?.a.pos;
    if (meta && this.quieto <= 0) {
      if (plano(meta, a.pos) < PEGA && Math.abs(meta[1] - a.pos[1]) < 1.8) {
        a.ruta = []; a.rumbo = Math.atan2(meta[0] - a.pos[0], meta[2] - a.pos[2]);
        if (this.espera <= 0) { this.espera = CADA; this.figura.reaccionar('asiente'); if (alJugador) this.golpear(); else rival!.recibir(1); }
      } else {
        if (this.piensa <= 0) { this.piensa = 0.6 + (this.n % 3) * 0.1; const de = celdaDe(m, a.pos), va = celdaDe(m, meta), r = de && va && caminoA(m, de, va, 700, (x, y, z) => m.cerca(x, y - 1, z)); if (r) a.ruta = r.slice(1); }
        a.avanzar(dt, CORRE);
      }
    }
    v.animo = a.ruta.length && this.quieto <= 0 ? 'camina' : 'quieto'; v.rapidez = v.animo === 'camina' ? a.rapidez : 0;
    v.cuerpo.pos = a.pos; v.cuerpo.rumbo = a.rumbo;
    this.figura.actualizar(v, u.ojos, false, dt);
  }
  private golpear(): void {
    const { j, a } = this, u = j.jugador, d = plano(u.pos, a.pos) || 1, empuje: Vec3 = [((u.pos[0] - a.pos[0]) / d) * 5, 2.4, ((u.pos[2] - a.pos[2]) / d) * 5];
    sonar({ tono: 300, hasta: 160, dura: 0.12, onda: 'square', volumen: 0.03 });
    if (j.salud.vida > MINIMO) j.herir(1, 'La custodia hizo su trabajo.', { empuje });
    else if (!j.cubierto) u.empujar(empuje);
  }
  liberar(): void { if (this.blanco) this.j.golpeables.delete(this.blanco); this.j.render.objetos.remove(this.figura.objeto); this.figura.liberar(); }
}
