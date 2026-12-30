import type * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad, Edificio } from '../ciudades/tipos';
import { alcanzar, celdaDe, parable } from '../pueblo/caminos';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import { en, type Finca } from './catalogo';
import type { Mia } from './cuentas';
import type { Empleado } from './empleados';
import { mallaBolsa, mallaRaton } from './raton';

type Mundo = Juego['mundo'];
type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
/** Bloques por segundo del ladrón: más que caminando y menos que corriendo. Después de un rato se cansa. */
export const CORRE = 5.9, CANSADO = 3.4, AGUANTE = 45;
/** Metros a los que se alcanza al ladrón y a un ratón, y a los que se asustan. */
const ATRAPA = 1.4, PISA = 1.05, HUYE = 11, SUSTO = 3.2;
/** Celdas que se miran para elegir por dónde escapar, y metros que el ladrón se aleja del negocio. */
const BUSCA = 2500, LEJOS = 48, RINCON = 7;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];

/** Alguien o algo que va de celda en celda. */
export class Andador {
  ruta: Vec3[] = [];
  rumbo = 0;
  rapidez = 0;
  constructor(public pos: Vec3) {}
  avanzar(dt: number, v: number): void {
    let queda = v * dt;
    this.rapidez = this.ruta.length ? v : 0;
    while (queda > 0 && this.ruta.length) {
      const q = medio(this.ruta[0]!), d = plano(q, this.pos);
      if (d > 0.01) this.rumbo = Math.atan2(q[0] - this.pos[0], q[2] - this.pos[2]);
      if (d > queda) { this.pos = [this.pos[0] + ((q[0] - this.pos[0]) * queda) / d, d < 0.6 ? q[1] : this.pos[1], this.pos[2] + ((q[2] - this.pos[2]) * queda) / d]; return; }
      this.pos = q; queda -= d; this.ruta.shift();
    }
  }
}
/** Un camino para escapar: el que deja más ventaja sobre alguien que está en `de`, y entre los parecidos, el más largo. */
export function escapar(m: Mundo, desde: Vec3, de: Readonly<Vec3>, max: number, vale: (p: Vec3) => boolean, azar: () => number, estorba?: (x: number, y: number, z: number) => boolean): Vec3[] {
  const inicio = celdaDe(m, desde);
  if (!inicio) return [];
  const a = alcanzar(m, inicio, max, undefined, estorba), l = a.lugares.filter(vale);
  let mejor: Vec3[] = [], nota = -Infinity;
  for (let i = 0; i < 30 && l.length; i++) {
    const ruta = a.ruta(l[Math.floor(azar() * l.length)]!), fin = ruta.at(-1)!;
    if (ruta.length < 3) continue;
    // En cada esquina, cuánto antes llega que quien lo corre en línea recta.
    let ventaja = Infinity;
    ruta.forEach((p, k) => { if (k) ventaja = Math.min(ventaja, plano(medio(p), de) - k * 0.8); });
    const salidas = a.lugares.length > 400 ? a.lugares.filter((p) => plano(p, fin) < 5).length : 0, n = Math.max(-6, Math.min(4, ventaja)) * 3 + Math.min(40, ruta.length) * 0.5 + Math.min(30, salidas) * 0.25;
    if (n > nota) { nota = n; mejor = ruta.slice(1); }
  }
  return mejor;
}

/** Dónde se para la gente de un negocio: quien vende, afuera; los demás, adentro. */
export function puestosDe(m: Mundo, f: Pick<Finca, 'edificio' | 'cartel'>, ocupados: readonly Vec3[]): { afuera: Vec3[]; adentro: Vec3[] } {
  const e: Edificio = f.edificio, ancho = Math.floor((e.ancho - 1) / 2), libre = (p: Vec3) => parable(m, ...p) && !ocupados.some((o) => plano(o, p) < 1 && Math.abs(o[1] - p[1]) < 2), adentro: Vec3[] = [];
  // La vereda puede estar un escalón más arriba o más abajo que el piso del negocio.
  const afuera = [2, -2, 3, -3, 1, -1, 4, -4].flatMap((u) => [-1, -2, -3].map((v) => { const [x, y, z] = en(e, u, 1, v); return [y, y - 1, y + 1].map((h): Vec3 => [x, h, z]).find(libre); })).filter((p): p is Vec3 => !!p && plano(p, f.cartel) > 0.9);
  for (let v = 1; v < e.fondo - 1; v++) for (let u = -ancho + 1; u < ancho; u++) { const p = en(e, u, 1, v); if ((u || v > 2) && libre(p)) adentro.push(p); }
  return { afuera, adentro: adentro.sort((a, b) => plano(b, e.pos) - plano(a, e.pos)) };
}

