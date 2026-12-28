import { ALTO } from '../../motor/mundo';
import type { ContextoGeneracion, Vec3 } from '../../motor/tipos';
import type { Maravilla } from '../confines/maravillas';
import { DOMINIOS } from '../cosido/dominios';
import type { Cosido } from '../cosido/tejido';
import { GENTES } from '../vecindad/gentes';
import type { Poblado } from '../vecindad/trazado';
import { ajeno } from './trazado';

/** El lugar que el Mundo Cosido le guarda a la ciudad de un dominio, y otros por si algo lo tapó. En los archipiélagos no hay ninguno. */
export const enSuDominio = (dominio: string, gente: string) => (ctx: ContextoGeneracion): Poblado[] => {
  const s = (ctx.datos.cosido as Cosido | undefined)?.solares.find((q) => q.dominio === dominio);
  if (!s) return [];
  const centro: Vec3 = [s.x, s.y + 1, s.z];
  return [{ nombre: GENTES[gente]!.nombres[0]!, bioma: gente, centro, camas: [], puesto: centro, muelle: centro, antes: [], obra: [] }, ...enTierra(dominio, gente)(ctx)];
};

/** Lo que ocupa una ciudad, hasta dónde se la busca desde el medio de su dominio, y a cuánto queda de un faro y de otra ciudad. */
const OCUPA = 26, BUSCA = 104, DE_FARO = 46, DE_OTRA = 78, OPCIONES = 3;
/** Los lugares más parejos de un dominio, tal como quedó el terreno. No cambia nada de lo que ya hay, así que también sirve en partidas empezadas. */
export const enTierra = (dominio: string, gente: string) => (ctx: ContextoGeneracion): Poblado[] => {
  const { mundo: m, num, biomas, datos } = ctx, c = datos.cosido as Cosido | undefined, d = DOMINIOS.find((q) => q.id === dominio);
  if (!c || !d) return [];
  const [mx, mz] = c.tela.medio(d), suelos = new Set(biomas.flatMap((b) => [b.suelo.cima, b.suelo.relleno]).concat('base:pizarra').map(num)), pueblo = (x: number, y: number, z: number): Poblado => { const centro: Vec3 = [x, y, z]; return { nombre: GENTES[gente]!.nombres[0]!, bioma: gente, centro, camas: [], puesto: centro, muelle: centro, antes: [], obra: [] }; };
  const { tope } = ajeno(ctx, pueblo(mx, 0, mz)), vistos = new Map<number, number>(), evita = [...((datos.faros as Vec3[] | undefined) ?? []).map((p) => [p, DE_FARO] as const), ...((datos.vecindad as Poblado[] | undefined) ?? []).map((t) => [t.centro, DE_OTRA] as const), ...((datos.maravillas as Maravilla[] | undefined) ?? []).map((q) => [q.centro, q.radio + OCUPA + 4] as const), ...Object.values((datos.habitantes as Record<string, Vec3> | undefined) ?? {}).map((p) => [p, OCUPA + 6] as const)];
  /** La altura del suelo, o −1 si ahí no conviene: agua, aire o algo de otros. */
  const alto = (x: number, z: number): number => {
    if (!m.dentro(x, 0, z)) return -1;
    const k = m.columna(x, z), ya = vistos.get(k);
    if (ya !== undefined) return ya;
    let y = ALTO - 1;
    while (y > 0 && !suelos.has(m.get(x, y, z))) y--;
    const v = y < 3 || m.liquido(x, y + 1, z) || (tope.get(k) ?? -1) > y - 2 || c.dominioEn(x, z)?.id !== dominio ? -1 : y;
    vistos.set(k, v);
    return v;
  };
  const l: { x: number; y: number; z: number; malo: number }[] = [];
  for (let z = mz - BUSCA; z <= mz + BUSCA; z += 8) for (let x = mx - BUSCA; x <= mx + BUSCA; x += 8) {
    if (c.tela.en(x, z).borde < OCUPA + 6 || evita.some(([p, r]) => Math.hypot(p[0] - x, p[2] - z) < r)) continue;
    const altos: number[] = [];
    let malo = 0;
    for (let b = -OCUPA; b <= OCUPA; b += 4) for (let a = -OCUPA; a <= OCUPA; a += 4) if (Math.hypot(a, b) <= OCUPA) { const y = alto(x + a, z + b); if (y < 0) malo += Math.hypot(a, b) < 10 ? 60 : 9; else altos.push(y); }
    if (altos.length < 60) continue;
    const y = altos.sort((p, q) => p - q)[altos.length >> 1]!;
    l.push({ x, y, z, malo: malo + altos.reduce((s, q) => s + Math.min(9, Math.abs(q - y)), 0) + Math.hypot(x - mx, z - mz) * 0.1 });
  }
  const van: typeof l = [];
  for (const p of l.sort((a, b) => a.malo - b.malo)) if (van.length < OPCIONES && van.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 22)) van.push(p);
  return van.map((p) => pueblo(p.x, p.y + 1, p.z));
};
