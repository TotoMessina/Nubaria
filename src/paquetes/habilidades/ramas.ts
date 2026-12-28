import type { Dotes } from '../../motor/dotes';

export interface Habilidad {
  id: string; nombre: string;
  /** Lo que hace con ese grado. */
  detalle: (g: number) => string;
  max: number;
  /** Puntos por cada grado. */
  cuesta: number;
  /** Con tener una de éstas alcanza. */
  pide: string[];
  /** Lugar en su rama, de 0 a 100. */
  x: number; y: number;
  dibujo: string;
  aplicar: (d: Dotes, g: number) => void;
}
export interface Rama { id: string; nombre: string; color: string; habilidades: Habilidad[] }
export type Grados = Record<string, number>;

/** Corazones que suma cada grado de Corazón fuerte. Van aparte porque quedan en la vida de quien juega. */
export const CORAZON = 'corazon';
/** Bloques que saca Leñador de una vez, como mucho, y si está aprendida. */
export const LENADOR = 'lenador';

const por = (v: number) => `${Math.round(v * 100)} %`;
/** Los cinco lugares de una rama: raíz, dos del medio, la que los une y la de arriba de todo. */
const RAIZ = { x: 50, y: 11, max: 3, cuesta: 1, pide: [] as string[] }, UNO = { x: 24, y: 36, max: 2, cuesta: 2 }, DOS = { ...UNO, x: 76 }, UNE = { x: 50, y: 61, max: 2, cuesta: 2 }, CIMA = { x: 50, y: 87, max: 1, cuesta: 4 };

