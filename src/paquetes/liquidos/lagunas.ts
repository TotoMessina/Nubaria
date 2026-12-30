import { crearAzar, hash2, hashTexto } from '../../motor/azar';
import { Corriente } from '../../motor/liquidos';
import { ALTO, type Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';
import type { Cueva } from '../cuevas/trazado';

/** Lo que se puso en un lugar y qué había antes, para poder devolverlo. */
export interface Ojo { clase: 'laguna' | 'cascada' | 'lava'; pos: Vec3; antes: [celda: number, num: number][] }

/** Islas en las que entra una laguna, y cuántas la tienen. */
const ISLA_MIN = 8, CON_LAGUNA = 0.7, CON_CASCADA = 0.55;
/** Aire que se deja hasta lo construido, las bocas de las cuevas y el lugar donde se empieza. */
const LEJOS = 7, LEJOS_DEL_INICIO = 7, LEJOS_DE_PUEBLO = 23;
/** Desnivel que se admite en la orilla: lo que sobresale queda como barranca. */
const DESNIVEL = 2;
/** Lugares que se prueban en cada isla. Si no entra, cada vez se busca para una más chica. */
const INTENTOS = 600;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Lagunas en las islas, cascadas que caen a la bruma y charcos de lava en el fondo de las cuevas. */
export function brotar(ctx: ContextoGeneracion, r: Registro, AGUA: string, LAVA: string): void {
  const { mundo: m, islas, num, semilla, datos } = ctx, ojos: Ojo[] = [], agua = num(AGUA);
  const cuevas = (datos.cuevas as Cueva[] | undefined) ?? [];
  const pueblos = (datos.vecindad as { centro: Vec3 }[] | undefined) ?? [];
  // Lo que es de la isla; todo lo demás lo construyó alguien.
  const suelos = r.tierras.flatMap((b) => Object.values(b.suelo)), deBioma = new Set(suelos.map((id) => id.split(':')[0]).filter((p) => p !== 'base'));
  const natural = new Set(r.bloques.flatMap((b) => (b && (['base:tronco', 'base:fronda', 'base:esquirla', ...suelos].includes(b.id) || deBioma.has(b.id.split(':')[0])) ? [b.num] : [])));
  const ajeno = Uint8Array.from(r.bloques, (_, n) => Number(!!n && !natural.has(n) && r.solidos[n] === 1));
  islas.forEach((I, i) => {
    if (I.r < ISLA_MIN) return;
    // Lo construido en la isla se busca una sola vez: después se prueban muchos lugares.
    const R = Math.ceil(I.r * 1.2) + LEJOS, N = R * 2 + 1, bocas = cuevas.map((c) => [c.boca[0], c.boca[2]] as const), y0 = Math.max(0, Math.ceil(I.y - 6)), y1 = Math.min(ALTO - 1, I.y + 12);
    /** En cada lugar, cuántas columnas construidas hay desde la primera esquina hasta ahí: con cuatro cuentas se sabe si hay alguna en un cuadrado. */
    const van = new Uint32Array((N + 1) * (N + 1));
    for (let v = 0; v < N; v++) for (let u = 0, fila = 0; u < N; u++) {
      const x = I.x - R + u, z = I.z - R + v;
      if (m.dentro(x, 0, z)) for (let c = m.indice(x, y0, z), fin = c + y1 - y0; c <= fin; c++) if (ajeno[m.celdas[c]!]) { fila++; break; }
      van[(v + 1) * (N + 1) + u + 1] = van[v * (N + 1) + u + 1]! + fila;
    }
    const construido = (x: number, z: number): boolean => {
      const en = (k: number) => Math.max(0, Math.min(N, k)), a = en(x - LEJOS + 1 - I.x + R), b = en(x + LEJOS - I.x + R), c = en(z - LEJOS + 1 - I.z + R), d = en(z + LEJOS - I.z + R), F = N + 1;
      return van[d * F + b]! - van[c * F + b]! - van[d * F + a]! + van[c * F + a]! > 0;
    };
    const tranquilo = (x: number, z: number) => !construido(x, z) && !bocas.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - z)) < LEJOS) && !pueblos.some((p) => Math.hypot(p.centro[0] - x, p.centro[2] - z) < LEJOS_DE_PUEBLO);
    const azar = crearAzar(semilla ^ hashTexto(`agua/${i}`));
    if (I.tipo === 'central' || azar() < CON_LAGUNA) for (let t = 0; t < INTENTOS; t++) { const o = laguna(m, I, azar, num, agua, tranquilo, 1 - (0.45 * t) / INTENTOS); if (o) { ojos.push(o); break; } }
    if (azar() < CON_CASCADA) for (let t = 0; t < 40; t++) { const o = cascada(m, I, azar, agua, natural, tranquilo); if (o) { ojos.push(o); break; } }
  });
  cuevas.forEach((c, i) => { const o = charco(m, c, crearAzar(semilla ^ hashTexto(`lava/${i}`)), num(LAVA), natural); if (o) ojos.push(o); });

  // El agua ya aparece corriendo.
  const c = new Corriente(m, r.liquidos, num, (x, y, z, b) => m.poner(x, y, z, b));
  for (const o of ojos) if (o.clase === 'cascada') for (const [k] of o.antes) c.avisar(...m.posicion(k));
  c.asentar();
  datos.liquidos = ojos;
}

