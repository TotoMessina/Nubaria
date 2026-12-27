import type { Vec3 } from '../../motor/tipos';
import { ANTORCHA, type Estructura, HUESOS, LADRILLO, MUSGO, type Plano, PUNTAS, REFORZADO, REJA, ROTO } from './plano';

const PISOS = [-7, -14, -21], PASO = 10, MITAD = 3;
type Pieza = readonly [i: number, k: number];
const TODAS: Pieza[] = [-1, 0, 1].flatMap((k) => [-1, 0, 1].map((i): Pieza => [i, k]));
/** Piezas donde cae la escalera de cada piso, contra la pared de afuera. La primera viene de la superficie. */
const ENTRA: Pieza = [0, 0], BAJA: Pieza = [1, 1], HONDA: Pieza = [-1, -1];
const igual = (a: Pieza, b: Pieza) => a[0] === b[0] && a[1] === b[1];

/** Tres pisos de piezas bajo un castillo en ruinas. El último se abre al romper los tres generadores de arriba. */
export function mazmorra(p: Plano): Estructura {
  const ladrillo = p.num(LADRILLO), musgo = p.num(MUSGO), roto = p.num(ROTO), fuerte = p.num(REFORZADO);
  const muro = (x: number, y: number, z: number) => { const h = p.suerte(x, y, z, 1); return h > 0.8 ? musgo : h > 0.7 ? roto : ladrillo; };
  const pieza = ([i, k]: Pieza, y: number) => p.sala(i * PASO - MITAD, y, k * PASO - MITAD, i * PASO + MITAD, y + 3, k * PASO + MITAD, muro);
  const paso = (a: Pieza, b: Pieza, y: number) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], x = a[0] * PASO, z = a[1] * PASO;
    for (let t = MITAD + 1; t < PASO - MITAD; t++) for (let s = -2; s <= 2; s++) for (let h = -1; h <= 3; h++) p.poner(x + dx * t + s * dz, y + h, z + dz * t + s * dx, Math.abs(s) === 2 || h === -1 || h === 3 ? muro(x + dx * t + s * dz, y + h, z + dz * t + s * dx) : 0);
  };

  /* Los dos primeros pisos: un recorrido que une las nueve piezas, y dos pasos de más. */
  for (const n of [0, 1]) {
    const y = PISOS[n]!, unidas: Pieza[] = [n ? BAJA : ENTRA], hechos: string[] = [];
    for (const x of TODAS) pieza(x, y);
    // La escalera que viene de arriba ocupa esa pared.
    const pares = TODAS.flatMap((a) => TODAS.filter((b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1).map((b) => [a, b] as const)).filter(([a, b]) => n || !(igual(a, ENTRA) && igual(b, [0, -1])) && !(igual(b, ENTRA) && igual(a, [0, -1])));
    const en = (l: Pieza[], a: Pieza) => l.some((x) => igual(x, a));
    while (unidas.length < 9) { const [a, b] = p.mezclar(pares.filter(([q, w]) => en(unidas, q) && !en(unidas, w)))[0]!; unidas.push(b); hechos.push([a, b].join(), [b, a].join()); paso(a, b, y); }
    for (const [a, b] of p.mezclar(pares.filter((x) => !hechos.includes(x.join()))).slice(0, 2)) paso(a, b, y);
  }

  /* El último: tres celdas de guardia, el salón y la bóveda. */
  const [, , f] = PISOS as [number, number, number];
  for (const k of [-1, 0, 1]) pieza([-1, k], f);
  paso([-1, -1], [-1, 0], f); paso([-1, 0], [-1, 1], f);
  p.sala(-3, f, -3, 13, f + 4, 13, fuerte);
  p.sala(2, f, -13, 8, f + 3, -6, fuerte);
  p.caja(-6, f - 1, -2, -4, f + 3, 2, fuerte);
  p.puerta('reto', -6, f, -1, -6, f + 2, 1);
  p.caja(-5, f, -1, -5, f + 2, 1, 0);
  p.puerta('entrada', -4, f, -1, -4, f + 2, 1);
  p.caja(4, f - 1, -5, 6, f + 3, -4, fuerte);
  p.puerta('boveda', 4, f, -5, 6, f + 2, -4);
  for (const x of [1, 9]) for (const z of [1, 9]) { for (let h = 0; h < 5; h++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) p.poner(x + a, f + h, z + b, fuerte); p.antorcha(x - 1, f, z); }
  p.jefe([6, f, 6], [-3, f, -3], [13, f + 4, 13]);
  p.cofre(5, f, -13, 'tesoro'); p.cofre(3, f, -13, 'bueno'); p.cofre(7, f, -13, 'bueno'); p.antorcha(2, f, -10); p.antorcha(8, f, -10);

  /* Escaleras contra la pared, macizas por debajo. */
  const escalera = ([i, k]: Pieza, fila: readonly number[], y: number, cuanto: number) => {
    for (let t = 1; t <= cuanto; t++) for (const z of fila) {
      const x = i * PASO + MITAD - cuanto + t, c = k * PASO + z, pie = y - t;
      for (let h = pie; h <= y + 2; h++) p.poner(x, h, c, 0);
      for (let h = y - cuanto; h < pie; h++) p.poner(x, h, c, muro(x, h, c));
    }
  };
  /* El castillo. */
  for (let z = -7; z <= 7; z++) for (let x = -7; x <= 7; x++) {
    const borde = Math.max(Math.abs(x), Math.abs(z)), torre = Math.abs(x) >= 5 && Math.abs(z) >= 5;
    p.poner(x, 0, z, muro(x, 0, z));
    if (borde < 6 && !torre) continue;
    const alto = torre ? 6 + Math.floor(p.suerte(x >> 1, 0, z >> 1, 4) * 4) : borde === 7 ? 2 + Math.floor(p.suerte(x >> 1, 1, z >> 1, 4) * 4) : 0;
    for (let y = 1; y <= alto; y++) p.poner(x, y, z, muro(x, y, z));
  }
  p.caja(-1, 1, 7, 1, 3, 7, 0); p.caja(-2, 4, 7, 2, 4, 7, muro);
  for (const [x, z] of [[-4, 4], [4, 4], [-3, 9], [3, 9]] as const) p.poner(x, 1, z, ANTORCHA);
  p.adorno(3, 1, 2, HUESOS); p.cofre(4, 1, -4, 'comun');
  escalera(ENTRA, [-3, -2], 1, 8);
  escalera(BAJA, [2, 3], PISOS[0]!, 7);
  escalera(HONDA, [-3, -2], PISOS[1]!, 7);

  /* Qué hay en cada pieza. */
  const local = ([i, k]: Pieza, y: number) => (x: number, h: number, z: number): Vec3 => [i * PASO + x, y + h, k * PASO + z];
  type En = ReturnType<typeof local>;
  const luz = (en: En) => { for (const s of [-1, 1]) p.antorcha(...en(MITAD * s, 0, MITAD * -s)); };
  const con: Record<string, (en: En) => void> = {
    generador: (en) => { p.generador(...en(0, 0, 0), p.azar() < 0.5 ? ['errante', 'esqueleto'] : ['errante']); p.adorno(...en(3, 0, 3), HUESOS); },
    // Celdas con rejas: en una quedó un cofre.
    prision: (en) => {
      for (let x = -3; x <= 3; x++) for (let h = 0; h < 4; h++) if (x !== -2 && x !== 2 || h > 1) p.poner(...en(x, h, 2), REJA);
      for (let h = 0; h < 4; h++) p.poner(...en(0, h, 3), ladrillo);
      p.cofre(...en(3, 0, 3), 'comun'); p.adorno(...en(-3, 0, 3), HUESOS);
      luz(en);
    },
    flechas: (en) => {
      p.trampa(en(-4, 1, 2), [1, 0], [en(-1, 0, 2), en(1, 0, 2)]); p.trampa(en(4, 1, -2), [-1, 0], [en(0, 0, -2), en(2, 0, -2)]);
      p.trampa(en(-4, 1, -3), [1, 0], [], 1.8);
      p.cofre(...en(3, 0, 3), 'comun'); luz(en);
    },
    puntas: (en) => { for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) if (Math.abs(x) > 1 && Math.abs(z) > 1 || (Math.abs(x) === 1 && Math.abs(z) === 1)) p.adorno(...en(x, 0, z), PUNTAS); p.cofre(...en(-3, 0, -3), 'bueno'); },
    biblioteca: (en) => {
      const libros = p.existe('muebles:estante') ? 'muebles:estante' : LADRILLO;
      for (const x of [-3, 3]) for (const z of [-3, -2, 2, 3]) for (let h = 0; h < 2; h++) p.poner(...en(x, h, z), libros);
      for (const z of [-3, 3]) p.cofre(...en(z === 3 ? 2 : -2, 0, z), z === 3 ? 'comun' : 'bueno');
      p.telas(...en(-3, 2, -3), ...en(3, 3, 3), 0.25); luz(en);
    },
    nido: (en) => { p.nido(...en(0, 0, 0)); p.telas(...en(-3, 0, -3), ...en(3, 3, 3), 0.4); },
    columnas: (en) => { for (const x of [-2, 2]) for (const z of [-2, 2]) for (let h = 0; h < 4; h++) p.poner(...en(x, h, z), muro(x, h, z)); luz(en); },
    cripta: (en) => { for (const z of [-2, 2]) for (const x of [-3, 3]) p.adorno(...en(x, 0, z), HUESOS); p.cofre(...en(-3, 0, 0), 'bueno'); luz(en); },
  };
  const repartir = (n: number, ocupadas: Pieza[], que: string[]) => p.mezclar(TODAS.filter((x) => !ocupadas.some((o) => igual(o, x)))).forEach((x, i) => { if (que[i]) con[que[i]!]!(local(x, PISOS[n]!)); });
  repartir(0, [ENTRA, BAJA], ['generador', 'prision', 'flechas', 'nido', 'columnas', 'puntas', 'columnas']);
  repartir(1, [BAJA, HONDA], ['generador', 'generador', 'biblioteca', 'puntas', 'flechas', 'nido', 'prision']);
  con.cripta!(local([-1, 1], f));
  for (const [x, y] of [[ENTRA, 0], [BAJA, 1], [HONDA, 2]] as const) p.antorcha(...local(x, PISOS[y]!)(-3, 0, x === BAJA ? -3 : 3));
  return p.terminar();
}