export const RAMAS: readonly Rama[] = [
  { id: 'explorador', nombre: 'Explorador', color: '#6fc8e8', habilidades: [
    { ...RAIZ, id: 'paso', nombre: 'Pies ligeros', detalle: (g) => `Caminás y corrés ${por(g * 0.06)} más rápido`, dibujo: 'M4 1h4v7l5 2.500c1.500.8 2 1.800 2 3.500H2V9l2-2ZM2 15h13v1H2Z', aplicar: (d, g) => { d.paso = 1 + g * 0.06; } },
    { ...UNO, id: 'caida', nombre: 'Caída suave', pide: ['paso'], detalle: (g) => `Al caer te lastimás ${por(g * 0.3)} menos`, dibujo: 'M7 1h2v7h4l-5 5-5-5h4ZM2 14h12v1.500H2Z', aplicar: (d, g) => { d.caida = 1 - g * 0.3; } },
    { ...DOS, id: 'planeo', nombre: 'Buen planeador', pide: ['paso'], detalle: (g) => `Al planear bajás ${por(g * 0.12)} más lento`, dibujo: 'M8 2 15.500 9 11 8.500 8 12 5 8.500.500 9Z', aplicar: (d, g) => { d.planeo = 1 - g * 0.12; } },
    { ...UNE, id: 'nado', nombre: 'Buen nadador', pide: ['caida', 'planeo'], detalle: (g) => `Nadás ${por(g * 0.25)} más rápido`, dibujo: 'M11.500 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM2 7l5-4 3 5-2 1.500H4ZM1 11c2-1.500 3-1.500 5 0s3 1.500 5 0 2.500-1.300 4 0v2c-1.500-1.300-2-1.300-4 0s-3 1.500-5 0-3-1.500-5 0Z', aplicar: (d, g) => { d.nado = 1 + g * 0.25; } },
    { ...CIMA, id: 'salto', nombre: 'Salto de cabra', pide: ['nado'], detalle: () => 'Saltás dos bloques de alto', dibujo: 'M8 1 13 7h-3v4H6V7H3ZM2 13h5v2H2Zm7 0h5v2H9Z', aplicar: (d) => { d.salto = 1.2; } },
  ] },
  { id: 'minero', nombre: 'Minero', color: '#f0b45a', habilidades: [
    { ...RAIZ, id: 'pica', nombre: 'Manos rápidas', detalle: (g) => `Rompés todo ${por(g * 0.12)} más rápido`, dibujo: 'M2 3c5-3 9-2 12 3l-3-1.500L4.500 15 2.500 13.500 8 4C6 2.500 4 2.500 2 3Z', aplicar: (d, g) => { d.pica = 1 + g * 0.12; } },
    { ...UNO, id: 'cuida', nombre: 'Mano cuidadosa', pide: ['pica'], detalle: (g) => `${por(g * 0.2)} de las veces, lo que usás no se gasta`, dibujo: 'M8 1 14 3v5c0 4-2.500 6-6 7.500C4.500 14 2 12 2 8V3Zm-1 9.500 5-5-1.200-1.200L7 8 5.500 6.500 4.300 7.700Z', aplicar: (d, g) => { d.cuida = g * 0.2; } },
    { ...DOS, id: 'veta', nombre: 'Buen ojo', pide: ['pica'], detalle: (g) => `${por(g * 0.15)} de los minerales te dejan uno más`, dibujo: 'M4 2h8l3 4-7 9-7-9Zm1 1.500L3.500 6h3Zm6 0L9.500 6h3ZM8 4 7 6h2Z', aplicar: (d, g) => { d.veta = g * 0.15; } },
    { ...UNE, max: 1, id: 'alcance', nombre: 'Brazo largo', pide: ['cuida', 'veta'], detalle: () => 'Rompés y colocás un bloque más lejos', dibujo: 'M1 6h9V3l5 5-5 5v-3H1Z', aplicar: (d) => { d.alcance = 1; } },
    { ...CIMA, id: 'veta-entera', nombre: 'Veta entera', pide: ['alcance'], detalle: () => 'Al sacar un mineral salen los iguales que tiene pegados. Agachado, sale uno solo', dibujo: 'M1 2h6v6H1Zm8 0h6v6H9ZM5 10h6v5H5Z', aplicar: (d) => { d.vetaEntera = true; } },
  ] },
  { id: 'guerrero', nombre: 'Guerrero', color: '#f0776a', habilidades: [
    { ...RAIZ, id: CORAZON, nombre: 'Corazón fuerte', detalle: (g) => `Tenés ${g === 1 ? 'un corazón' : `${g} corazones`} más`, dibujo: 'M8 14.500C3 11 1 8.500 1 5.500A3.500 3.500 0 0 1 8 4a3.500 3.500 0 0 1 7 1.500c0 3-2 5.500-7 9Z', aplicar: () => {} },
    { ...UNO, id: 'certero', nombre: 'Golpe certero', pide: [CORAZON], detalle: (g) => `${por(g * 0.12)} de tus golpes pegan el doble`, dibujo: 'M13 1h2v2L7.500 10.500 9 12l-1.500 1.500-2-2L3 14l-1.500-1.500L4 10 2 8l1.500-1.500L5 8Z', aplicar: (d, g) => { d.certero = g * 0.12; } },
    { ...DOS, id: 'esquiva', nombre: 'Reflejos', pide: [CORAZON], detalle: (g) => `Esquivás ${por(g * 0.1)} de los golpes`, dibujo: 'M9 1 3 9h4l-1 6 7-8.500H8.500Z', aplicar: (d, g) => { d.esquiva = g * 0.1; } },
    { ...UNE, id: 'cura', nombre: 'Buena salud', pide: ['certero', 'esquiva'], detalle: (g) => `Te curás solo ${por(g * 0.3)} más rápido`, dibujo: 'M6 1h4v5h5v4h-5v5H6v-5H1V6h5Z', aplicar: (d, g) => { d.cura = 1 + g * 0.3; } },
    { ...CIMA, id: 'segundo-aire', nombre: 'Segundo aire', pide: ['cura'], detalle: () => 'Cuando un golpe te iba a vencer, quedás con un corazón. Vuelve a servir a los 5 minutos', dibujo: 'M8 2a6 6 0 0 1 5.500 3.500L15 4v5h-5l1.700-1.700A4 4 0 1 0 12 10h2a6 6 0 1 1-6-8Z', aplicar: (d) => { d.segundoAire = 300; } },
  ] },
  { id: 'campo', nombre: 'Campo', color: '#8fd06a', habilidades: [
    { ...RAIZ, id: 'cosecha', nombre: 'Mano verde', detalle: (g) => `${por(g * 0.25)} de las cosechas dan un fruto más`, dibujo: 'M7 15V9C3 9 1 7 1 3c4 0 6 1.500 7 4 .5-3 3-5 7-5 0 5-2 7.500-6 7.500V15Z', aplicar: (d, g) => { d.cosecha = g * 0.25; } },
    { ...UNO, id: 'pesca', nombre: 'Buen pescador', pide: ['cosecha'], detalle: (g) => `Los peces pican ${por(g * 0.25)} más seguido`, dibujo: 'M1 8c2.500-4 7-5 10-1.500L15 4v8l-4-2.500C8 13 3.500 12 1 8Zm3.500-1.500v1.500H6V6.500Z', aplicar: (d, g) => { d.pesca = 1 + g * 0.25; } },
    { ...DOS, id: 'comida', nombre: 'Buen diente', pide: ['cosecha'], detalle: (g) => `Lo que comés te cura ${g === 1 ? 'medio corazón' : 'un corazón'} más`, dibujo: 'M8 4c1-2 2-3 4-3 0 2-1 3-3 3.500C13 3.500 15 6 14.500 9S11 15 9.500 15 8.500 14.500 8 14.500 7 15 6.500 15 2 12 1.500 9 3 3.500 8 4Z', aplicar: (d, g) => { d.comida = g; } },
    { ...UNE, id: 'aprende', nombre: 'Curiosidad', pide: ['pesca', 'comida'], detalle: (g) => `Ganás ${por(g * 0.15)} más de experiencia`, dibujo: 'M1 3c3-1 5-1 7 .5C10 2 12 2 15 3v10c-3-1-5-1-7 .5C6 12 4 12 1 13Zm6.300 2V11h1.400V5Z', aplicar: (d, g) => { d.aprende = 1 + g * 0.15; } },
    { ...CIMA, id: LENADOR, nombre: 'Leñador', pide: ['aprende'], detalle: () => 'Con un hacha, cae el tronco entero de arriba. Agachado, sale un bloque solo', dibujo: 'M3 1h6c4 0 6 2 6 5l-3-1-2 1-1-1L4.500 15 2.500 14 7 5 3 4Z', aplicar: () => {} },
  ] },
];
export const HABILIDADES: readonly Habilidad[] = RAMAS.flatMap((r) => r.habilidades);

