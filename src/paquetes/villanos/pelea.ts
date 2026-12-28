import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { hacia } from '../criaturas/andante';
import { libre } from '../guardias/reglas';
import { Efectos } from '../poderes/efectos';
import { FICHAS, poderesDe, type Rol } from '../poderes/reglas';
import { Cuerpo } from './cuerpo';
import { ALIADOS_FORMAS, RIVALES_FORMAS } from './formas';
import { Peligros } from './peligros';
import { elige, entra, type Ataque, type Rival } from './reglas';

export type Estado = 'espera' | 'entra' | 'mide' | 'avisa' | 'ataca' | 'cansado' | 'rinde' | 'fin';
/** Segundos que avisa cada ataque: el momento de correrse. */
const AVISO: Readonly<Record<Ataque, number>> = { abanico: 0.75, embiste: 0.8, onda: 0.85, sombra: 0.5, charco: 0.6, tiron: 0.7 };
/** Cada cuántos ataques se queda sin aire, y por cuánto. Si falla una embestida, más. */
const SEGUIDOS = 2, DESCANSA = 2.4, MAREO = 3.4;
/** Segundos que se lo puede tener atado. */
const ZAFA = 1.2;
const EMBISTE = 12.5, TIRA = 9, DRENA = 25;
const COMO = { abanico: 'a tiros', embiste: 'de una embestida', onda: 'con una onda', sombra: 'por la espalda', charco: 'en un charco', tiron: 'de un tirón' } as const;

