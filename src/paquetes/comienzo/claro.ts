import { despejado } from '../../motor/arranque';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { sinTronco } from '../hojarasca/copa';
import { alcanzar, caminoA, celdaDe } from '../pueblo/caminos';
import { type Apertura, desde, dondeAguja, dondeTila, pisoDe, PUNTADAS, puntos } from './apertura-reglas';

type Sitio = Pick<Apertura, 'sitio' | 'giro'>;
export interface Claro extends Sitio { /** Desde dónde se mira: donde se aparecía, o unos pasos más allá si ahí no había forma. */ nace: Vec3; /** Lo que hay que cambiar para que la escena entre y se vea. */ cambios: [x: number, y: number, z: number, num: number][] }

/** El lugar de la escena, contado desde el agujero: cuánto para atrás, para adelante, para cada costado y para arriba. Ahí el piso queda parejo. */
const ATRAS = 2.4, FRENTE = 4, COSTADO = 3.5, ALTO = 5;
/** Medio ancho de lo que se despeja al lado de quien mira, y cuánto sobresalen las ramas de su bloque. */
const JUNTO = 1.4, RAMA = 1;
/** Desniveles que se emparejan, el árbol más grande que se saca y lo que se recorre para elegir. */
const EMPAREJA = 3, TOPE = 500, LUGARES = 900;
/** Hasta dónde se cuenta la copa de un tronco, y la parte que puede perder sin quedar mocho. */
const COPA = 3, PIERDE = 0.25;
const CERCA = 5.5, LEJOS = 12, IDEAL = 8;
/** Cuántos lugares más se prueban para aparecer, y a cuántos metros uno de otro. */
const OTROS = 40, APARTE = 3;

interface Arbol { troncos: Vec3[]; /** Sostiene algo construido, o es demasiado grande. */ intocable: boolean }

/** Qué es cada bloque para la escena: se puede sacar sólo lo que creció o es suelo. */
class Terreno {
  private arboles = new Map<number, Arbol>();
  constructor(readonly m: Mundo) {}
  private def(n: number) { return this.m.registro.bloques[n]; }
  hoja = (n: number): boolean => this.def(n)?.follaje === 'hojas';
  tronco = (n: number): boolean => this.def(n)?.texturas[1] === 'corteza' && !!this.m.registro.cubos[n];
  suelo = (n: number): boolean => { const t = this.def(n)?.texturas[1]; return !!this.m.registro.cubos[n] && (t === 'tierra' || t === 'roca' || t === 'mineral' || t === 'arena'); };
  planta = (n: number): boolean => !this.m.registro.solidos[n] && !!this.def(n)?.id.startsWith('jardin:');
  natural = (n: number): boolean => !n || this.hoja(n) || this.tronco(n) || this.suelo(n) || this.planta(n);
  /** Lo que hay de algo a pocos pasos. */
  alrededor(x: number, y: number, z: number, es: (n: number) => boolean): Vec3[] {
    const l: Vec3[] = [];
    for (let a = -COPA; a <= COPA; a++) for (let b = -COPA; b <= COPA; b++) for (let c = -COPA; c <= COPA; c++) if (es(this.m.get(x + a, y + b, z + c))) l.push([x + a, y + b, z + c]);
    return l;
  }
  /** El árbol entero al que pertenece un tronco. */
  arbol(p: Vec3): Arbol {
    const { m, arboles } = this, ya = arboles.get(m.indice(...p));
    if (ya) return ya;
    const a: Arbol = { troncos: [p], intocable: false };
    arboles.set(m.indice(...p), a);
    for (let i = 0; i < a.troncos.length && a.troncos.length < TOPE; i++) {
      const [x, y, z] = a.troncos[i]!;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const q: Vec3 = [x + dx, y + dy, z + dz], n = m.get(...q);
        if (!n) continue;
        if (!this.natural(n)) a.intocable = true;
        else if (this.tronco(n) && !arboles.has(m.indice(...q))) { arboles.set(m.indice(...q), a); a.troncos.push(q); }
      }
    }
    if (a.troncos.length >= TOPE) a.intocable = true;
    return a;
  }
}

