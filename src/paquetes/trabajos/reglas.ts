import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Color, Isla, Vec3 } from '../../motor/tipos';
import { claro } from '../fauna/lugares';
import type { Ciudad, Edificio } from '../ciudades/tipos';
import { en, paredLibre } from '../propiedades/catalogo';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { alguienNuevo, type Datos } from '../pueblo/gente';
import type { Clase } from '../supervivencia/monstruo';

export type Oficio = 'reparto' | 'caza' | 'viaje' | 'magia';
/** Trabajos hechos para llegar a cada nivel, y lo que se regala al subir. */
export const DESDE = [0, 3, 8, 16, 28] as const, PREMIO = [0, 30, 60, 100, 160] as const;
export const NOMBRES: Record<Oficio, { oficio: string; niveles: readonly string[] }> = {
  reparto: { oficio: 'Repartos', niveles: ['Cadete', 'Mensajero', 'Repartidor', 'Correo de las islas', 'Maestro de correos'] },
  viaje: { oficio: 'Pasajeros', niveles: ['Chofer', 'Taxista', 'Piloto', 'Capitán de ruta', 'Leyenda del cielo'] },
  caza: { oficio: 'Recompensas', niveles: ['Rastreador', 'Perseguidor', 'Cazador', 'Cazarrecompensas', 'Leyenda de la bruma'] },
  magia: { oficio: 'Encargos de magia', niveles: ['Aprendiz', 'Chispero', 'Encantador', 'Mago de la ciudad', 'Archimago de las islas'] },
};
/** De 1 a 5. */
export const nivelDe = (hechos: number): number => DESDE.filter((d) => hechos >= d).length;

/** Dónde cuelga el tablero: en la taberna si hay, sin tapar un cartel de venta. */
export function tableroDe(m: Mundo, c: Ciudad): { edificio: Edificio; pos: Vec3 } | null {
  const lejos = (e: Edificio) => (e.plano === 'taberna' ? -1 : Math.hypot(e.pos[0] - c.centro[0], e.pos[2] - c.centro[2]));
  for (const edificio of [...c.edificios].sort((a, b) => lejos(a) - lejos(b))) { const pos = paredLibre(m, edificio); if (pos) return { edificio, pos }; }
  return null;
}

/* ---- Repartos ---- */
export interface Reparto {
  clase: 'reparto'; id: number; ciudad: string;
  /** Las puertas que faltan, y cuántas eran. */
  paradas: Vec3[]; total: number;
  /** Segundos que se dan y los que quedan. */
  tiempo: number; falta: number;
  paga: number;
  /** El negocio propio que manda los paquetes, si es de quien juega. */
  negocio?: string;
}
/** Bloques por segundo con los que se calcula el tiempo: caminando, sin correr. */
const PASO = 4.2;
/** Segundos para arrancar y para cada puerta, y margen para quien no conoce la ciudad: se achica con el nivel. */
const ARRANQUE = 10, PUERTA = 5, HOLGURA = [1.7, 1.6, 1.5, 1.4, 1.3] as const;
/** Lo que se paga por entrega, por cada bloque de camino, y la propina más grande. */
const POR_ENTREGA = 3, POR_BLOQUE = 0.04;
export const PROPINA = 0.5;
/** Entre una puerta y otra. */
const SEPARADAS = 7;