function laguna(m: Mundo, I: Isla, azar: () => number, num: (id: string) => number, agua: number, tranquilo: (x: number, z: number) => boolean, tam: number): Ojo | null {
  const suelo = I.bioma!.suelo, cima = num(suelo.cima), relleno = num(suelo.relleno), hojas = num('base:fronda'), a = azar() * Math.PI * 2, q = azar() * I.r * 0.68, radio = Math.min(3.6, 1.7 + I.r * 0.07 + azar() * 0.9) * tam, giro = azar() * Math.PI;
  const x0 = Math.round(I.x + Math.cos(a) * q), z0 = Math.round(I.z + Math.sin(a) * q);
  if ((I.tipo === 'central' && Math.hypot(x0 - I.x, z0 - I.z) < LEJOS_DEL_INICIO) || !tranquilo(x0, z0)) return null;
  /** Qué tan adentro está: 0 en el medio, 1 en la orilla. */
  const cos = Math.cos(giro), sen = Math.sin(giro), orilla = (x: number, z: number) => {
    const dx = x - x0, dz = z - z0, u = dx * cos + dz * sen, v = dz * cos - dx * sen;
    return Math.hypot(u / 1.25, v / 0.9) / (radio * (0.85 + 0.3 * hash2(x, z, 5)));
  };
  const R = Math.ceil(radio * 1.5) + 1, dentro: [number, number, number][] = [];
  let bajo = Infinity, alto = -Infinity;
  for (let z = z0 - R; z <= z0 + R; z++) for (let x = x0 - R; x <= x0 + R; x++) {
    const es = orilla(x, z) < 1, borde = !es && LADOS.some(([p, s]) => orilla(x + p, z + s) < 1);
    if (!es && !borde) continue;
    // El suelo, aunque lo tape la copa de un árbol. Las plantas silvestres se sacan.
    let y = m.cima(x, z);
    while (y > 0 && (m.get(x, y, z) === hojas || !m.solido(x, y, z))) y--;
    if (y <= 0 || m.get(x, y, z) !== cima || m.solido(x, y + 1, z) || m.solido(x, y + 2, z)) return null;
    bajo = Math.min(bajo, y); alto = Math.max(alto, y);
    if (es) dentro.push([x, y, z]);
  }
  if (dentro.length < 6 || alto - bajo > DESNIVEL) return null;
  const hondoEn = (x: number, z: number) => (orilla(x, z) < 0.62 ? 2 : 1);
  // Abajo tiene que haber tierra firme, y a los costados algo que la contenga.
  if (dentro.some(([x, , z]) => [1, 2, 3].some((k) => !m.solido(x, bajo - k, z)))) return null;
  const antes: Ojo['antes'] = [], poner = (x: number, y: number, z: number, b: number) => { const i = m.indice(x, y, z); antes.push([i, m.celdas[i]!]); m.celdas[i] = b; };
  for (const [x, y, z] of dentro) {
    const hondo = hondoEn(x, z);
    for (let b = bajo - hondo + 1; b <= y + 1; b++) if (b <= bajo || m.get(x, b, z)) poner(x, b, z, b <= bajo ? agua : 0);
    poner(x, bajo - hondo, z, relleno);
  }
  return { clase: 'laguna', pos: [x0, bajo, z0], antes };
}