/** Lo que habría que hacer para que la escena entre ahí y se vea desde donde se aparece. Null si hay agua, algo construido o demasiado desnivel. `manso`: lo que no se puede tocar en el camino hasta la escena queda, y después se mira si tapa. */
function planear(t: Terreno, s: Sitio, nace: Readonly<Vec3>, manso: boolean): { cambios: Map<number, [number, number, number, number]>; arboles: Set<Arbol>; tierra: number } | null {
  const { m } = t, cx = s.sitio[0] + 0.5, y0 = s.sitio[1], cz = s.sitio[2] + 0.5, sen = Math.sin(s.giro), cos = Math.cos(s.giro), d = Math.hypot(nace[0] - cx, nace[2] - cz), ojo = nace[1] + 1.6;
  const cambios = new Map<number, [number, number, number, number]>(), arboles = new Set<Arbol>(), pasto = m.get(s.sitio[0], y0 - 1, s.sitio[2]);
  if (!t.suelo(pasto)) return null;
  const poner = (x: number, y: number, z: number, n: number): void => { cambios.set(m.indice(x, y, z), [x, y, z, n]); }, R = Math.ceil(d + 3);
  let tierra = 0;
  for (let x = s.sitio[0] - R; x <= s.sitio[0] + R; x++) for (let z = s.sitio[2] - R; z <= s.sitio[2] + R; z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz, f = dx * sen + dz * cos, l = Math.abs(dx * cos - dz * sen);
    if (f < -ATRAS - RAMA || f > d + 0.6) continue;
    const k = Math.max(0, Math.min(1, (f - FRENTE) / Math.max(0.1, d - FRENTE))), ancho = COSTADO + (JUNTO - COSTADO) * k;
    if (l > ancho + RAMA) continue;
    const adentro = f >= -ATRAS && l <= ancho, escena = adentro && f <= FRENTE;
    // La línea que va de los ojos al pie de las puntadas de adelante: el terreno no puede pasar de ahí.
    const bajo = escena ? y0 : Math.max(y0, Math.floor(y0 + ((ojo - y0) * (f - 0.7 - 2)) / Math.max(1, d - 2) + 0.1)), alto = Math.ceil(y0 + ALTO + (ojo + 1 - y0 - ALTO) * k);
    if (adentro) for (let y = y0 - EMPAREJA; y < alto; y++) if (m.liquido(x, y, z)) return null;
    for (let y = bajo; y < Math.max(alto, bajo + 1); y++) {
      const n = m.get(x, y, z);
      if (!n) continue;
      if (t.hoja(n)) { poner(x, y, z, 0); continue; }
      if (!adentro) continue;
      if (t.tronco(n)) { const a = t.arbol([x, y, z]); if (a.intocable) { if (manso && !escena) continue; return null; } arboles.add(a); continue; }
      if (!t.natural(n)) { if (manso && !escena) continue; return null; }
      if (t.suelo(n)) { if (y >= bajo + EMPAREJA) return null; tierra++; }
      poner(x, y, z, 0);
    }
    if (!adentro) continue;
    // Encima de lo que se corta no puede quedar tierra colgando.
    if (t.suelo(m.get(x, Math.max(alto, bajo + 1), z))) return null;
    if (escena) {
      let y = y0 - 1;
      while (y >= y0 - 1 - EMPAREJA && !t.suelo(m.get(x, y, z))) { if (!t.natural(m.get(x, y, z))) return null; y--; }
      if (y < y0 - 1 - EMPAREJA) return null;
      const abajo = m.get(x, y, z);
      for (let q = y + 1; q < y0; q++) { poner(x, q, z, q === y0 - 1 ? pasto : abajo); tierra++; }
      if (abajo !== pasto && y === y0 - 1) poner(x, y, z, pasto);
    } else if (cambios.has(m.indice(x, bajo, z)) && t.suelo(m.get(x, bajo, z)) && t.suelo(m.get(x, bajo - 1, z))) poner(x, bajo - 1, z, pasto);
  }
  // Un árbol de al lado que perdería buena parte de la copa se saca entero.
  const miradas = new Set<number>(), hojas = [...cambios.values()].filter(([x, y, z, n]) => !n && t.hoja(m.get(x, y, z)));
  for (const [hx, hy, hz] of hojas) for (const [x, y, z] of t.alrededor(hx, hy, hz, t.tronco)) {
    const i = m.indice(x, y, z);
    if (miradas.has(i) || t.tronco(m.get(x, y + 1, z))) continue;
    miradas.add(i);
    const suyas = t.alrededor(x, y, z, t.hoja), a = t.arbol([x, y, z]);
    if (arboles.has(a) || suyas.filter((q) => cambios.has(m.indice(...q))).length <= suyas.length * PIERDE) continue;
    if (a.intocable) return null;
    arboles.add(a);
  }
  for (const a of arboles) for (const [x, y, z] of a.troncos) {
    const i = m.indice(x, y, z);
    if (cambios.has(i)) continue;
    // Donde se hundía en el piso queda piso, y no un pozo.
    const hundido = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([b, c]) => t.suelo(m.get(x + b!, y, z + c!)) || t.tronco(m.get(x + b!, y, z + c!))).length >= 3 && y < Math.max(y0, nace[1]) && m.solido(x, y - 1, z);
    poner(x, y, z, hundido ? pasto : 0);
  }
  return { cambios, arboles, tierra };
}

