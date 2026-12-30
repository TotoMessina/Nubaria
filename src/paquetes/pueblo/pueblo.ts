import type { Juego } from '../../motor/juego';
import { LUZ_FUERTE, type Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Persona, Vec3 } from '../../motor/tipos';
import { celdaDe } from './caminos';
import type { Casa } from './casas';
import { bolsaDe, CAPACIDAD, comer, CON_HAMBRE, ENTRA, LABORES, meter, nuevoDia, PARA_MOLER, porciones, posible, PROPIOS, RITMO, SALE, total, trabajar, type Parada } from './economia';
import type { Convivencia } from './convivencia';
import type { Familia } from './familia';
import { esLargo, gestoDeOficio } from '../habitantes/gestos';
import { FiguraPoblador } from './figura';
import { alguienNuevo, aspecto, oficioDe, regaloDe, type Datos } from './gente';
import { acercar, AMIGOS, arrimar, buscar, deAlguien, enamorado, recordar, type Estado, type Situacion } from './lazos';
import { Poblador, type Entorno } from './poblador';
import { ALMACEN, biomaDe, CAMA, ESTANDARTE, MERCADO, MUELLE, otroNombre, productos, PUERTA, puebloDe, PUESTO, type DatosPueblo, type DatosReino } from './reino';
import { CATEGORIAS, censar, FALTAS, igual, MAX_COLONIA, MAX_GENTE, muebles, nivelDe, PACIENCIA, repartir, repartirPuestos } from './registro';
import { puenteDe, type Puente } from './puente';
import type { Puerto } from './rutas';
import { soles, tratos } from './tratos';
import { AMIGO, corazones, esNino, GANAS, gustoDe, idDe, juntar, lugares, querer } from './vida';

/** Segundos hasta que llega alguien cuando hay una cama libre: la primera vez, y después. */
const PRIMERO = 15, SIGUIENTE = 60;
/** Cada cuánto se vuelven a mirar las casas aunque no haya cambiado nada. */
const REVISA = 4;
/** Metros hasta los que se dibuja la gente. */
const SE_VE = 75;
/** Segundos que dura una fiesta, y cada cuánto hay fuegos artificiales. */
const FIESTA = 60, FUEGOS = 1.3;
/** Metros a los que dos vecinos quietos se ponen a charlar, y cada cuánto se mira quién está con quién. */
const JUNTOS = 2.6, MIRA = 1;
const COLORES = ['#ffd36b', '#ff7d8f', '#8fd6cb', '#b7a6f2', '#ffb27a'] as const;

export const plural = (n: number, uno: string, muchos = `${uno}s`): string => `${n} ${n === 1 ? uno : muchos}`;

/** Muestra por dónde está abierta una casa. */
export const senalar = (j: Juego, p: Vec3): void => j.render.particulas.estallar(p, { arriba: '#ffd36b', lado: '#ff7d61' }, 40);

/** Un pueblo en marcha: su gente, sus casas y su trabajo. Lo que se guarda está en `g`. */
export class Pueblo {
  /** Segundos hasta volver a mirar las casas. */
  revisa = 0;
  vecinos: { p: Poblador; figura: FiguraPoblador; charla: Interactuable }[] = [];
  /** Dónde está su muelle, si tiene uno a cielo abierto. */
  muelle: Vec3 | null = null;
  bioma = '';
  private espera = PRIMERO;
  private casas: Casa[] = [];
  private libres: Vec3[] = [];
  puestos: Vec3[] = [];
  private almacenes = 0;
  /** Lo que queda de fiesta. */
  private fiesta = 0;
  /** Las camas de la casa de quien juega, si está en este pueblo y terminada. */
  casaMia: Vec3[] | null = null;
  /** Por qué está parado cada uno, si lo está. */
  private paradas = new Map<number, Parada | 'camino'>();
  /** Lo que cuenta quien hace un trabajo que le dio otro paquete. */
  private encargos = new Map<number, string>();
  /** Con quién está cada uno ahora, y los pares que ya charlaron hoy. */
  private companias = new Map<number, { con: Poblador; estado: Estado }>();
  private charlaron = new Set<string>();
  private mirar = 0;

