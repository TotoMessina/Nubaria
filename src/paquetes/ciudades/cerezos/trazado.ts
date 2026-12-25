import type { ContextoGeneracion } from '../../../motor/tipos';
import type { Poblado } from '../../vecindad/trazado';
import { asentar, LADOS, libres, OCHO, type Asentada, type Sitio, type XZ } from '../asentar';
import { CAMA } from '../partes';
import { DERECHA, FONDO, FRENTE } from '../pincel';
import type { Azar, Ciudad, Edificio } from '../tipos';
import { ABAJO, ARRIBA, CANAL, CHORROS, SALIDA, TIMONES } from './aguas';
import * as B from './bloques';
import { alero, ALREDEDOR, cerezo, FLORES, TABLA, TRONCO } from './planos';

/** La casa grande es cuadrada: su medio, y hasta dónde llega la galería. */
const MEDIO = 6, GALERIA = 7;
/** Hasta dónde llegan la plaza y el jardín. */
const PLAZA = -20, JARDIN = -12;
const AGUA = 'liquidos:agua', ESTANTE = 'muebles:estante', ALFOMBRA = 'muebles:alfombra';
const anillo = (u: number, v: number): number => Math.max(Math.abs(u), Math.abs(v - MEDIO));
const cuerpo = (u: number, v: number): boolean => anillo(u, v) <= GALERIA;
const PLANTA: XZ[] = [];
for (let v = PLAZA; v <= MEDIO + GALERIA + 1; v++) for (let u = -10; u <= 10; u++) if (anillo(u, v) <= GALERIA + 1 || (v < JARDIN ? Math.abs(u) <= 7 : v < -1)) PLANTA.push([u, v]);
/** Lo que se puede saltear: la vereda de los costados y del fondo, y los bordes de la plaza y del jardín. */
const optativa = (u: number, v: number): boolean => !cuerpo(u, v) && (v >= -1 || (v < JARDIN ? Math.abs(u) === 7 || (v === PLAZA && Math.abs(u) > 4) : Math.abs(u) === 10));
const moja = new Set(CANAL.map(String)), hayAgua = (u: number, v: number): boolean => moja.has(`${u},${v}`);

const JARDINES: Asentada = {
  cultura: 'cerezos', planta: PLANTA, cuerpo, optativa, frente: -16, alrededor: ALREDEDOR, casas: 1, sendero: B.PIEDRA, natural: [TRONCO, FLORES], cerrados: ['borrada', 'timon'], levantar, adornar,
  suelo: (u, v) => (hayAgua(u, v) ? null : v < JARDIN ? B.PIEDRA : v >= -3 ? B.PIEDRA : Math.abs(u) <= 1 ? B.PIEDRA : u > 4 && u < 8 && v > ARRIBA && v < ABAJO ? B.ARENA : null),
};
/** Funda la ciudad en la isla más cercana a `t`. Si no hay lugar devuelve null, y no cambió nada. */
export const fundar = (ctx: ContextoGeneracion, t: Poblado, azar: Azar, porque?: (motivo: string) => void): Ciudad | null => asentar(ctx, t, azar, JARDINES, porque);
export const sitios = (ctx: ContextoGeneracion): Poblado[] => libres(ctx, 'cerezos');

