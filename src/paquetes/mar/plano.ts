import { hash2, hashTexto, ruido } from '../../motor/azar';
import { ALTO, CENTRO, type Mundo } from '../../motor/mundo';
import type { DefDimension, Vec3 } from '../../motor/tipos';
import { type Pozo, brocal, interior } from '../brasas/pozo';

/** El Mar Hondo va de INICIO a FIN en x y en z, y está lleno de agua hasta arriba de todo. La superficie no se llega a ver. */
export const RADIO = 96, INICIO = CENTRO - RADIO, FIN = CENTRO + RADIO, NIVEL = ALTO - 1;
/** Metros de agua encima desde los que aprieta, y desde los que aprieta mucho. */
export const HONDO_BAJADA = 30, HONDO_FOSA = 43;
/** Lo mismo, por la altura del fondo: el arrecife, el bosque de algas y la fosa. */
export const ARRECIFE = NIVEL - HONDO_BAJADA, BAJADA = NIVEL - HONDO_FOSA;
/** Hasta dónde se puede nadar hacia arriba. */
export const TOPE = ALTO - 5;

export const CORALES = ['cuerno', 'cerebro', 'abanico', 'tubo', 'mesa'] as const;
export const PIEDRAS = ['rosa', 'violeta', 'naranja', 'turquesa'] as const;
export const ARENA = 'mar:arena', PASTO = 'mar:pasto', ALGA = 'mar:alga', ANEMONA = 'mar:anemona', ALMEJA = 'mar:almeja', BURBUJAS = 'mar:burbujas', BRILLO = 'mar:brillo', MADERA = 'mar:madera', COFRE = 'mar:cofre', AGUA = 'liquidos:agua';
export const MARMOL = 'mar:marmol', FAROL = 'mar:farol', CRISTAL = 'mar:cristal', REMOLINO = 'mar:remolino', MAREA = 'mar:marea', LECHO = 'mar:lecho';
const ROCA = 'base:pizarra';

/** La cúpula de aire a la que se llega: siempre en el medio, a la misma altura. */
export const CUPULA = { piso: 44, radio: 8 } as const;
export const SALIDA: Pozo = { base: [CENTRO - 1, CUPULA.piso + 1, CENTRO - 1] };
/** Dónde queda parado quien llega. */
export const LLEGADA: Vec3 = [CENTRO + 0.5, CUPULA.piso + 1, CENTRO + 4.5];

export type Cual = 'chico' | 'templo' | 'bodega' | 'capitan';
export interface Fosa { /** El medio, a la altura del fondo. */ centro: Vec3; radio: number }
export interface Mar {
  cofres: { pos: Vec3; cual: Cual }[];
  /** De dónde salen burbujas. */
  bocas: Vec3[];
  almejas: Vec3[];
  /** Por donde ronda la anguila. */
  fosa: Fosa;
  ciudad: Vec3;
  /** Lugares con aire: el medio de cada uno. */
  aires: Vec3[];
}

const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, SEIS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
const suave = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const lomas = (x: number, z: number, ancho: number, s: number) => ruido(x / ancho, z / ancho, s) * 0.7 + ruido((x / ancho) * 2.4, (z / ancho) * 2.4, s + 1) * 0.3;
/** Medidas de la fosa y de la ciudad: fondo, radio llano, hasta dónde llega la bajada y a cuántos metros están del medio. */
const FOSA = { y: 8, llano: 22, ladera: 38, lejos: 54 }, CIUDAD = { y: 25, llano: 17, ladera: 30, lejos: 52 }, ORILLA = 9;

