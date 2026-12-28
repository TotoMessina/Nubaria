import { crearAzar, hash2, hashTexto } from '../../motor/azar';
import { encierro } from '../../motor/encierro';
import type { Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, DefBioma, Isla, Vec3 } from '../../motor/tipos';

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

/** Cambios sobre el mundo que todavía no se hicieron: si la cueva no sale, se tiran. */
class Obra {
  private readonly hechas = new Map<number, number>();
  constructor(readonly m: Mundo, private raiz: ReadonlyMap<number, number>) {}
  /** Lo cambiado en esa celda. La raíz no se copia: la mayoría de los intentos se descartan. */
  en(i: number): number | undefined { return this.hechas.get(i) ?? this.raiz.get(i); }
  /** Todo junto, primero la raíz. */
  todo(): Map<number, number> { const t = new Map(this.raiz); for (const [i, b] of this.hechas) t.set(i, b); return t; }
  get(x: number, y: number, z: number): number { return this.m.dentro(x, y, z) ? this.en(this.m.indice(x, y, z)) ?? this.m.get(x, y, z) : 0; }
  poner(x: number, y: number, z: number, b: number): void { if (this.m.dentro(x, y, z)) this.hechas.set(this.m.indice(x, y, z), b); }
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
    const azar = crearAzar(semilla ^ hashTexto(`cueva/${i}`)), raiz = engrosar(ctx, I);
    for (let k = 0; k < (ctx.cosido ? INTENTOS_COSIDO : INTENTOS); k++) {
      const obra = new Obra(m, raiz);
      const cueva = cavar(obra, I, azar, ocupado, num, semilla, ctx.lejos || ctx.cosido ? ctx.biomas : [I.bioma!]);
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

function cavar(obra: Obra, I: Isla, azar: () => number, ocupado: Vec3[], num: (id: string) => number, semilla: number, tierras: readonly DefBioma[]): Cueva | null {
  const { m } = obra, suelo = I.bioma!.suelo, naturales = new Set([...tierras.flatMap((b) => [...Object.values(b.suelo), ...(b.capas ?? [])]), 'base:esquirla'].map(num));
  const desde = azar() * Math.PI * 2, lado = azar() < 0.5 ? 1 : -1, r0 = I.r * (0.55 + azar() * 0.15);
  const bx = Math.round(I.x + Math.cos(desde) * r0), bz = Math.round(I.z + Math.sin(desde) * r0), cima = m.cima(bx, bz);
  if (cima < 0 || m.get(bx, cima, bz) !== num(suelo.cima) || ocupado.some((o) => Math.hypot(o[0] - bx, o[2] - bz) < LEJOS_DE_TODO)) return null;

  /* El recorrido: una espiral que baja hasta quedar debajo del centro. */
  const piedra = (x: number, y: number, z: number) => m.solido(x, y, z) || obra.en(m.indice(x, y, z)) !== undefined;
  let hondo = I.y - 3;
  while (hondo > 3 && piedra(I.x, hondo - 1, I.z)) hondo--;
  const baja = cima - hondo - 2, llano = 2 * (SALA + EMPAREJA) + FONDO + EMPAREJA;
  const recorrido = (giro: number) => {
    const puntos: [x: number, z: number, largo: number][] = [[bx, bz, 0]];
    for (let k = 1; k <= 240; k++) {
      const t = k / 240, r = r0 * (1 - t ** 1.7), a = desde + lado * giro * t, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r, p = puntos.at(-1)!;
      puntos.push([x, z, p[2] + Math.hypot(x - p[0], z - p[1])]);
    }
    return puntos;
  };
  let giro = 3, puntos = recorrido(giro);
  while (giro < 6 && puntos.at(-1)![2] < baja * PENDIENTE + llano) puntos = recorrido((giro += 0.2));
  const total = puntos.at(-1)![2], cae = Math.min(baja, Math.floor((total - llano) / PENDIENTE)), sala = total * 0.5, llanoSala = SALA + EMPAREJA;
  if (cae < 6) return null;
  /** A qué altura está el piso después de caminar `l` bloques. */
  const pisoEn = (l: number) => {
    const plano = Math.max(0, Math.min(2 * llanoSala, l - sala + llanoSala));
    return cima + 1 - Math.round(Math.min(1, (l - plano) / (total - llano)) * cae);
  };

  /** Lo que queda adentro de la roca, con una cáscara alrededor. */
  const adentro = (x: number, y: number, z: number) => [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0], [0, 2, 0]].every(([a, b, c]) => piedra(x + a!, y + b!, z + c!));
  const hueco = new Set<number>();
  const enSala = puntos.reduce((a, b) => (Math.abs(b[2] - sala) < Math.abs(a[2] - sala) ? b : a));
  for (const punto of puntos) {
    const [px, pz, l] = punto, piso = pisoEn(l), rugoso = hash2(Math.round(l), piso, semilla), final = punto === puntos.at(-1), media = punto === enSala;
    const ancho = final ? FONDO : media ? SALA : 1.45 + rugoso * 0.6, alto = final ? 5 : media ? 4.4 : 3 + rugoso * 0.6, boca = piso > cima - 5;
    const R = Math.ceil(ancho);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const x = Math.round(px) + dx, z = Math.round(pz) + dz, d = Math.hypot(x - px, z - pz) / ancho;
      if (d > 1) continue;
      for (let y = piso; y < piso + Math.max(2, Math.round(alto * Math.sqrt(1 - d * d * 0.8))); y++) {
        if (!boca && !adentro(x, y, z)) continue;
        const b = obra.get(x, y, z), i = m.indice(x, y, z);
        if (!b && !hueco.has(i)) continue;
        if (b && !naturales.has(b)) { if (m.solido(x, y, z)) return null; }
        hueco.add(i);
        obra.poner(x, y, z, 0);
      }
    }
  }
  /* Nada queda flotando sobre la boca. */
  for (const i of hueco) {
    const [x, y, z] = m.posicion(i), b = obra.get(x, y + 1, z);
    if (!b || naturales.has(b)) continue;
    if (m.solido(x, y + 1, z)) return null;
    obra.poner(x, y + 1, z, 0);
  }