function levantar({ p, giro, base }: Sitio): Edificio[] {
  jardin();
  /* ---- La Casa de los Nombres ---- */
  p.caja(-GALERIA, GALERIA, 0, 0, -1, MEDIO + GALERIA, B.PIEDRA);
  for (let v = -1; v <= MEDIO + GALERIA; v++) for (let u = -GALERIA; u <= GALERIA; u++) { const r = anillo(u, v); p.poner(u, 1, v, r === GALERIA ? B.LACA : r < 5 ? B.ESTERA : TABLA); for (let h = 2; h <= 5; h++) p.poner(u, h, v, ''); }
  // El agua entra por abajo de la galería.
  p.poner(-4, 0, -1, ''); p.poner(-4, -1, -1, AGUA);
  for (const u of [-1, 0, 1]) p.forma(u, 1, -2, B.ESCALERA, FONDO);
  /* Tres pisos, cada uno más angosto, con su alero. */
  piso(5, 2, 5, [4]); p.caja(-5, 5, 6, 6, MEDIO - 5, MEDIO + 5, TABLA);
  alero(p, 7, 6, 5, MEDIO);
  for (let v = MEDIO - 5; v <= MEDIO + 5; v++) for (let u = -5; u <= 5; u++) if (anillo(u, v) > 3) p.poner(u, 7, v, `${B.TECHO}-losa`);
  piso(3, 7, 9, [8]); p.caja(-3, 3, 10, 10, MEDIO - 3, MEDIO + 3, TABLA);
  alero(p, 5, 3, 10, MEDIO);
  piso(2, 11, 13, [13]); p.caja(-2, 2, 14, 14, MEDIO - 2, MEDIO + 2, TABLA);
  alero(p, 4, 0, 14, MEDIO);
  p.poner(0, 18, MEDIO, B.TEJA); p.poner(0, 19, MEDIO, B.LACA); p.poner(0, 20, MEDIO, `${B.LACA}-losa`);
  for (const u of [-5, 5]) for (const v of [1, 11]) p.poner(u, 5, v, B.LACA);
  // La puerta, ancha y siempre abierta.
  p.caja(-1, 1, 2, 4, 1, 1, ''); p.caja(-2, 2, 5, 5, 1, 1, B.LACA);
  for (const u of [-2, 2]) p.poner(u, 4, 0, B.ESTANDARTE);
  for (const u of [-5, 0, 5]) p.poner(u, 4, 0, B.FAROL);
  for (const u of [-6, 6]) for (const v of [4, 8]) p.poner(u, 4, v, B.FAROL);
  // En las esquinas de los pisos de arriba, para que la casa se vea de noche desde las otras islas.
  for (const a of [-1, 1]) for (const b of [-1, 1]) { p.poner(a * 4, 9, MEDIO + b * 4, B.FAROL); p.poner(a * 3, 13, MEDIO + b * 3, B.FAROL); }

  /* La sala: el libro en el medio y los nombres contra las paredes. */
  p.poner(0, 2, 6, B.LIBRO); p.marcar('libro', 0, 2, 6);
  for (const u of [-4, 4]) for (const v of [2, 3, 4, 5, 6]) for (const h of [2, 3]) p.poner(u, h, v, B.NOMBRES);
  for (const u of [-2, 2]) { p.poner(u, 2, 5, ALFOMBRA); for (const v of [3, 6]) p.poner(u, 5, v, B.FAROL); }
  // La escalera del fondo, que sube al piso donde duermen quienes escriben.
  for (let i = 0; i < 5; i++) { const u = i - 2, h = i + 2; for (let k = 2; k < h; k++) p.poner(u, k, 8, TABLA); p.forma(u, h, 8, B.ESCALERA, DERECHA); if (i > 0 && i < 4) p.poner(u, 6, 8, ''); }
  for (const u of [-2, 2]) for (const v of [4, 5]) p.cama(u, 7, v, CAMA);
  p.poner(0, 7, 4, ESTANTE); p.poner(0, 9, 6, B.FAROL); p.marcar('mirador', 0, 7, 6);
  // Lo que está detrás del biombo.
  for (let u = -4; u <= 4; u++) for (let h = 2; h <= 5; h++) p.poner(u, h, 9, u % 2 === 0 && u > -4 ? B.LACA : B.PAPEL);
  for (const h of [2, 3]) p.poner(-4, h, 9, B.BIOMBO);
  p.marcar('biombo', -4, 2, 9);
  p.poner(2, 2, 10, B.BORRADA); p.marcar('borrada', 2, 2, 10);
  for (const h of [2, 3]) p.poner(4, h, 10, B.NOMBRES);
  p.poner(0, 5, 10, B.FAROL);
  return [{ plano: 'nombres', giro, pos: base, ancho: 15, fondo: 15 }];

  /** Las paredes de un piso: postes, papel y celosías. */
  function piso(r: number, de: number, a: number, luz: number[]): void {
    for (let h = de; h <= a; h++) for (let k = -r; k <= r; k++) for (const [u, v] of [[k, MEDIO - r], [k, MEDIO + r], [-r, MEDIO + k], [r, MEDIO + k]] as const) p.poner(u, h, v, Math.abs(k) === r || (r > 3 && Math.abs(k) === 2) ? B.LACA : h === a && r > 2 ? B.LACA : luz.includes(h) ? B.CELOSIA : B.PAPEL);
    p.caja(1 - r, r - 1, de, a, MEDIO + 1 - r, MEDIO + r - 1, '');
  }
  /** Los canales, los puentes y lo que crece entre ellos. */
  function jardin(): void {
    for (const [u, v] of CANAL) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { p.poner(u + a, -2, v + b, B.PIEDRA); if (!hayAgua(u + a, v + b)) p.poner(u + a, -1, v + b, B.PIEDRA); }
    for (const [u, v] of CANAL) { p.poner(u, -1, v, AGUA); p.poner(u, 0, v, ''); }
    for (const v of [ARRIBA, ABAJO]) {
      p.caja(-2, 2, 1, 1, v, v, B.LACA);
      for (const u of [-2, 2]) p.poner(u, 2, v, `${B.LACA}-losa`);
      for (const u of [-1, 0, 1]) { p.forma(u, 1, v - 1, B.ESCALERA, FONDO); p.forma(u, 1, v + 1, B.ESCALERA, FRENTE); }
    }
    for (const { en: [u, v] } of TIMONES) { p.poner(u, 0, v, B.TIMON); p.marcar('timon', u, 0, v); }
    for (const [u, v] of CHORROS) p.poner(u, 0, v, B.CAÑO);
    p.poner(SALIDA[0] + 1, 1, SALIDA[1], B.EMBARCADERO); p.marcar('embarcadero', SALIDA[0] + 1, 1, SALIDA[1]);
    cerezo(p, -6, -7, 5, 3.2);
    // Tres piedras en la arena, que nunca se ven todas juntas.
    for (const [u, v, alto] of [[5, -6, 1], [6, -7, 2], [7, -7, 1]] as const) for (let h = 1; h <= alto; h++) p.poner(u, h, v, 'base:pizarra');
  }
}