export class Villano {
  estado: Estado = 'espera';
  vida: number;
  /** Va por quien juega. En equipo, se turnan; el resto se ocupa de los trajes. */
  conYo = true;
  readonly cuerpo: Cuerpo;
  private t = 0;
  private hechos = 0;
  private ataque: Ataque | null = null;
  private dir: [number, number] = [0, 1];
  private quieto = 0;
  private pego = false;
  private lado = 1;
  private salta = 0;
  private readonly blanco: Golpeable;
  constructor(private p: Pelea, readonly quien: Rol | 'nadie', readonly r: Rival, readonly vidaMax: number, private sitio: Vec3) {
    const { j } = p;
    this.vida = vidaMax;
    this.cuerpo = new Cuerpo(j, sitio, quien === 'nadie' ? null : RIVALES_FORMAS[quien]);
    const yo = this;
    this.blanco = { radio: this.cuerpo.radio, hostil: true, get nombre() { return yo.estado === 'cansado' ? `${r.nombre}, sin aire` : r.nombre; }, centro: () => this.cuerpo.centro, alGolpear: (_, d, g) => this.recibir(g.dano, d, g.congela), atrapar: (s) => { this.quieto = Math.max(this.quieto, Math.min(ZAFA, s)); }, zafa: ZAFA };
  }
  get enPie(): boolean { return this.estado !== 'rinde' && this.estado !== 'fin'; }
  get brava(): boolean { return this.vida < this.vidaMax / 2; }
  private causa(a: Ataque): string { return `${this.r.nombre} te venció ${COMO[a]}.`; }
  private pasar(e: Estado): void { this.estado = e; this.t = 0; }
  empezar(): void { if (this.estado !== 'espera') return; this.p.j.golpeables.add(this.blanco); this.pasar('entra'); }
  recibir(dano: number, d: Readonly<Vec3>, congela = 0): void {
    if (!this.enPie || this.estado === 'espera' || (this.estado === 'ataca' && this.ataque === 'sombra')) return;
    const { j } = this.p, cansado = this.estado === 'cansado', [x, y, z] = this.cuerpo.centro;
    this.vida = Math.max(0, this.vida - entra(dano, cansado));
    this.quieto = Math.max(this.quieto, Math.min(0.8, congela * 0.4));
    if (cansado) { this.cuerpo.a.vel[0] += d[0] * 3; this.cuerpo.a.vel[2] += d[2] * 3; }
    j.render.particulas.estallar([x - 0.5, y - 0.3, z - 0.5], { arriba: this.r.color, lado: '#ffffff' }, cansado ? 14 : 5);
    sonar({ tono: cansado ? 520 : 260, hasta: 140, dura: 0.1, onda: 'square', volumen: 0.04 });
    if (this.vida) return;
    j.golpeables.delete(this.blanco);
    this.cuerpo.ver(true);
    this.pasar('rinde');
    this.cuerpo.reaccionar('niega');
    [392, 330, 262, 196].forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.09, demora: i * 0.1 }));
  }
  actualizar(dt: number): void {
    const { cuerpo: c, p, r } = this, { j } = p, a = c.a, u = j.jugador.pos;
    if (this.estado === 'fin') return;
    this.t += dt;
    if (a.pos[1] < this.sitio[1] - 14) c.mudar(this.sitio);
    const presa = this.conYo ? u : (p.aliadoCerca(a.pos)?.cuerpo.pos ?? u), [dx, dz, lejos] = hacia(a.pos, presa);
    let vx = 0, vz = 0, v = 0, gesto = false;
    if ((this.quieto -= dt) > 0 && this.enPie && this.estado !== 'ataca') { this.t -= dt; }
    else switch (this.estado) {
      case 'espera': a.rumbo = Math.atan2(dx, dz); break;
      case 'entra': a.rumbo = Math.atan2(dx, dz); gesto = true; if (this.t > 1) this.pasar('mide'); break;
      case 'mide': {
        // Da vueltas a media distancia, y se acerca si está lejos.
        const va = lejos > 9 ? 1 : lejos < 4 + c.largo ? -0.7 : 0.15, k = Math.hypot(va, 0.8);
        vx = (dx * va + dz * this.lado * 0.8) / k; vz = (dz * va - dx * this.lado * 0.8) / k; v = r.rapidez * (this.brava ? 1.2 : 1) * (lejos > 16 ? 1.6 : 1);
        if (this.t > (this.brava ? 0.6 : 1.1) + p.azar() * 0.05 && lejos < 26) {
          if (this.conYo) this.ataque = elige(r, this.brava, lejos, u[1] - a.pos[1], this.ataque, p.azar);
          else this.ataque = 'abanico';
          this.pasar('avisa');
          sonar({ tono: 180, hasta: 380, dura: AVISO[this.ataque], onda: 'sawtooth', volumen: 0.045 });
        }
        break;
      }
      case 'avisa': {
        gesto = true; a.rumbo = Math.atan2(dx, dz);
        const [x, y, z] = c.centro;
        p.efectos.cargar([x, a.pos[1], z], Math.min(1, this.t / AVISO[this.ataque!]));
        if (p.azar() < dt * 14) j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: r.color, lado: r.color }, 1);
        if (this.t < AVISO[this.ataque!] * (this.brava ? 0.85 : 1)) break;
        this.dir = [dx, dz]; this.pego = false;
        this.pasar('ataca');
        this.lanzar();
        break;
      }
      case 'ataca': [vx, vz, v] = this.seguir(dt, dx, dz, lejos); break;
      case 'cansado': if (this.t > this.descanso) { this.hechos = 0; this.lado = -this.lado; this.pasar('mide'); } break;
      case 'rinde':
        if (this.t > 1.6) { const [x, y, z] = c.centro; j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba: r.color, lado: '#efe6d2' }, 30); c.ver(false); this.pasar('fin'); return; }
        break;
    }
    const corte = a.andar(j.mundo, vx, vz, v, dt, true);
    if (!v || this.estado === 'mide') a.rumbo = this.estado === 'cansado' || this.estado === 'rinde' ? a.rumbo : Math.atan2(dx, dz);
    if (corte && this.estado === 'mide') { if (a.enSuelo && (this.salta -= dt) <= 0) { this.salta = 0.7; a.vel[1] = 8.6; if (lejos < 9) this.lado = -this.lado; } }
    if (corte && this.estado === 'ataca' && this.ataque === 'embiste' && this.t > 0.1) this.marearse();
    c.dibujar(dt, gesto || (this.estado === 'ataca' && this.t < 0.25), this.estado === 'cansado' || this.estado === 'rinde');
  }
  private descanso = DESCANSA;
  private marearse(): void {
    const [x, y, z] = this.cuerpo.centro;
    this.p.j.render.particulas.estallar([x - 0.5, y + 0.6, z - 0.5], { arriba: '#ffe9a8', lado: '#ffffff' }, 16);
    sonar({ tono: 140, hasta: 60, dura: 0.3, onda: 'triangle', volumen: 0.14 });
    this.descanso = MAREO; this.cuerpo.reaccionar('niega'); this.pasar('cansado');
  }
  /** Terminó un ataque: sigue o se queda sin aire. */
  private soltar(): void {
    if (++this.hechos < SEGUIDOS + Number(this.brava)) return this.pasar('mide');
    this.descanso = DESCANSA;
    this.cuerpo.reaccionar('niega');
    this.pasar('cansado');
  }
  /** Lo que pasa apenas termina de avisar. */
  private lanzar(): void {
    const { p, r, cuerpo: c } = this, { j } = p, u = j.jugador, a = this.ataque!, causa = this.causa(a);
    if (!this.conYo) { const t = p.aliadoCerca(c.pos); if (t) { p.efectos.haz(c.centro, t.cuerpo.centro, r.color); t.aturdir(1.4); } return; }
    if (a === 'abanico') {
      const n = this.brava ? 5 : 3, al: Vec3 = [u.pos[0], u.pos[1] + 1, u.pos[2]];
      for (let i = 0; i < n; i++) p.peligros.tirar(c.mano, al, (i - (n - 1) / 2) * 0.2, r.color, r.dano, causa);
      sonar({ tono: 900, hasta: 380, dura: 0.16, onda: 'triangle', volumen: 0.08 });
    } else if (a === 'onda') {
      for (let i = 0; i <= Number(this.brava); i++) p.peligros.onda(c.pos, i * 0.65, r.color, r.dano, causa);
      j.render.particulas.estallar([c.pos[0] - 0.5, c.pos[1], c.pos[2] - 0.5], { arriba: '#cbb9a0', lado: '#8d8a84' }, 20);
      sonar({ tono: 95, hasta: 35, dura: 0.45, onda: 'triangle', volumen: 0.17 });
    } else if (a === 'charco') {
      const n = this.brava ? 4 : 3, y = suelo(j, u.pos);
      for (let i = 0; i < n; i++) p.peligros.charco([u.pos[0] + u.vel[0] * i * 0.35, y, u.pos[2] + u.vel[2] * i * 0.35], i * 0.25, r.color, Math.max(1, r.dano - 1), causa);
      sonar({ tono: 240, hasta: 90, dura: 0.4, onda: 'sine', volumen: 0.12 });
    } else if (a === 'sombra') {
      const [x, y, z] = c.centro;
      j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba: '#1d1b2a', lado: r.color }, 26);
      c.ver(false);
      sonar({ tono: 500, hasta: 70, dura: 0.4, onda: 'sine', volumen: 0.1 });
    } else sonar({ tono: a === 'tiron' ? 120 : 200, hasta: a === 'tiron' ? 320 : 90, dura: 0.5, onda: 'sawtooth', volumen: 0.07 });
  }
  /** El resto del ataque. Devuelve hacia dónde camina y a cuánto. */
  private seguir(dt: number, dx: number, dz: number, lejos: number): [number, number, number] {
    const { p, r, cuerpo: c } = this, { j } = p, u = j.jugador, a = this.ataque!, alto = Math.abs(u.pos[1] - c.pos[1]);
    const pegar = (k: number): void => { this.pego = true; j.herir(r.dano, this.causa(a), { empuje: [dx * k, 4, dz * k] }); };
    if (!this.conYo || a === 'abanico' || a === 'onda' || a === 'charco') { if (this.t > 0.45) this.soltar(); return [0, 0, 0]; }
    if (a === 'embiste') {
      if (lejos < 1.5 + c.largo && alto < 1.7 && !this.pego) { pegar(9); this.soltar(); return [0, 0, 0]; }
      if (this.t > 1.25) { this.marearse(); return [0, 0, 0]; }
      if (p.azar() < dt * 30) j.render.particulas.estallar([c.pos[0] - 0.5, c.pos[1] - 0.2, c.pos[2] - 0.5], { arriba: '#cbb9a0', lado: '#a9a08e' }, 2);
      return [...this.dir, EMBISTE];
    }
    if (a === 'sombra') {
      if (this.t < 0.75) return [0, 0, 0];
      if (!this.pego) {
        this.pego = true;
        for (const g of [0, 0.7, -0.7, 1.5, -1.5, 3.1]) {
          const q: Vec3 = [u.pos[0] - Math.sin(u.yaw + g) * (2 + c.largo), u.pos[1] + 0.05, u.pos[2] + Math.cos(u.yaw + g) * (2 + c.largo)];
          if (choca(j.mundo, ...q, c.a.medio, c.a.alto) || !j.mundo.solido(Math.floor(q[0]), Math.floor(q[1] - 0.6), Math.floor(q[2]))) continue;
          c.mudar(q); break;
        }
        c.ver(true);
        const [x, y, z] = c.centro;
        j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba: r.color, lado: '#1d1b2a' }, 22);
        sonar({ tono: 70, hasta: 420, dura: 0.3, onda: 'sine', volumen: 0.12 });
      }
      // Ya se lo ve: queda medio segundo para correrse.
      if (this.t > 1.3) { if (lejos < 2.4 + c.largo && alto < 1.8) { if (j.herir(r.dano, this.causa(a), { empuje: [dx * 5, 3, dz * 5] })) poderesDe(j)?.drenar(DRENA); } this.soltar(); }
      return [0, 0, 0];
    }
    // El tirón: arrastra hasta tener cerca, y ahí empuja. Una pared lo corta.
    if (lejos < 2.4 + c.largo && alto < 2) { pegar(12); this.soltar(); return [0, 0, 0]; }
    if (this.t > 1.5 || lejos > 20 || !libre(j.mundo, c.pos, u.pos)) { this.soltar(); return [0, 0, 0]; }
    const k = 1 - Math.exp(-dt * 4.5);
    u.vel[0] += (-dx * TIRA - u.vel[0]) * k; u.vel[2] += (-dz * TIRA - u.vel[2]) * k;
    if (p.azar() < dt * 9) p.efectos.haz(c.centro, [u.pos[0], u.pos[1] + 0.9, u.pos[2]], r.color);
    return [0, 0, 0];
  }
  liberar(): void { this.p.j.golpeables.delete(this.blanco); this.cuerpo.liberar(); }
}
/** El piso debajo de ese punto, para dibujar encima. */
function suelo(j: Juego, [x, y, z]: Readonly<Vec3>): number {
  for (let b = Math.floor(y + 0.1), k = 0; k < 12; k++, b--) if (j.mundo.solido(Math.floor(x), b - 1, Math.floor(z))) return b;
  return y;
}

