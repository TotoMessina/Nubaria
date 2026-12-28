import type { Juego } from '../../motor/juego';

export type Rol = 'hilo' | 'coloso' | 'centella' | 'armazon' | 'baluarte' | 'iman';
export const ROLES: readonly Rol[] = ['hilo', 'coloso', 'centella', 'armazon', 'baluarte', 'iman'];
/** Lo que no cambia de cada rol. `prueba` es cuánto hay que hacer para ganárselo, y `niveles`, cuánto usarlo para subir. */
export interface Ficha {
  signo: string; color: `#${string}`;
  /** Cómo quiere que le digan. El primero nombra al rol en general. */
  titulos: readonly string[];
  prueba: number; unidad: string; niveles: readonly [number, number];
  /** Medios corazones aparte, el traje multiplica lo que pega, el daño que recibe y el de caer. */
  golpe: number; aguante: number; caida: number;
  /** Cómo se llama su máximo, si dura un rato. */
  furia?: string;
}
export const FICHAS: Readonly<Record<Rol, Ficha>> = {
  hilo: { signo: '🧵', color: '#74e0cc', titulos: ['Hilandera', 'Hilandero', 'Hilván'], prueba: 120, unidad: 'm', niveles: [1500, 6000], golpe: 1, aguante: 1, caida: 1, furia: 'Red' },
  coloso: { signo: '🪨', color: '#ff9d4d', titulos: ['Coloso', 'Colosa', 'Mole'], prueba: 8, unidad: 'golpes', niveles: [60, 240], golpe: 1.6, aguante: 0.7, caida: 0.25, furia: 'Furia' },
  centella: { signo: '⚡', color: '#ffe066', titulos: ['Centella'], prueba: 200, unidad: 'm', niveles: [2000, 8000], golpe: 1, aguante: 1, caida: 0.35 },
  armazon: { signo: '⚙️', color: '#8ff0ea', titulos: ['Armazón'], prueba: 150, unidad: 'm', niveles: [1800, 7000], golpe: 1.2, aguante: 1, caida: 0.35 },
  baluarte: { signo: '🛡️', color: '#e9b949', titulos: ['Baluarte'], prueba: 8, unidad: 'tiros', niveles: [120, 480], golpe: 1.2, aguante: 0.85, caida: 0.7, furia: 'Bastión' },
  iman: { signo: '🧲', color: '#d08aa4', titulos: ['Imán'], prueba: 15, unidad: 'esquirlas', niveles: [250, 1000], golpe: 1, aguante: 1, caida: 0.7, furia: 'Tormenta' },
};
export const ENERGIA = [100, 130, 160] as const;
/** Lo que vuelve por segundo, en el piso y en el aire. */
export const VUELVE = 18, VUELVE_AIRE = 3;
/** Con esto junto se puede usar el poder máximo. */
export const LLENO = 100;

/** `prueba`: lo que lleva hecho con el poder prestado. `titulo`: lo eligió al ganarse el traje. `uso`: cuánto lo usó desde entonces. */
export interface Estado { prueba: number | null; titulo: string | null; uso: number }
/** Un solo rol a la vez: el `activo`. */
export interface Guardado { activo: Rol | null; puesto: boolean; energia: number; maximo: number; roles: Record<Rol, Estado> }
const vacio = (): Estado => ({ prueba: null, titulo: null, uso: 0 });
export const nuevo = (): Guardado => ({ activo: null, puesto: false, energia: ENERGIA[0], maximo: 0, roles: Object.fromEntries(ROLES.map((rol) => [rol, vacio()])) as Record<Rol, Estado> });

