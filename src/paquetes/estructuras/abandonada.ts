import type { Vec3 } from '../../motor/tipos';
import { ANTORCHA, ESCOMBROS, type Estructura, HUESOS, type Plano, RIEL, TABLA_FLOJA, TELARANA, VAGONETA } from './plano';

const NIVELES = [-7, -14, -21], PASO = 7, ABISMO = 5.6;
type Nudo = readonly [i: number, k: number];
const clave = (a: Nudo, b: Nudo) => [a.join(), b.join()].sort().join('|');

/** Un laberinto de galerías en tres niveles, alrededor de un abismo que se cruza por puentes viejos. */
export function abandonada(p: Plano): Estructura {
  const tronco = p.num('base:tronco'), tabla = p.num('base:tabla'), piedra = p.num('base:pizarra'), CENTRO: Nudo = [0, 0];
  const nudos = NIVELES.map((_, n) => { const l: Nudo[] = []; for (let k = -2; k <= 2; k++) for (let i = -2; i <= 2; i++) if (Math.hypot(i, k) * PASO < (n === 2 ? 15 : 16)) l.push([i, k]); return l; });
  const lados = ([i, k]: Nudo, n: number): Nudo[] => nudos[n]!.filter(([a, b]) => Math.abs(a - i) + Math.abs(b - k) === 1);
  const esCentro = ([i, k]: Nudo) => !i && !k;

  /* Por dónde se baja. Esos tramos no llevan galería en ninguno de los dos niveles. */
  const bajadas: { n: number; a: Nudo; b: Nudo }[] = [], vedado: Set<string>[] = [new Set([clave([0, 2], [1, 2])]), new Set(), new Set()];
  // En el segundo nivel el abismo tiene un solo puente.
  for (const k of [-1, 1]) vedado[1]!.add(clave(CENTRO, [0, k]));
  for (const n of [0, 1]) for (const [a, b] of p.mezclar(nudos[2]!.flatMap((x) => lados(x, 2).map((y) => [x, y] as const)))) {
    if (bajadas.filter((d) => d.n === n).length === 2) break;
    const c = clave(a, b);
    if (esCentro(a) || esCentro(b) || vedado[n]!.has(c) || vedado[n + 1]!.has(c) || bajadas.some((d) => d.n === n && [d.a, d.b].some((x) => [a, b].some((y) => Math.hypot(x[0] - y[0], x[1] - y[1]) < 2)))) continue;
    vedado[n]!.add(c); vedado[n + 1]!.add(c);
    if ([n, n + 1].some((q) => !une(nudos[q]!, (x) => lados(x, q), vedado[q]!))) { vedado[n]!.delete(c); vedado[n + 1]!.delete(c); continue; }
    bajadas.push({ n, a, b });
  }

  /* Cada nivel: un recorrido que une todo y algunos pasos de más. */
  const tramos = NIVELES.map((_, n) => {
    const hechos = new Map<string, readonly [Nudo, Nudo, boolean]>(), vistos = new Set(['0,0']), pila: Nudo[] = [CENTRO];
    const puede = (a: Nudo, b: Nudo) => !vedado[n]!.has(clave(a, b));
    for (let a = pila.at(-1); a; a = pila.at(-1)) {
      const b = p.mezclar(lados(a, n)).find((x) => !vistos.has(x.join()) && puede(a, x));
      if (!b) { pila.pop(); continue; }
      vistos.add(b.join()); hechos.set(clave(a, b), [a, b, true]); pila.push(b);
    }
    for (const a of nudos[n]!) for (const b of lados(a, n)) if (puede(a, b) && !hechos.has(clave(a, b)) && (esCentro(a) || esCentro(b) || p.azar() < 0.2)) hechos.set(clave(a, b), [a, b, esCentro(a) || esCentro(b)]);
    return [...hechos.values()];
  });

  /* Primero se cava todo. */
  for (let y = NIVELES[2]!; y <= -4; y++) for (let z = -6; z <= 6; z++) for (let x = -6; x <= 6; x++) if (Math.hypot(x, z) <= ABISMO + p.suerte(x, y >> 1, z, 4) * 0.7 - 0.3) p.cavar(x, y, z);
  const piezas = NIVELES.map((_, n) => p.mezclar(nudos[n]!.filter((x) => !esCentro(x) && !(n === 0 && x[1] === 2 && x[0] >= 0) && !bajadas.some((d) => (d.n === n || d.n === n - 1) && [d.a, d.b].some((y) => y.join() === x.join())))));
  const guarida = piezas[2]!.reduce((a, b) => (Math.hypot(...b) >= Math.hypot(...a) ? b : a));
  piezas[2]!.splice(piezas[2]!.indexOf(guarida), 1);
  NIVELES.forEach((y, n) => {
    for (const x of nudos[n]!) {
      if (esCentro(x)) continue;
      const r = n === 2 && x === guarida ? 3 : piezas[n]!.includes(x) ? 2 : 1;
      p.hueco(x[0] * PASO - r, y, x[1] * PASO - r, x[0] * PASO + r, y + (r > 1 ? 3 : 2), x[1] * PASO + r);
    }
    for (const [a, b] of tramos[n]!) {
      const [x0, x1] = [a[0] * PASO, b[0] * PASO].sort((q, w) => q - w) as [number, number], [z0, z1] = [a[1] * PASO, b[1] * PASO].sort((q, w) => q - w) as [number, number];
      p.hueco(x0 - Number(x0 === x1), y, z0 - Number(z0 === z1), x1 + Number(x0 === x1), y + 2, z1 + Number(z0 === z1));
    }
  });

  /* Puentes, vigas, rieles y derrumbes. */
  NIVELES.forEach((y, n) => {
    for (const [a, b, firme] of tramos[n]!) {
      const dx = b[0] - a[0], dz = b[1] - a[1];
      for (let t = 0; t <= PASO; t++) {
        const x = a[0] * PASO + dx * t, z = a[1] * PASO + dz * t, puente = n < 2 && Math.hypot(x, z) <= ABISMO + 0.8;
        if (puente) {
          for (const s of [-1, 0, 1]) { const h = p.suerte(x + s * dz, y, z + s * dx, 6); if (s === 0 || h > 0.4) p.poner(x + s * dz, y - 1, z + s * dx, (Math.abs(x) + Math.abs(z)) % 3 === 2 && h > 0.3 ? TABLA_FLOJA : tabla); }
          continue;
        }
        if (n < 2 && (esCentro(a) || esCentro(b)) && Math.hypot(x, z) < ABISMO + 1.6) continue;
        if (t === 2 || t === 5) {
          for (const s of [-1, 1]) if (p.suerte(x, y, z, 7 + s) > 0.15) for (let h = 0; h < 2; h++) p.poner(x + s * dz, y + h, z + s * dx, tronco);
          if (p.suerte(x, y, z, 5) > 0.2) for (const s of [-1, 0, 1]) p.poner(x + s * dz, y + 2, z + s * dx, tabla);
          if (p.suerte(x, y, z, 11) > 0.8) p.antorcha(x + dx, y, z + dz + 0);
          if (p.suerte(x, y, z, 13) > 0.3) p.adorno(x, y, z, RIEL);
        } else if (t && t < PASO && !firme && t !== 1 && t !== 6) {
          // Un derrumbe: se puede abrir con un pico, pero hay otro camino.
          for (const s of [-1, 0, 1]) for (let h = 0; h < 3; h++) if (p.suerte(x + s, y + h, z, 12) < 0.9) p.poner(x + s * dz, y + h, z + s * dx, ESCOMBROS);
        } else if (p.suerte(x, y, z, 13) > 0.25) p.adorno(x, y, z, RIEL);
      }
    }
  });

  /* Bajadas: la escalera pisa sobre lo ya cavado. */
  const bajar = (x0: number, z0: number, dx: number, dz: number, desde: number, cuanto: number, largo = cuanto) => {
    for (let t = 0; t <= largo; t++) {
      const x = x0 + dx * t, z = z0 + dz * t, y = desde - Math.min(cuanto, t);
      for (const s of [-1, 0, 1]) { for (let h = 0; h < 4; h++) if (h < 3 || t) p.cavar(x + s * dz, y + h, z + s * dx); p.poner(x + s * dz, y - 1, z + s * dx, t % 2 ? tabla : piedra); }
    }
  };
  for (const { n, a, b } of bajadas) bajar(a[0] * PASO, a[1] * PASO, b[0] - a[0], b[1] - a[1], NIVELES[n]!, 7);

  /* Qué hay en cada lugar. */
  const usar = (n: number): Vec3 => { const [i, k] = piezas[n]!.pop() ?? guarida; return [i * PASO, NIVELES[n]!, k * PASO]; };
  const cofre = (n: number, clase: 'comun' | 'bueno') => { if (!piezas[n]!.length) return; const [x, y, z] = usar(n); p.cofre(x, y, z, clase); p.adorno(x + 1, y, z + 1, VAGONETA); p.telas(x - 2, y + 1, z - 2, x + 2, y + 3, z + 2, 0.3); };
  const generador = (n: number, clases: ('errante' | 'esqueleto')[]) => { if (!piezas[n]!.length) return; const [x, y, z] = usar(n); p.generador(x, y, z, clases); p.adorno(x + 2, y, z + 2, HUESOS); };
  const nido = (n: number) => { if (!piezas[n]!.length) return; const [x, y, z] = usar(n); p.nido(x, y, z); p.telas(x - 2, y, z - 2, x + 2, y + 3, z + 2, 0.5); };
  cofre(0, 'comun'); nido(0); cofre(0, 'comun'); nido(0);
  generador(1, ['errante']); cofre(1, 'comun'); nido(1); cofre(1, 'bueno'); nido(1);
  generador(2, ['esqueleto', 'errante']); cofre(2, 'bueno'); nido(2);
  // La red del fondo del abismo: frena a quien se cae.
  for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) if (Math.hypot(x, z) < ABISMO - 0.6 && Math.abs(x) > 1 && Math.abs(z) > 1 && p.suerte(x, 1, z, 14) > 0.35) p.poner(x, NIVELES[2]! + 3, z, TELARANA);
  const gx = guarida[0] * PASO, gz = guarida[1] * PASO, gy = NIVELES[2]!;
  p.cofre(gx + 2 * Math.sign(gx), gy, gz + 2 * Math.sign(gz), 'tesoro');
  p.antorcha(gx - 3, gy, gz - 3); p.antorcha(gx + 3, gy, gz - 3); p.adorno(gx - 2, gy, gz + 3, VAGONETA);
  p.jefe([gx, gy, gz], [gx - 3, gy, gz - 3], [gx + 3, gy + 3, gz + 3]);

  /* La boca: una zanja con marco de madera, y lo que quedó del campamento. */
  bajar(8, 14, -1, 0, 1, 8);
  for (const s of [-2, 2]) for (let y = 1; y <= 3; y++) p.poner(9, y, 14 + s, tronco);
  for (let z = 11; z <= 17; z++) p.poner(9, 4, z, tabla);
  p.poner(9, 5, 14, ANTORCHA);
  for (let x = 9; x <= 14; x++) p.adorno(x, 1, 14, RIEL);
  p.adorno(15, 1, 14, VAGONETA);
  for (let z = -10; z <= -5; z++) for (let x = -9; x <= -3; x++) {
    const borde = x === -9 || x === -3 || z === -10 || z === -5, punta = (x === -9 || x === -3) && (z === -10 || z === -5);
    if (p.suerte(x, 0, z, 15) > 0.3) p.poner(x, 0, z, tabla);
    if (borde && !(x === -3 && z === -8)) for (let y = 1; y <= 3; y++) if (p.suerte(x, y, z, 15) > (punta ? 0.1 : 0.15 + y * 0.2)) p.poner(x, y, z, punta ? tronco : tabla);
  }
  p.poner(-8, 0, -9, tabla); p.poner(-8, 1, -9, 0); p.cofre(-8, 1, -9, 'comun'); p.adorno(-6, 1, -7, HUESOS);
  return p.terminar();
}
/** ¿Se llega de cualquier lado a cualquier otro sin los tramos vedados? */
function une(nudos: Nudo[], lados: (x: Nudo) => Nudo[], vedado: Set<string>): boolean {
  const vistos = new Set([nudos[0]!.join()]), cola = [nudos[0]!];
  for (let a = cola.shift(); a; a = cola.shift()) for (const b of lados(a)) if (!vistos.has(b.join()) && !vedado.has(clave(a, b))) { vistos.add(b.join()); cola.push(b); }
  return vistos.size === nudos.length;
}
