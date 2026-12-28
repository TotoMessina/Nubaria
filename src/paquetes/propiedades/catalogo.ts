import { RUMBOS } from '../../motor/formas';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Ciudad, Edificio } from '../ciudades/tipos';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';

/** Lo que consume un negocio: tantos por día. */
/** En cuántos días se paga solo un alquiler, y un negocio surtido sin nadie contratado. Con menos, al final los negocios tapan todo lo demás. */
export const SE_PAGA = { casa: 26, negocio: 20 } as const;
export type Surte = readonly [id: string, porDia: number];
export interface Tipo { clase: 'casa' | 'negocio'; nombre: string; precio: number; surte?: Surte }

const casa = (nombre: string, precio: number): Tipo => ({ clase: 'casa', nombre, precio });
const negocio = (nombre: string, precio: number, id: string, porDia: number): Tipo => ({ clase: 'negocio', nombre, precio, surte: [id, porDia] });
/** Qué edificios se compran en cada ciudad, por el `id` de su plano. Los demás son de todos. */
export const TIPOS: Record<string, Record<string, Tipo>> = {
  escarcha: {
    'casa-chica': casa('Casa chica', 120), 'casa-larga': casa('Casa de familia', 220),
    taberna: negocio('El Cuerno Tibio', 800, 'cocina:pan', 2), herreria: negocio('La herrería', 600, 'maquinas:carbon', 6), telar: negocio('El telar', 400, 'base:nubita', 5), ahumadero: negocio('El ahumadero', 350, 'pesca:brumina', 2),
  },
  bosque: {
    nido: casa('Nido', 140), 'nido-grande': casa('Nido de familia', 260),
    taberna: negocio('La Bellota Tibia', 800, 'cocina:pan', 2), botica: negocio('La botica', 450, 'jardin:soplo', 5), taller: negocio('El taller de arcos', 500, 'base:tronco', 8),
    telar: negocio('El telar de sogas', 400, 'base:nubita', 5), panales: negocio('Los panales', 350, 'base:tabla', 8), vivero: negocio('El vivero', 350, 'jardin:baya', 4),
  },
  hongos: {
    seta: casa('Casa de seta', 140), 'seta-grande': casa('Seta de familia', 260),
    taberna: negocio('El Sombrero Viejo', 800, 'cocina:pan', 2), tintoreria: negocio('La tintorería', 400, 'jardin:baya', 5), destileria: negocio('La casa del rocío', 450, 'hongos:espora', 3),
    taller: negocio('El taller de tambores', 450, 'base:tronco', 8), criadero: negocio('El criadero', 400, 'hongos:espora', 2), bodega: negocio('La bodega', 500, 'jardin:nabo', 5),
  },
  prisma: {
    'casa-cupula': casa('Casa de cúpula', 320),
    taberna: negocio('La Media Luna', 800, 'cocina:pan', 2), vidrieria: negocio('La casa del vidrio', 500, 'prisma:cristal', 3), 'taller-lentes': negocio('El taller de lentes', 600, 'cuevas:cristal', 3),
  },
  volcan: {
    'casa-nave': casa('Casa de cobre', 300),
    taberna: negocio('El Último Golpe', 800, 'cocina:pan', 2), taller: negocio('El taller de clavos', 450, 'maquinas:lingote-hierro', 2),
  },
  cerezos: {
    'casa-papel': casa('Pabellón de papel', 320),
    taberna: negocio('La Taza Tibia', 800, 'cocina:pan', 2), faroleria: negocio('La farolería', 500, 'maquinas:carbon', 3),
  },
  corona: {
    'casa-corona': casa('Casa del reino', 140), 'casa-familia': casa('Casa de familia', 260),
    taberna: negocio('El Escudo Roto', 800, 'cocina:pan', 2), armeria: negocio('La armería', 600, 'maquinas:lingote-hierro', 2), horno: negocio('El horno de pan', 450, 'jardin:nabo', 5),
  },
  voltaje: {
    capsula: casa('Cápsula', 180), bloque: casa('Piso en un bloque', 320),
    taberna: negocio('El Cortocircuito', 800, 'corral:miel', 1), taller: negocio('El taller de repuestos', 600, 'maquinas:lingote-cobre', 2), invernadero: negocio('El último jardín', 500, 'jardin:baya', 4),
  },
  vapor: {
    cabana: casa('Casa de tablas', 130), pension: casa('La pensión', 280),
    taberna: negocio('La Última Caldera', 800, 'cocina:pan', 2), taller: negocio('El taller de vapor', 550, 'maquinas:carbon', 5), telegrafo: negocio('El telégrafo', 450, 'maquinas:lingote-cobre', 2),
  },
  raiz: {
    choza: casa('Choza', 120), 'choza-larga': casa('Choza de familia', 230),
    taberna: negocio('El Colmillo', 800, 'jardin:baya', 5), botica: negocio('La botica', 450, 'jardin:soplo', 5), talla: negocio('El tallador', 450, 'base:tronco', 8),
  },
  medianoche: {
    caseron: casa('Caserón angosto', 160), 'caseron-largo': casa('Caserón de familia', 300),
    taberna: negocio('La Última Vela', 800, 'cocina:pan', 2), relojes: negocio('La relojería', 550, 'maquinas:lingote-cobre', 2), cajas: negocio('La carpintería', 450, 'base:tronco', 8),
  },
  marea: {
    barraca: casa('Barraca', 130), 'barraca-larga': casa('Barraca de familia', 240),
    taberna: negocio('El Loro Ausente', 800, 'pesca:brumina', 2), redes: negocio('La casa de las redes', 400, 'base:nubita', 5), perlas: negocio('La casa del coral', 500, 'cuevas:cristal', 3),
  },
  pliego: {
    cuadrito: casa('Cuadrito', 140), tira: casa('Tira de familia', 260),
    taberna: negocio('El Globo Vacío', 800, 'cocina:pan', 2), imprenta: negocio('La imprenta', 550, 'maquinas:carbon', 5), tintero: negocio('La casa de la tinta', 400, 'jardin:baya', 5),
  },
};
/** Casas que se venden por ciudad: las demás siguen siendo de su gente. */
export const CASAS = 2;
/** Hasta dónde llega una casa propia desde el piso. */
const ALTO = 5;