interface Actor { figura: FiguraPoblador; visible: Quien; charla?: Interactuable }
export interface Avisos { hablarCon(e: Empleado): void; quejarse(): void; atrapado(): void; raton(quedan: number): void }

/** Lo que se ve de un negocio propio cuando se está cerca: su gente y sus problemas. */
export class Escena {
  private gente = new Map<Empleado, Actor>();
  private ladron: { a: Andador; actor: Actor; corre: number; piensa: number } | null = null;
  private ratones: { a: Andador; malla: THREE.Mesh; piensa: number; fase: number }[] = [];
  private cliente: Actor | null = null;
  private problema: Mia['problema'];
  private tic = 0;
  private lugares: ReturnType<typeof puestosDe>;
  constructor(private j: Juego, readonly f: Finca, private m: Mia, c: Ciudad | undefined, private avisos: Avisos) {
    this.lugares = puestosDe(j.mundo, f, c ? Object.values(c.lugares).flat() : []);
  }
  /** Por dónde anda el ladrón, si ya se lo vio. */
  get presa(): Vec3 | undefined { return this.ladron?.a.pos; }
  /** Si hay que seguir mostrándola aunque el negocio quede lejos. */
  get persigue(): boolean { return !!this.ladron?.corre && plano(this.ladron.a.pos, this.j.jugador.pos) < 45; }

  actualizar(dt: number): void {
    const { j, m } = this, p = m.problema, de = j.jugador.pos;
    // De noche se van a dormir.
    const estan = j.esNoche ? [] : m.gente ?? [];
    for (const [e, a] of this.gente) if (!estan.includes(e)) { this.sacar(a); this.gente.delete(e); }
    for (const e of estan) {
      let a = this.gente.get(e);
      if (!a) {
        const l = this.lugares, usados = [...this.gente.values()].map((x) => x.visible.cuerpo.pos), pos = [...(e.puesto === 'ventas' ? [...l.afuera, ...l.adentro] : [...l.adentro, ...l.afuera])].find((q) => !usados.some((u) => plano(u, medio(q)) < 1.5));
        if (!pos) continue;
        a = this.poner(e.nombre, e.ella, e.semilla, medio(pos), e.puesto === 'ventas' ? 'quieto' : 'trabaja', { nombre: e.nombre, rotulo: `Hablar con ${e.nombre}`, alUsar: () => this.avisos.hablarCon(e) });
        // Quien vende muestra lo que hay; adentro, cada uno con lo suyo.
        a.figura.gesto = e.puesto === 'ventas' ? 'ofrece' : 'limpia';
        a.figura.deTurno = true;
        this.gente.set(e, a);
      }
      a.figura.actualizar(a.visible, j.jugador.ojos, false, dt);
    }
    if (p !== this.problema) { this.limpiar(); this.problema = p; }
    if (!p) return;
    const cerca = Math.abs(de[1] - this.f.cartel[1]) < 12 && plano(de, this.f.cartel) < 30;
    if (p.clase === 'ladron') this.robar(dt, cerca);
    else if (p.clase === 'ratones') this.infestar(dt, cerca);
    else if (p.clase === 'queja') this.protestar(dt);
    else if (p.clase === 'rotura' && (this.tic -= dt) <= 0) { this.tic = 1.4; const [x, y, z] = en(this.f.edificio, Math.random() * 2 - 1, 3, 0); j.render.particulas.estallar([x, y, z], { arriba: '#9a938a', lado: '#6e6860' }, 5); }
  }

