import { hash2, ruido } from '../../../motor/azar';
import { RUMBOS } from '../../../motor/formas';
import type { ContextoGeneracion, Isla, Vec3 } from '../../../motor/tipos';
import { GENTES } from '../../vecindad/gentes';
import type { Poblado } from '../../vecindad/trazado';
import { asentar, LADOS, OCHO, type Asentada, type Sitio, type XZ } from '../asentar';
import { CAMA } from '../partes';
import type { Azar, Ciudad, Edificio } from '../tipos';
import * as B from './bloques';
import { ALREDEDOR, LUZ } from './planos';

/** El cono: qué radio tiene al pie, cuánto se angosta por metro, hasta dónde sube, y el radio del lago de lava. */
const PIE = 11.8, ANGOSTA = 0.38, ALTO = 12, LAGO = 4.2;
/** Hasta dónde llega la plaza. */
const PLAZA = 20;
const BASALTO = 'volcan:basalto', OBSIDIANA = 'volcan:obsidiana', LAVA = 'liquidos:lava', YUNQUE = 'ciudades:yunque', ESTANTE = 'muebles:estante', BARRIL = 'vecindad:barril';
const radio = (h: number): number => PIE - ANGOSTA * h;

const cuerpo = (u: number, v: number): boolean => Math.hypot(u, v) <= PIE;
const PLANTA: XZ[] = [];
for (let v = -PLAZA; v <= 13; v++) for (let u = -13; u <= 13; u++) if (cuerpo(u, v) || OCHO.some(([a, b]) => cuerpo(u + a, v + b)) || (v < -8 && Math.abs(u) <= 6)) PLANTA.push([u, v]);
/** Lo que se puede saltear: la vereda de los costados y del fondo, y el borde de la plaza. */
const optativa = (u: number, v: number): boolean => !cuerpo(u, v) && (v < -PIE ? Math.abs(u) >= 5 || (v === -PLAZA && Math.abs(u) > 3) : !(u > 0 && v < -4));

/** El tren de engranajes: dónde está cada eje en la pared del fondo. El primero lo mueve el volcán y el último abre la puerta; los del medio se cambian. */
export const TREN = [[-5, 3], [-2, 3], [1, 3], [3, 3], [4, 4], [4, 6]] as const;

const CONO: Asentada = {
  cultura: 'volcan', planta: PLANTA, cuerpo, optativa, frente: -16, alrededor: ALREDEDOR, casas: 1, sendero: B.LOSETA, natural: [BASALTO, OBSIDIANA, LUZ], roca: BASALTO, cerrados: ['molde', 'tren'], levantar, adornar,
  suelo: (u, v) => (v < -12 && Math.abs(u) === 6 ? B.LADRILLO : v < -12 && (v + 16) ** 2 + u * u < 6 ? B.LADRILLO : B.LOSETA),
};
/** Funda la ciudad en la isla más cercana a `t`. Si no hay lugar devuelve null, y no cambió nada. */
export const fundar = (ctx: ContextoGeneracion, t: Poblado, azar: Azar, porque?: (motivo: string) => void): Ciudad | null => asentar(ctx, t, azar, CONO, porque);

/** En estas islas no había pueblos: se ofrecen las que estén libres, primero las que tienen más tierra alrededor. */
export function sitios(ctx: ContextoGeneracion): Poblado[] {
  const hay = [...((ctx.previos.vecindad as Poblado[] | undefined) ?? []), ...((ctx.datos.vecindad as Poblado[] | undefined) ?? [])], nombre = GENTES.volcan!.nombres[hay.filter((t) => t.bioma === 'volcan').length];
  if (!nombre) return [];
  const libre = (I: Isla) => hay.every((t) => Math.hypot(t.centro[0] - I.x, t.centro[2] - I.z) > I.r + 14);
  return ctx.islas.filter((I) => (I.tipo === 'grande' || I.tipo === 'comarca') && I.bioma?.id === 'volcan' && libre(I)).sort((a, b) => Number(b.tipo === 'comarca') - Number(a.tipo === 'comarca') || b.r - a.r)
    .map((I) => { const centro: Vec3 = [Math.round(I.x), Math.round(I.y) + 1, Math.round(I.z)]; return { nombre, bioma: 'volcan', centro, camas: [], puesto: centro, muelle: centro, antes: [], obra: [] }; });
}