/** Celdas frente a las puertas a las que se llega a pie desde `inicio`, mezcladas y separadas entre sí. */
function puertasDe(m: Mundo, c: Ciudad, inicio: Vec3, cuantas: number, azar: () => number): Vec3[] {
  const pies = alcanzar(m, inicio, 30000).lugares, puertas: Vec3[] = [];
  for (const e of c.edificios.map((x) => [azar(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)) {
    if (puertas.length >= cuantas) break;
    const [x, y, z] = en(e, 0, 1, -1), p = pies.find((q) => q[0] === x && q[2] === z && Math.abs(q[1] - y) <= 1);
    if (p && ![inicio, ...puertas].some((q) => Math.hypot(q[0] - p[0], (q[1] - p[1]) * 2, q[2] - p[2]) < SEPARADAS)) puertas.push(p);
  }
  return puertas;
}
const alPie = (m: Mundo, p: Vec3) => celdaDe(m, [p[0] + 0.5, p[1], p[2] + 0.5]);

/** Elige puertas a las que se llega a pie y calcula el tiempo con el camino de verdad. null si no hay suficientes. */
export function armarReparto(m: Mundo, c: Ciudad, desde: Vec3, nivel: number, azar: () => number): Omit<Reparto, 'id'> | null {
  const inicio = alPie(m, desde);
  if (!inicio) return null;
  const puertas = puertasDe(m, c, inicio, 2 + nivel + (azar() < 0.5 ? 0 : 1), azar);
  if (puertas.length < 2) return null;
  // Lo que se camina yendo siempre a la puerta más cercana.
  let aqui = inicio, camino = 0;
  const quedan = [...puertas];
  while (quedan.length) {
    const a = alcanzar(m, aqui, 30000, (p) => quedan.some((q) => q.join() === p.join()));
    if (!a.hallado) return null;
    camino += a.ruta(a.hallado).length;
    aqui = a.hallado;
    quedan.splice(quedan.findIndex((q) => q.join() === aqui.join()), 1);
  }
  const tiempo = Math.round(ARRANQUE + PUERTA * puertas.length + (camino / PASO) * HOLGURA[nivel - 1]!);
  return { clase: 'reparto', ciudad: c.clave, paradas: puertas, total: puertas.length, tiempo, falta: tiempo, paga: Math.round((puertas.length * POR_ENTREGA + camino * POR_BLOQUE) * (1 + (nivel - 1) * 0.16)) };
}
/** Lo que se cobra: todo y propina si se llegó a tiempo; si no, la parte entregada. */
export function cobroDe(q: Reparto): { paga: number; propina: number } {
  const hechas = q.total - q.paradas.length;
  if (hechas < q.total) return { paga: Math.floor((q.paga * hechas) / q.total), propina: 0 };
  // Con la mitad del tiempo de sobra ya es la propina entera.
  return { paga: q.paga, propina: Math.round(q.paga * PROPINA * Math.min(1, Math.max(0, q.falta) / (q.tiempo * 0.5))) };
}

/* ---- Pasajeros ---- */
export interface Viaje {
  clase: 'viaje'; id: number; ciudad: string;
  quien: Datos;
  /** Dónde espera, a dónde va, y cómo se llama ese lugar. */
  sube: Vec3; baja: Vec3; destino: string;
  /** Es a otra ciudad: hace falta algo que vuele. */
  lejos: boolean;
  /** Metros a los que alcanza con acercarse. */
  radio: number;
  /** Segundos para que llegue conforme, y los que van desde que subió. */
  tiempo: number; va: number;
  /** De 0 a 1: baja con cada golpe. */
  humor: number;
  abordo: boolean;
  paga: number;
}
/** Lo que le saca un golpe al humor. */
export const SUSTO = 0.2;
/** Bloques por segundo que espera de un viaje por tierra y de uno por aire, y los bloques mínimos de cada uno. */
const POR_TIERRA = 5, POR_AIRE = 8, CORTO = 18, LARGO = 70;

/** Un lugar llano y a cielo abierto al que se llega a pie, donde entra una avioneta: el más cercano al muelle. */
export function pistaDe(m: Mundo, c: Ciudad): Vec3 {
  const [x0, y0, z0] = tableroDe(m, c)?.pos ?? c.centro, inicio = alPie(m, [x0, y0 - 1, z0]) ?? alPie(m, c.centro);
  if (!inicio) return [...c.centro];
  // Alrededor, llano; más afuera alcanza con que no haya nada más alto.
  const libre = ([x, y, z]: Vec3, r: number): boolean => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (!m.dentro(x + a, y, z + b)) return false; const h = m.cima(x + a, z + b); if (h >= y || h < y - (Math.max(Math.abs(a), Math.abs(b)) < 2 ? 1 : 3)) return false; } return true; };
  const l = alcanzar(m, inicio, 30000).lugares.sort((a, b) => metros(a, c.muelle) - metros(b, c.muelle));
  return l.find((p) => libre(p, 3)) ?? l.find((p) => libre(p, 2)) ?? l.find((p) => libre(p, 1)) ?? [...c.centro];
}
/** Alguien que quiere ir a otro lado: a otra puerta de la ciudad o, con experiencia, a otro pueblo. */
export function armarViaje(m: Mundo, c: Ciudad, desde: Vec3, pueblos: readonly { nombre: string; pos: Vec3; pista?: () => Vec3 }[], nivel: number, id: number, azar: () => number): Omit<Viaje, 'id'> | null {
  const mejora = 1 + (nivel - 1) * 0.15, comun = { clase: 'viaje', ciudad: c.clave, va: 0, humor: 1, abordo: false } as const, otros = pueblos.filter((p) => metros(p.pos, c.muelle) > LARGO);
  if (nivel > 1 && otros.length && azar() < 0.65) {
    const a = otros[Math.floor(azar() * otros.length)]!, sube = pistaDe(m, c), baja = a.pista?.() ?? a.pos, d = metros(baja, sube);
    return { ...comun, quien: alguienNuevo([], 30000 + id, sube, azar), sube, baja: [...baja], destino: a.nombre, lejos: true, radio: 14, tiempo: Math.round(25 + d / POR_AIRE), paga: Math.round((14 + d / 11) * mejora) };
  }
  const inicio = alPie(m, desde), l = inicio ? puertasDe(m, c, inicio, 9, azar) : [], [sube, ...resto] = l;
  if (!sube) return null;
  const pasos = resto.map((p) => ({ p, n: alcanzar(m, sube, 30000, (q) => q.join() === p.join()) })).flatMap(({ p, n }) => (n.hallado ? [{ p, n: n.ruta(n.hallado).length }] : [])).sort((a, b) => b.n - a.n)[0];
  if (!pasos || pasos.n < CORTO) return null;
  return { ...comun, quien: alguienNuevo([], 30000 + id, sube, azar), sube, baja: pasos.p, destino: 'otra puerta de la ciudad', lejos: false, radio: 3, tiempo: Math.round(12 + pasos.n / POR_TIERRA), paga: Math.round((8 + pasos.n * 0.15) * mejora) };
}
/** La paga va siempre; la propina, según cómo viajó y cuánto tardó. */
export const propinaDe = (v: Viaje): number => Math.round(v.paga * PROPINA * v.humor * Math.max(0, Math.min(1, 2 - v.va / v.tiempo)));