/** Todo el mundo de abajo. Es siempre igual para la misma semilla. */
export function hundir({ mundo: m, semilla, azar, num, datos }: Parameters<DefDimension['generar']>[0]): Mar {
  const s = semilla ^ hashTexto('mar-hondo'), nums = new Map<string, number>(), n = (id: string) => { let k = nums.get(id); if (k === undefined) nums.set(id, (k = num(id))); return k; };
  const agua = n(AGUA), arena = n(ARENA), roca = n(ROCA), poner = (x: number, y: number, z: number, id: string) => m.poner(x, y, z, n(id)), es = (x: number, y: number, z: number, id: string) => m.get(x, y, z) === n(id), moja = (x: number, y: number, z: number) => m.get(x, y, z) === agua;
  // Abajo hay luz del cielo, que baja por el agua. No es una caverna.
  m.techado = false;
  m.anegado = true;
  m.mar = { x: CENTRO, z: CENTRO, radio: RADIO * 2, nivel: NIVEL };
  const rumbo = azar() * Math.PI * 2, en = (g: number, r: number): [number, number] => [Math.round(CENTRO + Math.cos(g) * r), Math.round(CENTRO + Math.sin(g) * r)];
  const [fx, fz] = en(rumbo, FOSA.lejos), [ux, uz] = en(rumbo + Math.PI * (0.85 + azar() * 0.3), CIUDAD.lejos);

  /* ---- El fondo ---- */
  const lado = RADIO * 2, pisos = new Int16Array(lado * lado), piso = (x: number, z: number) => (x >= INICIO && z >= INICIO && x < FIN && z < FIN ? pisos[x - INICIO + lado * (z - INICIO)]! : ALTO - 1);
  for (let z = INICIO; z < FIN; z++) for (let x = INICIO; x < FIN; x++) {
    const hacia = (h: number, p: { y: number; llano: number; ladera: number }, d: number) => mezcla(p.y, h, suave(p.llano, p.ladera, d + (ruido(x / 7, z / 7, s + 3) - 0.5) * 3));
    // Mesetas de arrecife separadas por valles con algas.
    let h = mezcla(23, 40, suave(0.36, 0.6, lomas(x, z, 40, s))) + (lomas(x, z, 13, s + 10) - 0.5) * 9;
    const casa = Math.hypot(x - CENTRO, z - CENTRO);
    h = mezcla(37 + (ruido(x / 6, z / 6, s + 5) - 0.5) * 2, h, suave(11, 26, casa));
    h = hacia(h, CIUDAD, Math.hypot(x - ux, z - uz));
    h = hacia(h, FOSA, Math.hypot(x - fx, z - fz));
    const orilla = Math.min(x - INICIO, FIN - 1 - x, z - INICIO, FIN - 1 - z);
    h = mezcla(ALTO + 2, h, suave(0.5, ORILLA, orilla + (ruido(x / 5, z / 5, s + 6) - 0.5) * 3));
    const y0 = Math.max(4, Math.min(ALTO - 1, Math.round(h)));
    pisos[x - INICIO + lado * (z - INICIO)] = y0;
    const suelta = y0 > BAJADA + 3 && y0 < 52 ? 2 : ruido(x * 0.3, z * 0.3, s + 4) > 0.6 ? 1 : 0, borde = !orilla;
    for (let y = 0; y < ALTO; y++) m.poner(x, y, z, borde || !y ? n(LECHO) : y > y0 ? agua : y > y0 - suelta ? arena : roca);
  }

  /* ---- Barcos hundidos ---- */
  const cofres: Mar['cofres'] = [], ocupados: [x: number, z: number, r: number][] = [[CENTRO, CENTRO, 14], [ux, uz, CIUDAD.llano + 2], [fx, fz, FOSA.llano]];
  const libre = (x: number, z: number, r: number) => ocupados.every(([a, c, q]) => Math.hypot(a - x, c - z) > r + q) && Math.min(x - INICIO, FIN - x, z - INICIO, FIN - z) > ORILLA + r;
  const cofre = (p: Vec3, cual: Cual) => { poner(...p, COFRE); cofres.push({ pos: p, cual }); };
  /** Un casco apoyado en `y0`, a lo largo de x o de z. Devuelve cómo pasar de sus medidas a las del mundo. */
  const barco = (x0: number, y0: number, z0: number, medio: number, ancho: number, alto: number, aLoLargo: boolean, roto: number) => {
    const a = (l: number, h: number, w: number): Vec3 => (aLoLargo ? [x0 + l, y0 + h, z0 + w] : [x0 + w, y0 + h, z0 + l]);
    for (let l = -medio; l <= medio; l++) {
      const w = Math.round(ancho * (1 - (Math.abs(l) / (medio + 0.6)) ** 3)), sube = Math.abs(l) > medio - 2 ? 1 : 0;
      for (let q = -w; q <= w; q++) for (let h = 0; h <= alto + sube; h++) {
        const p = a(l, h, q), pared = Math.abs(q) === w || Math.abs(l) === medio || h === 0;
        poner(...p, pared && (h === 0 || hash2(p[0] * 3 + h, p[2] * 5 - h, s + 9) > roto) ? MADERA : AGUA);
      }
    }
    return a;
  };
  const probar = (veces: number, r: number, bajo: number, alto: number, f: (x: number, z: number) => void, cuantos: number) => {
    for (let k = 0, van = 0; k < veces && van < cuantos; k++) {
      const x = INICIO + Math.floor(azar() * lado), z = INICIO + Math.floor(azar() * lado), y = piso(x, z);
      if (y < bajo || y > alto || !libre(x, z, r)) continue;
      ocupados.push([x, z, r]); van++;
      f(x, z);
    }
  };
  probar(6000, 8, 18, 36, (x, z) => {
    let bajo = NIVEL;
    for (let c = -2; c <= 2; c++) for (let b = -2; b <= 2; b++) bajo = Math.min(bajo, piso(x + b, z + c));
    const a = barco(x, bajo, z, 5, 2, 3, azar() < 0.5, 0.24);
    // El medio queda abierto hasta arriba, para entrar.
    for (let l = -2; l <= 2; l++) for (let w = -1; w <= 1; w++) for (let h = 1; h <= 9; h++) poner(...a(l, h, w), AGUA);
    for (let h = 1; h <= 6; h++) poner(...a(-1, h, 0), MADERA);
    cofre(a(2, 1, 0), 'chico');
  }, 4);
  // El grande, en el fondo de la fosa: bodega, cubierta rota, camarote atrás y dos mástiles.
  const largo = 11, y0 = FOSA.y + 1, a = barco(fx, y0, fz, largo, 3, 4, Math.abs(Math.cos(rumbo)) < 0.7, 0.1), madera = (l: number, h: number, w: number, id = MADERA) => poner(...a(l, h, w), id);
  for (let l = -largo + 1; l < largo; l++) for (let w = -2; w <= 2; w++) madera(l, 4, w, hash2(l, w, s + 10) > 0.16 ? MADERA : AGUA);
  for (let l = -1; l <= 1; l++) for (let w = -1; w <= 1; w++) madera(l, 4, w, AGUA);
  // Un boquete en el costado.
  for (let l = 1; l <= 2; l++) for (let h = 1; h <= 2; h++) for (const w of [2, 3]) madera(l, h, w, AGUA);
  const popa = -largo + 1;
  for (let l = popa; l <= popa + 4; l++) for (let w = -2; w <= 2; w++) for (let h = 5; h <= 8; h++) {
    const pared = l === popa || l === popa + 4 || Math.abs(w) === 2 || h === 8, puerta = l === popa + 4 && w === 0 && h < 7, ventana = Math.abs(w) === 2 && l === popa + 2 && h === 6;
    madera(l, h, w, pared && !puerta && !ventana ? MADERA : AGUA);
  }
  for (let l = popa; l <= popa + 4; l++) for (let w = -2; w <= 2; w++) madera(l, 4, w);
  for (const [l, alto] of [[2, 9], [largo - 3, 6]] as const) for (let h = 1; h <= 4 + alto; h++) madera(l, h, 0);
  for (let w = -2; w <= 2; w++) madera(2, 11, w);
  cofre(a(popa + 1, 5, 0), 'capitan');
  cofre(a(popa + 1, 1, 0), 'bodega');
  cofre(a(largo - 4, 1, 1), 'bodega');

  /* ---- Lugares con aire: el agua no entra, porque sólo están abiertos por abajo ---- */
  const aires: Vec3[] = [];
  /** Una media esfera con aire adentro, de `y0` para arriba. */
  const burbuja = (x0: number, y0: number, z0: number, r: number, de: (y: number) => string, abierta: boolean) => {
    const dentro = (x: number, y: number, z: number) => y >= 0 && Math.hypot(x, y, z) < r;
    const R = Math.ceil(r) + 1;
    for (let y = -1; y <= R; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
      if (dentro(x, y, z)) { m.poner(x0 + x, y0 + y, z0 + z, 0); continue; }
      if ((y >= 0 || !abierta) && SEIS.some(([i, j, k]) => dentro(x + i, y + j, z + k))) poner(x0 + x, y0 + y, z0 + z, de(y));
      else if (y === -1 && abierta && Math.hypot(x, z) < r) poner(x0 + x, y0 + y, z0 + z, AGUA);
    }
    aires.push([x0 + 0.5, y0, z0 + 0.5]);
  };
  // La cúpula: una plataforma sobre columnas, con dos bocas en el piso por las que se sale nadando.
  const { piso: py, radio: pr } = CUPULA;
  burbuja(CENTRO, py + 1, CENTRO, pr + 0.4, (y) => (y < 0 ? MARMOL : CRISTAL), false);
  for (let z = -pr - 1; z <= pr + 1; z++) for (let x = -pr - 1; x <= pr + 1; x++) if (Math.hypot(x, z) < pr + 1.6) poner(CENTRO + x, py, CENTRO + z, (x + z) % 2 && Math.hypot(x, z) > 6 ? `mar:piedra-turquesa` : MARMOL);
  for (const [x, z] of [[6, 0], [-6, 0]] as const) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (Math.hypot(x + b, z + c) < pr) for (let y = py; y > piso(CENTRO + x + b, CENTRO + z + c); y--) poner(CENTRO + x + b, y, CENTRO + z + c, AGUA);
  for (const [x, z] of [[5, 5], [-5, 5], [5, -5], [-5, -5], [0, 0]] as const) {
    for (let y = piso(CENTRO + x, CENTRO + z) + 1; y < py; y++) poner(CENTRO + x, y, CENTRO + z, MARMOL);
    if (x) poner(CENTRO + x, py + 1, CENTRO + z, FAROL);
  }
  for (const p of brocal(SALIDA)) poner(...p, MAREA);
  for (const p of interior(SALIDA)) poner(...p, REMOLINO);

  /* La ciudad: un templo con altar, y arriba un cuarto seco al que se entra por el piso. */
  const cy = CIUDAD.y, cubo = (x0: number, x1: number, y1: number, y2: number, z0: number, z1: number, id: string) => { for (let y = y1; y <= y2; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) poner(ux + x, y, uz + z, id); };
  cubo(-7, 7, cy, cy, -7, 7, MARMOL);
  for (let i = -6; i <= 6; i += 3) for (const [x, z] of [[i, -6], [i, 6], [-6, i], [6, i]] as const) cubo(x, x, cy + 1, cy + 7, z, z, MARMOL);
  cubo(-7, 7, cy + 8, cy + 8, -7, 7, MARMOL);
  cubo(-4, 4, cy + 9, cy + 13, -4, 4, MARMOL);
  cubo(-3, 3, cy + 9, cy + 12, -3, 3, AGUA);
  for (let y = cy + 9; y <= cy + 12; y++) for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) m.poner(ux + x, y, uz + z, 0);
  for (const [x, z] of LADOS) cubo(x * 4 - Math.abs(z), x * 4 + Math.abs(z), cy + 10, cy + 11, z * 4 - Math.abs(x), z * 4 + Math.abs(x), CRISTAL);
  cubo(-1, 1, cy + 8, cy + 8, -1, 1, AGUA);
  for (const [x, z] of [[3, 3], [-3, -3], [3, -3], [-3, 3]] as const) { poner(ux + x, cy + 9, uz + z, FAROL); poner(ux + x, cy + 1, uz + z, FAROL); }
  cubo(-1, 1, cy + 1, cy + 1, -1, 1, MARMOL);
  cofre([ux, cy + 2, uz], 'templo');
  aires.push([ux + 0.5, cy + 9, uz + 0.5]);
  // Alrededor, columnas quebradas y casas sin techo.
  for (let k = 0; k < 12; k++) { const g = (k / 12) * Math.PI * 2, x = Math.round(Math.cos(g) * 11), z = Math.round(Math.sin(g) * 11); cubo(x, x, cy + 1, cy + 1 + Math.floor(azar() * 7), z, z, MARMOL); if (k % 3 === 0) cubo(x, x, cy + 1, cy + 1, z, z, FAROL); }
  for (let k = 0; k < 4; k++) {
    const g = rumbo + 0.7 + (k / 4) * Math.PI * 2, x = Math.round(Math.cos(g) * 16), z = Math.round(Math.sin(g) * 16);
    for (let c = -2; c <= 2; c++) for (let b = -2; b <= 2; b++) {
      const pared = Math.abs(b) === 2 || Math.abs(c) === 2, alto = pared && !(b === 0 || c === 0) ? 2 + Math.floor(hash2(x + b, z + c, s + 12) * 3) : 0;
      cubo(x + b, x + b, cy, cy, z + c, z + c, MARMOL);
      cubo(x + b, x + b, cy + 1, cy + 6, z + c, z + c, AGUA);
      if (alto) cubo(x + b, x + b, cy + 1, cy + alto, z + c, z + c, MARMOL);
    }
    if (k < 2) cofre([ux + x, cy + 1, uz + z], 'chico');
  }
  // Campanas de coral, para respirar lejos de la cúpula.
  probar(4000, 5, 10, 35, (x, z) => {
    const y = piso(x, z) + 4, color = `mar:piedra-${PIEDRAS[Math.floor(azar() * 4)]}`;
    burbuja(x, y, z, 3.2, (h) => (h > 2 ? FAROL : color), true);
    for (const [b, c] of [[3, 0], [-3, 0], [0, 3], [0, -3]] as const) for (let h = y; h > piso(x + b, z + c); h--) poner(x + b, h, z + c, color);
  }, 12);

  /* ---- Lo que crece, donde no haya otra cosa ---- */
  const almejas: Vec3[] = [], bocas: Vec3[] = [], coralAl = () => `mar:coral-${CORALES[Math.floor(azar() * CORALES.length)]}`;
  /** Un coral grande: un tronco de colores con ramas. */
  const arbol = (x: number, y: number, z: number, color: string, alto: number) => {
    for (let h = 0; h < alto; h++) if (moja(x, y + h, z)) poner(x, y + h, z, color);
    for (let r = 0; r < 2 + alto / 3; r++) {
      const [b, c] = LADOS[Math.floor(azar() * 4)]!, sube = y + 2 + Math.floor(azar() * (alto - 2)), largo = 1 + Math.floor(azar() * 3);
      let k = 1;
      for (; k <= largo && moja(x + b * k, sube, z + c * k); k++) poner(x + b * k, sube, z + c * k, color);
      if (k > 1 && moja(x + b * (k - 1), sube + 1, z + c * (k - 1))) poner(x + b * (k - 1), sube + 1, z + c * (k - 1), coralAl());
    }
    if (moja(x, y + alto, z)) poner(x, y + alto, z, coralAl());
  };
  // Burbujas cada pocos metros, para que siempre haya dónde respirar.
  for (let z = INICIO + ORILLA; z < FIN - ORILLA; z += 11) for (let x = INICIO + ORILLA; x < FIN - ORILLA; x += 11) for (let k = 0; k < 6; k++) {
    const a = x + Math.floor(azar() * 9), c = z + Math.floor(azar() * 9), y = piso(a, c) + 1;
    if (y > 50 || (y < BAJADA && k > 1) || !m.solido(a, y - 1, c)) continue;
    let limpio = true;
    for (let h = 0; h < 7; h++) limpio &&= moja(a, y + h, c);
    if (!limpio) continue;
    poner(a, y, c, BURBUJAS); bocas.push([a, y, c]);
    break;
  }
  for (let z = INICIO + 2; z < FIN - 2; z++) for (let x = INICIO + 2; x < FIN - 2; x++) {
    const y = piso(x, z) + 1, q = hash2(x, z, s + 5), que = hash2(x, z, s + 6);
    if (y > 54 || !moja(x, y, z) || !(es(x, y - 1, z, ARENA) || es(x, y - 1, z, ROCA))) continue;
    // El agua que va arriba de una boca queda limpia.
    if (LADOS.some(([b, c]) => es(x + b, y, z + c, BURBUJAS))) continue;
    const mancha = Math.floor(ruido(x * 0.1, z * 0.1, s + 7) * 4.99), tupido = ruido(x * 0.13, z * 0.13, s + 8) > 0.52;
    const coral = `mar:coral-${CORALES[(mancha + (que < 0.35 ? 1 + Math.floor(que * 11) : 0)) % CORALES.length]}`, piedra = `mar:piedra-${PIEDRAS[mancha % PIEDRAS.length]}`;
    if (y > ARRECIFE) {
      if (q < (tupido ? 0.012 : 0.003)) arbol(x, y, z, piedra, 4 + Math.floor(que * 7));
      else if (q < (tupido ? 0.09 : 0.02)) { poner(x, y, z, piedra); if (que < 0.5 && moja(x, y + 1, z)) poner(x, y + 1, z, coral); }
      else if (q < (tupido ? 0.27 : 0.05)) poner(x, y, z, coral);
      else if (q < (tupido ? 0.29 : 0.056)) poner(x, y, z, ANEMONA);
      else if (q > 0.996) { almejas.push([x, y, z]); poner(x, y, z, ALMEJA); }
      else if (q > (tupido ? 0.9 : 0.84)) poner(x, y, z, PASTO);
    } else if (y > BAJADA) {
      if (q < (tupido ? 0.11 : 0.02)) { const alto = 4 + Math.floor(que * 9); for (let h = 0; h < alto && moja(x, y + h, z); h++) poner(x, y + h, z, ALGA); }
      else if (q < 0.13) poner(x, y, z, coral);
      else if (q > 0.997) { almejas.push([x, y, z]); poner(x, y, z, ALMEJA); }
      else if (q > 0.88) poner(x, y, z, PASTO);
    } else if (q < 0.05) poner(x, y, z, BRILLO);
    else if (q > 0.995) { almejas.push([x, y, z]); poner(x, y, z, ALMEJA); }
  }
  const mar: Mar = { cofres, bocas, almejas, fosa: { centro: [fx, FOSA.y, fz], radio: FOSA.llano }, ciudad: [ux, cy, uz], aires };
  datos.mar = mar;
  return mar;
}
/** El fondo de una columna, sin contar lo que flota encima: el primer casillero de agua que tiene algo firme abajo, buscando desde `y`. */
export function fondo(m: Mundo, x: number, y: number, z: number): number { while (y > 0 && !m.solido(x, y, z)) y--; return y; }