function levantar({ p, o, num, azar, giro, base: [X, h0, Z] }: Sitio): Edificio[] {
  const semilla = Math.floor(azar() * 1e6);
  /* ---- El volcán ---- */
  for (let h = 0; h <= ALTO; h++) for (let v = -12; v <= 12; v++) for (let u = -12; u <= 12; u++) {
    const d = Math.hypot(u, v), R = radio(h) + (h && h < ALTO ? (ruido(u * 0.35 + 9, v * 0.35 + h * 0.3, semilla) - 0.5) * 0.5 : 0);
    if (d > R) continue;
    // Grietas al rojo que bajan torcidas por la ladera.
    const grieta = d > R - 1.3 && h > 1 && h < 11 && Math.abs(Math.sin(Math.atan2(v, u) * 3.5 + ruido(h * 0.4, d, semilla + 3) * 2.2)) < 0.09;
    p.poner(u, h, v, grieta && hash2(u + h * 31, v, semilla) < 0.7 ? LUZ : hash2(u * 3 + h, v * 5 - h, semilla + 1) < 0.1 ? OBSIDIANA : BASALTO);
  }
  /* El lago de arriba, con un pretil y una corona de puntas. */
  const subida = escalera(), llega = subida.at(-1)!;
  for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) {
    const d = Math.hypot(u, v);
    if (d <= LAGO) { p.poner(u, ALTO - 2, v, BASALTO); p.poner(u, ALTO - 1, v, LAVA); p.poner(u, ALTO, v, ''); }
    else if (d <= LAGO + 1) { p.poner(u, ALTO - 1, v, BASALTO); p.poner(u, ALTO, v, B.VIGA); p.poner(u, ALTO + 1, v, B.VIGA); }
    else if (d <= radio(ALTO)) {
      p.poner(u, ALTO, v, B.LOSETA);
      if (d > radio(ALTO) - 0.95 && Math.hypot(u - llega[0], v - llega[2]) > 2.3) { const alto = 1 + Math.floor(hash2(u, v, semilla + 5) * 3.6); for (let k = 1; k <= alto; k++) p.poner(u, ALTO + k, v, OBSIDIANA); }
    }
  }
  p.marcar('mirador', 0, ALTO + 1, -6);

  /* ---- La Gran Fragua, adentro ---- */
  p.caja(-7, 7, 0, 7, -5, 6, B.LADRILLO); p.caja(-6, 6, 0, 0, -4, 5, B.LOSETA); p.caja(-6, 6, 1, 7, -4, 5, '');
  for (const u of [-4, 0, 4]) p.caja(u, u, 8, 8, -4, 5, B.VIGA);
  for (const v of [-5, 6]) for (const u of [-6, 6]) p.caja(u, u, 1, 7, v, v, B.VIGA);
  // La lava corre por abajo del piso, a los dos costados.
  const canal = (u: number, v0: number, v1: number) => { p.caja(u - 1, u + 1, -2, -1, v0 - 1, v1 + 1, B.LADRILLO); for (let v = v0; v <= v1; v++) { p.poner(u, -1, v, LAVA); p.poner(u, 0, v, B.REJILLA); } };
  for (const u of [-5, 5]) canal(u, -3, 3);
  /* El martillo, entre dos columnas. */
  for (const u of [-1, 1]) p.caja(u, u, 1, 4, 0, 0, B.VIGA);
  p.caja(-1, 1, 5, 5, 0, 0, B.VIGA);
  p.caja(-2, 2, 0, 0, -1, 1, B.LADRILLO);
  const pone = (u: number, v: number, id: string, ...marcas: string[]) => { p.poner(u, 1, v, id); for (const k of marcas) p.marcar(k, u, 1, v); };
  pone(0, 0, B.MARTILLO, 'maquina', 'martillo'); pone(-6, -3, B.FUELLE, 'maquina', 'fuelle'); pone(6, 3, B.TORNO, 'maquina', 'torno'); pone(-6, 3, B.PRENSA, 'maquina');
  pone(6, -3, B.CRISOL, 'crisol'); pone(-6, -2, 'muebles:hogar'); pone(-3, -3, YUNQUE); pone(3, -3, BARRIL); pone(6, -4, BARRIL);
  for (const u of [-3, 3]) for (const v of [-3, 3]) p.poner(u, 7, v, B.FAROL);
  for (const u of [-3, 3]) p.poner(u, 4, -4, B.ESTANDARTE);
  for (const [u, h] of TREN) { p.poner(u, h, 5, B.EJE); p.marcar('tren', u, h, 5); }

  /* La entrada: un túnel, dos pilares y la rueda grande. */
  p.caja(-1, 1, 0, 0, -12, -5, B.LOSETA); p.caja(-1, 1, 1, 3, -12, -5, ''); p.caja(0, 0, 4, 4, -12, -5, '');
  for (const u of [-1, 1]) p.caja(u, u, 4, 4, -12, -5, B.VIGA);
  for (const s of [-1, 1]) for (const u of [2, 3]) p.caja(s * u, s * u, 0, u === 2 ? 8 : 6, -12, -10, B.LADRILLO);
  p.caja(-2, 2, 5, 8, -11, -9, B.LADRILLO); p.caja(-2, 2, 9, 9, -12, -9, B.VIGA);
  p.poner(0, 7, -12, B.MAYOR);
  for (const u of [-2, 2]) p.poner(u, 4, -13, B.ESTANDARTE);
  p.poner(0, 4, -9, B.FAROL); p.poner(0, 4, -6, B.FAROL);
  /* Dos coladas que caen adentro de una ranura, una a cada lado. */
  for (const u of [-4, 4]) {
    p.caja(u - 1, u + 1, -1, 9, -8, -6, BASALTO);
    for (let v = -12; v <= -8; v++) for (let h = 3; h <= 7; h++) p.poner(u, h, v, '');
    for (let h = 1; h <= 2; h++) for (let v = -11; v <= -8; v++) p.poner(u, h, v, h === 2 && v < -9 ? '' : BASALTO);
    p.poner(u, 8, -7, LAVA);
    for (let h = 0; h <= 7; h++) { const [x, y, z] = p.en(u, h, -7); o.terreno(x, y, z, num(`${LAVA}-cae`)); }
  }

  /* Los cuartos de los costados: el archivo y donde duermen los del turno. */
  for (const s of [-1, 1]) {
    const lado = (a: number, b: number) => [Math.min(s * a, s * b), Math.max(s * a, s * b)] as const;
    p.caja(...lado(7, 10), 0, 4, -3, 3, B.LADRILLO); p.caja(...lado(8, 9), 0, 0, -2, 2, B.LOSETA); p.caja(...lado(8, 9), 1, 3, -2, 2, '');
    p.caja(s * 7, s * 7, 1, 2, 0, 0, ''); p.poner(s * 7, 3, 0, B.VIGA); p.poner(s * 8, 3, 0, B.FAROL);
  }
  for (const v of [-2, -1, 1, 2]) p.cama(9, 1, v, CAMA);
  for (const v of [-2, 2]) p.cama(-9, 1, v, CAMA);
  p.poner(-9, 1, 0, B.LIBRO); p.marcar('libro', -9, 1, 0);
  for (const v of [-1, 1]) for (const h of [1, 2]) p.poner(-9, h, v, ESTANTE);

  /* Lo que está cerrado, atrás de los engranajes. */
  p.caja(-1, 6, 0, 4, 7, 9, B.LADRILLO); p.caja(0, 5, 0, 0, 7, 8, B.LOSETA); p.caja(0, 5, 1, 3, 7, 8, '');
  for (const h of [1, 2]) p.poner(5, h, 6, B.PUERTA);
  p.marcar('puerta-moldes', 5, 1, 6);
  p.poner(0, 1, 8, B.MOLDE); p.marcar('molde', 0, 1, 8);
  for (const u of [2, 3, 4]) for (const h of [1, 2]) p.poner(u, h, 8, ESTANTE);
  p.poner(2, 3, 7, B.FAROL);

  /* La escalera que sube por la ladera hasta el cráter. */
  subida.forEach(([u, h, v], i) => {
    for (let k = 1; k <= 3; k++) p.poner(u, h + k, v, '');
    for (let k = h - 1; k >= Math.max(0, h - 4); k--) if (!p.hay(u, k, v)) p.poner(u, k, v, BASALTO);
    const de = subida[i - 1], sube = !de || de[1] < h, [ax, , az] = p.en(...(de ?? [u - 1, h, v] as Vec3)), [bx, , bz] = p.en(u, h, v), k = RUMBOS.findIndex(([a, b]) => a === bx - ax && b === bz - az);
    p.poner(u, h, v, !sube || k < 0 ? B.LOSETA : k ? `${B.ESCALERA}-${k}` : B.ESCALERA);
  });

  /* Tres chimeneas, del lado que queda libre. */
  for (const [u, v, alto] of [[-10, 2, 13], [-8, 6, 17], [-4, 9, 15]] as const) {
    for (let k = 0; k <= alto; k++) for (const a of [0, 1]) for (const b of [0, 1]) if (k > 4 || !p.hay(u + a, k, v + b) || Math.hypot(u + a, v + b) > radio(k) - 1) p.poner(u + a, k, v + b, k === alto ? LUZ : k === alto - 1 || k % 5 === 0 ? B.VIGA : B.LADRILLO);
  }
  return [{ plano: 'fragua', giro, pos: [X, h0, Z], ancho: 23, fondo: 23 }];

  /** Rodea el cono desde el frente, un metro más alto cada dos pasos. */
  function escalera(): Vec3[] {
    const l: Vec3[] = [];
    let h = 1, pasos = 0;
    const suma = (u: number, v: number) => { if (pasos && pasos % 2 === 0 && h < ALTO) h++; pasos++; l.push([u, h, v]); };
    for (let a = 0.86; a < 3.6; a += 0.01) {
      const r = radio(h) + (h < ALTO ? 0.15 : -0.5), u = Math.round(Math.sin(a) * r), v = Math.round(-Math.cos(a) * r), ult = l.at(-1);
      if (ult && ult[0] === u && ult[2] === v) continue;
      // En diagonal se pasa por la celda de afuera.
      if (ult && u !== ult[0] && v !== ult[2]) { const [q, w] = Math.hypot(u, ult[2]) > Math.hypot(ult[0], v) ? [u, ult[2]] : [ult[0], v]; suma(q, w); }
      suma(u, v);
      if (h === ALTO && l.filter((q) => q[1] === ALTO).length > 2) break;
    }
    return l;
  }
}