/** Medios corazones de un traje, segundos entre golpe y golpe, y metros a los que llega. */
const AYUDA = 2, CADA = [1.7, 2.6] as const, ALCANZA = 13;
/** Uno de los otros trajes, que se levantó solo. No lo pueden vencer, pero sí marear. */
export class Aliado {
  readonly cuerpo: Cuerpo;
  private espera: number;
  private mareo = 0;
  private lado: number;
  constructor(private p: Pelea, readonly rol: Rol, pos: Vec3) {
    this.cuerpo = new Cuerpo(p.j, pos, ALIADOS_FORMAS[rol]);
    this.espera = 1 + p.azar() * 2;
    this.lado = p.azar() < 0.5 ? -1 : 1;
    const [x, y, z] = this.cuerpo.centro;
    p.j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba: FICHAS[rol].color, lado: '#ffffff' }, 24);
  }
  aturdir(s: number): void { this.mareo = s; this.cuerpo.reaccionar('niega'); }
  actualizar(dt: number): void {
    const { p, cuerpo: c } = this, { j } = p, a = c.a, u = j.jugador.pos, v = p.villanoCerca(a.pos);
    if (Math.hypot(a.pos[0] - u[0], a.pos[2] - u[2]) > 28 || a.pos[1] < u[1] - 16) { const q = p.alLado(u); if (q) c.mudar(q); }
    const [dx, dz, lejos] = hacia(a.pos, v?.cuerpo.pos ?? u), va = lejos > (v ? 7 : 4) ? 1 : v && lejos < 3.5 ? -0.6 : 0;
    this.mareo -= dt;
    const quieto = this.mareo > 0, corte = a.andar(j.mundo, (dx * va + dz * this.lado * 0.4) * (quieto ? 0 : 1), (dz * va - dx * this.lado * 0.4) * (quieto ? 0 : 1), quieto || (!va && !v) ? 0 : 3.6, dt, true);
    a.rumbo = Math.atan2(dx, dz);
    if (corte && a.enSuelo) { a.vel[1] = 8.6; this.lado = -this.lado; }
    if (!quieto && v && (this.espera -= dt) <= 0 && lejos < ALCANZA && v.estado !== 'entra') {
      this.espera = CADA[0] + p.azar() * (CADA[1] - CADA[0]);
      const b = v.cuerpo.centro;
      if (this.rol === 'centella') p.efectos.rayo(c.centro, b, 0.03); else if (this.rol === 'coloso') p.efectos.onda([v.cuerpo.pos[0], v.cuerpo.pos[1] + 0.1, v.cuerpo.pos[2]], 2.4); else p.efectos.haz(c.centro, b, FICHAS[this.rol].color);
      v.recibir(AYUDA, [dx, 0, dz]);
    }
    c.dibujar(dt, !quieto && this.espera < 0.35 && !!v, quieto);
  }
  liberar(): void { this.cuerpo.liberar(); }
}

