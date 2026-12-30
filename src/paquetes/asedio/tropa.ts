import * as THREE from 'three';
import { melena } from '../habitantes/cabellera';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { en } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { completar } from '../../render/materias';
import { pieza } from '../../render/piezas';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { Guardia } from '../guardias/guardia';
import { libre } from '../guardias/reglas';
import { falda, oscurecer, pantalon, prenda, frente, type Ropa } from '../habitantes/persona';
import { Andador } from '../propiedades/escena';
import { caminoA, celdaDe } from '../pueblo/caminos';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo, aspecto } from '../pueblo/gente';
import { criaderos } from '../supervivencia/criadero';
import { apuntarA } from '../supervivencia/monstruo';
import type { Batalla } from './batalla';
import { escala, malla } from './dibujo';
import { casco } from './modelos';
import { type Escala, medio, plano } from './maquinas';
import { vidaDe } from './reglas';
import { baranda, type Subida } from './terreno';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
type Estado = 'baja' | 'anda' | 'trepa' | 'salta' | 'saquea' | 'huye' | 'sube' | 'rinde' | 'fin';
const BAJA = 3.6, SUBE = 3.4, ALTO = 14, CAMINA = 2.7, CARGA = 3.3, TREPA = 1.7, PEGA = 1.7, CADA = 1.7, ANTES = 0.45;
/** Metros a los que un ballestero tira, segundos entre tiros, y velocidad de la flecha. */
const TIRA = 26, RECARGA = 3.6, FLECHAZO = 20;
const ROPA = ['#5a4668', '#6b4a86', '#4c4458'] as const;

/** Casaca acolchada con los colores de Cardo, faja lila y botas. */
const uniforme = (p: { ropa: string; pelo: string }): Ropa => ({
  tela: 'lino', manga: p.ropa, puno: '#3a3140',
  cabeza: [melena(p.pelo, frente(0.17, 0.09, 0.035), 0.009), completar(casco(), 'hierro').scale(0.6, 0.62, 0.7).translate(0, 0.15, 0)],
  ropa: [
    prenda((x, y, z) => (Math.abs(Math.atan2(x, z)) < 0.03 ? '#2f2838' : Math.sin(Math.atan2(x, z) * 16) > 0.86 || Math.sin(y * 62) > 0.9 ? oscurecer(p.ropa, 0.72) : p.ropa), 0.018),
    pieza(new THREE.TorusGeometry(0.155, 0.02, 8, 30), '#c9a5dd', [0, 0.97, 0], [1.05, 0.8, 1.6], [Math.PI / 2, 0, 0]),
  ],
  piernas: [estampa(en(falda(0.165, 0.2, 0.2, 9), [0, 0.96, 0]), oscurecer(p.ropa, 0.85), 0.07), ...pantalon('#3a3140', '#2a2422', 0.34)],
});