const numero = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, x) : 0);
/** Lo guardado, sin confiar en que esté bien. Antes había un solo rol y sus datos iban sueltos. */
export function leer(x: unknown): Guardado {
  const d = (x && typeof x === 'object' ? x : {}) as Partial<Guardado> & { prueba?: unknown; titulo?: unknown; metros?: unknown };
  const g = nuevo(), viejo = !d.roles && ('titulo' in d || 'prueba' in d);
  const roles = (viejo ? { hilo: { prueba: d.prueba, titulo: d.titulo, uso: d.metros } } : d.roles && typeof d.roles === 'object' ? d.roles : {}) as Partial<Record<Rol, Partial<Record<keyof Estado, unknown>>>>;
  for (const rol of ROLES) {
    const e = roles[rol] ?? {}, titulo = FICHAS[rol].titulos.find((t) => t === e.titulo) ?? null;
    g.roles[rol] = { titulo, prueba: titulo || e.prueba == null ? null : Math.min(FICHAS[rol].prueba, numero(e.prueba)), uso: titulo ? numero(e.uso) : 0 };
  }
  const tiene = (rol: Rol) => !!g.roles[rol].titulo || g.roles[rol].prueba !== null;
  g.activo = ROLES.find((q) => q === d.activo) ?? (viejo && tiene('hilo') ? 'hilo' : null);
  g.puesto = d.puesto === true && !!actual(g)?.titulo;
  g.energia = Math.min(tope(g), d.energia === undefined ? Infinity : numero(d.energia));
  g.maximo = Math.min(LLENO, numero(d.maximo));
  return g;
}
export const actual = (g: Guardado): Estado | null => (g.activo ? g.roles[g.activo] : null);
export const nivel = (g: Guardado, rol = g.activo): number => (rol ? 1 + FICHAS[rol].niveles.filter((n) => g.roles[rol].uso >= n).length : 1);
export const tope = (g: Guardado): number => ENERGIA[nivel(g) - 1]!;
export const puede = (g: Guardado): boolean => { const e = actual(g); return !!e && (!!e.titulo || e.prueba !== null); };
export const probando = (g: Guardado): boolean => { const e = actual(g); return !!e && e.prueba !== null; };
/** Pasa a ese rol. Lo juntado para el máximo era del otro. */
export function pasar(g: Guardado, rol: Rol): void {
  if (g.activo !== rol) g.maximo = 0;
  g.activo = rol;
  g.puesto = !!g.roles[rol].titulo;
  g.energia = Math.min(g.energia, tope(g));
}
export function gastar(g: Guardado, n: number): boolean { if (g.energia < n) return false; g.energia -= n; return true; }
export function descansar(g: Guardado, dt: number, enSuelo: boolean): void { g.energia = Math.min(tope(g), g.energia + (enSuelo ? VUELVE : VUELVE_AIRE) * dt); }
/** Devuelve true justo cuando se llena. Con el poder prestado no se junta. */
export function cargar(g: Guardado, n: number): boolean {
  if (!actual(g)?.titulo || g.maximo >= LLENO) return false;
  g.maximo = Math.min(LLENO, g.maximo + n);
  return g.maximo >= LLENO;
}
/** Anota lo usado. Avisa si subió de nivel o si se terminó la prueba. */
export function usar(g: Guardado, n: number): 'nivel' | 'prueba' | null {
  const e = actual(g);
  if (!e || !g.activo) return null;
  if (e.titulo) { const antes = nivel(g); e.uso += n; return nivel(g) > antes ? 'nivel' : null; }
  const meta = FICHAS[g.activo].prueba;
  if (e.prueba === null || e.prueba >= meta) return null;
  e.prueba = Math.min(meta, e.prueba + n);
  return e.prueba >= meta ? 'prueba' : null;
}

/** Lo que comparten los poderes con otros paquetes, en `juego.datos.poderes`. */
export interface PoderesVivos { readonly rol: Rol | null; readonly titulo: string | null; readonly puesto: boolean; readonly nivel: number; /** Suma para el poder máximo. */ cargar(n: number): void; /** Le sacan energía. */ drenar(n: number): void }
export const poderesDe = (j: Juego): PoderesVivos | undefined => j.datos.poderes as PoderesVivos | undefined;