function adornar(s: Sitio): ReturnType<Asentada['adornar']> {
  const { p, o, num, azar, region, libre, base: [X, , Z] } = s, en = (u: number, v: number) => { const [x, , z] = p.en(u, 0, v); return s.uso(x - X, z - Z) === 1; };
  /* ---- La plaza ---- */
  p.poner(0, 1, -16, B.GRANDE); p.marcar('corazon', 0, 1, -16);
  p.poner(4, 1, -14, 'vecindad:puesto');
  const muelle = p.en(-4, 1, PLAZA);
  o.poner(...muelle, num('vecindad:muelle'));
  // El portal: dos postes, una viga con las puntas para arriba y cintas.
  for (const u of [-3, 3]) p.caja(u, u, 1, 5, -19, -19, B.LACA);
  p.caja(-4, 4, 6, 6, -19, -19, B.LACA); p.caja(-2, 2, 4, 4, -19, -19, B.LACA);
  for (let u = -5; u <= 5; u++) p.poner(u, Math.abs(u) === 5 ? 8 : 7, -19, `${B.TECHO}-losa`);
  for (const u of [-5, 5]) p.poner(u, 7, -19, B.TEJA);
  for (const u of [-2, -1, 1, 2]) p.poner(u, 3, -19, B.CINTAS);
  p.poner(0, 5, -19, B.FAROL);
  for (const [u, v] of [[-3, -8], [3, -8], [-6, -15], [6, -15]] as const) { p.poner(u, 1, v, B.LAPIDA); p.marcar('piedra', u, 1, v); }
  for (const [u, v] of [[-2, -13], [2, -13], [-6, -18], [6, -18], [-6, -3], [6, -3], [3, -3]] as const) if (en(u, v)) p.poner(u, 1, v, B.FRIO);
  for (const u of [-4, 6]) p.poner(u, 1, u < 0 ? -13 : -13, 'vecindad:banco');

  /* ---- Postes con farol y más cerezos ---- */
  const suelto = region.filter((c) => !s.uso(...c) && !s.camino(...c)), puestos: XZ[] = [];
  let postes = 0, arboles = 0;
  for (const [x, z] of suelto.map((c) => ({ c, n: azar() })).sort((a, b) => a.n - b.n).map(({ c }) => c)) {
    const y = s.altura(x, z), aire = (a: number, k: number, b: number) => libre(X + x + a, y + k, Z + z + b);
    if (!aire(0, 1, 0) || !puestos.every((q) => Math.hypot(q[0] - x, q[1] - z) >= 6)) continue;
    const lado = LADOS.find(([a, b]) => s.camino(x + a, z + b));
    if (lado && postes < 6 && [1, 2, 3, 4].every((k) => aire(0, k, 0) && aire(lado[0], k, lado[1]))) {
      postes++; puestos.push([x, z]);
      for (let k = 1; k <= 4; k++) o.poner(X + x, y + k, Z + z, num(B.LACA));
      o.poner(X + x + lado[0], y + 4, Z + z + lado[1], num(B.LACA)); o.poner(X + x + lado[0], y + 3, Z + z + lado[1], num(B.FAROL));
    } else if (arboles < 5 && !lado && OCHO.every(([a, b]) => Math.max(Math.abs(x + a), Math.abs(z + b)) <= 30 && !s.uso(x + a, z + b)) && [1, 2, 3, 4, 5, 6, 7].every((k) => OCHO.every(([a, b]) => aire(a, k, b)))) {
      arboles++; puestos.push([x, z]);
      const alto = 4 + Math.floor(azar() * 2), copa = 2.3 + azar() * 0.8;
      for (let k = 1; k <= alto; k++) o.poner(X + x, y + k, Z + z, num(TRONCO));
      for (let h = -1; h <= 2; h++) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, h * 1.7, b) <= copa && aire(a, alto + 1 + h, b)) o.poner(X + x + a, y + alto + 1 + h, Z + z + b, num(FLORES));
    }
  }
  return { centro: p.en(0, 1, -17), puesto: p.en(4, 1, -14), muelle, puertas: [p.en(0, 1, -12)] };
}
