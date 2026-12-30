import type { Cauce, DefCanal } from './canales';
import type { DefForma } from './formas';
import type { DefLiquido, Nivel } from './liquidos';
import type { Registro } from './registro';
import type { Vec3 } from './tipos';

/**
 * El mundo va de DESDE a HASTA en x y en z. Las celdas de 0 a NUCLEO son el archipiélago de siempre. El BORDE que lo
 * rodea se sumó después, el ANILLO, alrededor de todo eso, más tarde, y el CONFIN, lo de más afuera, al final: por eso
 * hay coordenadas negativas y el centro sigue en el mismo lugar.
 */
export const NUCLEO = 160, BORDE = 96, ANILLO = 96, CONFIN = 128, CENTRO = NUCLEO / 2;
/** Cuánto mide el mundo en el que se está. Los pone `medir`: quien los use tiene que leerlos cada vez, y no guardarse una cuenta hecha con ellos. */
export let ANCHO = NUCLEO + 2 * (BORDE + ANILLO + CONFIN), DESDE = -BORDE - ANILLO - CONFIN, HASTA = DESDE + ANCHO;
export const ALTO = 64, TROZO = 16;
export let TROZOS = ANCHO / TROZO;
/**
 * Cómo es el mundo de una partida: las islas de siempre, o el Mundo Cosido, que tuvo primero nueve dominios (`cosido`) y ahora
 * trece (`tapiz`). No cambia nunca, y vale también para sus dimensiones.
 */
export type Forma = 'archipielago' | 'cosido' | 'tapiz';
export const FORMAS: readonly Forma[] = ['archipielago', 'cosido', 'tapiz'];
/** Lado del Mundo Cosido de nueve dominios, y del de trece. */
export const COSIDO = 1024, TAPIZ = 1152;
/** Si está hecho de dominios, sean nueve o trece. */
export const esCosido = (f: Forma): boolean => f !== 'archipielago';
export let forma: Forma = 'archipielago';
/** Prepara las medidas antes de hacer un mundo de esa forma. Los `Mundo` que ya había dejan de servir. */
export function medir(f: Forma): void {
  forma = f;
  ANCHO = f === 'tapiz' ? TAPIZ : f === 'cosido' ? COSIDO : NUCLEO + 2 * (BORDE + ANILLO + CONFIN);
  DESDE = CENTRO - ANCHO / 2;
  HASTA = DESDE + ANCHO;
  TROZOS = ANCHO / TROZO;
}
export const enNucleo = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < NUCLEO && z < NUCLEO;
/** Un cuadrado del mundo, de `desde` a `hasta` en x y en z, menos el `hueco` del medio, que ya estaba hecho. */
export interface Zona { desde: number; hasta: number; hueco?: Zona }
export const ZONA_CENTRO: Zona = { desde: 0, hasta: NUCLEO }, ZONA_BORDE: Zona = { desde: -BORDE, hasta: NUCLEO + BORDE, hueco: ZONA_CENTRO };
/** El centro y el borde juntos: lo que medía el mundo antes del anillo, y lo que ocupa la primera vuelta de los demás archipiélagos. */
export const ZONA_VIEJA: Zona = { desde: -BORDE, hasta: NUCLEO + BORDE }, ZONA_ANILLO: Zona = { desde: -BORDE - ANILLO, hasta: NUCLEO + BORDE + ANILLO, hueco: ZONA_VIEJA };
/** Lo que medía el mundo antes de los confines, y los confines. */
export const ZONA_INTERIOR: Zona = { desde: ZONA_ANILLO.desde, hasta: ZONA_ANILLO.hasta }, ZONA_CONFIN: Zona = { desde: DESDE, hasta: HASTA, hueco: ZONA_INTERIOR };
/** El Mundo Cosido se hace de una sola vez: ésta es la zona del de nueve dominios, y la del de trece. */
export const ZONA_COSIDA: Zona = { desde: CENTRO - COSIDO / 2, hasta: CENTRO + COSIDO / 2 }, ZONA_TAPIZ: Zona = { desde: CENTRO - TAPIZ / 2, hasta: CENTRO + TAPIZ / 2 };
export const enZona = (o: Zona, x: number, z: number): boolean => x >= o.desde && z >= o.desde && x < o.hasta && z < o.hasta && !(o.hueco && enZona(o.hueco, x, z));
export const enAnillo = (x: number, z: number): boolean => enZona(ZONA_ANILLO, x, z);
export const enConfin = (x: number, z: number): boolean => !enZona(ZONA_INTERIOR, x, z);
/** Trozo que contiene una columna, y la esquina de un trozo. */
export const trozoEn = (x: number, z: number): number => Math.floor((x - DESDE) / TROZO) + TROZOS * Math.floor((z - DESDE) / TROZO);
export const esquina = (k: number): [x: number, z: number] => [DESDE + (k % TROZOS) * TROZO, DESDE + Math.floor(k / TROZOS) * TROZO];
const SEIS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
/** Radio desde el que una luz protege y cura. Las esquirlas sueltas no llegan. */
export const LUZ_FUERTE = 8;
/** Para que el número de una celda que no existe nunca sea positivo. */
const LEJOS = 1024;
export interface Luz { pos: Vec3; color: Vec3; radio: number }