/** Algo que se puede comprar. `clave` es siempre la misma para el mismo mundo. */
export interface Finca { clave: string; ciudad: string; cultura: string; tipo: Tipo; edificio: Edificio; /** Dónde cuelga el cartel, y hacia dónde mira. */ cartel: Vec3; mira: readonly [number, number] }

/** `u` va de costado, `h` hacia arriba y `v` hacia adentro, como en los planos de las ciudades. */
export function en({ pos: [x, y, z], giro }: Edificio, u: number, h: number, v: number): Vec3 {
  const [fx, fz] = RUMBOS[giro]!, [rx, rz] = RUMBOS[(giro + 1) % 4]!;
  return [x + rx * u - fx * v, y + h, z + rz * u - fz * v];
}
/** Si ese lugar está adentro del edificio, con sus paredes. */
export function adentro(e: Edificio, [x, y, z]: Readonly<Vec3>): boolean {
  const [fx, fz] = RUMBOS[e.giro]!, dx = x - e.pos[0], dz = z - e.pos[2], v = -(dx * fx + dz * fz), u = dx * fz - dz * fx, h = y - e.pos[1];
  return v >= 0 && v < e.fondo && Math.abs(u) <= (e.ancho - 1) / 2 && h >= 0 && h <= ALTO;
}
/** Un lugar libre contra la pared del frente, al lado de la puerta. */
export function colgar(m: Mundo, e: Edificio, us: readonly number[] = [1, -1, 2, -2, 3, -3]): Vec3 | null {
  for (const u of us) for (const v of [-1, 0]) if (!m.get(...en(e, u, 2, v)) && m.solido(...en(e, u, 2, v + 1))) return en(e, u, 2, v);
  return null;
}

/** Las ciudades que de verdad están en esta partida: donde ya se había construido quedó el pueblo de antes. */
export const ciudadesDe = (j: Juego): Ciudad[] => ((j.datos.ciudades as Ciudad[] | undefined) ?? []).filter((c) => pueblosVecinos.lista().some((v) => claveDe(v.t) === c.clave && v.t.centro.join() === c.centro.join()));
/** Lo que comparten las propiedades con otros paquetes, en `juego.datos.propiedades`: los negocios propios de una ciudad. `sumar` deja monedas en su caja y devuelve cuántas entraron. */
export interface PropiedadesVivas { /** Todo lo que se tiene acá. */ mias(): { clave: string; clase: Tipo['clase']; nombre: string }[]; negocios(ciudad: string): { nombre: string; sumar(n: number): number }[] }

/** Un lugar en el frente de un edificio que no tapa su cartel de venta. */
export function paredLibre(m: Mundo, e: Edificio): Vec3 | null {
  const pos = colgar(m, e, [-1, 1, -2, 2, -3, 3]);
  return pos && pos.join() !== colgar(m, e)?.join() ? pos : null;
}

/** Lo que se vende en una ciudad: los negocios que haya y algunas casas, primero una grande. Lo que ya es de quien juega está siempre. */
export function fincasDe(m: Mundo, c: Ciudad, existe: (id: string) => boolean, mia: (clave: string) => boolean): Finca[] {
  const tipos = TIPOS[c.cultura];
  if (!tipos) return [];
  const todas = c.edificios.flatMap((edificio): Finca[] => {
    const tipo = tipos[edificio.plano], clave = edificio.pos.join();
    if (!tipo || (tipo.surte && !existe(tipo.surte[0]))) return [];
    const cartel = colgar(m, edificio) ?? (mia(clave) ? en(edificio, 1, 2, -1) : null);
    return cartel ? [{ clave, ciudad: c.clave, cultura: c.cultura, tipo, edificio, cartel, mira: RUMBOS[edificio.giro]! }] : [];
  });
  const casas = todas.filter((f) => f.tipo.clase === 'casa').sort((a, b) => b.tipo.precio - a.tipo.precio), venta = new Set([casas[0], casas.at(-1)].slice(0, CASAS));
  return todas.filter((f) => f.tipo.clase === 'negocio' || venta.has(f) || mia(f.clave));
}
