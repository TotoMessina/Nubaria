import type { Vec3 } from '../../motor/tipos';
import { ANTORCHA, ESCOMBROS, HUESOS, type Estructura, type Plano, RIEL, VAGONETA } from './plano';
import { trazar } from './vias';

/** Pies en cada nivel, y radio de su galería redonda. */
const NIVELES = [[-8, 11], [-16, 11], [-22, 9]] as const, POZO = 5.4;
/** Bloques que baja la rampa por cada uno que avanza, y radio por el que se camina. */
const BAJA = 0.45, MEDIO = 4.4;
/** Lo que asoma en las paredes de cada nivel: id, y parte de los racimos que le toca. */
const VETAS: [id: string, parte: number][][] = [
  [['supervivencia:mineral-carbon', 0.12], ['supervivencia:mineral-cobre', 0.1]],
  [['supervivencia:mineral-hierro', 0.13], ['supervivencia:mineral-cobre', 0.08], ['supervivencia:mineral-carbon', 0.05]],
  [['supervivencia:mineral-hierro', 0.11], ['supervivencia:mineral-diamante', 0.002], ['horizonte:oro', 0.03]],
];

/** Un pozo con una rampa que baja en espiral y tres niveles de galerías. En el fondo, una geoda con dueño. */
export function mina(p: Plano): Estructura {
  const tronco = p.num('base:tronco'), tabla = p.num('base:tabla'), piedra = p.num('base:pizarra');
  const disco = (cx: number, cz: number, r: number, f: (x: number, z: number, d: number) => void) => {
    for (let z = Math.floor(cz - r); z <= cz + r; z++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, z - cz); if (d <= r) f(x, z, d); }
  };
  const fondo = NIVELES[2][0];
  disco(0, 0, POZO, (x, z) => { for (let y = 0; y >= fondo; y--) p.cavar(x, y, z); });

  /* Galerías y salas. */
  const angulos = NIVELES.map(([y]) => ((1 - y) / BAJA + 1) / MEDIO), salas: { nivel: number; x: number; z: number }[] = [];
  NIVELES.forEach(([y, R], n) => {
    const a0 = angulos[n]!;
    disco(0, 0, R + 1.7, (x, z, d) => { if (d > R - 1.7) for (let k = 0; k < 3; k++) p.cavar(x, y + k, z); });
    for (let t = MEDIO; t <= R; t += 0.4) disco(Math.cos(a0) * t, Math.sin(a0) * t, 1.5, (x, z) => { if (Math.hypot(x, z) > POZO - 0.6) for (let k = 0; k < 3; k++) p.cavar(x, y + k, z); });
    for (let k = 0; k < 5; k++) {
      const a = a0 + ((k + 0.5) / 5) * Math.PI * 2, r = R + 4, cx = Math.round(Math.cos(a) * r), cz = Math.round(Math.sin(a) * r);
      disco(cx, cz, 3.3, (x, z, d) => { for (let h = 0; h < Math.round(2 + 2.6 * Math.sqrt(1 - (d / 3.5) ** 2)); h++) p.cavar(x, y + h, z); });
      salas.push({ nivel: n, x: cx, z: cz });
    }
  });

  /* La rampa, apoyada en la roca, y la torre del montacargas en el medio. */
  const pasos = Math.ceil((1 - fondo) / BAJA);
  for (let s = 0; s <= pasos; s += 0.15) {
    const a = s / MEDIO, y = Math.max(fondo, 1 - Math.floor(s * BAJA)) - 1;
    for (let r = 3.3; r <= 5.5; r += 0.35) { const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r); if (y >= fondo && Math.hypot(x, z) > 3.05 && Math.hypot(x, z) <= POZO) { if (p.ver(x, y + 1, z) !== tabla) p.poner(x, y, z, tabla); } }
  }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) for (let y = fondo; y <= 7; y++) p.poner(x, y, z, tronco);
  for (let y = fondo + 5; y <= 7; y += 6) for (const [x, z] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) p.poner(x, y, z, tabla);
  for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) p.poner(x, 8, z, tabla);
  p.poner(0, 9, 0, tronco);
  p.poner(0, fondo, 0, VAGONETA);

  /* Vigas cada tanto. Los postes van pegados a la pared: se pasa por el medio. */
  NIVELES.forEach(([y, R], n) => {
    const cuantas = Math.round(R * 1.1);
    for (let k = 0; k < cuantas; k++) {
      const a = (k / cuantas) * Math.PI * 2 + 0.2, en = (t: number) => [Math.round(Math.cos(a) * (R + t)), Math.round(Math.sin(a) * (R + t))] as const;
      if (salas.some((s) => s.nivel === n && Math.hypot(s.x - en(1.8)[0], s.z - en(1.8)[1]) < 3.4) || Math.cos(a - angulos[n]!) > 0.93) continue;
      for (let t = -2.4; t <= 2.4; t += 0.3) { const [x, z] = en(t); p.poner(x, y + 2, z, tabla); }
      for (const t of [-2.4, 2.4]) { const [x, z] = en(t); for (let h = 0; h < 2; h++) if (p.ver(x, y + h, z)) p.poner(x, y + h, z, tronco); }
      if (k % 3 === 0) { const [x, z] = en(1.5); p.antorcha(x, y, z); }
    }
    // De a un paso por vez, para que la vuelta quede unida.
    let ax: number = R, az = 0;
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.02) { const x = Math.round(Math.cos(a) * R), z = Math.round(Math.sin(a) * R); if (x !== ax && z !== az) p.adorno(x, y, az, RIEL); p.adorno(x, y, z, RIEL); ax = x; az = z; }
    // Racimos de mineral en la roca que rodea lo cavado.
    for (let b = y - 2; b <= y + 4; b++) for (let z = -18; z <= 18; z++) for (let x = -18; x <= 18; x++) {
      if (p.ver(x, b, z) !== piedra || !tapada(p, x, b, z)) continue;
      let h = p.suerte(Math.floor(x / 2) * 2, Math.floor(b / 2) * 2, Math.floor(z / 2) * 2, 21);
      for (const [id, parte] of VETAS[n]!) if ((h -= parte) < 0) { if (p.existe(id) && p.suerte(x, b, z, 22) < 0.8) p.poner(x, b, z, id); break; }
    }
  });

  /* Qué hay en cada sala: la primera del fondo es la geoda. */
  const de = (n: number) => p.mezclar(salas.filter((s) => s.nivel === n)), [a, b, c] = [de(0), de(1), de(2)];
  const lugar = (s: { nivel: number; x: number; z: number }): Vec3 => [s.x, NIVELES[s.nivel]![0], s.z];
  p.cofre(...lugar(a[0]!), 'comun'); p.cofre(...lugar(b[0]!), 'comun'); p.cofre(...lugar(b[1]!), 'bueno'); p.cofre(...lugar(c[1]!), 'comun');
  p.generador(...lugar(b[2]!), ['errante', 'esqueleto']); p.generador(...lugar(c[2]!), ['esqueleto']);
  for (const s of [a[1]!, b[3]!, c[3]!]) { const [x, y, z] = lugar(s); p.poner(x, y, z, VAGONETA); p.adorno(x + 1, y, z + 1, ESCOMBROS); p.adorno(x - 2, y, z, ESCOMBROS); }
  for (const s of [a[2]!, a[3]!, c[4]!]) { const [x, y, z] = lugar(s); p.nido(x, y, z); p.telas(x - 3, y, z - 3, x + 3, y + 4, z + 3, 0.35); }
  for (const s of [a[4]!, b[4]!]) p.poner(...lugar(s), HUESOS);
  const [gx, gy, gz] = lugar(c[0]!);
  for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) for (let y = -1; y <= 5; y++) {
    const k = [gx + x, gy + y, gz + z] as const, h = p.suerte(...k, 30);
    if (Math.hypot(x, z) > 4.6) continue;
    if (p.ver(...k) === piedra && tapada(p, ...k) && h < 0.04) p.poner(...k, h < 0.006 || !p.existe('horizonte:oro') ? 'supervivencia:mineral-diamante' : 'horizonte:oro');
    else if (y >= 0 && h > 0.72 && p.existe('cuevas:cristal') && Math.hypot(x, z) > 1.5) p.adorno(...k, 'cuevas:cristal');
  }
  p.cofre(gx, gy, gz, 'tesoro');
  const l = Math.hypot(gx, gz), aca: Vec3 = [Math.round(gx - (gx / l) * 2), gy, Math.round(gz - (gz / l) * 2)];
  p.poner(...aca, 0);
  p.jefe(aca, [gx - 3, gy, gz - 3], [gx + 3, gy + 4, gz + 3]);

  /* Arriba, una baranda con lugar para entrar y la casilla de los mineros. */
  for (let k = 0; k < 40; k++) { const g = (k / 40) * Math.PI * 2, x = Math.round(Math.cos(g) * 6.4), z = Math.round(Math.sin(g) * 6.4); if (Math.cos(g - 0.1) < 0.75 && k % 3 === 0) { p.poner(x, 1, z, tronco); if (k % 6 === 0) p.poner(x, 2, z, ANTORCHA); } }
  p.caja(-3, 1, -16, 3, 3, -11, (x, _y, z) => (Math.abs(x) === 3 || z === -16 || z === -11 ? (Math.abs(x) === 3 && (z === -16 || z === -11) ? tronco : tabla) : 0));
  p.caja(-4, 4, -17, 4, 4, -10, tabla);
  p.caja(0, 1, -11, 0, 2, -11, 0);
  p.cofre(-2, 1, -15, 'comun'); p.antorcha(2, 1, -15); p.poner(2, 1, -13, VAGONETA);
  bajada(p);
  return p.terminar();
}
/** Una vía que baja por la rampa y se une a la vuelta de cada nivel. Arriba espera una vagoneta. */
function bajada(p: Plano): void {
  const riel = p.num(RIEL), cabe = (x: number, y: number, z: number) => (!p.ver(x, y, z) || p.ver(x, y, z) === riel) && p.m.solido(...p.en(x, y - 1, z)) && !p.m.solido(...p.en(x, y + 1, z)) && !p.m.solido(...p.en(x, y + 2, z));
  let desde: Vec3 = [9, 1, 0];
  for (const [y] of NIVELES) {
    const tramo = trazar((x, b, z) => cabe(x, b, z) && b >= y && Math.hypot(x, z) < 13, desde, ([x, b, z]) => b === y && p.ver(x, b, z) === riel);
    if (!tramo) return;
    for (const c of tramo) p.poner(...c, RIEL);
    if (y === NIVELES[0][0]) p.e.estacion = p.en(...desde);
    desde = tramo.at(-1)!;
  }
}
/** Con una sola cara al aire: así no se reemplaza el piso de un puente ni una pared fina. */
function tapada(p: Plano, x: number, y: number, z: number): boolean {
  let n = 0;
  for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) if (!p.m.solido(...p.en(x + a, y + b, z + c))) n++;
  return n < 3;
}
