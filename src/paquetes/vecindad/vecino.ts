import { crearAzar } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Pieza, Trato, Vec3 } from '../../motor/tipos';
import { porEncontrar } from '../estructuras/mapas';
import { MAPA } from '../estructuras/plano';
import { celdaDe } from '../pueblo/caminos';
import { COMIDA, PRECIOS, type Cosas } from '../pueblo/economia';
import { FiguraPoblador } from '../pueblo/figura';
import { gestoDeOficio } from '../habitantes/gestos';
import { alguienNuevo } from '../pueblo/gente';
import { Poblador, type Entorno } from '../pueblo/poblador';
import type { Escala } from '../pueblo/puente';
import { ABRIR, type Puerto } from '../pueblo/rutas';
import { soles } from '../pueblo/tratos';
import { CORAZONES, dibujados, POR_CORAZON } from '../pueblo/vida';
import { GENTES, type Gente } from './gentes';
import { pueblosVecinos, type Propio, type Vida } from './extension';
import { ABRE_RUTA, amanecer, CAMBIO, comprar, corazonesDe, ENCARGO, mandar, PRECIO_ARTE, PRECIO_MAPA, puntosDe, querer, quiereDe, SALUDO, VENDE_ARTE, type Estado } from './trato';
import { CAMA, MUELLE, PUESTO, type Poblado } from './trazado';

type Opcion = Dialogo['opciones'][number];
export const CELESTE = '#8fd6cb';
const DORADO = '#f0c65a';
/** Cuánta gente vive en cada uno, y metros hasta los que se mueve y se dibuja. */
const GENTE = 4, SE_VE = 75;
/** Lo que entra en su muelle. */
const CUPO = 60;
/** Lo que pasa al llegar a cada corazón. */
const LOGROS = [
  '', 'Ya te conocen: cada mañana vas a tener un trueque más, y todos rinden un poco mejor.', 'Te tienen confianza: ahora te venden lo que hacen con sus manos.',
  'Son amigos de verdad: ya podés abrir una ruta de barco con un pueblo tuyo que tenga muelle.', 'Te quieren mucho: si hay ruta, cada mañana te mandan el doble.', '',
];

/** Un pueblo vecino en marcha: su gente y sus charlas. Para los barcos es una escala más. */
export class Vecino implements Escala {
  readonly gente: Gente;
  readonly g: Escala['g'];
  readonly muelle: Vec3;
  private vecinos: { p: Poblador; figura: FiguraPoblador }[] = [];
  /** Opciones de la ruta, que conoce quien lleva los barcos. */
  ruta: (j: Juego) => Opcion[] = () => [];

  constructor(readonly orden: number, readonly t: Poblado, readonly e: Estado, private arca: () => { soles: number }, private semilla: number) {
    this.gente = GENTES[t.bioma]!;
    this.muelle = t.muelle;
    this.g = { id: -1 - orden, nombre: t.nombre, estandarte: t.centro, deposito: e.deposito };
  }
  get corazones(): number { return corazonesDe(this.e); }
  get puerto(): Puerto { return { deposito: this.e.deposito, cupo: CUPO, vecinos: 0 }; }
  get productos(): string[] { return [...this.gente.da]; }
  recibe(id: string): boolean { return !!PRECIOS[id] && !this.gente.da.includes(id); }
  revisar(): void {}

  /** Los que están caminando, para que se les abran las puertas. */
  get caminan(): Vec3[] { return this.vida?.caminan ?? this.vecinos.filter((v) => v.p.animo === 'camina').map((v) => v.p.cuerpo.pos); }

  /* ---- Días ---- */
  amanecer(j: Juego, dia: number, conRuta: boolean): void {
    amanecer(j.registro, this.gente, this.e, Math.random);
    if (conRuta) mandar(j.registro, this.gente, this.e, dia);
    this.pagar(j);
  }
  /** Compran lo que haya llegado en barco. */
  pagar(j: Juego): void {
    const s = comprar(j.registro, this.gente, this.e);
    if (!s) return;
    this.arca().soles += s;
    j.avisar(`En ${this.t.nombre} compraron tu carga: ${soles(s)}.`, 4000);
    j.eventos.emitir('contadores', undefined);
  }