/** Uno de la hueste. Nadie sale lastimado: cuando no puede más, se rinde y se va. */
export class Soldado {
  estado: Estado = 'baja';
  saco = false;
  readonly a: Andador;
  vida: number;
  private v: Quien;
  private figura: FiguraPoblador;
  private blanco: Golpeable;
  private bolsa = malla('saco');
  private carga: THREE.Mesh | null = null;
  private get nombre(): string { return this.saco ? 'Se lleva un saco' : this.clase === 'ballestero' ? 'Ballestero de Cardo' : this.clase === 'escalador' ? 'Quien lleva la escalera' : 'Gente de Cardo'; }
  private readonly puesto: THREE.Mesh[];
  private quieto = 0;
  private piensa = Math.random() * 0.5;
  private golpe = 0;
  private t = 0;
  private recarga = 1 + Math.random() * RECARGA;
  private via: { e: Escala; k: number } | null = null;
  private sitio: Subida | null = null;
  private suelo: number;
  constructor(private b: Batalla, private clase: 'infante' | 'ballestero' | 'escalador', readonly n: number, celda: Vec3) {
    const { j } = b, pos = medio(celda);
    this.suelo = pos[1];
    this.a = new Andador([pos[0], pos[1] + ALTO, pos[2]]);
    this.vida = vidaDe(clase, b.nivel);
    const semilla = n * 131 + 17, datos = { ...alguienNuevo([], n, pos, () => 0), semilla };
    this.v = { datos, cuerpo: { pos: this.a.pos, rumbo: 0 } as Quien['cuerpo'], animo: 'llega', rapidez: 0, libre: true };
    this.figura = new FiguraPoblador(this.v, { ...aspecto(datos), ropa: ROPA[n % ROPA.length]!, pinta: uniforme });
    const arma = malla('garrote');
    this.bolsa.position.set(0, 0.95, -0.32); this.bolsa.visible = false;
    this.puesto = [arma, this.bolsa];
    this.figura.objeto.add(this.bolsa);
    this.figura.empunar(arma);
    if (clase === 'escalador') { this.carga = escala(4); this.carga.position.set(-0.3, 1.35, -1.9); this.carga.rotation.x = Math.PI / 2; this.figura.objeto.add(this.carga); }
    j.render.objetos.add(this.figura.objeto);
    const yo = this;
    this.blanco = { radio: 0.65, hostil: true, get nombre() { return yo.nombre; }, centro: () => [this.pos[0], this.pos[1] + 1, this.pos[2]], alGolpear: (_, d, g) => this.recibir(g.dano, d, g.congela), atrapar: (s) => { this.quieto = Math.max(this.quieto, s); }, dormir: (s) => { this.quieto = Math.max(this.quieto, s); } };
    j.golpeables.add(this.blanco);
  }
  get pos(): Vec3 { return this.a.pos; }
  /** Está adentro, peleando o robando. */
  get pelea(): boolean { return this.estado !== 'rinde' && this.estado !== 'fin' && !(this.estado === 'sube' && !this.saco); }
  recibir(dano: number, d: Readonly<Vec3>, congela = 0): void {
    if (!this.pelea) return;
    const { j } = this.b;
    this.vida -= dano; this.golpe = 0; this.quieto = Math.max(this.quieto, 0.55, congela);
    j.render.particulas.estallar([this.pos[0] - 0.5, this.pos[1] + 0.8, this.pos[2] - 0.5], { arriba: '#d8c9a8', lado: '#6b4a86' }, 6);
    if (this.vida > 0) { if (this.estado === 'saquea') { this.estado = 'anda'; this.t = 0; } void d; return; }
    if (this.saco) { this.saco = false; this.bolsa.visible = false; this.b.recuperado(); }
    this.via = null; this.a.ruta = [];
    this.pos[1] = this.estado === 'baja' || this.estado === 'sube' || this.estado === 'trepa' || this.estado === 'salta' ? this.pos[1] : this.suelo;
    this.estado = 'rinde'; this.t = 0;
    j.golpeables.delete(this.blanco);
    this.figura.reaccionar('niega');
    this.b.rindio();
  }
  /** Se acabó: todos abren la sombrilla y se van. */
  retirar(): void { if (!this.pelea) return; this.b.j.golpeables.delete(this.blanco); this.estado = 'sube'; this.t = 0; this.via = null; this.a.ruta = []; this.bolsa.visible = false; this.saco = false; }
  /** La escalera se cayó con gente encima: baja al piso y tarda en reaccionar. */
  caer(e: Escala): void { if (this.via?.e !== e || this.estado !== 'trepa') return; this.via = null; this.a.pos = medio(e.s.base); this.suelo = e.s.base[1]; this.estado = 'anda'; this.quieto = 2.5; this.figura.reaccionar('enoja'); }