/** Prueba con los cambios puestos y deja todo como estaba. */
function probando<T>(m: Mundo, cambios: Iterable<readonly [number, number, number, number]>, hacer: () => T): T {
  const antes = [...cambios].map(([x, y, z, n]) => { const v = m.get(x, y, z); m.poner(x, y, z, n); return [x, y, z, v] as const; });
  try { return hacer(); } finally { for (const [x, y, z, v] of antes) m.poner(x, y, z, v); }
}

/** Si desde los ojos se ve cada cosa: el agujero, la mano, la aguja, Miga y las puntadas, sin bloques en el medio ni ramas que asomen. */
function seVe(t: Terreno, s: Sitio, nace: Readonly<Vec3>): boolean {
  const { m } = t, y0 = s.sitio[1], ojo: Vec3 = [nace[0], nace[1] + 1.6, nace[2]], pie = dondeAguja(m, s), en = (f: number, l: number, h: number): Vec3 => { const [x, z] = desde(s, f, l); return [x, y0 + h, z]; };
  const puntas: Vec3[] = [
    ...[0.3, 0.9, 1.5, 1.9].map((h): Vec3 => [pie[0], y0 + h, pie[2]]), ...[-1.8, -0.9, 0, 0.9, 1.8].flatMap((l) => [0.6, 1.4, 2.3].map((h) => en(0.1, l, h))),
    ...[0.3, 1, 1.6].flatMap((l) => [1.5, 2.3].map((h) => en(1, l, h))), en(0.35, -1.55, 1.2), en(1.9, -2, 0.4), ...puntos(m, s).map(([x, y, z]): Vec3 => [x, y + 0.15, z]),
  ];
  return puntas.every((q) => {
    const n = Math.ceil(Math.hypot(q[0] - ojo[0], q[1] - ojo[1], q[2] - ojo[2]) / 0.1);
    for (let i = 1; i <= n; i++) {
      const [x, y, z] = ojo.map((o, k) => o + ((q[k]! - o) * i) / n) as Vec3, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
      if (m.solido(X, Y, Z)) return false;
      for (const [a, b, c] of CRUZ) if (t.hoja(m.get(Math.floor(x + a), Math.floor(y + b), Math.floor(z + c)))) return false;
    }
    return true;
  });
}
const CRUZ: readonly Vec3[] = [[0.6, 0, 0], [-0.6, 0, 0], [0, 0.6, 0], [0, -0.6, 0], [0, 0, 0.6], [0, 0, -0.6]];