/* ---- Recompensas ---- */
export interface Buscado {
  clase: 'caza'; id: number; ciudad: string;
  nombre: string; monstruo: Clase; nivel: number;
  pos: Vec3; paga: number;
  /** Ya no está: falta cobrar en un tablero. */
  vencido: boolean;
}
export interface Fuerza { monstruo: Clase; vida: number; dano: number; rapidez?: number; escala: number; tono: Color; /** Los comunes que lo acompañan. */ banda: number; dicen: string }
/** Quiénes se buscan en cada nivel. */
export const FUERZAS: readonly (readonly Fuerza[])[] = [
  [{ monstruo: 'errante', vida: 16, dano: 3, escala: 1.12, tono: '#a8c07a', banda: 0, dicen: 'Asusta a los que salen a juntar leña.' }, { monstruo: 'esqueleto', vida: 12, dano: 2, escala: 1.08, tono: '#e8d9a0', banda: 0, dicen: 'Le tira flechas a todo barco que pasa.' }],
  [{ monstruo: 'errante', vida: 26, dano: 3, rapidez: 2.6, escala: 1.18, tono: '#c08a7a', banda: 1, dicen: 'Se lleva las gallinas de noche, y no va solo.' }, { monstruo: 'esqueleto', vida: 20, dano: 3, escala: 1.12, tono: '#b8d0e0', banda: 1, dicen: 'Dicen que nunca erra. Llevá escudo.' }],
  [{ monstruo: 'golem', vida: 38, dano: 5, escala: 1.12, tono: '#c0a080', banda: 0, dicen: 'Tiró abajo un puente entero de un golpe.' }, { monstruo: 'errante', vida: 36, dano: 4, rapidez: 2.7, escala: 1.25, tono: '#a07ac0', banda: 2, dicen: 'Junta a otros como él. Nadie sabe para qué.' }],
  [{ monstruo: 'forjado', vida: 52, dano: 5, escala: 1.15, tono: '#ffb070', banda: 0, dicen: 'Se escapó de Las Brasas y todo lo que toca queda quemado.' }, { monstruo: 'golem', vida: 54, dano: 6, escala: 1.2, tono: '#8ab0a0', banda: 1, dicen: 'Lleva años ahí. Pensaban que era una roca.' }],
  [{ monstruo: 'forjado', vida: 72, dano: 6, rapidez: 2.4, escala: 1.28, tono: '#d08aff', banda: 1, dicen: 'Tres fueron a buscarlo. Volvieron sin nada, ni las botas.' }, { monstruo: 'golem', vida: 78, dano: 6, rapidez: 1.9, escala: 1.32, tono: '#7a90c0', banda: 2, dicen: 'Cuando camina, tiembla la isla de al lado.' }],
];
const APODOS: Record<Clase, readonly string[]> = {
  errante: ['Pata Floja', 'El Rezongón', 'Trapo Viejo', 'Doña Mugre', 'El Sin Zapatos'], esqueleto: ['Costilla', 'El Flaco Ruiz', 'Dedos Largos', 'Tibia Negra', 'La Puntería'],
  golem: ['Cascote', 'El Muro', 'Pedregullo', 'Rompepuentes', 'Abuelo Piedra'], forjado: ['Tizón', 'Yunque', 'El Herrero Hueco', 'Boca de Horno', 'Chispa Negra'],
};
export const fuerzaDe = (b: Buscado): Fuerza => FUERZAS[b.nivel - 1]!.find((f) => f.monstruo === b.monstruo) ?? FUERZAS[b.nivel - 1]![0]!;
/** Metros desde la ciudad a los que puede esconderse, y los que se separa de cualquier pueblo. */
const CERCA = 45, LEJOS = 320, DE_PUEBLO = 42;
const metros = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Alguien a quien buscar en una isla cercana, en un claro. null si no hay dónde. */
export function armarBuscado(m: Mundo, r: Registro, islas: readonly Isla[], c: Ciudad, pueblos: readonly Readonly<Vec3>[], nivel: number, usados: readonly string[], azar: () => number): Omit<Buscado, 'id'> | null {
  const n = nivel > 1 && azar() < 0.3 ? nivel - 1 : nivel, l = FUERZAS[n - 1]!, f = l[Math.floor(azar() * l.length)]!;
  const cerca = islas.filter((I) => I.bioma && I.r >= 7).map((I) => ({ I, d: metros(c.centro, [I.x, 0, I.z]) + azar() * 80 })).filter((x) => x.d < LEJOS).sort((a, b) => a.d - b.d);
  for (const { I } of cerca) {
    const pos = claro(m, r, I, azar, 0.7, 1);
    if (!pos || metros(pos, c.centro) < CERCA || pueblos.some((p) => metros(p, pos) < DE_PUEBLO)) continue;
    const libres = APODOS[f.monstruo].filter((x) => !usados.includes(x)), nombres = libres.length ? libres : APODOS[f.monstruo];
    return { clase: 'caza', ciudad: c.clave, nombre: nombres[Math.floor(azar() * nombres.length)]!, monstruo: f.monstruo, nivel: n, pos, vencido: false, paga: Math.round(10 + 17 * n + metros(pos, c.centro) / 25) };
  }
  return null;
}
