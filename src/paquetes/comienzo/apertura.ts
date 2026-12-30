import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { sonar, tronar } from '../../motor/sonido';
import type { Color, Dialogo, Interactuable, Vec3 } from '../../motor/tipos';
import { FiguraGallina } from '../fauna/dibujo';
import { Agujero, Cabo, cicatriz, Puntadas } from '../nadie/dibujo';
import { acorde, Escena } from '../relatos/historia';
import { senoresDe } from '../senores/reglas';
import { aguja as dibujarAguja, hiloHasta, Mano, puntada, suave, trabas } from './apertura-dibujo';
import { AGUJA, type Apertura, CERRADO, COSER, desde, dondeTila, NADA, PISA, pisoDe, PUNTADAS, puntos, TRABAR, TRABAS } from './apertura-reglas';
import { DICE, GRACIAS, GRITA, REGALO, TOCA, TRABADO, VOZ } from './apertura-textos';
import { LANA, TRONCO } from './reglas';

type Gallina = Parameters<FiguraGallina['actualizar']>[0];
/** Segundos: las puntadas saltan, se abre, sale la mano, cose, se corta el hilo, busca la aguja y se va. */
const ESPERA = 1.6, SALTAN = 2.4, ABRE = 3.9, SALE = 5.4, CORTA = 8, SUELTA = 9.6, FIN = 11;
const SALTOS = 9, ROJOS = Array.from({ length: PUNTADAS }, (): Color => '#c9463d');

/** Los primeros minutos: el piso se descose, alguien enorme no llega a coserlo, y lo termina quien juega. */
export class EscenaInicial {
  private escena: Escena;
  private agujero: Agujero | null = null;
  private mano: Mano | null = null;
  private saltan: { m: THREE.Object3D; pos: THREE.Vector3; t: number }[] = [];
  private suelta = dibujarAguja();
  private cabo = new Cabo(new THREE.MeshLambertMaterial({ color: '#c9463d', emissive: '#4a1512' }), 1.6);
  private traba: THREE.Mesh | null = null;
  private costura: Puntadas | null = null;
  private hilo: ReturnType<typeof hiloHasta> | null = null;
  private miga: { grupo: THREE.Group; figura: FiguraGallina; hebra: Cabo; cae: number; vive: Gallina } | null = null;
  private charla: Interactuable | null = null;
  private t = 0;
  private van = 0;
  private abierto = 0;
  private hecho = new Set<string>();
  private readonly centro: Vec3;
  private readonly pie: Vec3;
  private readonly l: Vec3[];
  private readonly puesto: Vec3 | null;
  readonly retoma: boolean;

  constructor(private j: Juego, private a: Apertura, private cambia: () => void) {
    this.escena = new Escena(j);
    this.centro = [a.sitio[0] + 0.5, a.sitio[1], a.sitio[2] + 0.5];
    this.l = puntos(j.mundo, a);
    this.puesto = dondeTila(j.mundo, a);
    this.retoma = a.paso !== NADA;
    // La aguja cae del lado de quien mira.
    const [x, z] = desde(a, 2.1, 0.9);
    this.pie = [x, pisoDe(j.mundo, x, a.sitio[1], z) ?? a.sitio[1], z];
    // Sin esto la mano se vería entera del otro lado antes de salir.
    j.render.recortable = a.paso === NADA;
    if (a.paso === CERRADO) { this.cerrar(false); return; }
    this.agujero = new Agujero(a.sitio);
    // El dibujo mira hacia x; acá, hacia quien aparece.
    this.agujero.objeto.rotation.y = a.giro - Math.PI / 2;
    this.escena.poner(this.agujero.objeto);
    this.agujero.actualizar(1, 0);
    if (a.paso === NADA) this.preparar();
    else { this.abierto = 1; this.t = FIN; this.colgar(); this.seguir(); }
  }
  /** Dónde espera Tila. Cuando ya está cerrado y quien juega se fue lejos, vuelve a su casa. */
  get tila(): Vec3 | null {
    const { a, j } = this;
    if (a.paso === NADA && this.t <= SALTAN + 1) return null;
    if (a.paso === CERRADO && (this.vuelve ||= !this.recien || Math.hypot(j.jugador.pos[0] - this.centro[0], j.jugador.pos[2] - this.centro[2]) > 24)) return null;
    return this.puesto;
  }
  private vuelve = false;
  private recien = false;
  /** Cuántas puntadas van, para la barra. */
  get cosidas(): number { return this.van; }

