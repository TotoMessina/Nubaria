import type { Registro } from '../../motor/registro';
import type { Color } from '../../motor/tipos';

export interface Coleccion { id: string; nombre: string; color: Color; piezas: string[]; /** Monedas que da al completarla. */ premio: number }

const de = (r: Registro, capitulo: string) => r.fichas.flatMap((f) => (f.capitulo === capitulo && f.objeto ? [f.objeto] : []));
/** Las que nombran algo de un paquete que no está se achican, y las que quedan vacías no aparecen. `piezas` se pide con todo ya instalado. */
const TODAS: readonly (Omit<Coleccion, 'piezas'> & { piezas(r: Registro): string[] })[] = [
  { id: 'peces', nombre: 'Peces', color: '#5aa9d6', premio: 60, piezas: () => ['pesca:brumina', 'pesca:farolito', 'pesca:manta', 'pesca:cometa', 'pesca:luna'] },
  { id: 'mar', nombre: 'Mar', color: '#38b6d0', premio: 90, piezas: () => ['pez-payaso', 'pez-cirujano', 'pez-mariposa', 'pez-globo', 'pez-abisal', 'perla', 'placa', 'coral-cuerno', 'coral-cerebro', 'coral-abanico', 'coral-tubo', 'coral-mesa'].map((x) => `mar:${x}`) },
  { id: 'minerales', nombre: 'Minerales', color: '#9aa3ab', premio: 60, piezas: () => ['maquinas:carbon', 'maquinas:cobre', 'maquinas:hierro', 'base:esquirla', 'horizonte:oro', 'cuevas:cristal', 'prisma:cristal', 'prisma:nucleo', 'volcan:obsidiana'] },
  { id: 'huerta', nombre: 'Huerta', color: '#7fb04c', premio: 50, piezas: () => ['baya', 'nabo', 'soplo', 'trigo', 'papa', 'frutilla', 'tomate', 'calabaza', 'maiz', 'sandia'].map((x) => `jardin:${x}`) },
  { id: 'bosque', nombre: 'Flores y hongos', color: '#f58fb8', premio: 50, piezas: () => ['hongos:sombrero', 'hongos:laminilla', 'hongos:espora', 'cerezos:flores', 'leyendas:petalo-rosa', 'leyendas:petalo-dorado', 'leyendas:petalo-azul', 'leyendas:polen'] },
  { id: 'tierras', nombre: 'Tierras', color: '#c79a5e', premio: 50, piezas: (r) => r.tierras.map((b) => b.suelo.cima) },
  { id: 'sabores', nombre: 'Cocina', color: '#e0986a', premio: 100, piezas: (r) => de(r, 'Cocina') },
  { id: 'pociones', nombre: 'Pociones', color: '#9a6bd6', premio: 100, piezas: (r) => de(r, 'Pociones') },
  { id: 'tesoros', nombre: 'Tesoros', color: '#ffc65c', premio: 75, piezas: () => ['cofres:engranaje', 'cofres:latido', 'noches:lucero', 'hondo:sueno', 'granja:queso', 'pueblo:anillo'] },
];
export const COPAS = TODAS.map(({ id, nombre, color }) => ({ id, nombre, color }));
export const coleccionesDe = (r: Registro): Coleccion[] =>
  TODAS.map((c) => ({ ...c, piezas: [...new Set(c.piezas(r))].filter((id) => r.existe(id)) })).filter((c) => c.piezas.length);

export interface Guardado { puestas: string[]; vistas: string[]; premios: string[] }
/** Lo que hay en el museo. Es uno solo: todas las vitrinas muestran lo mismo. */
export class Museo {
  readonly puestas: Set<string>;
  /** Las que alguna vez estuvieron: la primera vez dan experiencia. */
  readonly vistas: Set<string>;
  readonly premios: Set<string>;
  constructor(readonly colecciones: readonly Coleccion[], g?: Guardado) {
    const ids = new Set(colecciones.flatMap((c) => c.piezas));
    this.puestas = new Set(g?.puestas.filter((id) => ids.has(id)));
    this.vistas = new Set(g?.vistas);
    this.premios = new Set(g?.premios);
  }
  guardar(): Guardado { return { puestas: [...this.puestas], vistas: [...this.vistas], premios: [...this.premios] }; }
  hay(c: Coleccion): number { return c.piezas.filter((id) => this.puestas.has(id)).length; }
  get completas(): number { return this.colecciones.filter((c) => this.premios.has(c.id)).length; }

  /** Devuelve si entró, si es nueva y lo que se completó con ella: colecciones y, al final, `todo`. */
  poner(id: string): { nueva: boolean; gana: string[] } | null {
    if (this.puestas.has(id) || !this.colecciones.some((c) => c.piezas.includes(id))) return null;
    const nueva = !this.vistas.has(id), gana: string[] = [];
    this.puestas.add(id); this.vistas.add(id);
    for (const c of this.colecciones) if (!this.premios.has(c.id) && this.hay(c) === c.piezas.length) { this.premios.add(c.id); gana.push(c.id); }
    if (gana.length && this.completas === this.colecciones.length && !this.premios.has(TODO)) { this.premios.add(TODO); gana.push(TODO); }
    return { nueva, gana };
  }
}
export const TODO = 'todo';