/** Grilla de bloques. No sabe nada de dibujo ni del DOM. */
export class Mundo {
  readonly celdas = new Uint16Array(ANCHO * ANCHO * ALTO);
  /** Las mismas celdas, de a dos: casi todo el mundo es aire, y así se saltea en la mitad de los pasos. */
  readonly pares = new Uint32Array(this.celdas.buffer);
  /** Altura del cubo más alto de cada columna (-1 si está vacía). */
  readonly techo = new Int16Array(ANCHO * ANCHO).fill(-1);
  /** Lo mismo, pero sin contar lo que deja pasar la luz: hasta dónde llega el cielo. */
  readonly cielo = new Int16Array(ANCHO * ANCHO).fill(-1);
  readonly luces = new Map<number, Luz>();
  /** Las de `luces` que protegen. Van aparte porque son pocas: casi todas las luces son esquirlas sueltas. */
  private readonly fuertes = new Map<number, Luz>();
  /** Celdas con bloques de forma propia (plantas), y un contador que sube cuando cambian. */
  readonly sueltos = new Map<number, number>();
  versionSueltos = 0;
  /** Celdas con líquido, los trozos donde hay que volver a dibujarlo y las celdas que cambiaron desde la última vez que corrió. */
  readonly liquidos = new Map<number, number>();
  readonly liquidosSucios = new Set<number>();
  readonly alterados = new Set<number>();
  /** Los canales que tienen agua. Los lleva `Canales`. */
  readonly cauces = new Map<number, Cauce>();
  /** Bloques que dan agua a los canales que tienen pegados, como una bomba andando. Los lleva quien los hace andar; al cambiar uno hay que sumarlo a `alterados`. */
  readonly surtidores = new Map<number, DefLiquido>();
  /** Un mar hondo: adentro el agua está a presión, así que llena también lo que tiene un techo, como un barco hundido. */
  mar: { x: number; z: number; radio: number; nivel: number } | null = null;
  /** Una dimensión con techo de punta a punta: la luz es pareja y no viene del cielo. */
  techado = false;
  /** Un mundo lleno de agua: no se anotan en `liquidos` las celdas quietas rodeadas de agua o de piedra, porque son más de un millón y ni corren ni se ven. */
  anegado = false;
  /** Lo que cambió respecto del mundo generado. */
  readonly cambios = new Map<number, number>();
  readonly sucios = new Set<number>();

  /** Hasta dónde se puede llegar. Mientras se hacen las vueltas de adentro es menos que el mundo entero (ver `limitar`). */
  private min = DESDE;
  private max = HASTA;

  constructor(readonly registro: Registro) {}

  /** Mientras se genera: lo de afuera de esa zona no existe. Así cada vuelta sale igual que cuando el mundo terminaba ahí. */
  limitar({ desde, hasta }: Zona): void { this.min = desde; this.max = hasta; }
  /** Desde dónde y hasta dónde existe. */
  get zona(): [desde: number, hasta: number] { return [this.min, this.max]; }

  /** Cada columna va seguida, de abajo a arriba: casi todo lo que se hace con el mundo recorre columnas. Más arriba o más abajo del mundo no hay celda, y el número no es el de ninguna. */
  indice(x: number, y: number, z: number): number { return y >= 0 && y < ALTO ? y + ALTO * (x - DESDE + ANCHO * (z - DESDE)) : -1 - (x - DESDE + ANCHO * (z - DESDE + ANCHO * (y + LEJOS))); }
  /** Lugar de una columna en `techo`. */
  columna(x: number, z: number): number { return x - DESDE + ANCHO * (z - DESDE); }
  dentro(x: number, y: number, z: number): boolean { return x >= this.min && y >= 0 && z >= this.min && x < this.max && y < ALTO && z < this.max; }
  get(x: number, y: number, z: number): number { return this.dentro(x, y, z) ? this.celdas[this.indice(x, y, z)]! : 0; }