  private una(que: string, hacer: () => void): void { if (!this.hecho.has(que)) { this.hecho.add(que); hacer(); } }
  private preparar(): void {
    const { j, a } = this, [ox, oz] = [j.jugador.pos[0], j.jugador.pos[2]], d = Math.hypot(ox - this.centro[0], oz - this.centro[2]);
    for (let i = 0; i < SALTOS; i++) {
      const [x, z] = desde(a, d - 1.6 - (i * (d - 2.2)) / (SALTOS - 1), 0), y = pisoDe(j.mundo, x, a.sitio[1], z, 3);
      if (y === null) continue;
      const m = this.escena.poner(puntada());
      m.position.set(x, y, z); m.rotation.y = a.giro + Math.PI / 2;
      this.saltan.push({ m, pos: m.position.clone(), t: ESPERA + (i * (SALTAN - 0.3)) / SALTOS });
    }
    const mano = (this.mano = new Mano());
    mano.objeto.position.set(...this.centro); mano.objeto.rotation.y = a.giro;
    this.escena.poner(mano.objeto);
    this.escena.poner(this.cabo.objeto).visible = false;
  }
  private colgar(): void {
    const grupo = new THREE.Group(), figura = new FiguraGallina(1), hebra = new Cabo(new THREE.MeshLambertMaterial({ color: '#efe3c8' }), 1.2), [x, z] = desde(this.a, 0.35, -1.55);
    grupo.add(figura.objeto); grupo.position.set(x, this.a.sitio[1] + 1.5, z);
    this.escena.poner(grupo); this.escena.poner(hebra.objeto);
    this.miga = { grupo, figura, hebra, cae: 0, vive: { cuerpo: { pos: [0, 0, 0], vel: [0, 0, 0], rumbo: 0 }, animo: 'huye' } as unknown as Gallina };
  }
  /** Deja puesto lo que corresponde a este paso. */
  private seguir(): void {
    const { a, j } = this;
    this.escena.callar(this.charla); this.charla = null;
    const usar = (rotulo: string, nombre: string, radio: number, centro: Vec3, alUsar: () => void): void => { this.charla = this.escena.charla({ rotulo, nombre, radio, centro: () => centro, alUsar }); };
    if (a.paso === AGUJA) {
      this.clavar(1);
      usar('Agarrar la aguja', 'Una aguja enorme', 0.9, [this.pie[0], this.pie[1] + 0.7, this.pie[2]], () => { this.escena.sacar(this.suelta); acorde(392, 587); j.avisar(TOCA, 7000); this.pasa(TRABAR); });
    }
    if (a.paso === TRABAR) usar('Trabar el agujero', 'El agujero', 1.5, [this.centro[0], this.centro[1] + 1.2, this.centro[2]], () => {
      const n = j.registro.num(TRONCO), falta = TRABAS - j.inventario.cuentaDe(TRONCO);
      if (falta > 0) return j.avisar(`${falta === 1 ? 'Falta 1 tronco' : `Faltan ${falta} troncos`} para trabarlo. Apuntá al tronco de un árbol y mantené el clic izquierdo.`, 2500);
      if (!j.inventario.gastar(n, TRABAS)) return;
      j.render.particulas.estallar([this.centro[0], this.centro[1] + 0.3, this.centro[2]], j.registro.def(n), 26);
      [150, 130, 110].forEach((tono, i) => sonar({ tono, hasta: 60, dura: 0.16, onda: 'square', volumen: 0.06, demora: i * 0.16 }));
      j.avisar(TRABADO, 7000);
      this.pasa(COSER);
    });
    if (a.paso === COSER) {
      this.van = 0;
      this.traba = this.escena.poner(trabas());
      this.traba.position.set(...this.centro); this.traba.rotation.y = a.giro;
      this.costura = new Puntadas(this.l, ROJOS, 0);
      this.escena.poner(this.costura.objeto);
    }
  }
  private pasa(paso: number): void { this.a.paso = paso; this.seguir(); this.cambia(); }

  /** La aguja, clavada en el piso. `k`: de 0, en el aire, a 1. */
  private clavar(k: number, de?: Vec3): void {
    const o = this.suelta, [x, y, z] = this.pie, t = suave(k) * k;
    if (!o.parent) this.escena.poner(o);
    o.position.set((de?.[0] ?? x) + (x - (de?.[0] ?? x)) * k, (de?.[1] ?? y) + (y - 0.35 - (de?.[1] ?? y)) * t, (de?.[2] ?? z) + (z - (de?.[2] ?? z)) * k);
    o.rotation.set(0.2 + (1 - k) * 5, 0, -0.16 + (1 - k) * 1.5);
  }
  private temblar(cuanto: number): void { this.j.render.cuerpo?.sacudir(Math.random() < cuanto ? 1 : -1); }

