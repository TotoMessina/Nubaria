import { RUMBOS } from '../../motor/formas';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Color, Interactuable, Lugar, Vec3 } from '../../motor/tipos';
import type { Ciudad, Edificio } from '../ciudades/tipos';
import { tableroDe } from '../trabajos/reglas';
import { Cartel } from './cartel';
import { ciudadesDe, paredLibre, TIPOS } from './catalogo';

/** Las tiendas de cada ciudad, en el orden en que eligen pared. Una nueva va al final: así las demás no se mudan. */
export const TIENDAS = ['vehiculos', 'ropa', 'muebleria'] as const;
export type Cual = (typeof TIENDAS)[number];
export interface Local { clave: string; pos: Vec3; mira: readonly [number, number] }
/** Metros a los que se ve un cartel. */
const SE_VE = 48;

/** En qué pared va cada tienda, sin tapar el tablero ni otra tienda. La de vehículos, cerca del muelle; las demás evitan las casas. */
export function localesDe(m: Mundo, c: Ciudad): Partial<Record<Cual, Local>> {
  const usados = new Set<Edificio | undefined>([tableroDe(m, c)?.edificio]), lejos = ({ pos: [x, , z] }: Edificio) => Math.hypot(x - c.muelle[0], z - c.muelle[2]), l: Partial<Record<Cual, Local>> = {};
  const orden = [...c.edificios].sort((a, b) => lejos(a) - lejos(b)), casa = (e: Edificio) => Number(TIPOS[c.cultura]?.[e.plano]?.clase === 'casa');
  for (const cual of TIENDAS) for (const e of cual === 'vehiculos' ? orden : [...orden].sort((a, b) => casa(a) - casa(b))) {
    const pos = usados.has(e) ? null : paredLibre(m, e);
    if (!pos) continue;
    usados.add(e);
    l[cual] = { clave: c.clave, pos, mira: RUMBOS[e.giro]! };
    break;
  }
  return l;
}

/** Una tienda con su cartel en cada ciudad. Los carteles no son bloques: aparecen también en partidas empezadas. */
export class Tienda {
  private locales: Local[] | null = null;
  private carteles = new Map<string, { cartel: Cartel; charla: Interactuable }>();
  constructor(private cual: Cual, private d: { nombre: string; rotulo: string; arriba: string; abajo: string; fondo: Color; color: Color }, private abrir: (j: Juego) => void) {}

  iniciar(j: Juego): void { for (const k of [...this.carteles.keys()]) this.descolgar(j, k); this.locales = null; }
  lugares(): Lugar[] { return (this.locales ?? []).map((t) => ({ id: `${this.cual}:tienda:${t.clave}`, nombre: this.d.nombre, pos: t.pos, signo: 'negocio', color: this.d.color, cerca: 12 })); }
  actualizar(j: Juego, dt: number): void {
    this.locales ??= ciudadesDe(j).flatMap((c) => localesDe(j.mundo, c)[this.cual] ?? []);
    const { pos } = j.jugador, { d } = this;
    for (const t of this.locales) {
      if (Math.hypot(t.pos[0] - pos[0], t.pos[1] - pos[1], t.pos[2] - pos[2]) >= SE_VE) { if (this.carteles.has(t.clave)) this.descolgar(j, t.clave); continue; }
      let c = this.carteles.get(t.clave);
      if (!c) {
        const cartel = new Cartel(t.pos, t.mira), { x, y, z } = cartel.objeto.position, centro: Vec3 = [x, y, z];
        cartel.escribir(d.arriba, d.abajo, d.fondo);
        c = { cartel, charla: { radio: 0.45, nombre: d.nombre, rotulo: d.rotulo, centro: () => centro, alUsar: this.abrir } };
        this.carteles.set(t.clave, c);
        j.render.objetos.add(cartel.objeto); j.interactuables.add(c.charla);
      }
      c.cartel.actualizar(dt, false);
    }
  }
  private descolgar(j: Juego, k: string): void { const c = this.carteles.get(k)!; c.cartel.liberar(); j.interactuables.delete(c.charla); this.carteles.delete(k); }
}
