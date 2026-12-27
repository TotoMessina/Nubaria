import { hash2 } from '../../motor/azar';
import type { Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, Vec3 } from '../../motor/tipos';
import type { Clase } from '../supervivencia/monstruo';

export type Cual = 'mina' | 'abandonada' | 'templo' | 'mazmorra' | 'fortaleza';
export type Celdas = [celda: number, num: number][];
export type Botin = 'comun' | 'bueno' | 'tesoro';
export interface Generador { pos: Vec3; clases: Clase[]; momias?: boolean }
export interface Estructura {
  id: Cual;
  /** El medio, a la altura de los pies, y la celda por la que se llega caminando. */
  centro: Vec3;
  entrada: Vec3;
  cofres: { pos: Vec3; clase: Botin }[];
  nidos: Vec3[];
  generadores: Generador[];
  /** Lanzaflechas: de dónde sale la flecha y para dónde. Tira al pisar una placa, o cada tantos segundos. */
  trampas: { boca: Vec3; dir: [number, number]; placas: Vec3[]; cada: number }[];
  /** Pebeteros del acertijo, con el lugar que le toca a cada uno. */
  pebeteros: { pos: Vec3; orden: number }[];
  /** Las que hay que girar para abrir el reto. */
  valvulas: Vec3[];
  /** `reto`: se abre al resolver lo que pide el lugar. `entrada`: se cierra durante la pelea. `boveda`: se abre al ganarla. */
  puertas: Record<'reto' | 'entrada' | 'boveda', Vec3[]>;
  jefe: { pos: Vec3; desde: Vec3; hasta: Vec3 };
  /** Riel donde espera una vagoneta lista para usar. */
  estacion?: Vec3;
  /** Qué había antes en cada celda, y lo que hay al encontrarlo. */
  antes: Celdas;
  obra: Celdas;
}

export const E = (id: string): string => `estructuras:${id}`;
export const LADRILLO = E('ladrillo'), MUSGO = E('ladrillo-musgo'), ROTO = E('ladrillo-roto'), REFORZADO = E('reforzado'), ARENISCA = E('arenisca'), REFORZADA = E('arenisca-reforzada'), GLIFO = E('glifo'),
  ESCOMBROS = E('escombros'), TABLA_FLOJA = E('tabla-floja'), PISO_FLOJO = E('piso-flojo'), TELARANA = E('telarana'), RIEL = E('riel'), IMPULSOR = E('riel-impulsor'), MAPA = E('mapa-tesoro'), VAGONETA = E('vagoneta'), ANTORCHA = E('antorcha'), PUNTAS = E('puntas'),
  PLACA = E('placa'), LANZADOR = E('lanzaflechas'), GENERADOR = E('generador'), PEBETERO = E('pebetero'), ENCENDIDO = E('pebetero-encendido'), PUERTA = E('puerta'), REJA = E('reja'), HUESOS = E('huesos'), SARCOFAGO = E('sarcofago'),
  VALVULA = E('valvula'), GIRADA = E('valvula-girada'),
  COFRE = E('cofre'), COFRE_BUENO = E('cofre-bueno'), COFRE_TESORO = E('cofre-tesoro');
export const trofeo = (id: Cual): string => E(`trofeo-${id}`);
export const COFRES: Record<Botin, string> = { comun: COFRE, bueno: COFRE_BUENO, tesoro: COFRE_TESORO };

/** Radio de la isla de cada estructura, y cuánto baja desde el suelo. */
export const RADIO = 21, HONDO = 26;
type Bloque = number | ((x: number, y: number, z: number) => number);
const LADOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;

/**
 * Dibuja sobre el mundo y anota qué había. Las coordenadas van desde el medio del lugar: y 0 es el suelo,
 * 1 son los pies de quien está afuera, y para abajo es negativo.
 */