  /** La aparición. */
  private mostrar(dt: number): void {
    const { j, a, mano } = this, t = (this.t += dt), [x, y, z] = this.centro;
    for (const s of this.saltan) {
      const k = t - s.t;
      if (k < 0) { if (k > -0.35) s.m.position.y = s.pos.y + Math.sin(k * 60) * 0.02; continue; }
      if (s.m.visible && k < 0.05) this.una(`salta${s.t}`, () => { sonar({ tono: 320 + s.t * 190, hasta: 900, dura: 0.07, onda: 'triangle', volumen: 0.1 }); sonar({ tono: 90, hasta: 50, dura: 0.12, onda: 'square', volumen: 0.04 }); });
      s.m.position.y = s.pos.y + k * 4.6 - k * k * 6; s.m.rotation.x = k * 9; s.m.rotation.z = k * 5;
      s.m.visible = k < 0.8;
    }
    if (t > SALTAN + 1) {
      this.una('abre', () => { tronar(30); this.temblar(0.5); j.render.particulas.estallar([x, y + 0.6, z], { arriba: '#efe3c8', lado: '#c9463d' }, 60); this.colgar(); });
      this.abierto = suave((t - SALTAN - 1) / (ABRE - SALTAN));
    }
    if (!mano) return;
    const sale = t < SUELTA ? (t - ABRE) / (SALE - ABRE) : 1 - (t - SUELTA) / (FIN - SUELTA), cose = Math.max(0, Math.min(t, CORTA) - SALE) * 0.8 + (t > CORTA ? (t - CORTA) * 0.5 : 0), abre = suave((t - CORTA) / 0.5);
    mano.actualizar(sale, cose, abre, t < CORTA);
    if (t > ABRE) this.una('sale', () => { [98, 147, 196].forEach((tono, i) => sonar({ tono, dura: 1.6, onda: 'sine', volumen: 0.07, demora: i * 0.12 })); this.temblar(0.5); });
    if (t > SALE && t < CORTA) {
      // El hilo tironea desde el otro lado.
      const o = mano.ojo(), [bx, bz] = desde(a, -0.1, -1.2);
      this.cabo.objeto.visible = true; this.cabo.tender([bx, y + 0.5, bz], o);
      this.una(`punto${Math.floor((t - SALE) / 0.65)}`, () => sonar({ tono: 520, hasta: 340, dura: 0.14, onda: 'triangle', volumen: 0.05 }));
    }
    if (t >= CORTA) {
      this.una('corta', () => { this.cabo.objeto.visible = false; sonar({ tono: 1400, hasta: 180, dura: 0.22, onda: 'sawtooth', volumen: 0.09 }); this.temblar(0.5); this.cae = mano.ojo(); });
      this.clavar(Math.min(1, (t - CORTA) / 0.7), this.cae ?? undefined);
    }
    if (t > CORTA + 0.7) this.una('clava', () => { sonar({ tono: 880, hasta: 860, dura: 0.7, onda: 'triangle', volumen: 0.07 }); j.avisar(VOZ, 6500); });
    if (t < FIN) return;
    this.escena.sacar(mano.objeto); mano.liberar(); this.mano = null;
    j.render.recortable = false;
    this.escena.sacar(this.cabo.objeto);
    for (const s of this.saltan) this.escena.sacar(s.m);
    this.saltan = [];
    this.pasa(AGUJA);
    this.hablar(GRITA, [{ texto: '¡Voy!' }]);
  }
  private cae: Vec3 | null = null;
  private hablar(parrafos: readonly string[], opciones: Dialogo['opciones']): void { this.j.hablar({ nombre: 'Tila', color: '#ffd36b', oficio: 'tu vecina', parrafos: [...parrafos], opciones, vive: (dt) => this.mover(dt) }); }

