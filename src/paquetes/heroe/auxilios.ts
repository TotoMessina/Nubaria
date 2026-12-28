import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { Senal } from '../bandos/dibujo';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { Guardia } from '../guardias/guardia';
import type { Rol } from '../poderes/reglas';
import { escapar } from '../propiedades/escena';
import { criaderos } from '../supervivencia/criadero';
import type { Monstruo } from '../supervivencia/monstruo';
import { Faro, Fuego } from './dibujo';
import { PIDEN, poner } from './frases';
import { calleA, type Sitios } from './lugares';
import { SUBE, type Clase } from './reglas';

/** Un pedido de ayuda en curso. */
export interface Auxilio {
  readonly clase: Clase;
  /** Quien pide. */
  readonly nombre: string;
  /** Adónde hay que ir ahora. */
  readonly pos: Vec3;
  readonly que: string;
  readonly tiempo: number;
  /** Devuelve true cuando está resuelto. */
  actualizar(dt: number): boolean;
  /** Quien pidió, agradece: se queda un rato más. */
  festejar(): void;
  /** Mientras se queda, después de festejar. */
  despedir(dt: number): void;
  liberar(): void;
}
/** Metros por segundo del ladrón: más que caminando, menos que con cualquier poder. Se cansa. */
const LADRON = [5.6, 6, 6.4] as const, CANSA = 40, CANSADO = 3.4, ATRAPA = 1.5;
/** Metros a los que salen los monstruos. */
const SALEN = 24;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];
const baranda = (j: Juego) => (x: number, y: number, z: number): boolean => j.mundo.cerca(x, y - 1, z);

/** Alguien de la ciudad que pide ayuda, con su luz. */
class Vecino {
  private salvo = false;
  readonly nombre: string;
  readonly cuerpo: Guardia;
  private readonly faro: Faro;
  private readonly charla: Interactuable;
  private espera = 2;
  constructor(private j: Juego, c: Ciudad, pos: Vec3, clase: Clase, azar: () => number, private alUsar?: () => void) {
    const cultura = CULTURAS[c.cultura]!, roles = cultura.roles.filter((r) => !r.nino && !r.vela && !r.nombre), rol = roles[Math.floor(azar() * roles.length)] ?? cultura.roles[0]!, l = cultura.nombres[rol.ella ? 'ella' : 'el'];
    this.nombre = l[Math.floor(azar() * l.length)]!;
    this.cuerpo = new Guardia(j, c, Math.floor(azar() * 9e5), medio(pos), rol);
    this.cuerpo.soltarFarol();
    this.faro = new Faro('#ff9d6b');
    j.render.objetos.add(this.faro.objeto);
    this.charla = { radio: 0.9, nombre: this.nombre, rotulo: alUsar ? `Ayudar a ${this.nombre}` : `Hablar con ${this.nombre}`, centro: () => [this.cuerpo.pos[0], this.cuerpo.pos[1] + 1, this.cuerpo.pos[2]], alUsar: () => { if (this.alUsar) this.alUsar(); else j.avisar(`${this.nombre}: «${poner(this.salvo ? PIDEN[clase].gracias : PIDEN[clase].grita, '')}»`, 3500); } };
    j.interactuables.add(this.charla);
  }
  actualizar(dt: number, senala: Readonly<Vec3>): void {
    const { cuerpo: q, j } = this;
    if ((this.espera -= dt) <= 0) { this.espera = 3.5; q.mirar(j.jugador.pos); q.reaccionar(this.salvo ? 'asiente' : 'niega'); }
    q.actualizar(dt, 0, true);
    this.faro.actualizar(senala, plano(senala, j.jugador.pos), dt);
  }
  /** Ya está a salvo. */
  calmar(): void { this.salvo = true; this.charla.rotulo = `Hablar con ${this.nombre}`; this.faro.objeto.visible = false; this.alUsar = undefined; this.cuerpo.mirar(this.j.jugador.pos); this.cuerpo.reaccionar('baila'); }
  liberar(): void { this.cuerpo.liberar(); this.faro.liberar(); this.j.interactuables.delete(this.charla); }
}

