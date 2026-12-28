import type { Juego } from '../../motor/juego';
import type { Color } from '../../motor/tipos';
import { ROLES, type Rol } from '../poderes/reglas';

export type Ataque = 'abanico' | 'embiste' | 'onda' | 'sombra' | 'charco' | 'tiron';
export interface Rival {
  nombre: string; color: Color; vida: number; rapidez: number;
  /** En medios corazones. */
  dano: number;
  /** El primero es el suyo; con media vida usa también los otros. */
  ataques: readonly Ataque[];
  /** Lo que se cuenta de cada uno, lo que dice al encontrarse, al ganar y al perder, y cómo se le gana. */
  cuentan: string; reta: string; burla: string; pierde: string; consejo: string;
}
export const RIVALES: Readonly<Record<Rol, Rival>> = {
  hilo: { nombre: 'Tijereta', color: '#e0566c', vida: 80, rapidez: 4.2, dano: 3, ataques: ['abanico', 'embiste'], cuentan: 'Camina sobre dos hojas de tijera, más alto que una puerta. Corta sogas, cordones y conversaciones.', reta: '«Todo hilo termina en un tijeretazo. No es personal: es costura.»', burla: '«¿Ves? Un tajito y se desarma todo.»', pierde: '«Bueno. Era eso o coserme un botón.»', consejo: 'Sus tijeras salen en abanico: corré para el costado.' },
  coloso: { nombre: 'Derrumbe', color: '#d98a4e', vida: 110, rapidez: 2.6, dano: 4, ataques: ['onda', 'charco'], cuentan: 'Es un edificio entero, con ventanas y todo. Donde se sienta, hay que hacer una plaza.', reta: '«Yo también fui un edificio. Me caí. Ahora les toca a los demás.»', burla: '«Escombro. Todo termina en escombro.»', pierde: '«Al fin alguien me apuntala.»', consejo: 'Cuando golpea el piso, saltá la onda.' },
  centella: { nombre: 'Apagón', color: '#8f86d8', vida: 80, rapidez: 3.6, dano: 3, ataques: ['sombra', 'abanico'], cuentan: 'Flota, y nadie le vio los pies. Colecciona faroles. Apagados.', reta: '«Tanta luz… ¿No te cansa la vista? Dejame ayudarte.»', burla: '«Shhh. Así, a oscuras, se descansa mejor.»', pierde: '«Está bien. Pero dejen una velita.»', consejo: 'Si desaparece, no te quedes en el lugar: sale por atrás.' },
  armazon: { nombre: 'Óxido', color: '#c96a35', vida: 95, rapidez: 3, dano: 3, ataques: ['charco', 'abanico'], cuentan: 'Una caldera con seis patas. Le dio la pinza al portón. No hay más portón.', reta: '«Qué chapa tan brillante. Dame una semana con ella. O un minuto.»', burla: '«Chirriás. Eso no se arregla con aceite.»', pierde: '«Me agarraron. Ojo con las bisagras de la celda.»', consejo: 'Deja charcos donde estés: no te quedes quieto.' },
  baluarte: { nombre: 'Ariete', color: '#d9b25a', vida: 105, rapidez: 3.4, dano: 4, ataques: ['embiste', 'onda'], cuentan: 'Un carnero del tamaño de un carro. Nunca usó un picaporte.', reta: '«¿Eso es un escudo o una puerta? No importa. Las abro igual.»', burla: '«Toc, toc.»', pierde: '«La próxima toco el timbre.»', consejo: 'Embiste derecho: correte y se marea.' },
  iman: { nombre: 'Polo Sur', color: '#7fb6e6', vida: 90, rapidez: 3.2, dano: 3, ataques: ['tiron', 'abanico'], cuentan: 'Te llega a la cintura. Te atrae y después te rechaza. Con todos es así.', reta: '«Los opuestos se atraen. Vení, que te muestro el resto.»', burla: '«Te fuiste para el otro lado. Pasa siempre.»', pierde: '«Me quedo. Pero no me pongan cerca de la reja.»', consejo: 'Si te atrae, ponete detrás de una pared o alejate corriendo.' },
};
/** El traje que no eligió nadie. Copia a todos. */
export const NADIE: Rival = { nombre: 'Nadie', color: '#f1ece0', vida: 260, rapidez: 3.6, dano: 4, ataques: ['abanico', 'onda', 'sombra', 'embiste', 'charco', 'tiron'], cuentan: 'El séptimo traje. Esperó mucho que lo eligieran.', reta: '«A ustedes los eligieron. A mí me dejaron en la percha. Ahora voy a ser todos.»', burla: '«Otra vez, nadie. Qué gracioso.»', pierde: 'El traje se queda quieto. Uno de los otros le acomoda el cuello, como a alguien que va a salir por primera vez.', consejo: 'Hace lo que hacen los seis: ya sabés cómo se esquiva cada cosa.' };
/** Quiénes vuelven juntos en la fuga. Al final sale Nadie. */
export const PAREJAS: readonly (readonly [Rol, Rol])[] = [['hilo', 'iman'], ['coloso', 'baluarte'], ['centella', 'armazon']];
export const OLEADAS = PAREJAS.length + 1;