  /** Lo que se mueve siempre, también durante una charla. */
  private mover(dt: number): void {
    this.agujero?.actualizar(dt, this.abierto);
    const m = this.miga;
    if (!m) return;
    m.figura.actualizar(m.vive, dt);
    const s = performance.now() / 1000, p = m.grupo.position;
    if (!m.cae) {
      const [x, z] = desde(this.a, 0.3, -1.55), alto = (0.55 + 0.95 * this.abierto) + Math.sin(s * 1.7) * 0.06;
      p.set(x + Math.sin(s * 2.3) * 0.08, this.a.sitio[1] + alto, z);
      m.grupo.rotation.set(Math.PI * 0.86, s * 0.9, Math.sin(s * 5) * 0.16);
      const [bx, bz] = desde(this.a, 0, -1.2);
      m.hebra.tender([p.x, p.y - 0.02, p.z], [bx, this.a.sitio[1] + 0.3 + 2.2 * this.abierto, bz]);
      return;
    }
    m.cae += dt;
    m.hebra.objeto.visible = false;
    const [x, z] = desde(this.a, 1.9, -2), piso = pisoDe(this.j.mundo, x, this.a.sitio[1], z) ?? this.a.sitio[1], k = Math.min(1, m.cae / 0.8);
    p.set(p.x + (x - p.x) * k, piso + (1 - k) * 1.4 + Math.sin(k * Math.PI) * 0.6, p.z + (z - p.z) * k);
    m.grupo.rotation.set((1 - k) * Math.PI * 0.86, this.a.giro, 0);
    if (k === 1) (m.vive as { animo: string }).animo = Math.sin(s * 0.4) > 0 ? 'come' : 'quieta';
  }

  /** Cerrado: queda la costura, y el hilo suelto que lleva a Retal. */
  private cerrar(recien: boolean): void {
    const { j, a } = this;
    // Miga se queda a vivir ahí.
    if (!recien) { this.colgar(); this.miga!.cae = 1; }
    this.recien = recien;
    if (!recien) { this.costura = cicatriz(this.l, ROJOS); this.escena.poner(this.costura.objeto); }
    const va = senoresDe(j)?.sitio('costura');
    if (va && !senoresDe(j)!.conoce('costura')) { const u = this.l[PUNTADAS - 1]!; this.hilo = this.escena.poner(hiloHasta([u[0], u[1] + 0.1, u[2]], [va[0] + 0.5, va[1] + 3.4, va[2] + 0.5])); }
    if (!recien) return;
    a.paso = CERRADO;
    if (this.agujero) { this.escena.sacar(this.agujero.objeto); this.agujero = null; }
    if (this.miga) this.miga.cae = 0.001;
    j.render.particulas.estallar([this.centro[0], this.centro[1] + 0.6, this.centro[2]], { arriba: '#c9463d', lado: '#ffd36b' }, 70);
    acorde(392, 523, 659, 784, 1047);
    j.inventario.sumar(j.registro.num(LANA), 4);
    this.cambia();
    this.hablar([...GRACIAS, REGALO], [{ texto: 'Voy a ver a Retal' }]);
  }
  private coser(dt: number): void {
    const [x, y, z] = this.j.jugador.pos, p = this.l[this.van];
    this.costura!.actualizar(dt, this.van, this.j.jugador.pos);
    if (!p || Math.hypot(p[0] - x, p[2] - z) > PISA || Math.abs(p[1] - y) > 2) return;
    this.van++;
    this.abierto = 1 - this.van / PUNTADAS;
    sonar({ tono: 330 * 1.122 ** (this.van * 2), dura: 0.3, onda: 'triangle', volumen: 0.09 });
    this.j.render.particulas.estallar([p[0], p[1] + 0.2, p[2]], { arriba: '#c9463d', lado: '#efe3c8' }, 12);
    // Los troncos se van con el agujero que sostenían.
    if (this.traba) { this.traba.scale.y = Math.max(0.05, this.abierto); if (this.van === PUNTADAS) { this.escena.sacar(this.traba); this.traba = null; } }
    this.cambia();
    if (this.van === PUNTADAS) { this.costura!.actualizar(0, this.van, null); this.cerrar(true); }
  }

  actualizar(dt: number): void {
    const { a, j } = this;
    if (a.paso === NADA) this.mostrar(dt);
    else if (a.paso === COSER) this.coser(dt);
    this.mover(dt);
    if (this.hilo) {
      this.hilo.material.emissive.set('#c9463d').multiplyScalar(0.42 + Math.sin(performance.now() / 420) * 0.16);
      if (senoresDe(j)?.conoce('costura')) { this.escena.sacar(this.hilo); this.hilo.geometry.dispose(); this.hilo.material.dispose(); this.hilo = null; }
    }
  }
  /** Lo que dice Tila si se le habla en el medio. */
  dice(): string[] | null { return DICE[this.a.paso] ?? null; }
  limpiar(): void { this.j.render.recortable = false; this.escena.limpiar(); this.mano?.liberar(); this.costura?.liberar(); }
}