/** Un reto o la fuga: quiénes pelean y lo que hay en el aire. */
export class Pelea {
  readonly peligros: Peligros;
  readonly efectos = new Efectos();
  villanos: Villano[] = [];
  aliados: Aliado[] = [];
  private turno = 0;
  constructor(readonly j: Juego, readonly azar: () => number = Math.random) { this.peligros = new Peligros(j); j.render.objetos.add(this.efectos.objeto); }
  sumar(quien: Rol | 'nadie', r: Rival, vida: number, pos: Vec3): Villano { const v = new Villano(this, quien, r, vida, pos); this.villanos.push(v); return v; }
  llamar(roles: readonly Rol[]): void { for (const rol of roles) this.aliados.push(new Aliado(this, rol, this.alLado(this.j.jugador.pos) ?? [...this.j.jugador.pos])); }
  private cerca<T extends { cuerpo: Cuerpo }>(l: readonly T[], p: Readonly<Vec3>): T | undefined { const d = (q: T) => Math.hypot(q.cuerpo.pos[0] - p[0], q.cuerpo.pos[1] - p[1], q.cuerpo.pos[2] - p[2]); return l.reduce<T | undefined>((m, q) => (!m || d(q) < d(m) ? q : m), undefined); }
  aliadoCerca(p: Readonly<Vec3>): Aliado | undefined { return this.cerca(this.aliados, p); }
  villanoCerca(p: Readonly<Vec3>): Villano | undefined { return this.cerca(this.villanos.filter((v) => v.enPie && v.estado !== 'espera'), p); }
  /** Un lugar parable a unos pasos. */
  alLado(p: Readonly<Vec3>): Vec3 | null {
    const m = this.j.mundo;
    for (let i = 0; i < 24; i++) {
      const g = this.azar() * 6.28, r = 2 + this.azar() * 3.5, x = p[0] + Math.sin(g) * r, z = p[2] + Math.cos(g) * r;
      for (const y of [0, 1, -1, 2, -2].map((k) => Math.floor(p[1] + 0.1) + k)) if (m.solido(Math.floor(x), y - 1, Math.floor(z)) && !choca(m, x, y + 0.01, z, 0.35, 1.9)) return [x, y + 0.01, z];
    }
    return null;
  }
  get ganada(): boolean { return this.villanos.length > 0 && this.villanos.every((v) => v.estado === 'fin'); }
  actualizar(dt: number): void {
    const activos = this.villanos.filter((v) => v.enPie);
    this.turno += dt / 8;
    activos.forEach((v, i) => { v.conYo = !this.aliados.length || i === Math.floor(this.turno) % activos.length; });
    for (const v of this.villanos) v.actualizar(dt);
    for (const a of this.aliados) a.actualizar(dt);
    this.separar(dt);
    this.peligros.actualizar(dt);
    this.efectos.actualizar(dt);
  }
  /** Nadie se para adentro de nadie, y menos de quien juega: se corre más el más chico. */
  private separar(dt: number): void {
    const l = [...this.villanos.filter((v) => v.estado !== 'fin'), ...this.aliados].map((q) => q.cuerpo).filter((c) => c.seVe), k = Math.min(1, dt * 10), u = this.j.jugador.pos;
    const choque = (a: Readonly<Vec3>, b: Readonly<Vec3>, junto: number, i: number): [number, number] | null => {
      let x = a[0] - b[0], z = a[2] - b[2], d = Math.hypot(x, z);
      if (d >= junto || Math.abs(a[1] - b[1]) > 2.5) return null;
      if (d < 0.05) { x = Math.sin(i * 2.4); z = Math.cos(i * 2.4); d = 1; return [x * junto * k, z * junto * k]; }
      return [(x / d) * (junto - d) * k, (z / d) * (junto - d) * k];
    };
    l.forEach((a, i) => {
      for (const b of l.slice(i + 1)) { const s = choque(a.pos, b.pos, a.bulto + b.bulto, i); if (s) { const cede = b.bulto / (a.bulto + b.bulto); a.correr(s[0] * cede, s[1] * cede); b.correr(-s[0] * (1 - cede), -s[1] * (1 - cede)); } }
      const s = choque(a.pos, u, a.bulto + 0.35, i);
      if (s) a.correr(...s);
    });
  }
  /** Saca a los de una tanda que ya terminó. */
  limpiar(): void { for (const v of this.villanos) v.liberar(); this.villanos = []; this.peligros.vaciar(); }
  liberar(): void { this.limpiar(); for (const a of this.aliados) a.liberar(); this.aliados = []; this.efectos.vaciar(); this.j.render.objetos.remove(this.efectos.objeto); }
}