  constructor(j: Juego, readonly g: DatosPueblo, private reino: DatosReino, private r: Registro, private familia: Familia, private convivencia: Convivencia) {
    for (const d of g.gente) this.sumar(j, d);
  }
  private num(id: string): number { return this.r.num(id); }
  get capital(): boolean { return this.reino.pueblos[0] === this.g; }
  get cupo(): number { return this.almacenes * CAPACIDAD; }
  get tope(): number { return this.capital ? MAX_GENTE : MAX_COLONIA; }
  /** Para los barcos: su almacén, si se puede llegar. */
  get puerto(): Puerto | null { return this.muelle && this.g.estandarte ? { deposito: this.g.deposito, cupo: this.cupo, vecinos: this.g.gente.length } : null; }
  get productos(): string[] { return productos(this.g, this.bioma); }

  /* ---- Gente ---- */
  private hablar(j: Juego, p: Poblador): void {
    const { g } = this;
    const d = p.datos, o = oficioDe(d), nino = esNino(d), voz = (280 + (d.semilla % 13) * 24) * (nino ? 1.6 : 1);
    if (p.animo === 'duerme') return j.avisar(`${d.nombre} duerme. Mejor volver de día.`, 2500);
    p.atender();
    [1, 1.15, 0.9].forEach((k, i) => sonar({ tono: voz * k, dura: 0.07, onda: 'triangle', volumen: 0.05, demora: i * 0.09 }));
    const parrafos: string[] = [], regalo = d.regalo ? undefined : regaloDe(this.r, d);
    if (!d.regalo) {
      parrafos.push(`Soy ${d.nombre}. Vi tu estandarte desde lejos y pensé: ahí hay lugar para alguien más. Lo mío es ${o.nombre}.`);
      d.regalo = true;
      if (regalo) {
        j.inventario.sumar(this.num(regalo[0]), regalo[1]);
        parrafos.push(`Tomá, lo traje para ayudar. (Recibiste ${regalo[1]} × ${this.r.def(this.num(regalo[0])).nombre})`);
      }
    }
    const vida = this.familia.charla(j, d);
    if (nino) return j.hablar({ nombre: d.nombre, color: '#ffd9a0', avance: vida.avance, parrafos: [...vida.parrafos, ...(d.cama ? [] : ['No tengo cama. ¿Dónde duermo?'])], opciones: [{ texto: 'Portate bien' }, ...vida.opciones] });
    // La primera charla es para presentarse.
    const entre = regalo || !parrafos.length ? this.convivencia.charla(j, this, d) : { parrafos: [], opciones: [] };
    if (vida.parrafos.length) parrafos.push(...vida.parrafos); else if (parrafos.length < 1) { const dichos = [...o.dice, ...(puenteDe(j).estilo?.dice(g) ?? [])]; parrafos.push(dichos[Math.floor(Math.random() * dichos.length)]!); }
    parrafos.push(...entre.parrafos);
    if (!entre.parrafos.length && (!d.cama || g.gente.length < 2 || corazones(d) < 1)) parrafos.push(!d.cama ? 'Me quedé sin casa. Puedo aguantar un día, pero no mucho más.'
      : g.gente.length < 2 ? 'La casa es cómoda. Lo que falta son vecinos: con otra cama, alguien más se anima.'
        : `Me gusta vivir en ${g.nombre}. Ya somos ${g.gente.length}, y con vos, ${g.gente.length + 1}.`);
    const t = tratos(j, g, this.reino, this.cupo), l = LABORES[d.oficio]!, para = this.paradas.get(d.id);
    parrafos.push(!this.almacenes ? 'Con un almacén tendríamos dónde guardar lo que hagamos entre todos.' : !d.puesto ? `${t.labor(d)} Sólo me falta un puesto de trabajo.`
      : para === 'camino' ? 'Quiero trabajar, pero no encuentro cómo llegar a mi puesto.' : para === 'lleno' ? 'Paré porque en el almacén no entra nada más.'
        : para === 'material' ? `Estoy de brazos cruzados: en el almacén falta ${Object.keys(l.usa!).filter((id) => (g.deposito[id] ?? 0) < l.usa![id]!).map((id) => this.r.def(this.num(id)).nombre.toLowerCase()).join(' y ')}.`
          : g.hambre ? 'Hoy no alcanzó la comida, y con la panza vacía se trabaja a media máquina.' : this.encargos.get(d.id) ?? t.labor(d));
    j.hablar({ nombre: d.nombre, color: '#ffd9a0', oficio: `Trabaja en ${o.nombre}`, avance: vida.avance, parrafos, opciones: [{ texto: 'Hasta luego' }, ...entre.opciones, ...vida.opciones, ...puenteDe(j).charla.flatMap((f) => f(j, d)), ...t.mejoras(d)] });
  }
  /** Quién es, para tratarlo. */
  private persona(p: Poblador, figura: FiguraPoblador): Persona {
    const d = p.datos, { vida, lazos } = this.reino, { g, convivencia } = this;
    return {
      id: idDe(d), semilla: d.semilla, get nino() { return esNino(d); }, get pareja() { return vida.pareja === d.id; }, get amistad() { return d.amistad; }, querer: (k) => querer(d, k),
      get disponible() { return !esNino(d) && !d.hijo && (vida.pareja === d.id || (vida.pareja === null && !enamorado(lazos, d.id))); },
      get pena() { return convivencia.celosos.has(d.id) ? 'celos' as const : !d.cama ? 'techo' as const : g.hambre ? 'hambre' as const : deAlguien(lazos, d.id).some((l) => l.estado === 'pelea') ? 'pelea' as const : undefined; },
      get ocupado() { return p.animo === 'duerme' || p.animo === 'llega' || !!d.viaja; },
      regalar: (j) => this.familia.regalar(j, d), atender: () => p.atender(), reaccionar: (r) => figura.reaccionar(r),
    };
  }
  private sumar(j: Juego, d: Datos): Poblador {
    const p = new Poblador(d), figura = new FiguraPoblador(p, puenteDe(j).estilo?.visto(d, this.g)), charla: Interactuable = { get radio() { return d.viaja ? 0 : 0.7; }, get nombre() { return d.nombre; }, get rotulo() { return `Hablar con ${d.nombre}`; }, centro: () => p.centro, alUsar: (juego) => this.hablar(juego, p), persona: this.persona(p, figura) };
    this.vecinos.push({ p, figura, charla });
    j.render.objetos.add(figura.objeto);
    j.interactuables.add(charla);
    return p;
  }
  /** Todos se visten según el estilo del pueblo. */
  revestir(j: Juego): void { for (const { p, figura } of this.vecinos) figura.vestir(puenteDe(j).estilo?.visto(p.datos, this.g) ?? aspecto(p.datos)); }
  private sacar(j: Juego, d: Datos): void {
    const { g } = this;
    const v = this.vecinos.find((x) => x.p.datos === d);
    if (v) { j.render.objetos.remove(v.figura.objeto); v.figura.liberar(); j.interactuables.delete(v.charla); }
    this.vecinos = this.vecinos.filter((x) => x !== v);
    this.paradas.delete(d.id);
    this.encargos.delete(d.id);
    g.gente = g.gente.filter((x) => x !== d);
  }
  /** Cambia de pueblo con todo lo suyo. */
  mudarA(j: Juego, d: Datos, otro: Pueblo): void { this.sacar(j, d); Object.assign(d, { cama: null, puesto: null, pos: otro.puertaMia() }); otro.sumarFamilia(j, d); }
  sumarFamilia(j: Juego, d: Datos): void {
    this.g.gente.push(d);
    this.sumar(j, d);
    this.revisar(j);
    this.festejar(j);
  }
  /** Dónde aparece quien llega a tu casa. */
  puertaMia(): Vec3 { const [x, y, z] = this.reino.miCama ?? this.g.estandarte!; return [x + 0.5, y, z + 0.5]; }
  enCasaMia(d: Datos): boolean { return !!this.casaMia?.some((c) => igual(c, d.cama)); }
  /** Hay una cama para alguien más de la familia. Si la usa un vecino, se muda a la que esté libre. */
  get hayLugar(): boolean { return !!this.casaMia && this.libres.length > 0 && lugares(this.casaMia, this.g.gente, this.reino.miCama, this.reino.vida).length > 0; }
  /** La comida de la fiesta. */
  convidar(): void { comer(this.g.deposito, this.g.gente.length); }
  festejo(j: Juego): void { this.fiesta = FIESTA; j.eventos.emitir('contadores', undefined); }
  private fuegos(j: Juego, dt: number): void {
    const antes = Math.floor(this.fiesta / FUEGOS), e = this.g.estandarte;
    if ((this.fiesta -= dt) <= 0 || !e || Math.floor(this.fiesta / FUEGOS) === antes) return;
    const a = Math.random() * Math.PI * 2, color = () => COLORES[Math.floor(Math.random() * COLORES.length)]!, d = 1 + Math.random() * 3;
    j.render.particulas.estallar([e[0] + Math.cos(a) * d, e[1] + 4 + Math.random() * 3, e[2] + Math.sin(a) * d], { arriba: color(), lado: color() }, 45);
    const lejos = Math.hypot(e[0] - j.jugador.pos[0], e[2] - j.jugador.pos[2]);
    if (lejos < 40) sonar({ tono: 180 + Math.random() * 500, hasta: 90, dura: 0.3, onda: 'triangle', volumen: 0.07 / (1 + lejos * 0.08) });
  }
  /** Un lugar a cielo abierto cerca del estandarte, para bajar. */
  private pista(m: Mundo, [x, y, z]: Vec3): Vec3 | null {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, d = 2 + Math.random() * 6, px = Math.floor(x + Math.cos(a) * d), pz = Math.floor(z + Math.sin(a) * d), cima = m.cima(px, pz);
      if (cima >= 0 && Math.abs(cima + 1 - y) <= 3) return [px + 0.5, cima + 1, pz + 0.5];
    }
    return null;
  }
  private recibir(j: Juego): void {
    const { g } = this;
    const l = this.pista(j.mundo, g.estandarte!);
    if (!l) { this.espera = 5; return; }
    const d = alguienNuevo(g.gente, this.reino.proximo++, [l[0], l[1] + 15, l[2]], Math.random);
    if (!posible(this.r, d.oficio)) d.oficio = 'carpinteria';
    d.cama = this.libres.shift()!;
    g.gente.push(d);
    this.sumar(j, d).llegar(d.pos);
    recordar(this.reino.lazos, { quien: d.id, pueblo: g.id, tipo: 'casa', que: '', dia: this.reino.vida.dia });
    this.espera = SIGUIENTE;
    j.avisar(`¡Alguien baja del cielo con una sombrilla! ${d.nombre} viene a vivir a ${g.nombre}.`, 6000);
    [523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.5, volumen: 0.07, demora: i * 0.12 }));
    this.festejar(j);
    j.eventos.emitir('contadores', undefined);
    j.guardar();
  }
  private festejar(j: Juego): void {
    const { g } = this;
    const n = nivelDe(g.gente.length);
    if (n <= g.nivel) return;
    g.nivel = n;
    const c = CATEGORIAS[n]!, premio = this.capital ? c.premio.filter(([id]) => this.r.existe(id)) : [], [x, y, z] = j.jugador.pos;
    premio.forEach(([id, k], i) => j.caidos.soltar(this.num(id), k, [x, y + 1.6, z], [Math.cos(i * 2.1) * 2, 3, Math.sin(i * 2.1) * 2], 1));
    if (g.estandarte) j.render.particulas.estallar([g.estandarte[0], g.estandarte[1] + 2, g.estandarte[2]], { arriba: '#f0c65a', lado: '#8f2f3c' }, 60);
    if (n > 1) j.avisar(`${g.nombre} ya es ${c.nombre === 'Pueblo' ? 'un pueblo' : `una ${c.nombre.toLowerCase()}`}. ${this.capital ? 'Entre todos te dejaron algo.' : `Celebran con ${soles(c.desde * 5)} para el reino.`}`, 6500);
    if (!this.capital) this.reino.soles += c.desde * 5;
    [392, 523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.08, demora: i * 0.13 }));
  }

  /** Vuelve de viaje, bajando con su sombrilla. */
  vuelve(j: Juego, id: number): void {
    const v = this.vecinos.find((x) => x.p.datos.id === id), l = this.g.estandarte && this.pista(j.mundo, this.g.estandarte);
    if (!v) return;
    v.p.datos.viaja = false;
    if (l) v.p.llegar([l[0], l[1] + 12, l[2]]);
  }

  /* ---- Entre vecinos ---- */
  private get presentes(): Datos[] { return this.g.gente.filter((d) => !d.viaja); }
  private casaDe(d: Datos): Casa | undefined { return this.casas.find((c) => !c.falta && c.camas.some((q) => igual(q, d.cama))); }
  situacion(j: Juego): Situacion {
    const { g } = this, m = j.mundo, { luces } = m;
    return {
      pueblo: g.id, dia: this.reino.vida.dia, gente: this.presentes.filter((d) => (d.edad ?? 0) >= 0), pareja: this.reino.vida.pareja, reservados: puenteDe(j).reservados, hambre: g.hambre, porciones: porciones(g.deposito), deposito: g.deposito, hayAlmacen: this.almacenes > 0,
      gusto: (d) => gustoDe(d, (id) => this.r.existe(id)),
      material: (d) => { const usa = LABORES[d.oficio]?.usa; return usa && this.paradas.get(d.id) === 'material' ? Object.fromEntries(Object.entries(usa).filter(([id, k]) => (g.deposito[id] ?? 0) < k)) : null; },
      mismaCasa: (a, b) => { const c = this.casaDe(a); return !!c && c === this.casaDe(b); },
      oscura: (d) => {
        const c = this.casaDe(d);
        if (!c?.puertas.length) return false;
        // La lámpara de adentro no cuenta: tiene que haber una del lado de afuera.
        const adentro = (i: number) => { const [x, y, z] = m.posicion(i); return [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, e]) => c.celdas.has(m.indice(x + a!, y + b!, z + e!))); };
        return ![...luces].some(([i, l]) => l.radio >= LUZ_FUERTE && c.puertas.some(([x, y, z]) => Math.hypot(l.pos[0] - x - 0.5, l.pos[1] - y - 1, l.pos[2] - z - 0.5) < l.radio) && !adentro(i));
      },
    };
  }
  /** Los amigos se buscan y charlan; los que se pelearon se dan la espalda. */
  private juntarse(j: Juego): void {
    const l = this.vecinos.filter((v) => !v.p.datos.viaja), g = this.reino.lazos;
    this.companias.clear();
    for (const { p } of l) { p.amigos = []; p.evita = []; }
    const pares = l.flatMap(({ p: a }, i) => l.slice(i + 1).flatMap(({ p: b }) => { const x = buscar(g, a.datos.id, b.datos.id); return x && (x.estado !== 'nada' || x.puntos >= AMIGOS) ? [{ a, b, x }] : []; }));
    for (const { a, b, x } of pares) {
      const pelea = x.estado === 'pelea', cual = pelea ? 'evita' : 'amigos', pa = a.cuerpo.pos, pb = b.cuerpo.pos;
      a[cual] = [...a[cual], pb];
      b[cual] = [...b[cual], pa];
      if (a.animo !== 'quieto' || b.animo !== 'quieto' || Math.hypot(pa[0] - pb[0], pa[2] - pb[2]) > JUNTOS || Math.abs(pa[1] - pb[1]) > 2) continue;
      const ya = this.companias.get(a.datos.id) ?? this.companias.get(b.datos.id);
      if (ya) continue;
      this.companias.set(a.datos.id, { con: b, estado: x.estado });
      this.companias.set(b.datos.id, { con: a, estado: x.estado });
      if (pelea) { if (Math.random() < 0.2) j.render.particulas.estallar([pa[0] - 0.5, pa[1] + 1.5, pa[2] - 0.5], { arriba: '#6d6a72', lado: '#3f3d44' }, 4); continue; }
      if (x.estado !== 'nada' && Math.random() < 0.3) j.render.particulas.estallar([(pa[0] + pb[0]) / 2 - 0.5, pa[1] + 1.4, (pa[2] + pb[2]) / 2 - 0.5], { arriba: '#ff7d8f', lado: '#ffd0d6' }, 4);
      const par = `${x.a}-${x.b}`;
      if (!this.charlaron.has(par)) { this.charlaron.add(par); acercar(x, 2); }
    }
  }

  /* ---- Trabajo ---- */
  private producir(j: Juego, p: Poblador, dt: number): void {
    const { g } = this;
    const d = p.datos;
    if (p.sinPaso && d.puesto) this.paradas.set(d.id, 'camino'); else if (this.paradas.get(d.id) === 'camino') this.paradas.delete(d.id);
    if (p.animo !== 'trabaja' || !this.almacenes) return;
    let faena: ReturnType<Puente['faena'][number]>;
    for (const f of puenteDe(j).faena) if ((faena = f(j, this, d)) !== undefined) break;
    const cuenta = typeof faena === 'string' ? faena : faena?.dice;
    if (cuenta) this.encargos.set(d.id, cuenta); else this.encargos.delete(d.id);
    if (typeof faena === 'string') { this.paradas.delete(d.id); return; }
    const { hizo, parada } = trabajar(d, g.deposito, this.cupo, dt * RITMO[d.nivel]! * (g.hambre ? CON_HAMBRE : 1) * (corazones(d) >= AMIGO ? GANAS : 1), this.bioma, faena);
    if (parada) this.paradas.set(d.id, parada); else this.paradas.delete(d.id);
    if (!hizo) return;
    if (d.oficio === 'huerta' && d.vuelta % 2 === 0 && total(g.deposito) + total(PARA_MOLER) <= this.cupo && g.gente.some((x) => x.oficio === 'molino' && x.puesto)) meter(g.deposito, PARA_MOLER);
    j.eventos.emitir('contadores', undefined);
    const [x, y, z] = d.puesto!, lejos = Math.hypot(x - j.jugador.pos[0], z - j.jugador.pos[2]);
    if (lejos > 14) return;
    j.render.particulas.estallar([x, y + 0.7, z], this.r.def(this.num(Object.keys({ ...hizo, ...faena?.usa })[0]!)), 8);
    sonar({ tono: 420, hasta: 560, dura: 0.12, onda: 'triangle', volumen: 0.06 / (1 + lejos * 0.2) });
  }
  abrirMercado(): void {
    const { g, reino } = this, mias = this.productos;
    const lejanas = [...new Set(reino.pueblos.filter((p) => p !== g).flatMap((p) => p.gente.length ? this.deOtro(p) : []))].filter((id) => !mias.includes(id));
    g.mercado = nuevoDia(this.r, g.gente.filter((d) => d.puesto).map((d) => d.oficio), Math.random, g.mercado?.pedidos, lejanas);
    g.mercado.bolsa = bolsaDe(g.gente.length);
  }
  /** Lo que sale en otro pueblo. Lo completa el reino, que conoce la tierra de cada uno. */
  deOtro: (p: DatosPueblo) => string[] = () => [];
  /** Lo que pasa cada mañana. */
  amanecer(j: Juego): void {
    const { g } = this;
    this.charlaron.clear();
    if (!g.estandarte) return;
    if (g.gente.length && this.almacenes) {
      const antesHambre = g.hambre;
      g.hambre = !comer(g.deposito, this.presentes.length);
      if (g.hambre && !antesHambre) j.avisar(`En ${g.nombre} no alcanzó la comida: hoy van a rendir la mitad. Dejá arándanos, zanahorias o pescado en el almacén.`, 6500);
    } else g.hambre = false;
    this.abrirMercado();
    j.eventos.emitir('contadores', undefined);
  }
  resumen(): string {
    const { g } = this;
    const trabajan = g.gente.filter((d) => d.puesto && !this.paradas.has(d.id)).length, dias = Math.floor(porciones(g.deposito) / g.gente.length);
    if (!this.almacenes) return 'hacé un almacén y puestos para que los vecinos trabajen';
    if (this.puestos.length < g.gente.length && !g.gente.some((d) => d.puesto)) return 'hacé un puesto de trabajo para cada vecino';
    const lleno = [...this.paradas.values()].includes('lleno'), material = g.gente.find((d) => this.paradas.get(d.id) === 'material');
    return `${soles(this.reino.soles)}, ${trabajan} ${trabajan === 1 ? 'trabaja' : 'trabajan'}, ${lleno ? 'almacén lleno' : material ? `a ${material.nombre} le falta material` : g.hambre ? 'falta comida' : `comida para ${plural(dias, 'día')}`}`;
  }

  /* ---- Casas ---- */
  revisar(j: Juego): void {
    const { g } = this;
    this.revisa = REVISA;
    if (!g.estandarte) { this.casas = []; this.libres = []; this.puestos = []; this.almacenes = 0; this.muelle = null; this.casaMia = null; return; }
    const mio = (p: Vec3) => puebloDe(this.reino.pueblos, p) === g;
    this.bioma = biomaDe(j.islas, g.estandarte);
    this.puestos = muebles(j.mundo, mio, this.num(PUESTO));
    this.almacenes = muebles(j.mundo, mio, this.num(ALMACEN)).length;
    this.muelle = muebles(j.mundo, mio, this.num(MUELLE)).find(([x, y, z]) => j.mundo.cima(x, z) < y) ?? null;
    repartirPuestos(this.puestos, g.gente.filter((d) => !esNino(d)));
    for (const d of g.gente) if (!d.puesto) this.paradas.delete(d.id);
    this.casas = censar(j.mundo, g.estandarte, this.num(CAMA), this.num(PUERTA), mio);
    // La primera casa es de quien juega.
    const listas = this.casas.filter((c) => !c.falta).flatMap((c) => c.camas);
    if (this.reino.miCama && !j.esBloque(this.reino.miCama, CAMA)) this.reino.miCama = null;
    if (!this.reino.miCama) {
      const mia = listas.find((c) => !g.gente.some((d) => igual(d.cama, c)));
      if (mia) {
        this.reino.miCama = mia;
        j.jugador.nacer = [mia[0] + 0.5, mia[1], mia[2] + 0.5];
        j.avisar('Esta es tu casa: acá dormís y reaparecés. Cada cama más, en esta o en otra casa, trae a alguien al pueblo.', 7500);
        [392, 494, 587, 784].forEach((tono, i) => sonar({ tono, dura: 0.5, volumen: 0.08, demora: i * 0.12 }));
      }
    }
    this.libres = repartir(this.casas, g.gente, this.reino.miCama);
    this.casaMia = this.casas.find((c) => !c.falta && c.camas.some((q) => igual(q, this.reino.miCama)))?.camas ?? null;
    if (this.casaMia) { juntar(this.casaMia, g.gente, this.reino.miCama, this.reino.vida); this.libres = repartir(this.casas, g.gente, this.reino.miCama); }
    arrimar(this.casas.filter((c) => !c.falta && c.camas !== this.casaMia).map((c) => c.camas), g.gente, this.reino.lazos);
    this.libres = repartir(this.casas, g.gente, this.reino.miCama);
    this.convivencia.revisar(j, this);
    j.eventos.emitir('contadores', undefined);
  }
  estado(): { texto: string; listo: boolean } {
    const { g } = this;
    const mal = this.casas.find((c) => c.falta), sinCasa = g.gente.find((d) => !d.cama);
    if (sinCasa) return { texto: `${sinCasa.nombre} se quedó sin casa`, listo: false };
    if (mal) return { texto: `${FALTAS[mal.falta!].startsWith('le ') ? 'a una casa' : 'una casa'} ${FALTAS[mal.falta!]}`, listo: false };
    if (!this.casas.length) return { texto: `${this.reino.miCama ? 'hacé una casa' : 'hacé tu casa'}: paredes, techo, puerta, lámpara y cama`, listo: false };
    if (g.gente.length >= this.tope) return { texto: `${plural(g.gente.length, 'vecino')}, no entra nadie más`, listo: true };
    if (this.libres.length > this.familia.reserva(this)) return { texto: `${plural(g.gente.length, 'vecino')}, alguien viene en camino`, listo: true };
    return { texto: `${plural(g.gente.length, 'vecino')}, con otra cama llega alguien más`, listo: true };
  }
  gobernar(j: Juego, mas: { texto: string; accion?(): void }[] = []): void {
    const { g } = this;
    this.revisar(j);
    const c = CATEGORIAS[nivelDe(g.gente.length)]!, sigue = CATEGORIAS[nivelDe(g.gente.length) + 1], listas = this.casas.filter((x) => !x.falta).length, malas = this.casas.filter((x) => x.falta);
    const parrafos = [
      `${c.nombre}. ${plural(listas, 'casa')} y ${plural(g.gente.length, 'vecino')}.${sigue ? ` Con ${plural(sigue.desde, 'vecino')} será ${sigue.nombre.toLowerCase()}.` : ''}`,
      ...(this.propio ? [this.propio] : []),
      ...(g.gente.length ? [g.gente.map((d) => `${d.nombre} (${esNino(d) ? 'creciendo' : oficioDe(d).nombre}${d.cama ? '' : ', sin casa'})`).join(', ') + '.'] : []),
      ...(malas.length ? [`Falta terminar ${malas.length === 1 ? 'una casa' : `${malas.length} casas`}: ${malas.map((x) => FALTAS[x.falta!]).join('; ')}.`] : []),
      ...(!this.casas.length ? [`Una casa lleva paredes, techo, una puerta, una lámpara adentro y una cama.${this.reino.miCama ? '' : ' La primera es para vos.'}`] : []),
    ];
    j.hablar({
      nombre: g.nombre, color: '#f0c65a', parrafos,
      opciones: [{ texto: 'Bien' }, { texto: 'Cambiar el nombre', accion: () => { g.nombre = otroNombre(this.reino, g.nombre); this.gobernar(j, mas); } }, ...mas, ...(malas.some((x) => x.fuga) ? [{ texto: 'Mostrame por dónde está abierta', accion: () => malas.forEach((x) => { if (x.fuga) senalar(j, x.fuga); }) }] : [])],
    });
  }
  /** Lo que da esta tierra de más. */
  private get propio(): string {
    const p = PROPIOS[this.bioma];
    return p && Object.keys(p.da).every((id) => this.r.existe(id)) ? `En esta tierra, ${oficioDe({ oficio: p.oficio } as Datos).nombre} da también ${Object.keys(p.da).map((id) => this.r.def(this.num(id)).nombre.toLowerCase()).join(' y ')}.` : '';
  }
  /** El puesto o la cama de alguien. */
  duenio(que: 'cama' | 'puesto', pos: Vec3): Datos | undefined { return this.g.gente.find((d) => igual(d[que], pos)); }
  almacen(j: Juego): void { this.revisar(j); tratos(j, this.g, this.reino, this.cupo).almacen(); }
  mercado(j: Juego): void { this.revisar(j); if (!this.g.mercado) this.abrirMercado(); tratos(j, this.g, this.reino, this.cupo).mercado(); }
  get listoTrabajo(): boolean { return !!this.almacenes && !this.g.hambre && !this.paradas.size && this.g.gente.some((d) => d.puesto); }

  /** A quién mira: a quien juega si está cerca; si no, a su compañía. A quien no le habla, le da la espalda. */
  private atiende(p: Poblador, ojos: Vec3): Vec3 {
    const c = p.animo === 'quieto' ? this.companias.get(p.datos.id) : undefined, [x, y, z] = p.cuerpo.pos;
    if (!c || Math.hypot(ojos[0] - x, ojos[2] - z) < 3.2) return ojos;
    const [a, b, d] = c.con.cuerpo.pos;
    return c.estado === 'pelea' ? [2 * x - a, y + 1.4, 2 * z - d] : [a, b + 1.55, d];
  }
  actualizar(j: Juego, dt: number): void {
    const { g, vecinos } = this, m = j.mundo, { pos, ojos } = j.jugador;
    if (g.estandarte && !j.esNoche && this.libres.length > this.familia.reserva(this) && g.gente.length < this.tope && (this.espera -= dt) <= 0) this.recibir(j);
    if (this.fiesta > 0) this.fuegos(j, dt);
    const fiesta = this.fiesta > 0 && !j.esNoche;
    if (!vecinos.length) return;
    const plaza = g.estandarte ?? celdaDe(m, vecinos[0]!.p.cuerpo.pos) ?? pos;
    const gente = vecinos.filter((v) => !v.p.datos.viaja).map((v) => v.p.cuerpo.pos), estorbos = [PUESTO, ALMACEN, MERCADO, MUELLE, CAMA, ESTANDARTE].map((id) => this.num(id));
    const e: Entorno = { noche: j.esNoche, fiesta, jornada: !fiesta && !!this.almacenes && j.hora > ENTRA && j.hora < SALE, estorba: (x, y, z) => estorbos.includes(m.get(x, y, z)), plaza, quien: pos, gente, visitas: [...this.casas.flatMap((c) => c.puertas), ...gente] };
    const seVe = Math.hypot(plaza[0] - pos[0], plaza[2] - pos[2]) < SE_VE;
    if (seVe && (this.mirar -= dt) <= 0) { this.mirar = MIRA; this.juntarse(j); }
    for (const { p, figura } of vecinos) {
      if (p.datos.viaja) { figura.objeto.visible = false; continue; }
      p.actualizar(m, e, dt);
      this.producir(j, p, dt);
      figura.gesto = gestoDeOficio(p.datos.oficio); p.deCostado = esLargo(figura.gesto);
      if ((figura.objeto.visible = seVe)) figura.actualizar(p, this.atiende(p, ojos), j.esNoche, dt, fiesta);
    }
    for (const d of [...g.gente]) {
      // La familia no se va: espera a que haya otra cama.
      if (d.cama || d.hijo || d.viaja || d.id === this.reino.vida.pareja) { d.sinCasa = 0; continue; }
      if ((d.sinCasa += dt) < PACIENCIA) continue;
      this.sacar(j, d);
      j.avisar(`${d.nombre} se fue de ${g.nombre}: no tenía dónde vivir.`, 5000);
    }
  }
}