  solido(x: number, y: number, z: number): boolean { return this.registro.solidos[this.get(x, y, z)] === 1; }
  /** Como `solido`, pero sólo para lo que tapa la vista. */
  cubo(x: number, y: number, z: number): boolean { return this.registro.cubos[this.get(x, y, z)] === 1; }
  /** Algo que no se puede trepar caminando. */
  cerca(x: number, y: number, z: number): boolean { return this.registro.cercas[this.get(x, y, z)] === 1; }
  /** Su forma, si no es un cubo entero ni tiene modelo propio. */
  forma(x: number, y: number, z: number): DefForma | undefined { return this.registro.formas[this.get(x, y, z)]; }
  liquido(x: number, y: number, z: number): Nivel | undefined { return this.registro.niveles[this.get(x, y, z)]; }
  /** ¿Es agua quieta de ese mar, por debajo de la superficie? */
  hundido(x: number, y: number, z: number): boolean { const s = this.mar; return !!s && y < s.nivel && Math.hypot(x - s.x, z - s.z) <= s.radio && this.liquido(x, y, z)?.clase === 'fuente'; }
  /** Sólo líquido, sin nada que viva adentro: se puede construir encima. */
  soloLiquido(x: number, y: number, z: number): boolean { return !!this.registro.bloques[this.get(x, y, z)]?.liquido; }
  canal(x: number, y: number, z: number): DefCanal | undefined { return this.registro.bloques[this.get(x, y, z)]?.canal; }
  posicion(i: number): Vec3 { const c = Math.floor(i / ALTO); return [DESDE + (c % ANCHO), i - c * ALTO, DESDE + Math.floor(c / ANCHO)]; }