export class Plano {
  readonly antes = new Map<number, number>();
  readonly obra = new Map<number, number>();
  private aire = new Set<number>();
  readonly m: Mundo;
  readonly num: (id: string) => number;
  readonly azar: () => number;
  readonly e: Estructura;
  constructor(readonly ctx: ContextoGeneracion, id: Cual, readonly x: number, readonly y: number, readonly z: number, azar: () => number, readonly existe: (id: string) => boolean) {
    this.m = ctx.mundo; this.num = ctx.num; this.azar = azar;
    const en = this.en(0, 1, 0);
    this.e = { id, centro: en, entrada: en, cofres: [], nidos: [], generadores: [], trampas: [], pebeteros: [], valvulas: [], puertas: { reto: [], entrada: [], boveda: [] }, jefe: { pos: en, desde: en, hasta: en }, antes: [], obra: [] };
  }
  en(x: number, y: number, z: number): Vec3 { return [this.x + x, this.y + y, this.z + z]; }
  ver(x: number, y: number, z: number): number { return this.m.get(this.x + x, this.y + y, this.z + z); }
  /** Un número de 0 a 1 propio de cada celda. */
  suerte(x: number, y: number, z: number, cual = 0): number { return hash2(this.x + x + y * 71, this.z + z - y * 37, this.ctx.semilla + 700 + cual); }
  entero(a: number, b: number): number { return a + Math.floor(this.azar() * (b - a + 1)); }
  mezclar<T>(l: readonly T[]): T[] { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(this.azar() * (i + 1)); [r[i], r[k]] = [r[k]!, r[i]!]; } return r; }

  poner(x: number, y: number, z: number, b: number | string): void {
    const c = this.en(x, y, z), { m } = this;
    if (!m.dentro(...c) || c[1] < 1) return;
    const i = m.indice(...c), n = typeof b === 'string' ? this.num(b) : b;
    if (!this.antes.has(i)) this.antes.set(i, m.celdas[i]!);
    m.celdas[i] = n;
    this.obra.set(i, n);
    if (n) this.aire.delete(i); else this.aire.add(i);
  }
  /** Saca roca. Bajo tierra, lo que quede abierto hacia afuera de la isla se tapa. */
  cavar(x: number, y: number, z: number): void {
    this.poner(x, y, z, 0);
    for (const [a, b, c] of LADOS) if (y + b < 0 && !this.ver(x + a, y + b, z + c) && !this.aire.has(this.m.indice(...this.en(x + a, y + b, z + c)))) this.poner(x + a, y + b, z + c, 'base:pizarra');
  }
  /** Recorre una caja, con las dos esquinas incluidas. */
  caja(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: Bloque): void {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.poner(x, y, z, typeof b === 'number' ? b : b(x, y, z));
  }
  hueco(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.cavar(x, y, z);
  }
  /** Una pieza vacía con paredes, piso y techo propios. Las medidas son las de adentro. */
  sala(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, muro: Bloque): void {
    this.caja(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1, muro);
    this.caja(x0, y0, z0, x1, y1, z1, 0);
  }

  cofre(x: number, y: number, z: number, clase: Botin): void { this.poner(x, y, z, COFRES[clase]); this.e.cofres.push({ pos: this.en(x, y, z), clase }); }
  generador(x: number, y: number, z: number, clases: Clase[], momias = false): void { this.poner(x, y, z, GENERADOR); this.e.generadores.push({ pos: this.en(x, y, z), clases, ...(momias ? { momias } : {}) }); }
  nido(x: number, y: number, z: number): void { this.poner(x, y, z, 0); this.e.nidos.push(this.en(x, y, z)); }
  puerta(cual: keyof Estructura['puertas'], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { this.poner(x, y, z, cual === 'entrada' ? 0 : PUERTA); this.e.puertas[cual].push(this.en(x, y, z)); }
  }
  /** Una placa por celda libre de la lista. */
  trampa(boca: Vec3, dir: [number, number], placas: Vec3[], cada = 0): void {
    this.poner(...boca, LANZADOR);
    for (const p of placas) this.poner(...p, PLACA);
    this.e.trampas.push({ boca: this.en(...boca), dir, placas: placas.map((p) => this.en(...p)), cada });
  }
  jefe(pos: Vec3, desde: Vec3, hasta: Vec3): void { this.e.jefe = { pos: this.en(...pos), desde: this.en(...desde), hasta: this.en(...hasta) }; }
  /** Sólo si la celda está vacía y tiene piso. */
  adorno(x: number, y: number, z: number, b: string): boolean {
    if (this.ver(x, y, z) || !this.m.solido(...this.en(x, y - 1, z))) return false;
    this.poner(x, y, z, b);
    return true;
  }
  /** Telas en los rincones de arriba: siempre queda por dónde pasar. */
  telas(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, cuantas: number): void {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++)
      if (!this.ver(x, y, z) && this.suerte(x, y, z, 3) < cuantas && LADOS.filter(([a, b, c]) => this.m.solido(...this.en(x + a, y + b, z + c))).length > 1) this.poner(x, y, z, TELARANA);
  }
  /** Una antorcha apoyada en el piso, contra una pared. */
  antorcha(x: number, y: number, z: number): void { this.adorno(x, y, z, ANTORCHA); }
  terminar(): Estructura {
    // Lo que se quedó sin piso, por algo que se cavó después, no queda flotando.
    const apoyados = new Set([RIEL, ANTORCHA, HUESOS, ...(this.existe('cuevas:cristal') ? ['cuevas:cristal'] : [])].map(this.num));
    for (const [i, b] of this.obra) if (apoyados.has(b)) { const [x, y, z] = this.m.posicion(i); if (!this.m.solido(x, y - 1, z)) { this.m.celdas[i] = 0; this.obra.set(i, 0); } }
    this.e.antes = [...this.antes]; this.e.obra = [...this.obra];
    return this.e;
  }

  /** La isla: redonda, o casi cuadrada con `esquinas`, ancha hasta bien abajo para que entre todo. */
  isla(cima: number, relleno: number, esquinas = false): void {
    const p = esquinas ? 4 : 2, R = esquinas ? 17.6 : RADIO, roca = this.num('base:pizarra');
    for (let y = 0; y >= -HONDO; y--) {
      const t = -y / (HONDO + 1), ancho = R * (1 - t ** 5) ** 0.5;
      for (let z = -RADIO; z <= RADIO; z++) for (let x = -RADIO; x <= RADIO; x++) {
        const d = (Math.abs(x) ** p + Math.abs(z) ** p) ** (1 / p), a = Math.atan2(z, x);
        const onda = Math.sin(a * 5 + this.x + y * 0.12) * 0.5 + Math.sin(a * 11 + y * 0.35) * 0.4 - 0.9;
        if (d <= ancho + onda * (0.6 + t) + this.suerte(x, y, z, 9) * 0.5) this.poner(x, y, z, y === 0 ? cima : y > -3 ? relleno : roca);
      }
    }
  }
}