/** Experiencia que pide el primer punto, y cuánto más pide cada uno que el anterior. */
const PRIMERO = 15, MAS = 4;
/** Experiencia juntada en total para tener `n` puntos. */
export const paraPuntos = (n: number): number => n * PRIMERO + (n * (n - 1) * MAS) / 2;
export function puntosDe(total: number): number {
  let n = 0;
  while (paraPuntos(n + 1) <= total) n++;
  return n;
}
export const gastados = (g: Grados): number => HABILIDADES.reduce((s, h) => s + (g[h.id] ?? 0) * h.cuesta, 0);

export type Estado = 'completa' | 'lista' | 'cara' | 'cerrada';
/** Si se le puede sumar un grado con esos puntos libres. */
export function estadoDe(h: Habilidad, g: Grados, libres: number): Estado {
  if ((g[h.id] ?? 0) >= h.max) return 'completa';
  if (h.pide.length && !h.pide.some((id) => g[id])) return 'cerrada';
  return libres >= h.cuesta ? 'lista' : 'cara';
}
/** Lo que suman otros paquetes, por ejemplo una alianza. Después de cambiarlo hay que llamar a `rehacer`. */
export const ademas = new Set<(d: Dotes) => void>();
let ultimos: Grados = {};
export const rehacer = (d: Dotes): void => aplicar(d, ultimos);
/** Deja en `d` lo que dan esas habilidades y lo de `ademas`, y nada más. */
export function aplicar(d: Dotes, g: Grados): void {
  ultimos = g;
  d.reiniciar();
  for (const f of ademas) f(d);
  for (const h of HABILIDADES) { const n = Math.min(h.max, g[h.id] ?? 0); if (n) h.aplicar(d, n); }
}