  /* ---- Gente ---- */
  private poblar(j: Juego): void {
    const azar = crearAzar(this.semilla ^ Math.imul(this.orden + 11, 0x9e3779b1)), datos: ReturnType<typeof alguienNuevo>[] = [];
    this.t.camas.slice(0, GENTE).forEach((cama, i) => {
      const [x, y, z] = i ? [this.t.centro[0] + (i - 2) * 1.5, this.t.centro[1], this.t.centro[2] + 2] : [this.t.puesto[0] - 1, this.t.puesto[1], this.t.puesto[2]];
      const d = Object.assign(alguienNuevo(datos, 9000 + this.orden * 10 + i, [x + 0.5, y, z + 0.5], azar), { cama, puesto: i ? null : this.t.puesto });
      datos.push(d);
      const p = new Poblador(d), figura = new FiguraPoblador(p);
      const charla: Interactuable = { radio: 0.7, nombre: d.nombre, rotulo: `Hablar con ${d.nombre}`, centro: () => p.centro, alUsar: (juego) => { if (p.animo === 'duerme') return juego.avisar(`${d.nombre} duerme. Mejor volver de día.`, 2500); p.atender(); this.voz(d.semilla); this.charlar(juego, d.nombre); },
        persona: { id: `vecindad:${d.id}`, semilla: d.semilla, get ocupado() { return p.animo === 'duerme'; }, atender: () => p.atender(), reaccionar: (r) => figura.reaccionar(r) } };
      // El primero atiende el puesto; los demás hacen lo suyo cuando se quedan quietos.
      figura.gesto = i ? gestoDeOficio(d.oficio) : 'ofrece';
      this.vecinos.push({ p, figura });
      j.render.objetos.add(figura.objeto);
      j.interactuables.add(charla);
    });
  }
  voz(semilla: number): void { const v = 280 + (semilla % 13) * 24; [1, 1.15, 0.9].forEach((k, i) => sonar({ tono: v * k, dura: 0.07, onda: 'triangle', volumen: 0.05, demora: i * 0.09 })); }
  lejos([x, , z]: Vec3): number { return Math.hypot(this.t.centro[0] + 0.5 - x, this.t.centro[2] + 0.5 - z); }
  private get vida(): Vida | undefined { return pueblosVecinos.vida?.(this.t); }
  actualizar(j: Juego, dt: number): void {
    const { vida } = this;
    if (vida) return vida.actualizar(j, dt, this);
    const { pos, ojos } = j.jugador, seVe = this.lejos(pos) < SE_VE, m = j.mundo;
    if (!seVe) { for (const v of this.vecinos) v.figura.objeto.visible = false; return; }
    if (!this.vecinos.length) this.poblar(j);
    const [x, y, z] = this.t.centro, estorbos = [CAMA, PUESTO, MUELLE, this.gente.arte].map((id) => j.registro.num(id));
    const plaza: Vec3 = celdaDe(m, [x + 1.5, y, z + 1.5]) ?? [x + 1, y, z + 1];
    const e: Entorno = { noche: j.esNoche, jornada: !j.esNoche && j.hora < 0.45, plaza, quien: pos, gente: this.vecinos.map((v) => v.p.cuerpo.pos), visitas: [this.t.muelle, this.t.puesto], estorba: (a, b, c) => estorbos.includes(m.get(a, b, c)) };
    for (const { p, figura } of this.vecinos) {
      p.actualizar(m, e, dt);
      figura.objeto.visible = true;
      figura.deTurno = !!e.jornada && !p.datos.puesto;
      figura.actualizar(p, ojos, j.esNoche, dt);
    }
  }