  private robar(dt: number, cerca: boolean): void {
    const { j } = this, de = j.jugador.pos, m = j.mundo;
    if (!this.ladron) {
      const pos = cerca && this.enLaPuerta();
      if (!pos) return;
      const semilla = 7000 + Math.abs(this.f.edificio.pos[0] * 31 + this.f.edificio.pos[2]) % 9000;
      this.ladron = { a: new Andador(medio(pos)), actor: this.poner('', false, semilla, medio(pos), 'quieto'), corre: 0, piensa: 0 };
      this.ladron.actor.figura.objeto.add(mallaBolsa());
    }
    const l = this.ladron, d = plano(l.a.pos, de), alto = Math.abs(l.a.pos[1] - de[1]);
    if (!l.corre) {
      if (d < HUYE && alto < 4) { l.corre = 0.01; j.avisar('¡Ahí está el ladrón! Corré atrás.', 3500); l.actor.figura.reaccionar('niega'); [330, 415, 494].forEach((tono, i) => sonar({ tono, dura: 0.12, onda: 'square', volumen: 0.04, demora: i * 0.09 })); }
    } else {
      if (d < ATRAPA && alto < 1.8) return this.avisos.atrapado();
      // Si se lo pierde de vista se tranquiliza, y recupera el aire.
      if (d > 28) l.corre = Math.max(0.01, l.corre - dt); else l.corre += dt;
      l.piensa -= dt;
      if (d < 24 && l.piensa <= 0 && (l.a.ruta.length < 3 || l.a.ruta.some((p, i) => i < 8 && plano(medio(p), de) < Math.min(2, d - 0.5)))) { l.piensa = 0.8; l.a.ruta = escapar(m, l.a.pos, de, BUSCA, (p) => plano(p, this.f.cartel) < LEJOS, Math.random); }
    }
    // Por donde pasa se le caen algunas.
    if (l.a.rapidez && (this.tic -= dt) <= 0) { this.tic = 0.45; j.render.particulas.estallar([l.a.pos[0] - 0.5, l.a.pos[1] + 0.6, l.a.pos[2] - 0.5], { arriba: '#f0c65a', lado: '#c9962f' }, 3); }
    // Cada tanto frena a tomar aire, y cada vez más seguido.
    const cansado = l.corre > AGUANTE, resopla = l.corre > 8 && l.corre % 9 < (cansado ? 2.2 : 1.1);
    l.a.avanzar(dt, resopla ? 2 : cansado ? CANSADO : CORRE);
    const v = l.actor.visible;
    v.cuerpo.pos = l.a.pos; v.cuerpo.rumbo = l.a.rumbo; v.rapidez = l.a.rapidez;
    l.actor.figura.actualizar(v, j.jugador.ojos, j.esNoche, dt);
  }
  private infestar(dt: number, cerca: boolean): void {
    const { j } = this, p = this.m.problema!, de = j.jugador.pos, m = j.mundo;
    if (!cerca) { this.limpiar(); return; }
    if (!this.ratones.length) {
      const pos = this.enLaPuerta(), l = pos ? alcanzar(m, pos, 160).lugares.filter((q) => plano(q, pos) < RINCON) : [];
      for (let i = 0; i < (p.cual ?? 1) && l.length; i++) { const malla = mallaRaton(); j.render.objetos.add(malla); this.ratones.push({ a: new Andador(medio(l[Math.floor(Math.random() * l.length)]!)), malla, piensa: Math.random() * 2, fase: Math.random() * 6 }); }
    }
    for (const q of [...this.ratones]) {
      const d = plano(q.a.pos, de), alto = Math.abs(q.a.pos[1] - de[1]), susto = d < SUSTO && alto < 2.5;
      if (d < PISA && alto < 1.6) {
        this.ratones.splice(this.ratones.indexOf(q), 1); q.malla.removeFromParent();
        j.render.particulas.estallar([q.a.pos[0] - 0.5, q.a.pos[1], q.a.pos[2] - 0.5], { arriba: '#c9beb4', lado: '#8a7f78' }, 10);
        sonar({ tono: 1900, hasta: 2600, dura: 0.12, volumen: 0.05 });
        p.cual = this.ratones.length;
        this.avisos.raton(this.ratones.length);
        if (!this.ratones.length) return;
        continue;
      }
      if ((q.piensa -= dt) <= 0 && (susto || !q.a.ruta.length)) {
        q.piensa = susto ? 0.7 : 1 + Math.random() * 3;
        q.a.ruta = escapar(m, q.a.pos, susto ? de : [q.a.pos[0], 0, q.a.pos[2]], 90, (c) => plano(c, this.f.cartel) < RINCON + 2, Math.random).slice(0, susto ? 7 : 4);
      }
      q.a.avanzar(dt, susto ? 3.7 : 1.5);
      q.fase += dt * (4 + q.a.rapidez * 9);
      const o = q.malla.position, [x, y, z] = q.a.pos;
      o.set(x, y + Math.abs(Math.sin(q.fase)) * (q.a.rapidez ? 0.035 : 0.004), z);
      q.malla.rotation.y = q.a.rumbo + (q.a.rapidez ? Math.sin(q.fase) * 0.12 : 0);
    }
  }
  private protestar(dt: number): void {
    const { j } = this;
    if (!this.cliente) {
      const pos = this.enLaPuerta(1);
      if (!pos) return;
      this.cliente = this.poner('Cliente', false, 300 + (this.m.edad ?? 0) * 137, medio(pos), 'quieto', { nombre: 'Cliente enojado', rotulo: 'Escuchar la queja', alUsar: () => this.avisos.quejarse() });
      this.tic = 1;
    }
    if ((this.tic -= dt) <= 0) { this.tic = 5; this.cliente.figura.reaccionar('enoja'); }
    this.cliente.figura.actualizar(this.cliente.visible, j.jugador.ojos, j.esNoche, dt);
  }
  /** Una celda libre en la vereda, a unos pasos de la puerta. */
  private enLaPuerta(u = 0): Vec3 | null {
    for (const v of [-2, -1, -3]) for (const k of [u, -u, 0]) { const [x, y, z] = en(this.f.edificio, k, 1, v), p = celdaDe(this.j.mundo, [x + 0.5, y, z + 0.5]); if (p) return p; }
    return null;
  }
  private poner(nombre: string, ella: boolean, semilla: number, pos: Vec3, animo: Visible['animo'], charla?: Pick<Interactuable, 'nombre' | 'rotulo' | 'alUsar'>): Actor {
    const datos = { ...alguienNuevo([], semilla % 997, pos, () => 0), nombre, semilla }, [fx, fz] = this.f.mira, cultura = CULTURAS[this.f.cultura]!;
    // La ropa de los oficios de su ciudad, menos la de quien la cuida, que es única.
    const trajes = cultura.roles.filter((q) => !!q.ella === ella && !q.nino && q.id !== 'custodia'), traje = trajes[semilla % trajes.length] ?? cultura.roles[0]!;
    const visible: Quien = { datos, cuerpo: { pos: [...pos], rumbo: Math.atan2(fx, fz) } as Quien['cuerpo'], animo, rapidez: 0 }, figura = new FiguraPoblador(visible, cultura.aspecto(traje, semilla)), actor: Actor = { figura, visible };
    figura.objeto.rotation.y = visible.cuerpo.rumbo;
    this.j.render.objetos.add(figura.objeto);
    if (charla) { actor.charla = { radio: 0.5, ...charla, centro: () => { const [x, y, z] = visible.cuerpo.pos; return [x, y + 1.1, z]; } }; this.j.interactuables.add(actor.charla); }
    return actor;
  }
  private sacar(a: Actor): void { this.j.render.objetos.remove(a.figura.objeto); a.figura.liberar(); if (a.charla) this.j.interactuables.delete(a.charla); }
  private limpiar(): void {
    if (this.ladron) this.sacar(this.ladron.actor);
    if (this.cliente) this.sacar(this.cliente);
    for (const q of this.ratones) q.malla.removeFromParent();
    this.ladron = this.cliente = null; this.ratones = [];
  }
  /** El que trabaja acá hace un gesto. */
  gesto(e: Empleado, r: Parameters<FiguraPoblador['reaccionar']>[0]): void { this.gente.get(e)?.figura.reaccionar(r); }
  liberar(): void { this.limpiar(); for (const a of this.gente.values()) this.sacar(a); this.gente.clear(); }
}