function adornar(s: Sitio): ReturnType<Asentada['adornar']> {
  const { p, o, num, azar, region, libre, base: [X, , Z] } = s, en = (u: number, v: number) => { const [x, , z] = p.en(u, 0, v); return s.uso(x - X, z - Z) === 1; };
  // Si se cavó en una ladera pueden quedar piedras colgadas arriba de la plaza.
  const piedra = new Set([BASALTO, OBSIDIANA, LUZ].map(num));
  for (const [u, v] of PLANTA) if (v <= -13 && en(u, v)) for (let h = 2; h <= 18; h++) if (piedra.has(p.hay(u, h, v)) && !p.hay(u, h - 1, v)) p.poner(u, h, v, '');
  /* ---- La plaza ---- */
  for (const u of [-3, 3]) { p.caja(u - 1, u + 1, -2, -1, -20, -14, B.LADRILLO); for (let v = -19; v <= -15; v++) { p.poner(u, -1, v, LAVA); p.poner(u, 0, v, B.REJILLA); } }
  p.poner(0, 1, -16, YUNQUE); p.marcar('corazon', 0, 1, -16);
  p.poner(4, 1, -13, 'vecindad:puesto');
  const muelle = p.en(-1, 1, -PLAZA);
  o.poner(...muelle, num('vecindad:muelle'));
  for (const [u, v] of [[-3, -13], [-5, -19], [5, -19], [-5, -16], [5, -16]] as const) if (en(u, v)) p.poner(u, 1, v, B.FRIO);
  for (const u of [-6, 6]) if (en(u, -14)) p.poner(u, 1, -14, 'vecindad:banco');

  /* ---- Postes de luz, agujas y fumarolas ---- */
  const suelto = region.filter((c) => !s.uso(...c) && !s.camino(...c)), puestos: XZ[] = [];
  let postes = 0, agujas = 0, bocas = 0;
  for (const [x, z] of suelto.map((c) => ({ c, n: azar() })).sort((a, b) => a.n - b.n).map(({ c }) => c)) {
    const y = s.altura(x, z), aire = (a: number, k: number, b: number) => libre(X + x + a, y + k, Z + z + b), solo = OCHO.every(([a, b]) => Math.max(Math.abs(x + a), Math.abs(z + b)) <= 30 && !s.uso(x + a, z + b) && !s.camino(x + a, z + b));
    if (!aire(0, 1, 0) || !puestos.every((q) => Math.hypot(q[0] - x, q[1] - z) >= 5)) continue;
    const lado = LADOS.find(([a, b]) => s.camino(x + a, z + b));
    if (lado && postes < 6 && [1, 2, 3, 4].every((k) => aire(0, k, 0) && aire(lado[0], k, lado[1]))) {
      postes++; puestos.push([x, z]);
      for (let k = 1; k <= 4; k++) o.poner(X + x, y + k, Z + z, num(B.VIGA));
      o.poner(X + x + lado[0], y + 4, Z + z + lado[1], num(B.VIGA)); o.poner(X + x + lado[0], y + 3, Z + z + lado[1], num(B.FAROL));
    } else if (solo && agujas < 7) {
      agujas++; puestos.push([x, z]);
      const alto = 2 + Math.floor(azar() * 4);
      for (let k = 1; k <= alto; k++) o.poner(X + x, y + k, Z + z, num(OBSIDIANA));
      for (const [a, b] of LADOS) { const w = s.altura(x + a, z + b); if (azar() < 0.55 && libre(X + x + a, w + 1, Z + z + b)) o.poner(X + x + a, w + 1, Z + z + b, num(OBSIDIANA)); }
    } else if (solo && bocas < 4) { bocas++; puestos.push([x, z]); o.poner(X + x, y, Z + z, num(LUZ)); for (const [a, b] of LADOS) if (azar() < 0.6) o.poner(X + x + a, s.altura(x + a, z + b), Z + z + b, num(BASALTO)); }
  }
  return { centro: p.en(0, 1, -17), puesto: p.en(4, 1, -13), muelle, puertas: [p.en(0, 1, -11)] };
}