  /** Hasta `max` bloques iguales conectados con una celda, sin alejarse más de `lejos` en cada eje. */
  vecinosIguales([x, y, z]: Vec3, num: number, max: number, lejos = 1): Vec3[] {
    const lista: Vec3[] = [], vistos = new Set([this.indice(x, y, z)]), cola: Vec3[] = [[x, y, z]];
    for (let c = cola.shift(); c && lista.length < max; c = cola.shift())
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
        const p: Vec3 = [c[0] + dx, c[1] + dy, c[2] + dz], i = this.indice(...p);
        if (Math.max(Math.abs(p[0] - x), Math.abs(p[1] - y), Math.abs(p[2] - z)) > lejos || vistos.has(i) || this.get(...p) !== num) continue;
        vistos.add(i);
        cola.push(p);
        if (lista.length < max) lista.push(p);
      }
    return lista;
  }

  /** Una luz fuerte (lámpara, faro…) que alcance ese punto, o null. */
  luzFuerte([x, y, z]: Vec3, margen = 0): Luz | null {
    for (const l of this.fuertes.values())
      if (Math.hypot(l.pos[0] - x, l.pos[1] - y, l.pos[2] - z) < l.radio + margen) return l;
    return null;
  }

  /** Escritura directa para la generación: no actualiza luces ni mallas. */
  poner(x: number, y: number, z: number, b: number): void { if (this.dentro(x, y, z)) this.celdas[this.indice(x, y, z)] = b; }

  /** Cambio durante la partida. */
  cambiar(x: number, y: number, z: number, b: number): void {
    if (!this.dentro(x, y, z)) return;
    const i = this.indice(x, y, z), cubos = this.registro.solidos[this.celdas[i]!]! | this.registro.solidos[b]!;
    this.celdas[i] = b;
    this.cambios.set(i, b);
    this.cima(x, z);
    this.iluminar(i, x, y, z);
    if (this.registro.liquidos.length) this.mojar(i, x, y, z);
    if (!cubos) return; // una planta que crece no cambia la malla
    // Una puerta o una cama al lado puede tener que girar.
    if ([[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => this.sueltos.has(this.indice(x + a!, y + b!, z + c!)))) this.versionSueltos++;
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) if (this.dentro(x + dx, 0, z + dz)) this.sucios.add(trozoEn(x + dx, z + dz));
  }

  private mojar(i: number, x: number, y: number, z: number): void {
    this.alterados.add(i);
    // El alto y la luz de cada celda dependen de las de al lado.
    // Lo que era de adentro ahora puede quedar a la vista, o al revés.
    if (this.anegado) for (const [dx, dy, dz] of SEIS) { const a = x + dx, b = y + dy, c = z + dz; if (this.dentro(a, b, c)) this.anotar(this.indice(a, b, c), a, b, c); }
    if (!this.liquidos.size) { this.liquidosSucios.add(trozoEn(x, z)); return; }
    for (const [dx, dz] of [[1, 0], [0, 1]] as const) if (this.liquido(x + dx, y, z + dz)) this.iluminar(this.indice(x + dx, y, z + dz), x + dx, y, z + dz);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) if (this.dentro(x + dx, 0, z + dz)) this.liquidosSucios.add(trozoEn(x + dx, z + dz));
  }

  /** Recalcula y devuelve la altura de una columna. */
  cima(x: number, z: number): number {
    if (!this.dentro(x, 0, z)) return -1;
    const { celdas, pares, registro: { solidos, claros } } = this, k = this.columna(x, z), pie = k * ALTO;
    let q = (pie + ALTO) / 2 - 1;
    while (q >= pie / 2 && !pares[q]) q--;
    let y = q * 2 + 1 - pie;
    while (y >= 0 && !solidos[celdas[pie + y]!]) y--;
    this.techo[k] = y;
    let c = y;
    while (c >= 0 && (!solidos[celdas[pie + c]!] || claros[celdas[pie + c]!])) c--;
    this.cielo[k] = this.techado ? -1 : c;
    return y;
  }

  /** Lo que se ve desde arriba en el mapa. Con techo, el piso más alto que tenga aire encima. */
  vista(x: number, z: number): number {
    let y = this.techo[this.columna(x, z)]!;
    if (!this.techado || y < 0) return y;
    while (y > 0 && this.solido(x, y, z)) y--;
    while (y > 0 && !this.solido(x, y, z)) y--;
    return y || this.techo[this.columna(x, z)]!;
  }

  /** Recalcula alturas y luces de todo el mundo y marca todo para dibujar. */
  indexar(): void {
    this.luces.clear();
    this.fuertes.clear();
    this.sueltos.clear();
    this.versionSueltos++;
    this.liquidos.clear();
    this.alterados.clear();
    for (let z = DESDE; z < HASTA; z++) for (let x = DESDE; x < HASTA; x++) this.cima(x, z);
    // Casi todo es un cubo común, que no hay que anotar en ningún lado.
    const { bloques, cubos, niveles } = this.registro, comun = Uint8Array.from(bloques, (b, n) => Number(!n || (!!cubos[n] && !niveles[n] && !b?.luz)));
    // Se anotan de abajo a arriba: quien busca en `luces` o en `sueltos` se queda con lo primero que encuentra.
    const { celdas } = this, pisos: number[][] = Array.from({ length: ALTO }, () => []);
    for (let q = 0, { pares } = this, n = pares.length; q < n; q++) if (pares[q]) for (let i = q * 2; i < q * 2 + 2; i++) if (!comun[celdas[i]!]) pisos[i % ALTO]!.push(i);
    for (const piso of pisos) for (const i of piso) { const [x, y, z] = this.posicion(i); this.iluminar(i, x, y, z); }
    for (let k = 0; k < TROZOS * TROZOS; k++) { this.sucios.add(k); this.liquidosSucios.add(k); }
  }

  private anotar(i: number, x: number, y: number, z: number): void {
    const num = this.celdas[i]!, nivel = this.registro.niveles[num];
    if (nivel && !(this.anegado && nivel.clase === 'fuente' && SEIS.every(([dx, dy, dz]) => { const a = x + dx, b = y + dy, c = z + dz; return !this.dentro(a, b, c) || this.liquido(a, b, c)?.clase === 'fuente' || this.cubo(a, b, c); }))) this.liquidos.set(i, num); else this.liquidos.delete(i);
  }
  private iluminar(i: number, x: number, y: number, z: number): void {
    const num = this.celdas[i]!;
    const nivel = this.registro.niveles[num], puro = nivel && this.registro.bloques[num]!.liquido;
    this.anotar(i, x, y, z);
    if (num && !puro && !this.registro.cubos[num] && !this.registro.formas[num]) { this.sueltos.set(i, num); this.versionSueltos++; }
    else if (this.sueltos.delete(i)) this.versionSueltos++;
    const luz = this.registro.bloques[this.celdas[i]!]?.luz;
    // Un charco que alumbra lo hace desde sus esquinas: una luz por celda taparía a todas las demás.
    const repetida = puro && nivel && (this.liquido(x - 1, y, z)?.def === nivel.def || this.liquido(x, y, z - 1)?.def === nivel.def || nivel.clase === 'cae');
    this.luces.delete(i);
    this.fuertes.delete(i);
    if (!luz || repetida) return;
    const una: Luz = { pos: [x + 0.5, y + 0.5, z + 0.5], ...luz };
    this.luces.set(i, una);
    if (una.radio >= LUZ_FUERTE) this.fuertes.set(i, una);
  }
}