/** Renombre para que alguien se fije en vos, días hasta una revancha, hasta la fuga y hasta que se repita, y retos por día. */
export const RENOMBRE = 8, REVANCHA = 4, FUGA = 1, OTRA_FUGA = 10, POR_DIA = 2;
export const PREMIO = { primera: { monedas: 60, renombre: 6 }, revancha: { monedas: 25, renombre: 3 }, fuga: { monedas: 300, renombre: 30 }, otra: { monedas: 120, renombre: 10 } } as const;

export interface Guardado {
  /** Cuántas veces se le ganó a cada uno, y días que faltan para que vuelva. */
  vencidos: Record<Rol, number>; faltan: Record<Rol, number>;
  /** Fugas frenadas, días que faltan para la próxima y hasta qué tanda se llegó. */
  fugas: number; faltaFuga: number; oleada: number;
  hoy: number;
}
const ceros = (): Record<Rol, number> => Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Rol, number>;
export const nuevo = (): Guardado => ({ vencidos: ceros(), faltan: ceros(), fugas: 0, faltaFuga: FUGA, oleada: 0, hoy: 0 });
const entero = (x: unknown, max = 1e6): number => (typeof x === 'number' && Number.isFinite(x) ? Math.floor(Math.max(0, Math.min(max, x))) : 0);
export function leer(x: unknown): Guardado {
  const d = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof Guardado, unknown>>, g = nuevo();
  const de = (y: unknown): Record<string, unknown> => (y && typeof y === 'object' ? (y as Record<string, unknown>) : {}), v = de(d.vencidos), f = de(d.faltan);
  for (const r of ROLES) { g.vencidos[r] = entero(v[r]); g.faltan[r] = entero(f[r], REVANCHA); }
  g.fugas = entero(d.fugas); g.oleada = entero(d.oleada, OLEADAS - 1); g.hoy = entero(d.hoy, POR_DIA);
  g.faltaFuga = d.faltaFuga === undefined ? FUGA : entero(d.faltaFuga, OTRA_FUGA);
  return g;
}
export const presos = (g: Guardado): number => ROLES.filter((r) => g.vencidos[r] > 0).length;
export const hayFuga = (g: Guardado): boolean => presos(g) === ROLES.length && g.faltaFuga <= 0;
/** Mientras se prepara una fuga, nadie pide revancha. */
export const puedeRetar = (g: Guardado, rol: Rol, renombre: number): boolean => renombre >= RENOMBRE && g.hoy < POR_DIA && g.faltan[rol] <= 0 && !hayFuga(g);
export function vencer(g: Guardado, rol: Rol): (typeof PREMIO)['primera' | 'revancha'] {
  const p = g.vencidos[rol] ? PREMIO.revancha : PREMIO.primera;
  g.vencidos[rol]++; g.faltan[rol] = REVANCHA; g.hoy++;
  return p;
}
export function frenar(g: Guardado): (typeof PREMIO)['fuga' | 'otra'] {
  const p = g.fugas ? PREMIO.otra : PREMIO.fuga;
  g.fugas++; g.oleada = 0; g.faltaFuga = OTRA_FUGA;
  for (const r of ROLES) g.faltan[r] = REVANCHA;
  return p;
}
export function amanecer(g: Guardado): void {
  g.hoy = 0;
  if (presos(g) === ROLES.length) g.faltaFuga = Math.max(0, g.faltaFuga - 1);
  for (const r of ROLES) g.faltan[r] = Math.max(0, g.faltan[r] - 1);
}
/** Lo más que saca un golpe, y cuánto entra según esté en guardia o sin aire. */
export const TOPE = 14, EN_GUARDIA = 0.6, SIN_AIRE = 1.5;
export const entra = (dano: number, cansado: boolean): number => Math.min(TOPE, Math.max(0, dano)) * (cansado ? SIN_AIRE : EN_GUARDIA);
/** Vuelve un poco más fuerte cada vez, hasta un límite. */
export const vidaDe = (r: Rival, veces: number, junto = false): number => Math.round(r.vida * (1 + Math.min(4, veces) * 0.12) * (junto ? 0.7 : 1));
/** Qué hace ahora. De lejos o si está muy arriba, sólo sirve tirar algo. */
export function elige(r: Rival, brava: boolean, lejos: number, alto: number, antes: Ataque | null, azar: () => number): Ataque {
  if (alto > 3.5) return 'abanico';
  const [suyo, ...otros] = r.ataques, l = (brava || r.ataques.length > 2 ? r.ataques : [suyo!]).filter((a) => a !== antes || r.ataques.length < 3).filter((a) => a !== 'onda' || lejos < 9);
  if (!l.length) return otros[0] ?? 'embiste';
  return l[Math.floor(azar() * l.length)]!;
}

/** Lo que comparte con otros paquetes, en `juego.datos.villanos`. */
export interface VillanosVivos { /** Hay un reto o una pelea en curso. */ readonly ocupado: boolean }
export const villanosDe = (j: Juego): VillanosVivos | undefined => j.datos.villanos as VillanosVivos | undefined;