class Sueltos implements Auxilio {
  readonly clase = 'monstruos';
  readonly tiempo: number;
  private readonly quien: Vecino;
  private vivos: Monstruo[] = [];
  private faltan: number;
  constructor(private j: Juego, c: Ciudad, private sitio: Vec3, private dif: number, private azar: () => number) {
    this.faltan = 1 + dif;
    this.tiempo = 90 + this.faltan * 20;
    this.quien = new Vecino(j, c, sitio, 'monstruos', azar);
  }
  get nombre(): string { return this.quien.nombre; }
  get pos(): Vec3 { return this.vivos[0]?.cuerpo.pos ?? medio(this.sitio); }
  get que(): string { return this.faltan === 1 ? 'Queda uno' : `Quedan ${this.faltan}`; }
  actualizar(dt: number): boolean {
    const { j } = this;
    this.vivos = this.vivos.filter((v) => { if (!v.vida || v.cuerpo.pos[1] < 0) { this.faltan--; return false; } return !v.seVa; });
    // Si se perdieron de vista, aparecen de nuevo al volver.
    if (this.vivos.length < this.faltan && plano(j.jugador.pos, medio(this.sitio)) < SALEN) {
      const nacer = criaderos.get(j)?.nacer, l = alrededor(j, this.sitio, this.azar);
      if (!nacer) return true;
      while (this.vivos.length < this.faltan) { const duro = this.dif > 1 && !this.vivos.length; this.vivos.push(nacer(duro ? 'forjado' : 'errante', medio(l.pop() ?? this.sitio), { id: duro ? 'forjado' : 'errante', rasgos: { audaz: true, ve: 20 } })); }
    }
    this.quien.actualizar(dt, this.pos);
    return this.faltan <= 0;
  }
  despedir(dt: number): void { this.quien.actualizar(dt, this.quien.cuerpo.pos); }
  festejar(): void { this.quien.calmar(); }
  liberar(): void { for (const v of this.vivos) v.seVa = true; this.quien.liberar(); }
}
/** Unas celdas cerca, al mismo nivel. */
function alrededor(j: Juego, [x, y, z]: Vec3, azar: () => number): Vec3[] {
  const l: Vec3[] = [], m = j.mundo;
  for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a, b) >= 2 && m.solido(x + a, y - 1, z + b) && !m.solido(x + a, y, z + b) && !m.solido(x + a, y + 1, z + b)) l.push([x + a, y, z + b]);
  return l.map((p) => ({ p, k: azar() })).sort((a, b) => a.k - b.k).map((q) => q.p).slice(0, 6);
}

class Robo implements Auxilio {
  readonly clase = 'ladron';
  readonly tiempo = 80;
  private readonly quien: Vecino;
  private readonly el: Guardia;
  private readonly senal: Senal;
  private readonly charla: Interactuable;
  private readonly blanco: Golpeable;
  private t = 0;
  private piensa = 0;
  private preso = false;
  constructor(private j: Juego, c: Ciudad, sitio: Vec3, huye: Vec3, private dif: number, private azar: () => number) {
    this.quien = new Vecino(j, c, sitio, 'ladron', azar);
    const roles = CULTURAS[c.cultura]!.roles, rol = roles.find((r) => !r.nino && !r.vela && !r.ella) ?? roles[0]!;
    this.el = new Guardia(j, c, Math.floor(azar() * 9e5), medio(huye), rol);
    this.el.soltarFarol();
    this.senal = new Senal('flecha', '#e2604c');
    j.render.objetos.add(this.senal.objeto);
    const centro = (): Vec3 => [this.el.pos[0], this.el.pos[1] + 1, this.el.pos[2]], agarrar = () => { this.preso = true; };
    this.charla = { radio: 0.9, nombre: 'Ladrón', rotulo: 'Atraparlo', centro, alUsar: agarrar };
    // Los poderes lo alcanzan, pero no lo lastiman: se rinde.
    this.blanco = { radio: 0.7, nombre: 'Ladrón', hostil: true, centro, alGolpear: agarrar };
    j.interactuables.add(this.charla); j.golpeables.add(this.blanco);
  }
  get nombre(): string { return this.quien.nombre; }
  get pos(): Vec3 { return this.el.pos; }
  get que(): string { return this.t > CANSA ? 'Se está cansando' : 'Atrapalo'; }
  actualizar(dt: number): boolean {
    const { j, el } = this, u = j.jugador.pos;
    this.t += dt; this.piensa -= dt;
    if (plano(el.pos, u) < ATRAPA && Math.abs(el.pos[1] - u[1]) < 1.8) this.preso = true;
    if (this.preso) { el.a.ruta = []; el.reaccionar('niega'); return true; }
    if (this.piensa <= 0 && (!el.a.ruta.length || (plano(el.pos, u) < 5 && this.piensa < -1.5))) { this.piensa = 0.6; el.a.ruta = escapar(j.mundo, el.pos, u, 1500, (p) => plano(p, u) > 10 && plano(p, this.quien.cuerpo.pos) < 44, this.azar, baranda(j)); }
    el.actualizar(dt, this.t > CANSA ? CANSADO : LADRON[this.dif - 1]!, false);
    this.senal.actualizar(el.pos, dt);
    this.quien.actualizar(dt, el.pos);
    return false;
  }
  despedir(dt: number): void { this.quien.actualizar(dt, this.quien.cuerpo.pos); this.el.actualizar(dt, 0, false); }
  festejar(): void { this.quien.calmar(); this.senal.objeto.visible = false; this.j.golpeables.delete(this.blanco); this.j.interactuables.delete(this.charla); }
  liberar(): void { this.quien.liberar(); this.el.liberar(); this.senal.liberar(); this.j.golpeables.delete(this.blanco); this.j.interactuables.delete(this.charla); }
}