/**
 * Dónde se abre el agujero, y el claro que hace falta: a unos pasos de donde se aparece, lo que menos cambie el lugar.
 * Con los cambios puestos, la mano, la aguja, Miga y las puntadas se ven desde el principio, todo se pisa y Tila llega.
 * Si donde se aparece no hay forma, prueba apareciendo un poco más allá. Null sólo si no hay ningún lugar: entonces la partida empieza sin la escena.
 */
export function buscarClaro(m: Mundo, nace: Readonly<Vec3>, tila: Readonly<Vec3>): Claro | null {
  const sale = celdaDe(m, [...nace]), t = new Terreno(m);
  if (!sale) return null;
  const aca = desdeAca(t, nace, tila, false) ?? desdeAca(t, nace, tila, true);
  if (aca) return aca;
  const otros: Vec3[] = [];
  for (const [x, y, z] of alcanzar(m, sale, LUGARES).lugares) {
    if (otros.length >= OTROS) break;
    const p: Vec3 = [x + 0.5, y, z + 0.5];
    if ([nace, ...otros].every((o) => Math.hypot(o[0] - p[0], o[2] - p[2]) >= APARTE) && m.cima(x, z) + 1 === y && despejado(m, m.registro, x, z)) otros.push(p);
  }
  for (const manso of [false, true]) for (const p of otros) { const c = desdeAca(t, p, tila, manso); if (c) return c; }
  return null;
}

function desdeAca(t: Terreno, nace: Readonly<Vec3>, tila: Readonly<Vec3>, manso: boolean): Claro | null {
  const { m } = t, sale = celdaDe(m, [...nace]), suya = celdaDe(m, [...tila]);
  if (!sale) return null;
  const van: { s: Sitio; nota: number; cambios: Map<number, [number, number, number, number]>; arboles: Set<Arbol> }[] = [];
  for (const sitio of alcanzar(m, sale, LUGARES).lugares) {
    const dx = nace[0] - sitio[0] - 0.5, dz = nace[2] - sitio[2] - 0.5, d = Math.hypot(dx, dz), baja = sale[1] - sitio[1];
    // Más arriba que los pies no se ve el piso.
    if (d < CERCA || d > LEJOS || baja < 0 || baja > 3 || Math.hypot(tila[0] - sitio[0] - 0.5, tila[2] - sitio[2] - 0.5) < 5) continue;
    const s: Sitio = { sitio, giro: Math.atan2(dx, dz) }, p = planear(t, s, nace, manso);
    if (p) van.push({ s, nota: Math.abs(d - IDEAL) + baja * 0.5 + p.tierra * 0.12 + p.arboles.size * 2.5, ...p });
  }
  van.sort((a, b) => a.nota - b.nota);
  for (const { s, cambios, arboles } of van.slice(0, 40)) {
    const l = [...cambios.values()], sirve = probando(m, l, () => {
      const p = puntos(m, s), suyo = dondeTila(m, s), en = suyo && celdaDe(m, suyo);
      if (p.length < PUNTADAS || p.some(([x, y, z]) => pisoDe(m, x, y, z) !== s.sitio[1]) || !en || !caminoA(m, sale, s.sitio, 4000) || (suya && !caminoA(m, suya, en, 6000)) || !seVe(t, s, nace)) return null;
      // Las copas que quedaron sin su tronco se van con él.
      const caen = new Map<number, Vec3>();
      for (const a of arboles) a.troncos.forEach((q, i) => { if (i % 3 === 0) for (const h of sinTronco(m, q, t.hoja, t.tronco)) caen.set(m.indice(...h), h); });
      return [...caen.values()];
    });
    if (!sirve) continue;
    for (const [x, y, z] of sirve) l.push([x, y, z, 0]);
    // Lo que colgaba de una hoja o crecía sobre lo que ya no está.
    const saco = new Set(l.filter((c) => !c[3]).map(([x, y, z]) => m.indice(x, y, z)));
    for (const [x, y, z, n] of [...l]) if (!n) for (const q of [y - 1, y + 1]) if (t.planta(m.get(x, q, z)) && !saco.has(m.indice(x, q, z))) l.push([x, q, z, 0]);
    return { ...s, nace: [...nace], cambios: l };
  }
  return null;
}