/** Una vertiente en el costado de la isla, con el vacío adelante. */
function cascada(m: Mundo, I: Isla, azar: () => number, agua: number, natural: Set<number>, tranquilo: (x: number, z: number) => boolean): Ojo | null {
  const [dx, dz] = LADOS[Math.floor(azar() * 4)]!, corre = Math.round((azar() - 0.5) * I.r), ancho = 1 + Math.floor(azar() * 3), antes: Ojo['antes'] = [];
  let y = Infinity;
  const bocas: [number, number][] = [];
  for (let k = 0; k < ancho; k++) {
    let x = I.x + (dz ? corre + k : 0), z = I.z + (dx ? corre + k : 0);
    if (m.cima(x, z) < 0) return null;
    while (m.cima(x + dx, z + dz) >= 0) { x += dx; z += dz; }
    bocas.push([x, z]);
    y = Math.min(y, m.cima(x, z) - 1);
  }
  // Todas al ras y con roca detrás, abajo y encima.
  if (bocas.some(([x, z]) => Math.abs((x - bocas[0]![0]) * dx + (z - bocas[0]![1]) * dz) > 0)) return null;
  for (const [x, z] of bocas) for (const [a, b, c] of [[0, 0, 0], [0, 1, 0], [0, -1, 0], [-dx, 0, -dz], [dz, 0, dx], [-dz, 0, -dx]] as const) if (!natural.has(m.get(x + a, y + b, z + c)) || !m.solido(x + a, y + b, z + c)) return null;
  if (!tranquilo(bocas[0]![0], bocas[0]![1])) return null;
  for (const [x, z] of bocas) { const i = m.indice(x, y, z); antes.push([i, m.celdas[i]!]); m.celdas[i] = agua; }
  return { clase: 'cascada', pos: [bocas[0]![0], y, bocas[0]![1]], antes };
}

/** Lava al ras del piso, donde no pasa el camino hasta el cofre. */
function charco(m: Mundo, c: Cueva, azar: () => number, lava: number, natural: Set<number>): Ojo | null {
  const lejos = (p: Vec3, x: number, z: number) => Math.hypot(p[0] - x, p[2] - z), antes: Ojo['antes'] = [];
  const sirve = c.antes.map(([i]) => i).filter((i) => {
    const [x, y, z] = m.posicion(i), piso = y - 1;
    if (m.celdas[i] || y > c.boca[1] - 7 || !natural.has(m.get(x, piso, z))) return false;
    if (c.ruta.some((p) => lejos(p, x, z) < 1.5) || [c.cofre, ...c.nidos].some((p) => lejos(p, x, z) < 2.2)) return false;
    return m.solido(x, piso - 1, z) && LADOS.every(([a, b]) => m.solido(x + a, piso, z + b));
  });
  if (!sirve.length) return null;
  const [x0, y0, z0] = m.posicion(sirve[Math.floor(azar() * sirve.length)]!);
  for (const i of sirve) {
    const [x, y, z] = m.posicion(i);
    if (y !== y0 || Math.hypot(x - x0, z - z0) > 2) continue;
    const k = i - 1; // la de abajo
    antes.push([k, m.celdas[k]!]);
    m.celdas[k] = lava;
  }
  return { clase: 'lava', pos: [x0, y0 - 1, z0], antes };
}

/** En partidas de antes de que hubiera líquidos, saca los que quedaron cerca de algo que cambió quien juega. */
export function respetar(m: Mundo, ojos: Ojo[], margen = 5): Ojo[] {
  const tocado = [...m.cambios.keys()].map((i) => m.posicion(i));
  return ojos.filter((o) => {
    const celdas = o.antes.map(([i]) => m.posicion(i));
    if (!tocado.some(([x, y, z]) => celdas.some(([a, b, c]) => Math.abs(a - x) <= margen && Math.abs(c - z) <= margen && (Math.abs(b - y) <= margen || (o.clase === 'cascada' && y < b))))) return true;
    for (const [i, num] of o.antes) { const p = m.posicion(i); if (!m.cambios.has(i)) m.cambiar(...p, num); }
    return false;
  });
}
