import { crearAzar, hash2, hashTexto } from '../../motor/azar';
import { encierro } from '../../motor/encierro';
import { ALTO, ANCHO, type Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, Isla, Vec3 } from '../../motor/tipos';

export const COFRE = 'cuevas:cofre', CRISTAL = 'cuevas:cristal', ESTALACTITA = 'cuevas:estalactita', ESTALAGMITA = 'cuevas:estalagmita';

/** Radio de isla desde el que entra una cueva, y cuánta roca se le suma por debajo para que sea honda. */
const ISLA_MIN = 8.5, RAIZ = 8;
const INTENTOS = 80, INTENTOS_COSIDO = 25, LEJOS_DE_TODO = 5.5;
/** En las islas del borde se descartan las cuevas con menos techo que esto. En el centro no: movería las de partidas empezadas. */
const OSCURA = 0.4;
/** Bloques que se avanza por cada uno que se baja: con menos de 1,5 quedan escalones que no se pueden subir. */
const PENDIENTE = 1.9;
/** Radio de la sala del medio y de la del fondo. El piso se empareja antes de llegar a cada una. */
const SALA = 3.1, FONDO = 3.9, EMPAREJA = 0.8;

export interface Cueva {
  boca: Vec3;
  cofre: Vec3;
  /** Por dónde se camina desde afuera hasta el cofre, celda por celda. */
  ruta: Vec3[];
  /** Dónde viven las arañas. */
  nidos: Vec3[];
  /** Qué había en cada celda antes de cavar. */
  antes: [celda: number, num: number][];
}

/** Puntos del recorrido, y cuánto se cerró la espiral en cada uno. */
const PASOS = 240, CIERRA = Array.from({ length: PASOS + 1 }, (_, k) => 1 - (k / PASOS) ** 1.7);

/** Los giros que se prueban, y lo que mide el recorrido con cada uno en una isla de radio uno. */
const GIROS = [3], LARGOS: number[] = [];
while (GIROS.at(-1)! < 6) GIROS.push(GIROS.at(-1)! + 0.2);
for (const giro of GIROS) {
  let x = 1, z = 0, l = 0;
  for (let k = 1; k <= PASOS; k++) { const a = (giro * k) / PASOS, p = Math.cos(a) * CIERRA[k]!, q = Math.sin(a) * CIERRA[k]!; l += Math.hypot(p - x, q - z); x = p; z = q; }
  LARGOS.push(l);
}

