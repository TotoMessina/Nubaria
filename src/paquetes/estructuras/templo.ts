import type { Vec3 } from '../../motor/tipos';
import { ANTORCHA, ARENISCA, type Estructura, GLIFO, HUESOS, PEBETERO, PISO_FLOJO, type Plano, PUNTAS, REFORZADA, ROTO, SARCOFAGO } from './plano';

/** Pies del corredor de las flechas, del pozo de las puntas y de la tumba. */
const MEDIO = -8, POZO = -13, TUMBA = -17;

/** Una pirámide: arriba un acertijo, en el medio un corredor de trampas y en el fondo una tumba con dueño. */
export function templo(p: Plano): Estructura {
  const arena = p.num(ARENISCA), fuerte = p.num(REFORZADA), glifo = p.num(GLIFO), roto = p.num(ROTO);
  // En el salón no hay signos sueltos: confundirían el acertijo.
  const muro = (x: number, y: number, z: number) => (p.suerte(x, y, z, 1) > 0.965 && (y > 5 || y < 0 || Math.max(Math.abs(x), Math.abs(z)) > 8) ? glifo : arena);

  /* La pirámide, con su salón. */
  for (let y = 0; y <= 12; y++) p.caja(-13 + y, y, -13 + y, 13 - y, y, 13 - y, y ? muro : arena);
  for (let y = 1; y <= 8; y++) { const a = Math.min(6, 10 - y); p.caja(-a, y, -a, a, y, a, 0); }
  p.caja(-1, 1, 7, 1, 3, 13, 0);
  for (const x of [-2, 2]) for (let y = 1; y <= 4; y++) p.poner(x, y, 13, y === 4 ? glifo : arena);
  p.caja(-2, 4, 13, 2, 4, 13, arena); p.poner(0, 4, 13, glifo);
  for (const x of [-3, 3]) for (const z of [-3, 3]) for (let y = 1; y <= 6; y++) p.poner(x, y, z, y === 3 ? glifo : arena);
  for (const x of [-3, 3]) p.poner(x, 1, 15, ANTORCHA);
  for (const [x, z] of [[-5, 6], [5, 6], [-2, -6], [2, -6]] as const) p.antorcha(x, 1, z);
  p.trampa([-2, 2, 9], [1, 0], [[-1, 1, 9], [0, 1, 9], [1, 1, 9]]);

  /* El acertijo: detrás de cada pebetero hay tantos signos prendidos como su lugar en el orden. */
  const orden = p.mezclar([1, 2, 3, 4]);
  ([[-5, -4], [5, -4], [-5, 1], [5, 1]] as const).forEach(([x, z], i) => {
    p.poner(x, 1, z, PEBETERO);
    p.e.pebeteros.push({ pos: p.en(x, 1, z), orden: orden[i]! });
    for (let y = 1; y <= 4; y++) p.poner(x < 0 ? -7 : 7, y, z, y <= orden[i]! ? glifo : arena);
  });

  /* Detrás de la puerta, la escalera. */
  p.caja(-2, 0, -11, 2, 4, -7, fuerte);
  p.caja(-1, 1, -10, 1, 3, -8, 0);
  p.puerta('reto', -1, 1, -7, 1, 3, -7);
  const bajar = (x0: number, z0: number, dx: number, dz: number, desde: number, cuanto: number, ancho: readonly number[]) => {
    for (let t = 0; t <= cuanto; t++) for (const s of ancho) {
      const x = x0 + dx * t + s * Math.abs(dz), z = z0 + dz * t + s * Math.abs(dx), y = desde - t;
      for (let h = 0; h < 4; h++) if (h < 3 || t) p.cavar(x, y + h, z);
      p.poner(x, y - 1, z, arena);
    }
  };
  bajar(1, -9, 1, 0, 1, 9, [-1, 0, 1]);
  p.caja(2, 1, -10, 6, 4, -8, (x, y, z) => (p.ver(x, y, z) ? muro(x, y, z) : 0));

  /* Corredor de las flechas: algunas salen solas, a ritmo, y otras al pisar. */
  p.sala(9, MEDIO, -10, 11, MEDIO + 3, 12, muro);
  bajar(1, -9, 1, 0, 1, 9, [-1, 0, 1]);
  for (const [i, z] of [-4, 0, 4].entries()) { p.trampa([12, MEDIO + 1, z], [-1, 0], [], 2.2 + i * 0.35); p.poner(8, MEDIO + 1, z, glifo); }
  p.trampa([8, MEDIO + 1, 6], [1, 0], [[9, MEDIO, 6], [10, MEDIO, 6], [11, MEDIO, 6]]);
  p.antorcha(9, MEDIO, -6); p.antorcha(11, MEDIO, 8);
  // Una pieza escondida: la pared rajada se puede picar.
  p.sala(14, MEDIO, -3, 16, MEDIO + 2, -1, muro);
  for (let y = 0; y < 2; y++) for (const x of [12, 13]) p.poner(x, MEDIO + y, -2, roto);
  p.cofre(16, MEDIO, -2, 'bueno'); p.adorno(14, MEDIO, -3, HUESOS);

  /* El piso que se hunde, con puntas abajo y una salida por el costado. */
  p.sala(-10, MEDIO, 8, 8, MEDIO + 3, 12, muro);
  p.caja(8, MEDIO, 9, 9, MEDIO + 2, 11, 0); p.caja(9, MEDIO, 7, 9, MEDIO + 3, 8, 0);
  p.sala(-5, POZO, 9, 5, MEDIO - 2, 12, muro);
  for (let x = -5; x <= 5; x++) for (const z of [8, 9, 10, 11, 12]) p.poner(x, MEDIO - 1, z, z === 8 || z === 12 ? arena : PISO_FLOJO);
  for (let x = -5; x <= 5; x++) for (const z of [8, 12]) for (let y = 0; y <= 3; y++) p.poner(x, MEDIO + y, z, arena);
  for (let x = -5; x <= 5; x++) for (const z of [9, 10, 11]) if ((x + z) % 2 && p.suerte(x, 0, z, 6) > 0.25) p.poner(x, POZO, z, PUNTAS);
  // Los escalones del costado salen del otro lado, más allá del piso flojo.
  for (let t = 0; t <= 5; t++) { const x = 1 - t; for (let y = POZO; y < POZO + t; y++) p.poner(x, y, 12, arena); p.caja(x, POZO + t, 12, x, MEDIO + 2, 12, 0); }
  p.caja(-7, MEDIO, 12, -5, MEDIO + 2, 12, 0); p.poner(-5, MEDIO - 1, 12, arena);
  p.antorcha(-9, MEDIO, 12);
  // Al fondo, un generador de momias con su cofre.
  p.sala(-15, MEDIO, 7, -12, MEDIO + 3, 11, muro);
  p.caja(-11, MEDIO, 9, -11, MEDIO + 1, 9, 0);
  p.generador(-14, MEDIO, 9, ['errante'], true); p.cofre(-15, MEDIO, 11, 'comun'); p.adorno(-15, MEDIO, 7, HUESOS);

  /* La tumba: cámara, bóveda y la bajada que llega a su puerta. */
  p.sala(-5, TUMBA, -9, 9, TUMBA + 5, 5, fuerte);
  p.sala(-1, TUMBA, -14, 5, TUMBA + 3, -11, fuerte);
  p.sala(-10, TUMBA, -4, -7, TUMBA + 3, 1, muro);
  bajar(-8, 8, 0, -1, MEDIO, 9, [-1, 0, 1]);
  p.caja(-9, TUMBA, -3, -7, TUMBA + 2, -1, 0);
  p.puerta('entrada', -6, TUMBA, -3, -6, TUMBA + 2, -1);
  p.puerta('boveda', 1, TUMBA, -10, 3, TUMBA + 2, -10);
  for (const x of [-2, 6]) for (const z of [-6, 2]) { for (let y = 0; y <= 5; y++) p.poner(x, TUMBA + y, z, y === 2 ? glifo : fuerte); p.antorcha(x + 1, TUMBA, z); }
  for (let x = -5; x <= 9; x++) for (const z of [-10, 6]) if (x % 3 === 0) p.poner(x, TUMBA + 3, z, glifo);
  p.poner(2, TUMBA, -7, SARCOFAGO);
  p.antorcha(-10, TUMBA, 1); p.adorno(-7, TUMBA, -4, HUESOS); p.cofre(-10, TUMBA, -4, 'comun');
  const oro = p.existe('horizonte:bloque-oro') ? 'horizonte:bloque-oro' : GLIFO;
  for (const [x, z] of [[-1, -14], [5, -14], [-1, -11], [5, -11]] as const) p.poner(x, TUMBA, z, oro);
  p.cofre(2, TUMBA, -14, 'tesoro'); p.cofre(0, TUMBA, -14, 'bueno'); p.cofre(4, TUMBA, -14, 'bueno'); p.antorcha(3, TUMBA, -14);
  const jefe: Vec3 = [2, TUMBA, -4];
  p.jefe(jefe, [-5, TUMBA, -9], [9, TUMBA + 5, 5]);
  return p.terminar();
}
