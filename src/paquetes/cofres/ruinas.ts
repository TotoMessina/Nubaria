import { hash2 } from '../../motor/azar';
import type { Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';

export const CERRADO = 'cofres:cofre', ANTIGUO = 'cofres:antiguo', ABIERTO = 'cofres:abierto';
/** Cuántos cofres antiguos hay: van en las islas de faro. */
export const ANTIGUOS = 2;
const LEJOS_DE_GENTE = 9, INTENTOS = 120;
/** En las islas del borde, cuántos lugares se prueban hasta que se pueda salir caminando. En el centro no se prueba: movería ruinas de partidas empezadas. */
const PRUEBAS = 8;

export interface Ruina {
  cofre: Vec3;
  antiguo: boolean;
  /** Qué había en cada celda antes de construirla. */
  antes: [celda: number, num: number][];
}

/** Una ruina con su cofre por isla, donde entre. */
export function construirRuinas(ctx: ContextoGeneracion): void {
  const ruinas: Ruina[] = [], { datos } = ctx;
  const ocupado = [...((datos.faros as Vec3[] | undefined) ?? []), ...Object.values((datos.habitantes as Record<string, Vec3> | undefined) ?? {})];
  let antiguos = 0;
  for (const I of ctx.islas) {
    if (ctx.vecinas.length || ctx.lejos || (ctx.cosido && I.tipo !== 'faro')) {
      for (let k = 0; k < PRUEBAS; k++) {
        const p = buscar(ctx, I, ocupado), ruina = p && levantar(ctx, p, false);
        if (!ruina) break;
        if (seSale(ctx.mundo, ruina.cofre)) { ruinas.push(ruina); break; }
        for (const [i, num] of ruina.antes) ctx.mundo.celdas[i] = num;
      }
      continue;
    }
    const p = buscar(ctx, I, ocupado);
    if (!p) continue;
    const antiguo = I.tipo === 'faro' && antiguos < ANTIGUOS;
    if (antiguo) antiguos++;
    ruinas.push(levantar(ctx, p, antiguo));
  }
  datos.ruinas = ruinas;
}

/** Si se puede ir caminando desde el cofre hasta afuera de la ruina, subiendo de a un bloque. */
export function seSale(m: Mundo, cofre: Vec3): boolean {
  const libre = (p: Vec3) => m.solido(p[0], p[1] - 1, p[2]) && !m.solido(...p) && !m.solido(p[0], p[1] + 1, p[2]);
  const cola: Vec3[] = [cofre], vistos = new Set([cofre.join()]);
  for (let p = cola.shift(); p; p = cola.shift()) {
    if (Math.max(Math.abs(p[0] - cofre[0]), Math.abs(p[2] - cofre[2])) > 3) return true;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const dy of [1, 0, -1, -2, -3]) {
      const q: Vec3 = [p[0] + dx, p[1] + dy, p[2] + dz];
      if (vistos.has(q.join()) || !libre(q) || (dy > 0 && m.solido(p[0], p[1] + 2, p[2])) || (dy < 0 && [0, 1].some((k) => m.solido(q[0], p![1] + k, q[2])))) continue;
      vistos.add(q.join());
      cola.push(q);
    }
  }
  return false;
}

/** Un lugar de 5 × 5 parejo, sin árboles y lejos de faros, personajes y el punto de partida. */
function buscar(ctx: ContextoGeneracion, I: Isla, ocupado: Vec3[]): Vec3 | null {
  const { mundo: m, num } = ctx, suelo = num(I.bioma!.suelo.cima);
  busqueda: for (let k = 0; k < INTENTOS; k++) {
    const p = lugar(ctx, I, I.tipo === 'central' ? 7 : 0.5, 0.72);
    if (!p || ocupado.some((o) => Math.hypot(o[0] - p.x, o[2] - p.z) < LEJOS_DE_GENTE)) continue;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const y = m.cima(p.x + dx, p.z + dz);
      if (y < 0 || Math.abs(y - p.y) > 2 || m.get(p.x + dx, y, p.z + dz) !== suelo) continue busqueda;
    }
    return [p.x, p.y, p.z];
  }
  return null;
}