/** Para qué está anotada una celda en `Obra`. */
const RAIZ_NUEVA = 1, CAMBIADA = 2, HUECO = 4;
/** Cambios sobre el mundo que todavía no se hicieron: si la cueva no sale, se tiran. Hay una sola para todos los intentos de una isla, que casi siempre son muchos. */
class Obra {
  private hechas = new Map<number, number>();
  /** Lo que se cavó, en orden. */
  hueco: Vec3[] = [];
  /** Qué pasa en cada celda alrededor de la isla: la raíz que se le suma, lo que cambió y lo que se cavó. Afuera de ese cuadrado no se hace nada. */
  private readonly marcas: Uint8Array;
  private readonly tocadas: number[] = [];
  /** Las tres coordenadas de cada celda cavada, hasta que se junten. */
  private readonly cavadas: number[] = [];
  private readonly x0: number; private readonly z0: number; private readonly lado: number;
  constructor(readonly m: Mundo, I: Isla, private raiz: ReadonlyMap<number, number>, private roca: number) {
    const R = Math.ceil(I.r * 1.2) + 12;
    this.x0 = I.x - R; this.z0 = I.z - R; this.lado = R * 2 + 1;
    this.marcas = new Uint8Array(this.lado * this.lado * ALTO);
    for (const i of raiz.keys()) { const [x, y, z] = m.posicion(i); this.marcas[this.lugar(x, y, z)] = RAIZ_NUEVA; }
  }
  private lugar(x: number, y: number, z: number): number { const a = x - this.x0, b = z - this.z0; return a < 0 || b < 0 || a >= this.lado || b >= this.lado || y < 0 || y >= ALTO ? -1 : y + ALTO * (a + this.lado * b); }
  private marcar(x: number, y: number, z: number, que: number): void { const k = this.lugar(x, y, z); if (k < 0) return; if (!this.marcas[k]) this.tocadas.push(k); else if (this.marcas[k] === RAIZ_NUEVA) this.tocadas.push(-k); this.marcas[k]! |= que; }
  /** Para probar de nuevo: queda sólo la raíz. */
  limpiar(): void { for (const k of this.tocadas) this.marcas[Math.abs(k)] = k < 0 ? RAIZ_NUEVA : 0; this.tocadas.length = this.cavadas.length = 0; this.hechas = new Map(); this.hueco = []; }
  /** Todo junto, primero la raíz. */
  todo(): Map<number, number> { const t = new Map(this.raiz); for (const [i, b] of this.hechas) t.set(i, b); return t; }
  /** Si esa celda ya no es la del mundo. */
  tocada(x: number, y: number, z: number): boolean { return (this.marcas[this.lugar(x, y, z)]! & (RAIZ_NUEVA | CAMBIADA)) > 0; }
  piedra(x: number, y: number, z: number): boolean { return this.m.solido(x, y, z) || this.tocada(x, y, z); }
  cavada(x: number, y: number, z: number): boolean { return (this.marcas[this.lugar(x, y, z)]! & HUECO) > 0; }
  /**
   * Cava una columna, de `piso` hasta antes de `techo`, y dice si se pudo: con algo que no sea roca de por medio, no.
   * Sólo se marca: casi todos los recorridos chocan antes de terminar, y lo cavado se junta después con `juntar`.
   */
  columna(x: number, z: number, piso: number, techo: number, boca: boolean, naturales: ReadonlySet<number>): boolean {
    const { m, marcas, lado } = this, { celdas, registro: { solidos } } = m, fila = ALTO * lado, larga = ALTO * ANCHO;
    const a = x - this.x0, b = z - this.z0, k0 = ALTO * (a + lado * b), i0 = m.indice(x, 0, z);
    const comoda = a > 0 && b > 0 && a < lado - 1 && b < lado - 1 && piso > 0 && techo < ALTO - 2 && m.dentro(x - 1, 0, z - 1) && m.dentro(x + 1, 0, z + 1);
    const roca = (k: number, i: number): boolean => (marcas[k]! & (RAIZ_NUEVA | CAMBIADA)) > 0 || !!solidos[celdas[i]!];
    for (let y = piso; y < techo; y++) {
      // El recorrido va de a pasos cortos: casi siempre ya se cavó en uno de los anteriores.
      if (this.cavada(x, y, z)) continue;
      // Tiene que quedar adentro de la roca, con una cáscara alrededor.
      if (!boca) {
        const k = k0 + y, i = i0 + y;
        if (comoda ? !(roca(k + ALTO, i + ALTO) && roca(k - ALTO, i - ALTO) && roca(k + fila, i + larga) && roca(k - fila, i - larga) && roca(k - 1, i - 1) && roca(k + 1, i + 1) && roca(k + 2, i + 2))
          : !(this.piedra(x + 1, y, z) && this.piedra(x - 1, y, z) && this.piedra(x, y, z + 1) && this.piedra(x, y, z - 1) && this.piedra(x, y - 1, z) && this.piedra(x, y + 1, z) && this.piedra(x, y + 2, z))) continue;
      }
      const que = this.get(x, y, z);
      if (!que) continue;
      if (!naturales.has(que) && m.solido(x, y, z)) return false;
      this.marcar(x, y, z, HUECO | CAMBIADA);
      this.cavadas.push(x, y, z);
    }
    return true;
  }
  /** Pasa en limpio lo que se cavó. */
  juntar(): void { const { cavadas: l } = this; for (let k = 0; k < l.length; k += 3) { const p: Vec3 = [l[k]!, l[k + 1]!, l[k + 2]!]; this.hueco.push(p); this.hechas.set(this.m.indice(...p), 0); } l.length = 0; }
  get(x: number, y: number, z: number): number {
    if (!this.m.dentro(x, y, z)) return 0;
    const q = this.marcas[this.lugar(x, y, z)]!;
    return q & CAMBIADA ? this.hechas.get(this.m.indice(x, y, z))! : q & RAIZ_NUEVA ? this.roca : this.m.get(x, y, z);
  }
  poner(x: number, y: number, z: number, b: number): void { if (this.m.dentro(x, y, z)) { this.hechas.set(this.m.indice(x, y, z), b); this.marcar(x, y, z, CAMBIADA); } }
}