class Atrapado implements Auxilio {
  readonly clase = 'techo';
  readonly tiempo: number;
  private readonly quien: Vecino;
  private lleva = false;
  private pisa = 0;
  constructor(private j: Juego, c: Ciudad, private techo: { pos: Vec3; alto: number }, private abajo: Vec3, azar: () => number) {
    this.tiempo = 110 + techo.alto * 2;
    this.quien = new Vecino(j, c, techo.pos, 'techo', azar, () => { if (this.lleva) return; this.lleva = true; sonar({ tono: 520, hasta: 700, dura: 0.15, onda: 'triangle', volumen: 0.08 }); j.avisar(`${this.nombre}: «¡No me sueltes!» Bajá a la calle.`, 3500); });
  }
  get nombre(): string { return this.quien.nombre; }
  get pos(): Vec3 { return medio(this.lleva ? this.abajo : this.techo.pos); }
  get que(): string { return this.lleva ? 'Bajá a la calle' : 'Subí a buscarle'; }
  actualizar(dt: number): boolean {
    const u = this.j.jugador, q = this.quien.cuerpo;
    if (this.lleva) {
      // Va a la espalda.
      q.a.pos = [u.pos[0] - Math.sin(u.yaw) * 0.55, u.pos[1] + 0.35, u.pos[2] + Math.cos(u.yaw) * 0.55];
      q.a.rumbo = Math.atan2(Math.sin(u.yaw), -Math.cos(u.yaw));
      this.pisa = u.enSuelo && u.pos[1] < this.techo.pos[1] - Math.max(2.5, this.techo.alto * 0.6) ? this.pisa + dt : 0;
    }
    if (this.lleva) q.actualizar(dt, 0, false);
    this.quien.actualizar(this.lleva ? 0 : dt, this.lleva ? this.pos : this.techo.pos);
    return this.pisa > 0.3;
  }
  despedir(dt: number): void { this.quien.actualizar(dt, this.quien.cuerpo.pos); }
  festejar(): void {
    const u = this.j.jugador, x = u.pos[0] + Math.sin(u.yaw) * 1.3, z = u.pos[2] - Math.cos(u.yaw) * 1.3, y = Math.floor(u.pos[1] + 0.1), m = this.j.mundo, a = Math.floor(x), b = Math.floor(z);
    this.quien.cuerpo.a.pos = !m.solido(a, y, b) && !m.solido(a, y + 1, b) && m.solido(a, y - 1, b) ? [x, y, z] : [...u.pos];
    this.quien.calmar();
  }
  liberar(): void { this.quien.liberar(); }
}