  actualizar(dt: number): boolean {
    const { b, a, v } = this, { j } = b, u = j.jugador;
    this.t += dt; this.quieto -= dt; this.recarga -= dt;
    let anima: Quien['animo'] = 'quieto', rapidez = 0;
    if (this.estado === 'baja') {
      anima = 'llega';
      a.pos = [a.pos[0], Math.max(this.suelo, a.pos[1] - BAJA * dt), a.pos[2]];
      if (a.pos[1] <= this.suelo) this.estado = 'anda';
    } else if (this.estado === 'rinde') {
      if (this.t > 1.3) { this.estado = 'fin'; j.render.particulas.estallar([a.pos[0] - 0.5, a.pos[1] + 0.6, a.pos[2] - 0.5], { arriba: '#d6b8ea', lado: '#6b4a86' }, 22); }
    } else if (this.estado === 'sube') {
      anima = 'llega';
      a.pos = [a.pos[0], a.pos[1] + SUBE * dt, a.pos[2]];
      if (this.t > ALTO / SUBE) { this.estado = 'fin'; if (this.saco) { this.saco = false; b.robado(); } }
    } else if (this.quieto <= 0) {
      if (this.estado === 'trepa' || this.estado === 'salta') { anima = 'camina'; rapidez = 1.5; this.cruzar(dt); }
      else if (this.estado === 'saquea') { anima = 'trabaja'; if (this.t > 2.6) this.cargar(); }
      else {
        const cerca = plano(a.pos, u.pos) < PEGA + 0.3 && Math.abs(a.pos[1] - u.pos[1]) < 1.7;
        if (cerca && this.estado === 'anda' && this.clase !== 'escalador') {
          a.rumbo = Math.atan2(u.pos[0] - a.pos[0], u.pos[2] - a.pos[2]);
          a.ruta = []; this.golpe += dt; anima = this.golpe > CADA - ANTES ? 'trabaja' : 'quieto';
          if (this.golpe >= CADA) { this.golpe = 0; b.pegar(a.pos); }
        } else {
          this.golpe = Math.max(0, this.golpe - dt);
          if ((this.piensa -= dt) <= 0) this.pensar();
          const era = a.ruta.length;
          a.avanzar(dt, this.estado === 'huye' ? CARGA : CAMINA);
          this.suelo = a.pos[1];
          if (era) { anima = 'camina'; rapidez = a.rapidez; if (!a.ruta.length) this.llegar(); }
        }
      }
      if (this.clase === 'ballestero' && this.estado === 'anda' && this.recarga <= 0) this.tirar();
    }
    v.animo = anima; v.cuerpo.pos = a.pos; v.cuerpo.rumbo = a.rumbo; v.rapidez = rapidez;
    this.figura.actualizar(v, this.estado === 'anda' ? u.ojos : [1e4, 0, 1e4], false, dt);
    return this.estado !== 'fin';
  }
  private pensar(): void {
    const { b, a } = this, m = b.j.mundo, u = b.j.jugador, de = celdaDe(m, a.pos);
    this.piensa = 0.8 + (this.n % 5) * 0.12;
    if (!de) { this.piensa = 0.4; return; }
    if (this.estado === 'huye') { if (!a.ruta.length) { const p = b.salida(de); a.ruta = p ?? []; if (!p) this.estado = 'sube'; this.t = 0; } return; }
    // Uno de cada tres busca pelea; los demás van a lo suyo.
    if (this.clase === 'infante' && this.n % 3 === 0 && plano(a.pos, u.pos) < 9 && Math.abs(a.pos[1] - u.pos[1]) < 3) { const c = celdaDe(m, u.pos), r = c && caminoA(m, de, c, 350, baranda(m)); if (r) { a.ruta = r.slice(1); return; } }
    if (a.ruta.length) return;
    if (this.clase === 'escalador') {
      this.sitio ??= b.dondeSubir();
      const r = this.sitio && caminoA(m, de, this.sitio.base, 5000, baranda(m));
      if (r) { a.ruta = r.slice(1); if (!a.ruta.length) this.llegar(); } else this.soltarEscalera();
      return;
    }
    if (this.clase === 'infante') {
      const r = b.alTrono(de, this.n);
      if (r) { a.ruta = r; if (!r.length) this.llegar(); return; }
      const e = b.escalaPara(de);
      if (e) { const c = caminoA(m, de, e.s.base, 5000, baranda(m)); if (c) { a.ruta = c.slice(1); this.via = { e, k: 0 }; if (!a.ruta.length) this.llegar(); return; } }
      this.via = null;
    }
    // Sin por dónde entrar, dan vueltas cerca de la muralla.
    const p = b.espera(), r = p && caminoA(m, de, p, 2500, baranda(m));
    this.piensa = 3;
    if (r) a.ruta = r.slice(1);
  }
  private llegar(): void {
    const { b, a } = this;
    if (this.estado === 'huye') { this.estado = 'sube'; this.t = 0; return; }
    if (this.clase === 'escalador') { if (this.sitio && plano(a.pos, medio(this.sitio.base)) < 0.6) { b.apoyar(this.sitio); this.soltarEscalera(); } return; }
    if (this.via?.e.viva && plano(a.pos, medio(this.via.e.s.base)) < 0.6) { this.estado = 'trepa'; this.via.k = 0; return; }
    if (this.clase === 'infante' && plano(a.pos, medio(b.trono)) < 2.4 && Math.abs(a.pos[1] - b.trono[1]) < 2) {
      if (b.quedan <= 0) return;
      this.estado = 'saquea'; this.t = 0;
      a.rumbo = Math.atan2(b.trono[0] + 0.5 - a.pos[0], b.trono[2] + 0.5 - a.pos[2]);
      b.dice('¡Están en el cofre del trono!');
    }
  }
  private soltarEscalera(): void { this.carga?.removeFromParent(); this.carga = null; this.clase = 'infante'; this.piensa = 0.3; }
  private cargar(): void {
    if (!this.b.tomar()) { this.estado = 'anda'; return; }
    this.saco = true; this.bolsa.visible = true; this.estado = 'huye'; this.a.ruta = []; this.piensa = 0;
    sonar({ tono: 988, hasta: 700, dura: 0.2, onda: 'triangle', volumen: 0.1 });
  }
  /** Sube la escalera, pasa por arriba y salta adentro. */
  private cruzar(dt: number): void {
    const { a, via } = this;
    if (!via) { this.estado = 'anda'; return; }
    const { base, cima, adentro } = via.e.s, p = medio(base), q = medio(cima), z = medio(adentro);
    a.rumbo = Math.atan2(q[0] - p[0], q[2] - p[2]);
    if (this.estado === 'trepa') {
      const alto = q[1] - p[1], k = (via.k += (dt * TREPA) / alto);
      a.pos = [p[0] + (q[0] - p[0]) * 0.35, p[1] + alto * Math.min(1, k), p[2] + (q[2] - p[2]) * 0.35];
      if (k >= 1) { this.estado = 'salta'; via.k = 0; }
      return;
    }
    const lejos = plano(q, z) + 0.65, k = (via.k += (dt * 3.4) / (lejos + (q[1] - z[1]) * 0.6)), cae = Math.max(0, k - 0.45) / 0.55;
    a.pos = [p[0] + (z[0] - p[0]) * Math.min(1, k / 0.6), q[1] + (z[1] - q[1]) * Math.min(1, cae * cae), p[2] + (z[2] - p[2]) * Math.min(1, k / 0.6)];
    if (k >= 1) { a.pos = z; this.suelo = z[1]; this.estado = 'anda'; this.via = null; this.piensa = 0; }
  }
  private tirar(): void {
    const { b, a } = this, { j } = b, u = j.jugador;
    this.recarga = 0.6;
    if (plano(a.pos, u.pos) > TIRA || j.salud.vida <= b.minimo || !libre(j.mundo, a.pos, u.pos)) return;
    this.recarga = RECARGA;
    const de: Vec3 = [a.pos[0], a.pos[1] + 1.4, a.pos[2]], error = () => (Math.random() - 0.5) * 1.3;
    a.rumbo = Math.atan2(u.pos[0] - a.pos[0], u.pos[2] - a.pos[2]);
    criaderos.get(j)?.flecha(de, apuntarA(de, [u.pos[0] + error(), u.pos[1] + 1 + error() * 0.5, u.pos[2] + error()], FLECHAZO), 1, 'Te alcanzó una flecha de la hueste.');
    sonar({ tono: 700, hasta: 300, dura: 0.12, onda: 'triangle', volumen: 0.05 });
  }
  liberar(): void {
    this.b.j.golpeables.delete(this.blanco); this.b.j.render.objetos.remove(this.figura.objeto);
    // Las armas y las bolsas se comparten: se sacan antes de soltar la figura.
    for (const m of this.puesto) m.removeFromParent();
    this.carga?.removeFromParent();
    this.figura.liberar();
  }
}