  let fondo = hondo;
  while (fondo < cima && !hueco.has(m.indice(I.x, fondo, I.z))) fondo++;
  const cofre: Vec3 = [I.x, fondo, I.z], ruta = camino(obra, cofre, hueco, [bx, bz]);
  if (!ruta || cima - fondo < 6) return null;

  /* Lo que crece adentro. */
  const solido = (x: number, y: number, z: number) => obra.get(x, y, z) !== 0 && !hueco.has(m.indice(x, y, z));
  const cristal = num(CRISTAL), punta = num(ESTALACTITA), pua = num(ESTALAGMITA), pisos: Vec3[] = [];
  for (const i of hueco) {
    const [x, y, z] = m.posicion(i);
    if (y > cima - 3 || i === m.indice(...cofre)) continue;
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
function camino(obra: Obra, cofre: Vec3, hueco: Set<number>, [bx, bz]: [number, number]): Vec3[] | null {
  const { m } = obra, solido = (x: number, y: number, z: number) => { const i = m.indice(x, y, z); return !hueco.has(i) && (m.solido(x, y, z) || obra.en(i)! > 0); };
  const libre = ([x, y, z]: Vec3) => solido(x, y - 1, z) && !solido(x, y, z) && !solido(x, y + 1, z);
  if (!libre(cofre)) return null;
  const viene = new Map<string, Vec3 | null>([[cofre.join(), null]]), cola: Vec3[] = [cofre];
  for (let p = cola.shift(); p; p = cola.shift()) {
    if (!hueco.has(m.indice(...p)) && Math.hypot(p[0] - bx, p[2] - bz) < 6 && p[1] > m.cima(p[0], p[2])) {
      const ruta: Vec3[] = [];
      for (let q: Vec3 | null | undefined = p; q; q = viene.get(q.join())) ruta.push(q);
      return ruta;
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const dy of [0, 1, -1]) {
      const q: Vec3 = [p[0] + dx, p[1] + dy, p[2] + dz];
      if (viene.has(q.join()) || !libre(q) || (dy > 0 && solido(p[0], p[1] + 2, p[2])) || (dy < 0 && solido(q[0], q[1] + 2, q[2]))) continue;
      viene.set(q.join(), p);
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