class Incendio implements Auxilio {
  readonly clase = 'incendio';
  readonly tiempo: number;
  private readonly quien: Vecino;
  private fuegos: { f: Fuego; charla: Interactuable; blanco: Golpeable; apagado: boolean }[];
  private total: number;
  private humo = 0;
  constructor(private j: Juego, c: Ciudad, sitio: Vec3, donde: Vec3[], azar: () => number) {
    this.quien = new Vecino(j, c, sitio, 'incendio', azar);
    this.total = donde.length;
    this.tiempo = 50 + donde.length * 18;
    this.fuegos = donde.map((p) => {
      const f = new Fuego(p), centro = (): Vec3 => [p[0] + 0.5, p[1] + 0.6, p[2] + 0.5], q = { f, apagado: false, charla: { radio: 0.8, nombre: 'Fuego', rotulo: 'Apagarlo', centro, alUsar: () => { q.apagado = true; } } as Interactuable, blanco: { radio: 0.7, nombre: 'Fuego', hostil: true, centro, alGolpear: () => { q.apagado = true; } } as Golpeable };
      j.render.objetos.add(f.objeto); j.render.luces?.add(f.luz); j.interactuables.add(q.charla); j.golpeables.add(q.blanco);
      return q;
    });
  }
  get nombre(): string { return this.quien.nombre; }
  get pos(): Vec3 { const u = this.j.jugador.pos, l = this.fuegos.map((q) => medio(q.f.pos)); return l.sort((a, b) => plano(a, u) - plano(b, u))[0] ?? this.quien.cuerpo.pos; }
  get que(): string { return `${this.total - this.fuegos.length} de ${this.total} fuegos apagados`; }
  private sacar(q: Incendio['fuegos'][number]): void { const { j } = this; j.render.objetos.remove(q.f.objeto); j.render.luces?.delete(q.f.luz); j.interactuables.delete(q.charla); j.golpeables.delete(q.blanco); }
  actualizar(dt: number): boolean {
    const { j } = this;
    this.fuegos = this.fuegos.filter((q) => {
      q.f.actualizar(dt);
      if (!q.apagado) return true;
      const [x, y, z] = q.f.pos;
      this.sacar(q);
      j.render.particulas.estallar([x, y + 0.5, z], { arriba: '#e8e8ee', lado: '#a9a9b4' }, 26);
      sonar({ tono: 900, hasta: 200, dura: 0.4, onda: 'sawtooth', volumen: 0.05 });
      return false;
    });
    if ((this.humo -= dt) <= 0) { this.humo = 0.35; for (const { f } of this.fuegos) j.render.particulas.estallar([f.pos[0], f.pos[1] + 1.1, f.pos[2]], { arriba: '#6d6a70', lado: '#ffa53a' }, 1); }
    this.quien.actualizar(dt, this.pos);
    return !this.fuegos.length;
  }
  despedir(dt: number): void { this.quien.actualizar(dt, this.quien.cuerpo.pos); }
  festejar(): void { this.quien.calmar(); }
  liberar(): void { for (const q of this.fuegos) this.sacar(q); this.fuegos = []; this.quien.liberar(); }
}

/** Arma un pedido que ese rol pueda resolver, sin repetir el de recién. Null si no hay lugar. */
export function armar(j: Juego, c: Ciudad, s: Sitios, rol: Rol, dif: number, antes: Clase | null, azar: () => number = Math.random): Auxilio | null {
  const u = j.jugador.pos, clases = (['monstruos', 'ladron', 'techo', 'incendio'] as Clase[]).filter((k) => k !== antes).map((k) => ({ k, n: azar() })).sort((a, b) => a.n - b.n);
  for (const { k } of clases) {
    if (k === 'monstruos') { const p = criaderos.has(j) ? calleA(s, u, 12, 34, azar) : null; if (p) return new Sueltos(j, c, p, dif, azar); }
    else if (k === 'ladron') { const p = calleA(s, u, 9, 22, azar), q = p && calleA(s, p, 3, 8, azar, [u], 9); if (p && q) return new Robo(j, c, p, q, dif, azar); }
    else if (k === 'techo') {
      const l = s.techos.filter((t) => t.alto <= SUBE[rol] && plano(t.pos, u) < 45), t = l[Math.floor(azar() * l.length)], abajo = t && calleA(s, t.pos, 3, 16, azar);
      if (t && abajo) return new Atrapado(j, c, t, abajo, azar);
    } else {
      const p = calleA(s, u, 10, 32, azar), donde: Vec3[] = [];
      while (p && donde.length < 2 + dif) { const q = calleA(s, p, 2.5, 15, azar, donde, 4); if (!q) break; donde.push(q); }
      if (p && donde.length > 1) return new Incendio(j, c, p, donde, azar);
    }
  }
  return null;
}