/** Uno de los que mandó la Corona, o de tu gente: sale al cruce de quien haya entrado. */
export class Defensor {
  private readonly cuerpo: Guardia;
  private piensa = 0;
  private espera = 0;
  constructor(private b: Batalla, private puesto: Vec3, n: number, cultura: string) { this.cuerpo = new Guardia(b.j, { cultura: CULTURAS[cultura] ? cultura : Object.keys(CULTURAS)[0]! } as Ciudad, 731 + n * 29, medio(puesto)); this.cuerpo.soltarFarol(); }
  actualizar(dt: number): void {
    const { b, cuerpo: c } = this, m = b.j.mundo;
    this.piensa -= dt; this.espera -= dt;
    let malo: Soldado | null = null, lejos = 20;
    for (const s of b.tropa) if (s.pelea && s.estado !== 'baja' && s.estado !== 'trepa') { const d = plano(s.pos, c.pos) + Math.abs(s.pos[1] - c.pos[1]) * 2 - (s.saco ? 6 : 0); if (d < lejos) { malo = s; lejos = d; } }
    if (malo && plano(malo.pos, c.pos) < 1.9 && Math.abs(malo.pos[1] - c.pos[1]) < 2) {
      c.a.ruta = []; c.mirar(malo.pos);
      if (this.espera <= 0) { this.espera = 1.4; const d = plano(malo.pos, c.pos) || 1; malo.recibir(2, [(malo.pos[0] - c.pos[0]) / d, 0, (malo.pos[2] - c.pos[2]) / d]); c.reaccionar('asiente'); sonar({ tono: 300, hasta: 160, dura: 0.12, onda: 'square', volumen: 0.03 }); }
    } else if (this.piensa <= 0) {
      this.piensa = 0.7;
      const de = celdaDe(m, c.pos), va = malo ? celdaDe(m, malo.pos) : this.puesto, r = de && va && plano(de, va) > 0.5 ? caminoA(m, de, va, 900, baranda(m)) : null;
      if (r) c.a.ruta = r.slice(1);
    }
    c.actualizar(dt, malo ? 4 : 2, !malo);
  }
  liberar(): void { this.cuerpo.liberar(); }
}
