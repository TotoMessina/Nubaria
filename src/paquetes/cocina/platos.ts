import type { Color } from '../../motor/tipos';

/** Con qué se puede cocinar. Los peces comunes valen todos lo mismo. */
export type Ingrediente = 'huevo' | 'pescado' | 'zanahoria' | 'arandano' | 'miel' | 'trigo' | 'papa' | 'harina' | 'tomate' | 'calabaza' | 'maiz' | 'leche' | 'queso';
export const INGREDIENTES: Readonly<Record<string, Ingrediente>> = {
  'fauna:huevo': 'huevo',
  'pesca:brumina': 'pescado', 'pesca:farolito': 'pescado', 'pesca:manta': 'pescado',
  'jardin:nabo': 'zanahoria', 'jardin:baya': 'arandano', 'corral:miel': 'miel', 'jardin:trigo': 'trigo', 'jardin:papa': 'papa', 'molienda:harina': 'harina',
  'jardin:tomate': 'tomate', 'jardin:calabaza': 'calabaza', 'jardin:maiz': 'maiz', 'granja:leche': 'leche', 'granja:queso': 'queso',
};

/** Lo que da un plato durante un rato, además de curar. */
export type Efecto = 'brio' | 'aire' | 'aguante';
export const EFECTOS: Record<Efecto, { etiqueta: string; color: Color; aviso: string; fuerza: number }> = {
  brio: { etiqueta: 'corrés más', color: '#ffb45c', aviso: 'Corrés más rápido', fuerza: 1.25 },
  aire: { etiqueta: 'planeás más', color: '#9fd8ff', aviso: 'Planeás más lejos', fuerza: 0.6 },
  aguante: { etiqueta: 'aguantás más', color: '#ff9f8a', aviso: 'Los golpes te duelen la mitad', fuerza: 0.5 },
};