export function cavarCuevas(ctx: ContextoGeneracion): void {
  const { datos, islas, mundo: m, num, semilla } = ctx, cuevas: Cueva[] = [];
  const ocupado: Vec3[] = [
    ...((datos.faros as Vec3[] | undefined) ?? []), ...Object.values((datos.habitantes as Record<string, Vec3> | undefined) ?? {}),
    ...((datos.ruinas as { cofre: Vec3 }[] | undefined) ?? []).map((r) => r.cofre), ...islas.filter((i) => i.tipo === 'central').map((i): Vec3 => [i.x, i.y, i.z]),
  ];
  islas.forEach((I, i) => {
    // En el Mundo Cosido van en las comarcas: el dominio entero es demasiado grande para tantearlo.
    if (I.r < ISLA_MIN || (I.hecha && I.tipo === 'vasta')) return;
    const azar = crearAzar(semilla ^ hashTexto(`cueva/${i}`)), obra = new Obra(m, I, engrosar(ctx, I), num(I.bioma!.suelo.fondo)), naturales = new Set([...(ctx.lejos || ctx.cosido ? ctx.biomas : [I.bioma!]).flatMap((b) => [...Object.values(b.suelo), ...(b.capas ?? [])]), 'base:esquirla'].map(num));
    for (let k = 0; k < (ctx.cosido ? INTENTOS_COSIDO : INTENTOS); k++) {
      obra.limpiar();
      const cueva = cavar(obra, I, azar, ocupado, num, semilla, naturales);
      if (!cueva) continue;
      const celdas = obra.todo();
      cueva.antes = [...celdas.keys()].map((c) => [c, m.celdas[c]!]);
      for (const [c, b] of celdas) m.celdas[c] = b;
      const [cx, cy, cz] = cueva.cofre;
      if ((ctx.vecinas.length || ctx.lejos || ctx.cosido) && encierro(m, [cx, cy + 1, cz]) < OSCURA) { for (const [c, b] of cueva.antes) m.celdas[c] = b; continue; }
      cuevas.push(cueva);
      return;
    }
  });
  datos.cuevas = cuevas;
}

/** Roca que se agrega debajo de la isla, más en el medio que en los bordes. */
function engrosar({ mundo: m, num, vecinas, lejos, cosido }: ContextoGeneracion, I: Isla): Map<number, number> {
  const R = Math.ceil(I.r * 1.2), roca = num(I.bioma!.suelo.fondo), celdas = new Map<number, number>();
  for (let z = I.z - R; z <= I.z + R; z++) for (let x = I.x - R; x <= I.x + R; x++) {
    const e = 1 - Math.hypot(x - I.x, z - I.z) / I.r;
    let y = I.y - 1;
    if (e <= 0 || !m.solido(x, y, z)) continue;
    // En el borde se busca desde abajo, para no rellenar el sótano de una ruina.
    if (vecinas.length || lejos || cosido) { y = 0; while (!m.solido(x, y, z)) y++; } else while (y > 0 && m.solido(x, y - 1, z)) y--;
    for (let k = Math.round(RAIZ * e ** 0.7 + hash2(x, z, 3) * 1.5 * e); k > 0 && y > 3; k--) celdas.set(m.indice(x, --y, z), roca);
  }
  return celdas;
}

