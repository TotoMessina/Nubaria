import type { Color } from '../../motor/tipos';

export interface Etapa {
  nombre: string;
  /** De qué tierra salen sus materiales. */
  isla: string;
  color: Color;
  pide: Record<string, number>;
  /** Lo que se lee al abrir la mesa, y al terminarla. */
  detalle: string;
  hecha: string;
  /** Monedas, y si suma un corazón. */
  premio: number;
  corazon?: boolean;
  /** Hasta dónde se ve desde que está, si los otros faros no dan para más. */
  vista?: number;
}
/** De abajo hacia arriba. Lo que nombra algo de un paquete que no está no se pide. El orden queda en las partidas guardadas. */
export const ETAPAS: readonly Etapa[] = [
  { nombre: 'Cimientos', isla: 'Bosque Paraguas', color: '#c98a5a', pide: { 'base:pizarra': 48, 'base:ladrillo': 48, 'base:tronco': 24, 'maquinas:lingote-hierro': 4 }, detalle: 'Piedra y ladrillo para que la torre vuelva a estar firme.', hecha: 'Los cimientos aguantan. El Gran Faro tiene su primer piso.', premio: 40 },
  { nombre: 'Torre', isla: 'Isla Prisma', color: '#e0a68f', pide: { 'prisma:arenisca': 64, 'prisma:cristal': 12, 'prisma:nucleo': 4 }, detalle: 'Arenisca rosa para levantar el cuerpo, y cuarzo para alumbrar la escalera.', hecha: 'La torre creció un piso y ya se ve desde lejos.', premio: 60, vista: 110 },
  { nombre: 'Mirador', isla: 'Isla de los Hongos', color: '#d8c79a', pide: { 'hongos:tallo': 48, 'hongos:espora': 8, 'maquinas:lingote-cobre': 8 }, detalle: 'Tallos livianos para el último piso y un balcón que da toda la vuelta.', hecha: 'El mirador está listo. Subí al balcón: es buen lugar para salir planeando.', premio: 75, corazon: true },
  { nombre: 'Cristalera', isla: 'Isla Escarcha', color: '#9fd0e6', pide: { 'escarcha:hielo': 40, 'granja:vidrio': 24, 'escarcha:farol': 4 }, detalle: 'Hielo y vidrio para la sala de la luz.', hecha: 'La cristalera brilla allá arriba.', premio: 100, vista: 150 },
  { nombre: 'Techo y jardín', isla: 'Valle de los Cerezos, en otro archipiélago', color: '#f3b3c8', pide: { 'cerezos:tabla': 48, 'cerezos:flores': 24, 'base:nubita': 12 }, detalle: 'Madera rosada para el techo y cerezos alrededor. Hay que cruzar a otro archipiélago.', hecha: 'El faro tiene techo y los cerezos florecieron a su alrededor.', premio: 125 },
  { nombre: 'La gran luz', isla: 'Tierra de Volcanes, en archipiélagos lejanos, y una noche de estrellas', color: '#ffb347', pide: { 'volcan:obsidiana': 20, 'volcan:magma': 8, 'noches:lucero': 1, 'horizonte:oro': 12 }, detalle: 'Obsidiana, magma y una estrella caída: lo único que puede volver a encenderlo.', hecha: '¡Encendiste el Gran Faro! Su luz une todos los faros: desde la mesa o desde la luz podés viajar entre ellos.', premio: 300, corazon: true, vista: 190 },
];

export interface Guardado { etapa: number; dado: Record<string, number>; /** La última se está levantando: falta terminarla y dar el premio. */ alza?: boolean }
export interface Pedido { id: string; hay: number; total: number }

/** Lo que se lleva entregado. No sabe nada de dibujo ni del mundo. */
export class Obra {
  etapa: number;
  alza: boolean;
  private dado: Record<string, number>;
  constructor(private existe: (id: string) => boolean = () => true, g?: Partial<Guardado>) {
    this.etapa = Math.max(0, Math.min(ETAPAS.length, Math.floor(g?.etapa ?? 0) || 0));
    this.dado = { ...g?.dado };
    this.alza = !!g?.alza && this.etapa > 0;
  }
  guardar(): Guardado { return { etapa: this.etapa, dado: { ...this.dado }, ...(this.alza ? { alza: true } : {}) }; }
  get terminada(): boolean { return this.etapa >= ETAPAS.length; }
  get pedidos(): Pedido[] { return Object.entries(ETAPAS[this.etapa]?.pide ?? {}).filter(([id]) => this.existe(id)).map(([id, total]) => ({ id, total, hay: Math.min(total, this.dado[id] ?? 0) })); }
  /** Todo entregado: se puede levantar. */
  get lista(): boolean { return !this.terminada && this.pedidos.every((p) => p.hay >= p.total); }
  falta(id: string): number { const p = this.pedidos.find((x) => x.id === id); return p ? p.total - p.hay : 0; }
  /** Devuelve cuántas se recibieron. */
  poner(id: string, k: number): number { const n = Math.max(0, Math.min(k, this.falta(id))); if (n) this.dado[id] = (this.dado[id] ?? 0) + n; return n; }
  sacar(id: string, k: number): number { const n = Math.min(k, this.pedidos.find((x) => x.id === id)?.hay ?? 0); if (n) this.dado[id]! -= n; return n; }
  /** Pasa a la etapa que sigue. Devuelve la que se completó. */
  avanzar(): Etapa | null { if (!this.lista) return null; const e = ETAPAS[this.etapa]!; this.etapa++; this.dado = {}; this.alza = true; return e; }
}