  /* ---- Charlas ---- */
  private get avance(): Dialogo['avance'] { return { texto: `${dibujados(this.corazones)} Amistad con ${this.t.nombre}`, parte: this.e.amistad / (CORAZONES * POR_CORAZON) }; }
  private decir(j: Juego, parrafos: string[], opciones: Opcion[], tratos: Trato[] = [], como: Pick<Dialogo, 'nombre' | 'oficio'> = { nombre: this.t.nombre }): void { j.hablar({ ...como, color: CELESTE, avance: this.avance, parrafos: parrafos.filter(Boolean), opciones, tratos }); }
  private nombre(j: Juego, id: string): string { return j.registro.def(j.registro.num(id)).nombre; }
  private lista(j: Juego, c: Cosas): string { return Object.entries(c).map(([id, k]) => `${k} × ${this.nombre(j, id)}`).join(', '); }
  private piezas(c: Cosas, j?: Juego): Pieza[] { return Object.entries(c).map(([id, cantidad]) => ({ id, cantidad, ...(j ? { hay: j.inventario.cuentaDe(id) } : {}) })); }
  private pago(n: number, hay?: number): Pieza { return { signo: '●', color: DORADO, que: n === 1 ? 'moneda' : 'monedas', cantidad: n, ...(hay === undefined ? {} : { hay }) }; }
  private moneda(): void { [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 })); }
  private listo(j: Juego): void { j.eventos.emitir('contadores', undefined); j.guardar(); }
  private alcanza(j: Juego, c: Cosas): boolean { return Object.entries(c).every(([id, k]) => j.inventario.cuentaDe(id) >= k); }
  private gastar(j: Juego, c: Cosas): boolean { return this.alcanza(j, c) && Object.entries(c).every(([id, k]) => j.inventario.gastar(j.registro.num(id), k)); }

  /** Suma amistad y festeja cada corazón nuevo. */
  querer(j: Juego, puntos: number): void {
    const n = querer(this.e, puntos);
    if (!n) return;
    [523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.5, volumen: 0.07, demora: 0.15 + i * 0.12 }));
    if (n < CORAZONES || this.e.fiesta) { if (LOGROS[n]) j.avisar(`${this.t.nombre}: ${LOGROS[n]}`, 7500); return; }
    this.e.fiesta = true;
    const premios = ([['cofres:latido', 1], [this.gente.arte, 4]] as const).filter(([id]) => j.registro.existe(id)), [x, y, z] = this.t.centro;
    for (const [id, k] of premios) j.inventario.sumar(j.registro.num(id), k);
    for (const [color, dx] of [['#ffd36b', -2], ['#ff7d8f', 2], [CELESTE, 0]] as const) j.render.particulas.estallar([x + dx, y + 5, z], { arriba: color, lado: color }, 60);
    j.avisar(`En ${this.t.nombre} ya sos de la familia. Te regalaron: ${premios.map(([id, k]) => `${k} × ${this.nombre(j, id)}`).join(', ')}.`, 9000);
  }
  charlar(j: Juego, quien: string, propio?: Propio): void {
    const { e } = this, primera = !e.saludo;
    if (primera) { e.saludo = true; this.querer(j, SALUDO); j.guardar(); }
    const falta = LOGROS[this.corazones + 1], dice = this.gente.dice, gusto = quiereDe(j.registro, this.gente)[0];
    this.decir(j, [
      `${propio ? '' : `${quien}: `}${primera && e.amistad <= SALUDO ? `Te damos la bienvenida a ${this.t.nombre}. No pasa mucha gente por acá.` : propio?.dice ?? dice[Math.floor(Math.random() * dice.length)]!}`,
      this.corazones >= 1 && gusto && !e.regalo ? `Lo que más nos gusta recibir es ${this.nombre(j, gusto).toLowerCase()}.` : '',
      falta || this.corazones >= CORAZONES ? '' : 'Un poco más y sos de la familia.',
    ], [
      { texto: 'Hasta luego' }, ...(propio?.opciones ?? []), { texto: 'Ver los trueques', accion: () => this.comerciar(j) }, { texto: '¿Necesitan algo?', accion: () => this.encargo(j) },
      ...(pueblosVecinos.charla?.(j, this) ?? []), ...(pueblosVecinos.ventas?.(j, this) ?? []).map((o) => ({ texto: o.texto, accion: () => o.accion(j) })),
      ...(e.regalo ? [] : [{ texto: 'Hacerles un regalo', accion: () => this.regalar(j) }]),
      ...(this.corazones >= ABRE_RUTA ? [{ texto: 'Hablar de barcos', accion: () => this.barcos(j) }] : []),
    ], [], propio && { nombre: quien, oficio: propio.oficio });
  }
  comerciar(j: Juego): void {
    const { e } = this, r = j.registro, { arte } = this.gente, arca = this.arca(), quedan = e.trueques.filter((t) => !t.hecho), vende = this.corazones >= VENDE_ARTE && e.arte > 0;
    const trato = (t: (typeof quedan)[number]): Trato => ({ pide: this.piezas(t.pide, j), da: this.piezas(t.da), detalle: `${this.lista(j, t.pide)} por ${this.lista(j, t.da)}` });
    const mapa = r.existe(MAPA) && this.corazones >= 1 && porEncontrar(j), suMapa: Trato = { pide: [this.pago(PRECIO_MAPA, arca.soles)], da: mapa ? this.piezas({ [MAPA]: 1 }) : [], detalle: 'Mapa del tesoro: marca un lugar escondido que todavía no encontraste.' };
    const suArte: Trato = { pide: [this.pago(PRECIO_ARTE, arca.soles)], da: this.piezas({ [arte]: 1 }), detalle: `${this.nombre(j, arte)} de ${this.t.nombre}. ${e.arte === 1 ? 'Queda 1' : `Quedan ${e.arte}`} por hoy.` };
    this.decir(j, [
      quedan.length ? 'Se cambia con lo que llevás encima. Mañana hay otros trueques.' : 'Por hoy no queda nada para cambiar. Mañana hay otros trueques.',
      this.corazones < VENDE_ARTE ? `Con ${VENDE_ARTE} corazones te venden también lo que hacen acá: ${this.nombre(j, arte).toLowerCase()}.` : `Tenés ${soles(arca.soles)}.`,
    ], [
      { texto: 'Hasta luego' },
      ...quedan.filter((t) => this.alcanza(j, t.pide)).map((t) => ({ texto: `Cambiar ${this.lista(j, t.pide)}`, trato: trato(t), accion: () => {
        if (this.gastar(j, t.pide)) { t.hecho = true; for (const [id, k] of Object.entries(t.da)) j.inventario.sumar(r.num(id), k); this.moneda(); this.querer(j, CAMBIO); this.listo(j); }
        this.comerciar(j);
      } })),
      ...(vende && arca.soles >= PRECIO_ARTE ? [{ texto: `Comprar ${this.nombre(j, arte)}`, trato: suArte, accion: () => { arca.soles -= PRECIO_ARTE; e.arte--; j.inventario.sumar(r.num(arte), 1); this.moneda(); this.listo(j); this.comerciar(j); } }] : []),
      ...(mapa && arca.soles >= PRECIO_MAPA ? [{ texto: 'Comprar un mapa del tesoro', trato: suMapa, accion: () => { arca.soles -= PRECIO_MAPA; j.inventario.sumar(r.num(MAPA), 1); this.moneda(); this.listo(j); this.comerciar(j); } }] : []),
    ], [...quedan.filter((t) => !this.alcanza(j, t.pide)).map(trato), ...(vende && arca.soles < PRECIO_ARTE ? [suArte] : []), ...(mapa && arca.soles < PRECIO_MAPA ? [suMapa] : [])]);
  }
  private encargo(j: Juego): void {
    const x = this.e.encargo, volver: Opcion = { texto: 'Hasta luego' };
    if (!x || x.hecho) return this.decir(j, ['Por ahora estamos bien. Preguntá mañana.'], [volver]);
    const trato: Trato = { pide: this.piezas(x.pide, j), da: [this.pago(x.soles)], detalle: `Buscan ${this.lista(j, x.pide)}` }, puede = this.alcanza(j, x.pide);
    this.decir(j, [`Nos vendría muy bien ${this.lista(j, x.pide)}. Pagamos ${soles(x.soles)}, y no nos vamos a olvidar.`, x.tomado ? 'Traelo cuando puedas, no hay apuro.' : ''], [
      volver,
      ...(puede ? [{ texto: 'Entregar', trato, accion: () => {
        if (!this.gastar(j, x.pide)) return;
        x.hecho = true; this.arca().soles += x.soles; this.moneda(); this.querer(j, ENCARGO); this.listo(j);
        this.decir(j, ['¡Justo lo que hacía falta! Gracias, de verdad.'], [{ texto: 'De nada' }]);
      } }] : x.tomado ? [] : [{ texto: 'Yo lo consigo', accion: () => { x.tomado = true; this.listo(j); } }]),
    ], puede ? [] : [trato]);
  }
  private regalar(j: Juego): void {
    const gusto = quiereDe(j.registro, this.gente)[0] ?? '', ids = [...j.inventario.cantidades].filter(([, k]) => k > 0).map(([n]) => j.registro.def(n).id).filter((id) => PRECIOS[id] || COMIDA[id]);
    ids.sort((a, b) => +(b === gusto) - +(a === gusto) || +!!COMIDA[b] - +!!COMIDA[a] || this.nombre(j, a).localeCompare(this.nombre(j, b)));
    this.decir(j, [ids.length ? '¿Qué les dejás? Un regalo por día alcanza.' : 'No llevás nada para regalar. La comida siempre cae bien.'], [
      { texto: 'Mejor después' },
      ...ids.slice(0, 12).map((id) => ({ texto: this.nombre(j, id), accion: () => {
        if (!this.gastar(j, { [id]: 1 })) return;
        this.e.regalo = true;
        this.querer(j, puntosDe(id, gusto, !!COMIDA[id]));
        this.listo(j);
        this.decir(j, [id === gusto ? '¡Es lo que más nos gusta! Lo vamos a repartir entre todos.' : COMIDA[id] ? 'Esto hoy va a la mesa. ¡Gracias!' : 'Qué buen gesto. Gracias.'], [{ texto: 'Me alegro' }]);
      } })),
    ]);
  }
  barcos(j: Juego): void {
    if (this.corazones < ABRE_RUTA) return this.decir(j, [`Los barcos los compartimos con los amigos. Con ${ABRE_RUTA} corazones se puede abrir una ruta desde acá.`], [{ texto: 'Entiendo' }]);
    const l = this.ruta(j);
    this.decir(j, [l.length ? 'El barco vende allá lo que mandes, y cada mañana te traemos algo nuestro.' : `Para abrir una ruta hacen falta ${soles(ABRIR)} y un pueblo tuyo con un almacén y un muelle a cielo abierto.`, `Tenés ${soles(this.arca().soles)}.`], [{ texto: 'Hasta luego' }, ...l]);
  }
}