function cavar(obra: Obra, I: Isla, azar: () => number, ocupado: Vec3[], num: (id: string) => number, semilla: number, naturales: ReadonlySet<number>): Cueva | null {
  const { m } = obra, suelo = I.bioma!.suelo;
  const desde = azar() * Math.PI * 2, lado = azar() < 0.5 ? 1 : -1, r0 = I.r * (0.55 + azar() * 0.15);
  const bx = Math.round(I.x + Math.cos(desde) * r0), bz = Math.round(I.z + Math.sin(desde) * r0), cima = m.cima(bx, bz);
  if (cima < 0 || m.get(bx, cima, bz) !== num(suelo.cima) || ocupado.some((o) => Math.hypot(o[0] - bx, o[2] - bz) < LEJOS_DE_TODO)) return null;

  /* El recorrido: una espiral que baja hasta quedar debajo del centro. */
  const piedra = (x: number, y: number, z: number) => obra.piedra(x, y, z);
  let hondo = I.y - 3;
  while (hondo > 3 && piedra(I.x, hondo - 1, I.z)) hondo--;
  const baja = cima - hondo - 2, llano = 2 * (SALA + EMPAREJA) + FONDO + EMPAREJA;
  const recorrido = (giro: number) => {
    const puntos: [x: number, z: number, largo: number][] = [[bx, bz, 0]];
    for (let k = 1; k <= PASOS; k++) {
      const t = k / PASOS, r = r0 * CIERRA[k]!, a = desde + lado * giro * t, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r, p = puntos.at(-1)!;
      puntos.push([x, z, p[2] + Math.hypot(x - p[0], z - p[1])]);
    }
    return puntos;
  };
  // Da más vueltas cuanto más hay que bajar. Las que seguro no alcanzan ni se dibujan: empezar en un bloque entero mueve el largo menos de un metro.
  const largo = baja * PENDIENTE + llano;
  let k = 0;
  while (k < GIROS.length - 1 && r0 * LARGOS[k]! + 1 < largo) k++;
  let puntos = recorrido(GIROS[k]!);
  while (GIROS[k]! < 6 && puntos.at(-1)![2] < largo) puntos = recorrido(GIROS[++k]!);
  const total = puntos.at(-1)![2], cae = Math.min(baja, Math.floor((total - llano) / PENDIENTE)), sala = total * 0.5, llanoSala = SALA + EMPAREJA;
  if (cae < 6) return null;
  /** A qué altura está el piso después de caminar `l` bloques. */
  const pisoEn = (l: number) => {
    const plano = Math.max(0, Math.min(2 * llanoSala, l - sala + llanoSala));
    return cima + 1 - Math.round(Math.min(1, (l - plano) / (total - llano)) * cae);
  };

  const enSala = puntos.reduce((a, b) => (Math.abs(b[2] - sala) < Math.abs(a[2] - sala) ? b : a));
  for (const punto of puntos) {
    const [px, pz, l] = punto, piso = pisoEn(l), rugoso = hash2(Math.round(l), piso, semilla), final = punto === puntos.at(-1), media = punto === enSala;
    const ancho = final ? FONDO : media ? SALA : 1.45 + rugoso * 0.6, alto = final ? 5 : media ? 4.4 : 3 + rugoso * 0.6, boca = piso > cima - 5;
    const R = Math.ceil(ancho);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const x = Math.round(px) + dx, z = Math.round(pz) + dz;
      if ((x - px) ** 2 + (z - pz) ** 2 > ancho * ancho * 1.000001) continue;
      const d = Math.hypot(x - px, z - pz) / ancho;
      if (d > 1) continue;
      if (!obra.columna(x, z, piso, piso + Math.max(2, Math.round(alto * Math.sqrt(1 - d * d * 0.8))), boca, naturales)) return null;
    }
  }
  obra.juntar();
  const { hueco } = obra;
  /* Nada queda flotando sobre la boca. */
  for (const [x, y, z] of hueco) {
    const b = obra.get(x, y + 1, z);
    if (!b || naturales.has(b)) continue;
    if (m.solido(x, y + 1, z)) return null;
    obra.poner(x, y + 1, z, 0);
  }

  let fondo = hondo;
  while (fondo < cima && !obra.cavada(I.x, fondo, I.z)) fondo++;
  const cofre: Vec3 = [I.x, fondo, I.z], ruta = camino(obra, cofre, [bx, bz]);
  if (!ruta || cima - fondo < 6) return null;

  /* Lo que crece adentro. */
  const solido = (x: number, y: number, z: number) => !obra.cavada(x, y, z) && obra.get(x, y, z) !== 0;
  const cristal = num(CRISTAL), punta = num(ESTALACTITA), pua = num(ESTALAGMITA), pisos: Vec3[] = [];
  for (const [x, y, z] of hueco) {
    if (y > cima - 3 || (x === cofre[0] && y === cofre[1] && z === cofre[2])) continue;
    const h = hash2(x + y * 83, z - y * 29, semilla + 21);
    if (solido(x, y - 1, z)) {
      pisos.push([x, y, z]);
      const pared = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => solido(x + a!, y, z + b!));
      if (h > (pared ? 0.86 : 0.97)) obra.poner(x, y, z, cristal); else if (pared && h < 0.09) obra.poner(x, y, z, pua);
    } else if (solido(x, y + 1, z) && !solido(x, y - 2, z) && h > 0.8) obra.poner(x, y, z, punta);
  }
  obra.poner(...cofre, num(COFRE));
  const cerca = (x: number, z: number, min: number, bajo: number) => pisos.filter((p) => Math.abs(p[1] - bajo) < 2 && Math.hypot(p[0] - x, p[2] - z) >= min).sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z))[0];
  const nidos = [cerca(enSala[0], enSala[1], 0, pisoEn(sala)), cerca(I.x, I.z, 1.8, fondo)].filter((p) => p !== undefined);
  return { boca: [bx, cima + 1, bz], cofre, ruta, nidos, antes: [] };
}