export interface Plato {
  /** Lo que se saca del fuego. */
  id: `${string}:${string}`;
  lleva: readonly Ingrediente[];
  /** Los que ya existían en otro paquete no tienen nombre ni cura: sólo se cocinan. */
  nuevo?: { nombre: string; arriba: Color; /** Medios corazones. */ cura: number; efectos?: readonly Efecto[]; /** Segundos. */ dura?: number };
}
export const PLATOS: readonly Plato[] = [
  { id: 'cocina:huevo-frito', lleva: ['huevo'], nuevo: { nombre: 'Huevo frito', arriba: '#f4ead2', cura: 4, efectos: ['brio'], dura: 60 } },
  { id: 'cocina:pescado-asado', lleva: ['pescado'], nuevo: { nombre: 'Pescado asado', arriba: '#b9814a', cura: 8 } },
  { id: 'cocina:zanahoria-asada', lleva: ['zanahoria'], nuevo: { nombre: 'Zanahoria asada', arriba: '#d9712a', cura: 8 } },
  { id: 'cocina:mermelada', lleva: ['arandano'], nuevo: { nombre: 'Tostada con mermelada', arriba: '#5a4f9a', cura: 4, efectos: ['aire'], dura: 60 } },
  { id: 'fauna:tortilla', lleva: ['huevo', 'huevo'] },
  { id: 'cocina:panqueques', lleva: ['huevo', 'arandano'], nuevo: { nombre: 'Panqueques con arándanos', arriba: '#d9a55c', cura: 6, efectos: ['aire'], dura: 180 } },
  { id: 'cocina:revuelto', lleva: ['huevo', 'zanahoria'], nuevo: { nombre: 'Revuelto de zanahoria', arriba: '#efc24e', cura: 8, efectos: ['brio'], dura: 180 } },
  { id: 'cocina:pescado-verduras', lleva: ['pescado', 'zanahoria'], nuevo: { nombre: 'Pescado con verduras', arriba: '#c98f55', cura: 10, efectos: ['aguante'], dura: 180 } },
  { id: 'pesca:guiso', lleva: ['pescado', 'arandano'] },
  { id: 'jardin:compota', lleva: ['zanahoria', 'arandano'] },
  { id: 'cocina:caramelos', lleva: ['miel'], nuevo: { nombre: 'Caramelos de miel', arriba: '#e09a24', cura: 2, efectos: ['aguante'], dura: 60 } },
  { id: 'cocina:zanahorias-miel', lleva: ['zanahoria', 'miel'], nuevo: { nombre: 'Zanahorias con miel', arriba: '#e8862c', cura: 10, efectos: ['brio'], dura: 180 } },
  { id: 'cocina:bizcochuelo', lleva: ['huevo', 'miel'], nuevo: { nombre: 'Bizcochuelo de miel', arriba: '#dda04a', cura: 8, efectos: ['brio', 'aire'], dura: 180 } },
  { id: 'cocina:cazuela', lleva: ['huevo', 'pescado', 'zanahoria'], nuevo: { nombre: 'Cazuela de la casa', arriba: '#c4612f', cura: 12, efectos: ['brio', 'aire', 'aguante'], dura: 180 } },
  { id: 'cocina:pan', lleva: ['trigo'], nuevo: { nombre: 'Pan casero', arriba: '#c98a45', cura: 8 } },
  { id: 'cocina:papa-asada', lleva: ['papa'], nuevo: { nombre: 'Papa asada', arriba: '#b98848', cura: 8 } },
  { id: 'cocina:fideos', lleva: ['huevo', 'trigo'], nuevo: { nombre: 'Fideos caseros', arriba: '#ecd28a', cura: 10, efectos: ['brio'], dura: 240 } },
  { id: 'cocina:tortilla-papas', lleva: ['huevo', 'papa'], nuevo: { nombre: 'Tortilla de papas', arriba: '#e2b04a', cura: 12, efectos: ['aguante'], dura: 180 } },
  { id: 'cocina:guiso-verduras', lleva: ['zanahoria', 'papa'], nuevo: { nombre: 'Guiso de verduras', arriba: '#c9772f', cura: 12, efectos: ['aguante'], dura: 240 } },
  { id: 'cocina:pescado-papas', lleva: ['pescado', 'papa'], nuevo: { nombre: 'Pescado con papas', arriba: '#d9a75c', cura: 14, efectos: ['aguante'], dura: 180 } },
  { id: 'cocina:torta', lleva: ['huevo', 'arandano', 'trigo'], nuevo: { nombre: 'Torta de arándanos', arriba: '#d9a55c', cura: 12, efectos: ['brio', 'aire'], dura: 300 } },
  { id: 'cocina:pan-campo', lleva: ['harina'], nuevo: { nombre: 'Pan de campo', arriba: '#d9ab68', cura: 10, efectos: ['brio'], dura: 60 } },
  { id: 'cocina:medialunas', lleva: ['harina', 'miel'], nuevo: { nombre: 'Medialunas', arriba: '#d08a34', cura: 10, efectos: ['brio', 'aire'], dura: 240 } },
  { id: 'cocina:empanadas', lleva: ['harina', 'pescado'], nuevo: { nombre: 'Empanadas de pescado', arriba: '#d99f52', cura: 14, efectos: ['aguante'], dura: 240 } },
  { id: 'cocina:noquis', lleva: ['harina', 'papa'], nuevo: { nombre: 'Ñoquis', arriba: '#efd9a0', cura: 14, efectos: ['brio'], dura: 240 } },
  { id: 'cocina:pastafrola', lleva: ['huevo', 'harina', 'arandano'], nuevo: { nombre: 'Pastafrola de arándanos', arriba: '#cf9448', cura: 14, efectos: ['brio', 'aire'], dura: 360 } },
  { id: 'cocina:tomate-asado', lleva: ['tomate'], nuevo: { nombre: 'Tomates asados', arriba: '#c8452c', cura: 7 } },
  { id: 'cocina:calabaza-asada', lleva: ['calabaza'], nuevo: { nombre: 'Calabaza asada', arriba: '#d9812c', cura: 10 } },
  { id: 'cocina:choclo-asado', lleva: ['maiz'], nuevo: { nombre: 'Choclo asado', arriba: '#e6b838', cura: 8 } },
  { id: 'cocina:leche-tibia', lleva: ['leche'], nuevo: { nombre: 'Leche tibia', arriba: '#f7efdc', cura: 6, efectos: ['aguante'], dura: 60 } },
  { id: 'cocina:provoleta', lleva: ['queso'], nuevo: { nombre: 'Provoleta', arriba: '#e8b84a', cura: 10 } },
  { id: 'cocina:sopa-calabaza', lleva: ['calabaza', 'leche'], nuevo: { nombre: 'Sopa crema de calabaza', arriba: '#e59a3c', cura: 14, efectos: ['aguante'], dura: 300 } },
  { id: 'cocina:humita', lleva: ['maiz', 'leche'], nuevo: { nombre: 'Humita', arriba: '#ecc95a', cura: 12, efectos: ['brio'], dura: 300 } },
  { id: 'cocina:pan-tomate', lleva: ['tomate', 'trigo'], nuevo: { nombre: 'Pan con tomate', arriba: '#d9774a', cura: 10, efectos: ['brio'], dura: 180 } },
  { id: 'cocina:pizza', lleva: ['tomate', 'queso', 'trigo'], nuevo: { nombre: 'Pizza', arriba: '#e0a040', cura: 16, efectos: ['brio', 'aguante'], dura: 420 } },
];

const clave = (l: readonly Ingrediente[]) => [...l].sort().join('+');
const PORLLEVA = new Map(PLATOS.map((p) => [clave(p.lleva), p]));
export const platoDe = (id: string): Plato | undefined => PLATOS.find((p) => p.id === id);
/** El plato que sale con esos ingredientes, en cualquier orden. */
export const platoCon = (ids: readonly string[]): Plato | null => {
  const l = ids.map((id) => INGREDIENTES[id]);
  if (!l.every((x) => x)) return null;
  // La harina también va donde iba trigo.
  return PORLLEVA.get(clave(l as Ingrediente[])) ?? PORLLEVA.get(clave(l.map((x) => (x === 'harina' ? 'trigo' : x!)))) ?? null;
};