function levantar({ mundo: m, num, azar, semilla }: ContextoGeneracion, [x, y, z]: Vec3, antiguo: boolean): Ruina {
  const antes = new Map<number, number>(), piedra = num('base:pizarra'), ladrillo = num('base:ladrillo'), tronco = num('base:tronco');
  const h = (dx: number, dy: number, dz: number) => hash2(x + dx + dy * 71, z + dz - dy * 37, semilla + 5);
  const poner = (dx: number, dy: number, dz: number, b: number) => {
    const c: Vec3 = [x + dx, y + dy, z + dz], i = m.indice(...c);
    if (!m.dentro(...c)) return;
    if (!antes.has(i)) antes.set(i, m.celdas[i]!);
    m.poner(...c, b);
  };
  const muro = (dx: number, dy: number, dz: number) => poner(dx, dy, dz, h(dx, dy, dz) > 0.45 ? ladrillo : piedra);
  const cada = (f: (dx: number, dz: number) => void) => { for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) f(dx, dz); };

  // Se empareja el suelo y se despeja lo que hubiera encima.
  cada((dx, dz) => {
    const cima = m.cima(x + dx, z + dz) - y;
    for (let dy = cima + 1; dy < 0; dy++) muro(dx, dy, dz);
    for (let dy = 1; dy <= 6; dy++) if (m.get(x + dx, y + dy, z + dz)) poner(dx, dy, dz, 0);
    if (Math.abs(dx) + Math.abs(dz) < 4 && h(dx, 0, dz) > 0.25) muro(dx, 0, dz);
  });

  let hondo = true;
  cada((dx, dz) => { for (let dy = -5; dy < 0; dy++) hondo &&= m.solido(x + dx, y + dy, z + dz); });
  const forma = azar();
  let cofre: Vec3 = [x, y + 1, z];
  if (hondo && forma < 0.4) {
    // Sótano: una pieza bajo tierra, con el techo caído de un lado y una escalera.
    cada((dx, dz) => {
      const borde = Math.max(Math.abs(dx), Math.abs(dz)) === 2;
      for (let dy = -4; dy <= 0; dy++) if (borde || dy === -4 || dy === 0) muro(dx, dy, dz); else poner(dx, dy, dz, 0);
    });
    [-1, -2, -3].forEach((alto, i) => { const dx = i - 1; poner(dx, 0, -1, 0); for (let dy = -3; dy <= alto; dy++) muro(dx, dy, -1); });
    muro(-2, 1, 1); muro(-2, 2, 1); muro(2, 1, 2);
    cofre = [x, y - 3, z + 1];
  } else if (forma < 0.7) {
    // Torre rota: un anillo con una entrada.
    cada((dx, dz) => {
      const d = Math.abs(dx) + Math.abs(dz);
      if (Math.max(Math.abs(dx), Math.abs(dz)) < 2 || d === 4 || (dx === 0 && dz === -2)) return;
      const alto = 2 + Math.floor(h(dx, 9, dz) * 4) - (dz < 0 ? 1 : 0);
      for (let dy = 1; dy <= alto; dy++) muro(dx, dy, dz);
    });
  } else {
    // Arco vencido, con una viga en el suelo.
    for (let dy = 1; dy <= 4; dy++) { muro(-2, dy, 1); if (dy < 4) muro(2, dy, 1); }
    muro(-1, 4, 1); muro(-1, 5, 1); muro(-2, 5, 1);
    for (const dx of [0, 1, 2]) poner(dx, 1, -2, tronco);
    muro(-2, 1, -1); muro(2, 1, 0);
  }
  poner(cofre[0] - x, cofre[1] - y, cofre[2] - z, num(antiguo ? ANTIGUO : CERRADO));
  return { cofre, antiguo, antes: [...antes] };
}

/**
 * En una partida empezada antes de que hubiera ruinas, saca las que caerían donde ya se construyó o se picó.
 * Devuelve sus cofres.
 */
export function retirar(m: Mundo, ruinas: Ruina[]): string[] {
  const tocados = [...m.cambios.keys()].map((i) => m.posicion(i));
  return ruinas.filter(({ cofre: [x, y, z] }) => tocados.some(([a, b, c]) => Math.abs(a - x) <= 5 && Math.abs(c - z) <= 5 && Math.abs(b - y) <= 9)).map(({ cofre, antes }) => {
    for (const [i, num] of antes) if (!m.cambios.has(i)) m.cambiar(...m.posicion(i), num);
    return cofre.join();
  });
}