/** El camino a pie desde la superficie hasta el cofre, que también se puede hacer de vuelta; null si no hay. */
function camino(obra: Obra, cofre: Vec3, [bx, bz]: [number, number]): Vec3[] | null {
  const { m } = obra, solido = (x: number, y: number, z: number) => !obra.cavada(x, y, z) && (m.solido(x, y, z) || (obra.tocada(x, y, z) && obra.get(x, y, z) > 0));
  const libre = ([x, y, z]: Vec3) => solido(x, y - 1, z) && !solido(x, y, z) && !solido(x, y + 1, z);
  if (!libre(cofre)) return null;
  const viene = new Map<number, Vec3 | null>([[m.indice(...cofre), null]]), cola: Vec3[] = [cofre];
  for (const p of cola) {
    if (!obra.cavada(...p) && Math.hypot(p[0] - bx, p[2] - bz) < 6 && p[1] > m.cima(p[0], p[2])) {
      const ruta: Vec3[] = [];
      for (let q: Vec3 | null | undefined = p; q; q = viene.get(m.indice(...q))) ruta.push(q);
      return ruta;
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const dy of [0, 1, -1]) {
      const q: Vec3 = [p[0] + dx, p[1] + dy, p[2] + dz];
      const i = m.indice(...q);
      if (viene.has(i) || !libre(q) || (dy > 0 && solido(p[0], p[1] + 2, p[2])) || (dy < 0 && solido(q[0], q[1] + 2, q[2]))) continue;
      viene.set(i, p);
      cola.push(q);
    }
  }
  return null;
}

/** Deja el mundo como si no hubiera cuevas, sin tocar lo que haya cambiado quien juega. */
export function tapar(m: Mundo, cuevas: Cueva[]): void {
  // De la última a la primera: en una tierra grande dos cuevas pueden tocarse.
  for (const { antes } of [...cuevas].reverse()) for (const [i, num] of antes) if (!m.cambios.has(i)) m.celdas[i] = num;
  m.indexar();
}
