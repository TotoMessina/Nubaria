import { generar } from '../../motor/generador';
import { dondeNacer } from '../../motor/arranque';
import type { Juego } from '../../motor/juego';
import { lugaresLibres } from '../../motor/libre';
import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';

/* Antes el mar era una isla que flotaba cerca de casa. Acá está lo que hace falta para sacarla bien de esas partidas. */
export interface Sitio { centro: Vec3; radio: number }
const RADIOS = [31, 28, 25, 22], NIVEL = 30, ORDEN = 150;

/** Dónde estaba la isla en ese mundo: el lugar de siempre y los de repuesto. Rehace el mundo, así que tarda. */
export function dondeEstaba(r: Registro, semilla: number): Sitio[] {
  let sitios: Sitio[] = [];
  const solo = Object.create(r, { etapas: { value: [...r.etapas.filter((e) => e.orden < ORDEN), {
    id: 'mar', orden: ORDEN, anillo: 'solo', lejos: 'no',
    generar(ctx: Parameters<typeof lugaresLibres>[0]) { for (const radio of RADIOS) if ((sitios = lugaresLibres(ctx, { radio, suelo: NIVEL, aire: 3, puente: 26, margen: 4, cuantos: 3 }).map(([centro]) => ({ centro, radio }))).length) break; },
  }] } }) as Registro;
  generar(solo, semilla);
  return sitios;
}
const natural = (r: Registro, b: number): boolean => { const d = r.bloques[b]; return !!d && (d.id.startsWith('mar:') && (!!d.enAgua || d.id === 'mar:burbujas')); };
/** Borra lo que quedó suelto de la isla: el agua, los corales y los cofres que se habían tocado. Lo que construyó quien juega no se toca. */
export function limpiar(m: Mundo, r: Registro, { centro: [x, , z], radio }: Sitio): number {
  let n = 0;
  for (const [i, b] of [...m.cambios]) {
    const p = m.posicion(i);
    if (Math.hypot(p[0] - x, p[2] - z) > radio + 2 || !(natural(r, b) || r.niveles[b])) continue;
    m.cambiar(...p, 0);
    m.cambios.delete(i);
    n++;
  }
  return n;
}
/** Una partida de cuando era una isla: se limpia lo que quedó, y nadie queda parado en el aire. */
export function despedir(j: Juego, lugar: number): void {
  const { mundo: m, registro: r, jugador: u } = j;
  if ([...m.cambios.values()].some((b) => natural(r, b))) { const s = dondeEstaba(r, j.semilla), aca = s[lugar] ?? s[0]; if (aca) limpiar(m, r, aca); }
  const firme = ([x, y, z]: Vec3) => { for (let h = Math.floor(y); h >= 0; h--) if (m.solido(Math.floor(x), h, Math.floor(z))) return true; return false; };
  if (!firme(u.nacer)) u.nacer = dondeNacer(m, r);
  if (!firme(u.pos)) { u.pos = [...u.nacer]; u.montura = null; u.liberar(m); }
}
