import { hash2, ruido } from '../../motor/azar';
import { Corriente } from '../../motor/liquidos';
import { ALTO, CENTRO, type Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { DefDimension } from '../../motor/tipos';

export const ROCA = 'brasas:roca', LECHO = 'brasas:lecho', LUMINOSA = 'brasas:luminosa';
/** Las Brasas miden menos que el mundo de arriba: van de INICIO a FIN, y cada paso de acá son ESCALA de allá. */
export const RADIO = 96, INICIO = CENTRO - RADIO, FIN = CENTRO + RADIO, ESCALA = 3;
/** Altura de la lava, y hasta dónde baja el piso debajo de ella. */
export const LAVA = 14, FONDO = 11;
const ORILLA = 10, CASCADAS = 16, RACIMOS = 230;

const suave = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const lomas = (x: number, z: number, ancho: number, s: number) => ruido(x / ancho, z / ancho, s) * 0.68 + ruido((x / ancho) * 2.3, (z / ancho) * 2.3, s + 1) * 0.32;
/** Ruido en las tres direcciones: capas del de dos, mezcladas de a pares. */
const bulto = (x: number, y: number, z: number, s: number) => { const c = y / 7, a = Math.floor(c), t = suave(0, 1, c - a); return mezcla(ruido(x / 11, z / 11, s + a * 131), ruido(x / 11, z / 11, s + (a + 1) * 131), t); };

/** Alturas del piso y del techo en una columna. Donde se tocan hay pared. */
function perfil(x: number, z: number, s: number): { piso: number; techo: number; rio: number } {
  const cauce = Math.abs(lomas(x, z, 58, s + 20) - 0.5), rio = 1 - suave(0.028, 0.085, cauce), lago = 1 - suave(0.2, 0.32, ruido(x / 44, z / 44, s + 30)), hondo = Math.max(rio, lago);
  let piso = mezcla(15 + 17 * suave(0.2, 0.85, lomas(x, z, 34, s)), FONDO, hondo), techo = 42 + 16 * lomas(x, z, 27, s + 10);
  // Macizos que llegan de abajo arriba y separan las cavernas. Los ríos los atraviesan.
  const macizo = suave(0.6, 0.76, lomas(x, z, 30, s + 40)) * (1 - rio);
  piso = mezcla(piso, 34, macizo * 0.8); techo = mezcla(techo, 30, macizo);
  const orilla = 1 - suave(1, ORILLA, Math.min(x - INICIO, FIN - 1 - x, z - INICIO, FIN - 1 - z));
  return { piso: mezcla(piso, 40, orilla), techo: mezcla(techo, 26, orilla), rio: hondo };
}

/** Cavernas cerradas, con un mar de lava abajo, ríos que las unen y racimos de piedra luminosa en el techo. */
export function cavar(r: Registro, { mundo: m, semilla: s, azar, num }: Parameters<DefDimension['generar']>[0]): void {
  const n = (id: string, si = ROCA) => num(r.existe(id) ? id : si);
  const roca = num(ROCA), lecho = num(LECHO), luminosa = num(LUMINOSA), lava = num('liquidos:lava'), basalto = n('volcan:basalto'), magma = n('volcan:magma'), ceniza = n('volcan:ceniza'), oro = n('horizonte:oro');
  for (let z = INICIO; z < FIN; z++) for (let x = INICIO; x < FIN; x++) {
    const { piso, techo } = perfil(x, z, s), borde = x === INICIO || z === INICIO || x === FIN - 1 || z === FIN - 1, negro = ruido(x / 19, z / 19, s + 50) > 0.66;
    for (let y = 0; y < ALTO; y++) {
      if (borde || !y || y === ALTO - 1) { m.poner(x, y, z, lecho); continue; }
      const b = bulto(x, y, z, s + 60), alto = y + (b - 0.5) * 7, h = hash2(x + y * 57, z - y * 31, s + 2);
      if (alto < piso || alto > techo || y < FONDO) m.poner(x, y, z, h > 0.996 && y > 4 ? oro : negro ? basalto : roca);
      else if (y <= LAVA) m.poner(x, y, z, lava);
    }
  }
  /* Lo de encima: ceniza en los llanos y magma en las orillas. */
  for (let z = INICIO + 1; z < FIN - 1; z++) for (let x = INICIO + 1; x < FIN - 1; x++) for (let y = LAVA - 1; y < 40; y++) {
    if (!m.solido(x, y, z) || m.get(x, y + 1, z)) continue;
    const cerca = y <= LAVA + 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => m.get(x + a!, LAVA, z + c!) === lava);
    if (cerca && hash2(x, z, s + 70) > 0.72) m.poner(x, y, z, magma);
    else if (y > LAVA + 1 && ruido(x / 15, z / 15, s + 80) > 0.7) m.poner(x, y, z, ceniza);
  }
  const adentro = () => INICIO + ORILLA + Math.floor(azar() * (2 * RADIO - 2 * ORILLA));
  /** El primer techo sobre el espacio más alto de una columna, o -1. */
  const colgar = (x: number, z: number) => { let y = ALTO - 2; while (y > LAVA && m.solido(x, y, z)) y--; return y > LAVA + 6 ? y : -1; };
  for (let k = 0; k < RACIMOS; k++) {
    let x = adentro(), z = adentro(), y = colgar(x, z);
    if (y < 0) continue;
    for (let i = 3 + Math.floor(azar() * 7); i > 0; i--) {
      if (!m.get(x, y, z)) m.poner(x, y, z, luminosa);
      const c = Math.floor(azar() * 5);
      if (c === 4 && !m.get(x, y - 1, z)) y--;
      else { const a = x + (c === 0 ? 1 : c === 1 ? -1 : 0), d = z + (c === 2 ? 1 : c === 3 ? -1 : 0); if (m.get(a, y + 1, d)) { x = a; z = d; } }
    }
  }
  /* Agujas de basalto. */
  for (let k = 0; k < 160; k++) {
    const x = adentro(), z = adentro(), alto = 2 + Math.floor(azar() * 6);
    const y = piso(m, x, z);
    if (y > LAVA && m.get(x, y, z) !== luminosa) for (let i = 1; i <= alto && !m.get(x, y + i, z); i++) m.poner(x, y + i, z, basalto);
  }
  /* Lava que cae del techo: nace en la roca y ya aparece corriendo. */
  const c = new Corriente(m, r.liquidos, num, (x, y, z, b) => m.poner(x, y, z, b));
  for (let k = 0, puestas = 0; k < 400 && puestas < CASCADAS; k++) {
    const x = adentro(), z = adentro(), y = colgar(x, z) + 1;
    if (!y || !m.solido(x, y, z) || m.get(x, LAVA, z) !== lava || piso(m, x, z) > LAVA) continue;
    m.poner(x, y, z, lava);
    c.avisar(x, y, z);
    puestas++;
  }
  c.asentar();
}
/** El piso más alto de una columna con aire encima, bajo el techo. */
export function piso(m: Mundo, x: number, z: number): number {
  let y = ALTO - 2;
  while (y > 0 && m.solido(x, y, z)) y--;
  while (y > 0 && !m.solido(x, y, z)) y--;
  return y;
}
