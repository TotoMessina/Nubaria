import { CENTRO, type Mundo } from './mundo';
import type { Registro } from './registro';
import type { Vec3 } from './tipos';

/** Hasta dónde del centro se busca, y cuánto lugar sin hojas hace falta alrededor: las ramas sobresalen de su bloque. */
const BUSCA = 14, AIRE = 2;

/** Dónde empieza una partida: el lugar despejado más cercano al centro, parado en el suelo y con vista adelante. */
export function dondeNacer(m: Mundo, r: Registro): Vec3 {
  const lugares: [x: number, z: number, d: number][] = [];
  for (let z = -BUSCA; z <= BUSCA; z++) for (let x = -BUSCA; x <= BUSCA; x++) {
    const d = Math.hypot(x, z);
    if (d <= BUSCA) lugares.push([CENTRO + x, CENTRO + z, d]);
  }
  lugares.sort((a, b) => a[2] - b[2]);
  const [x, z] = lugares.find(([a, b]) => despejado(m, r, a, b)) ?? [CENTRO, CENTRO];
  return [x + 0.5, m.cima(x, z) + 1, z + 0.5];
}

export function despejado(m: Mundo, r: Registro, x: number, z: number): boolean {
  const y = m.cima(x, z), hojas = (a: number, b: number, c: number) => r.bloques[m.get(a, b, c)]?.follaje === 'hojas';
  // Suelo de verdad: ni una copa ni un techo.
  for (let i = 0; i < 4; i++) if (!m.cubo(x, y - i, z) || hojas(x, y - i, z)) return false;
  if (m.get(x, y + 1, z) || m.get(x, y + 2, z)) return false;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (Math.abs(m.cima(x + a, z + b) - y) > 1) return false;
  for (let a = -AIRE; a <= AIRE; a++) for (let c = -AIRE; c <= AIRE; c++) for (let h = 1; h <= 4; h++) if (hojas(x + a, y + h, z + c)) return false;
  // Se empieza mirando hacia -z.
  for (let i = 1; i <= 4; i++) if (m.solido(x, y + 2, z - i) || hojas(x, y + 2, z - i)) return false;
  return true;
}
