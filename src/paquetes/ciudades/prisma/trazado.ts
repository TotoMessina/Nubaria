import { RUMBOS } from '../../../motor/formas';
import type { ContextoGeneracion, Vec3 } from '../../../motor/tipos';
import type { Poblado } from '../../vecindad/trazado';
import { PUERTA } from '../partes';
import { ABIERTO, asentar, LADOS, OCHO, type Asentada, type Sitio, type XZ } from '../asentar';
import { FONDO, Pincel } from '../pincel';
import type { Azar, Ciudad, Edificio } from '../tipos';
import * as B from './bloques';
import { ALREDEDOR, ANCHO, cupula, HONDO, SALAS } from './planos';

/** Medio lado del escalonado, cuánto se le recorta a las esquinas, a qué altura está la terraza y hasta dónde llega la plaza. */
const M = 10, CORTE = 17, TERRAZA = 5, PLAZA = 19;
const AGUA = 'liquidos:agua', TRONCO = 'base:tronco', HOJA = 'base:fronda', CUARZO = 'prisma:cristal', LUZ = 'prisma:nucleo';

/** ¿Es del escalonado? */
const cuerpo = (u: number, v: number): boolean => Math.abs(u) <= M && Math.abs(v) <= M && Math.abs(u) + Math.abs(v) <= CORTE;
const orilla = (u: number, v: number): boolean => OCHO.some(([a, b]) => !cuerpo(u + a, v + b));
/** Lo que tiene que entrar sí o sí: el escalonado, una vereda alrededor y la plaza del frente. */
const PLANTA: XZ[] = [];
for (let v = -PLAZA; v <= M + 1; v++) for (let u = -M - 1; u <= M + 1; u++) if (cuerpo(u, v) || OCHO.some(([a, b]) => cuerpo(u + a, v + b)) || (v < -M && Math.abs(u) <= 6)) PLANTA.push([u, v]);

/** Lo que se puede saltear si ahí hay algo de otros o se termina la isla: el borde de la vereda y de la plaza. */
const optativa = (u: number, v: number): boolean => !cuerpo(u, v) && (v < -M ? Math.abs(u) >= 5 || (v === -PLAZA && Math.abs(u) > 3) : v > M || (Math.abs(v) > 1 && Math.abs(Math.abs(v) - 5) > 1));
/** Dónde va cada cosa del acertijo: la lámpara, hacia dónde alumbra, y los espejos en el orden en que los toca la luz. */
const RAYO = { lampara: [-4, 3], sigue: [-3, 3], espejos: [[2, 3], [2, -3], [-3, -3], [-3, 1], [0, 1]], puerta: [0, -5] } as const;

const ESCALONADA: Asentada = {
  cultura: 'prisma', planta: PLANTA, cuerpo, optativa, frente: -15, alrededor: ALREDEDOR, casas: 1, sendero: B.BALDOSA, natural: [CUARZO, LUZ], cerrados: ['cartas'], levantar, adornar,
  suelo: (u, v) => (v >= -15 && v < -M && Math.abs(u) <= 4 ? null : (v < -M - 1 && (Math.abs(u) === 6 || v === -PLAZA)) || ((u + v) % 6 === 0 && v < -15) ? B.AZULEJO : B.BALDOSA),
};
/** Convierte un pueblo en la ciudad escalonada. Si no hay lugar devuelve null, y no cambió nada. */
export const fundar = (ctx: ContextoGeneracion, t: Poblado, azar: Azar, porque?: (motivo: string) => void): Ciudad | null => asentar(ctx, t, azar, ESCALONADA, porque);

function levantar({ p, o, num, azar, giro, base: [X, h, Z] }: Sitio): Edificio[] {
  /* El escalonado: un bloque macizo donde después se abren las salas. */
  for (let v = -M; v <= M; v++) for (let u = -M; u <= M; u++) {
    if (!cuerpo(u, v)) continue;
    const borde = orilla(u, v);
    for (let k = 0; k < TERRAZA; k++) p.poner(u, k, v, borde && k === 4 ? B.AZULEJO : B.PARED);
    p.poner(u, TERRAZA, v, borde ? B.PARED : B.BALDOSA);
    if (borde && !(v === -M && Math.abs(u) <= 3)) p.poner(u, TERRAZA + 1, v, (u + v + 40) % 4 ? B.PARED : B.AZULEJO);
  }
  /* La sala de los espejos, con un pasillo a cada costado y otro al fondo. */
  p.caja(-4, 4, 0, 0, -4, 4, B.BALDOSA); p.caja(-4, 4, 1, 4, -4, 4, '');
  for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (Math.abs(Math.hypot(u, v) - 3) < 0.45) p.poner(u, 0, v, B.AZULEJO);
  for (const s of [-1, 1]) {
    p.caja(Math.min(s * 5, s * M), Math.max(s * 5, s * M), 0, 0, -1, 1, B.BALDOSA); p.caja(Math.min(s * 5, s * M), Math.max(s * 5, s * M), 1, 3, -1, 1, '');
    for (const v of [-1, 1]) { p.poner(s * M, 3, v, B.AZULEJO); p.poner(s * 5, 3, v, B.AZULEJO); }
    p.poner(s * 7, 3, 0, B.FAROL);
    for (const v of [-4, 4]) p.poner(s * 4, 4, v, B.AZULEJO);
  }
  // Una guarda en las paredes, estandartes y dos faroles junto a la puerta de cristal.
  for (let i = -4; i <= 4; i++) for (const s of [-5, 5]) for (const [u, v] of [[i, s], [s, i]] as const) if (p.hay(u, 4, v) === num(B.PARED)) p.poner(u, 4, v, i % 2 ? B.AZULEJO : B.CUPULAS.oro);
  for (const [u, v] of [[-2, -4], [2, -4], [4, 3], [-4, -3], [4, -3], [-3, 4], [3, 4]] as const) p.poner(u, 2, v, B.ESTANDARTE);
  for (const u of [-1, 1]) p.poner(u, 4, -4, B.FAROL);
  const astros: XZ[] = [[-3, -1], [3, 1], [-1, 3], [1, -3], [3, -3], [-3, 3], [0, 0]];
  for (const [u, v] of astros) p.poner(u, 4, v, B.APAGADO);
  /* La sala del cálculo, al fondo. */
  p.caja(-3, 3, 0, 0, 6, 9, B.BALDOSA); p.caja(-3, 3, 1, 3, 6, 9, '');
  for (const v of [5, M]) { p.poner(0, 1, v, v === M ? PUERTA : ''); p.poner(0, 2, v, ''); }
  p.poner(2, 1, 8, B.PLANETARIO); p.marcar('calculo', 2, 1, 8); p.poner(-3, 1, 9, B.CARTA); p.poner(-3, 1, 7, 'muebles:estante'); p.poner(-3, 2, 7, 'muebles:estante'); p.poner(3, 1, 6, 'muebles:estante'); p.poner(-1, 1, 9, B.ARENA);
  for (const u of [-2, 2]) { p.poner(u, 3, 8, B.FAROL); p.poner(u, 2, M, 'muebles:ventana'); }
  /* Y atrás de la cascada, lo que está cerrado. */
  p.caja(-3, 3, 0, 0, -8, -6, B.BALDOSA); p.caja(-3, 3, 1, 3, -8, -6, '');
  for (const k of [1, 2]) p.poner(0, k, -5, B.CRISTAL);
  p.marcar('cristal', 0, 1, -5);
  p.poner(0, 1, -8, B.CARTAS); p.marcar('cartas', 0, 1, -8);
  for (const u of [-3, 3]) { p.poner(u, 1, -8, 'muebles:estante'); p.poner(u, 2, -8, 'muebles:estante'); p.poner(u, 1, -6, 'vecindad:barril'); }
  p.poner(-2, 3, -7, LUZ); p.poner(2, 3, -7, LUZ);
  /* El acertijo. */
  const { lampara, sigue, espejos, puerta } = RAYO, tramos = [lampara, ...espejos, puerta];
  p.poner(lampara[0], 1, lampara[1], B.LAMPARA); p.marcar('lampara', lampara[0], 1, lampara[1]); p.marcar('lampara', sigue[0], 1, sigue[1]);
  espejos.forEach(([u, v], i) => {
    const de = p.en(tramos[i]![0], 1, tramos[i]![1]), aca = p.en(u, 1, v), a = p.en(tramos[i + 2]![0], 1, tramos[i + 2]![1]), dx = Math.sign(aca[0] - de[0]), dz = Math.sign(aca[2] - de[2]), sx = Math.sign(a[0] - aca[0]), sz = Math.sign(a[2] - aca[2]);
    // Todos empiezan en la otra diagonal.
    p.poner(u, 1, v, sx === -dz && sz === -dx ? B.ESPEJO_B : B.ESPEJO); p.marcar('espejo', u, 1, v);
  });

  /* Las salas de las cuatro esquinas. */
  const salas = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv], i) => {
    const [x0, , z0] = p.en(su!, 0, 0), g = RUMBOS.findIndex(([a, b]) => a === x0 - X && b === z0 - Z), [x, , z] = p.en(su! * M, 0, sv! * 5), plano = SALAS[i]!;
    plano.hacer(new Pincel(o, x, h, z, g), azar);
    return { plano: plano.id, giro: g, pos: [x, h, z] as Vec3, ancho: ANCHO, fondo: HONDO };
  });

  /* La escalera del frente, con la cascada en el medio. */
  for (let k = 1; k <= TERRAZA; k++) for (const u of [-3, -2, 2, 3]) { p.caja(u, u, 0, k - 1, k - 16, k - 16, B.PARED); p.forma(u, k, k - 16, B.ESCALERA, FONDO); }
  for (const u of [-4, 4]) for (let v = -15; v <= -11; v++) { const k = Math.max(1, v + 16); p.caja(u, u, 0, k, v, v, B.PARED); }
  const moja = (u: number, k: number, v: number, id: string) => { const [x, y, z] = p.en(u, k, v); o.terreno(x, y, z, num(id)); };
  for (let v = -15; v <= -11; v++) for (let u = -1; u <= 1; u++) {
    p.poner(u, -2, v, B.AZULEJO);
    if (v === -15) { p.poner(u, -1, v, B.PARED); p.poner(u, 0, v, B.AZULEJO); continue; }
    p.poner(u, -1, v, AGUA);
    moja(u, 0, v, v === -11 ? `${AGUA}-cae` : `${AGUA}-${v + 18}`);
  }
  for (let v = -15; v <= -11; v++) for (const u of [-2, 2]) p.poner(u, -1, v, B.PARED);
  for (let u = -1; u <= 1; u++) {
    for (let k = 1; k < TERRAZA; k++) moja(u, k, -11, `${AGUA}-cae`);
    moja(u, TERRAZA, -11, `${AGUA}-6`);
    for (let v = -M; v <= -7; v++) p.poner(u, TERRAZA, v, AGUA);
  }
  for (const u of [-2, 2]) for (let v = -9; v <= -6; v++) p.poner(u, TERRAZA, v, B.AZULEJO);
  for (const u of [-1, 0, 1]) p.poner(u, TERRAZA, -6, B.AZULEJO);

  /* La terraza: un canal a cada lado, macetas y cuatro glorietas. */
  for (const u of [-7, 7]) for (let v = -4; v <= 4; v++) p.poner(u, TERRAZA, v, Math.abs(v) === 4 ? B.AZULEJO : AGUA);
  for (const u of [-8, 8]) for (const v of [-3, 3]) p.poner(u, TERRAZA + 1, v, 'muebles:maceta');
  for (const [i, [a, b]] of [[-1, -1], [1, 1], [1, -1], [-1, 1]].entries()) {
    const u = a! * 7, v = b! * 7;
    for (const s of [-1, 1]) for (const q of [-1, 1]) for (let k = 1; k <= 3; k++) p.poner(u + s, TERRAZA + k, v + q, k === 3 ? B.AZULEJO : B.PARED);
    for (let s = -1; s <= 1; s++) for (let q = -1; q <= 1; q++) { p.poner(u + s, TERRAZA + 4, v + q, s || q ? B.CUPULAS[i < 2 ? 'turquesa' : 'coral'] : B.PARED); if (!s || !q) p.poner(u + s, TERRAZA + 5, v + q, `${B.CUPULAS[i < 2 ? 'turquesa' : 'coral']}${s || q ? '-losa' : ''}`); }
    p.poner(u, TERRAZA + 6, v, `${B.CUPULAS.oro}-losa`); p.poner(u, TERRAZA + 3, v, B.FAROL);
    if (i < 2) { p.poner(u, TERRAZA + 1, v, B.MIRA); p.marcar('mira', u, TERRAZA + 1, v); } else { p.poner(u, TERRAZA + 1, v, 'vecindad:banco'); p.marcar('terraza', u, TERRAZA + 1, v); }
  }

  /* El observatorio. */
  const R = 4.6, base = TERRAZA + 5;
  for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) {
    const d = Math.hypot(u, v);
    if (d > R) continue;
    const pared = LADOS.some(([a, b]) => Math.hypot(u + a, v + b) > R);
    p.poner(u, TERRAZA, v, pared ? B.PARED : d < 2.3 ? B.AZULEJO : B.BALDOSA);
    for (let k = TERRAZA + 1; k < base; k++) p.poner(u, k, v, !pared ? '' : k === base - 1 && (u + v + 20) % 2 ? B.AZULEJO : B.PARED);
  }
  cupula(p, 0, base, 0, 4.7, 4.8, B.CUPULAS.turquesa, (a, b) => !a && b < 1);
  for (const u of [-1, 1]) for (let v = -5; v <= 1; v++) for (let k = base + 6; k >= base; k--) if (p.hay(u, k, v)) { p.poner(u, k, v, B.CUPULAS.oro); break; }
  for (const k of [1, 2]) p.poner(0, TERRAZA + k, -4, k === 1 ? PUERTA : '');
  for (const [u, v] of [[-4, 0], [4, 0], [0, 4]] as const) p.poner(u, TERRAZA + 2, v, B.CELOSIA);
  p.poner(0, TERRAZA + 1, 0, B.TELESCOPIO);
  for (const u of [-1, 1]) p.poner(u, TERRAZA + 3, -5, B.ESTANDARTE);
  p.poner(-2, TERRAZA + 1, 2, B.CARTA); p.poner(2, TERRAZA + 1, 2, 'muebles:estante');
  return [{ plano: 'observatorio', giro, pos: [X, h, Z], ancho: M * 2 + 1, fondo: M * 2 + 1 }, ...salas];
}

function adornar(s: Sitio): ReturnType<Asentada['adornar']> {
  const { p, o, num, azar, giro, region, libre, base: [X, , Z] } = s;
  /* La plaza. */
  p.poner(0, 1, -17, B.RELOJ); p.marcar('corazon', 0, 1, -17);
  p.poner(4, 1, -18, 'vecindad:puesto');
  p.poner(-4, 1, -17, B.MIRA); o.lugares.mira!.unshift(p.en(-4, 1, -17));
  const muelle = p.en(-2, 1, -PLAZA);
  o.poner(...muelle, num('vecindad:muelle'));
  for (const u of [-5, 5]) { const [x, , z] = p.en(u, 0, -13); if (s.uso(x - X, z - Z) === ABIERTO) p.poner(u, 1, -13, 'vecindad:banco'); }
  p.marcar('mira', 0, TERRAZA + 1, 0);

  /* Palmeras, cuarzos y faroles, donde haya lugar. */
  const suelto = region.filter((c) => !s.uso(...c) && !s.camino(...c)), altas: XZ[] = [];
  let cuarzos = 0;
  /** Para que ningún árbol tape la entrada. */
  const delante = (x: number, z: number): boolean => { const [fx, fz] = RUMBOS[giro]!; return x * fx + z * fz > M + 4 && Math.abs(x * fz - z * fx) < 10; };
  for (const [x, z] of suelto.map((c) => ({ c, n: azar() })).sort((a, b) => a.n - b.n).map(({ c }) => c)) {
    const y = s.altura(x, z), lejos = altas.every((q) => Math.hypot(q[0] - x, q[1] - z) >= 6), alto = 4 + Math.floor(azar() * 3);
    if (!libre(X + x, y + 1, Z + z)) continue;
    if (altas.length < 10 && lejos && !delante(x, z) && [-2, -1, 0, 1, 2].every((a) => [-2, -1, 0, 1, 2].every((b) => [3, 4, 5, 6, 7].every((k) => libre(X + x + a, y + k, Z + z + b))))) { altas.push([x, z]); palmera(X + x, y, Z + z, alto); }
    else if (cuarzos < 8 && lejos && OCHO.every(([a, b]) => Math.max(Math.abs(x + a), Math.abs(z + b)) <= 30 && !s.uso(x + a, z + b) && !s.camino(x + a, z + b))) { cuarzos++; altas.push([x, z]); for (let k = 1; k <= 2 + (cuarzos % 3); k++) o.poner(X + x, y + k, Z + z, num(k === 1 ? LUZ : CUARZO)); for (const [a, b] of LADOS) if (azar() < 0.5 && libre(X + x + a, s.altura(x + a, z + b) + 1, Z + z + b)) o.poner(X + x + a, s.altura(x + a, z + b) + 1, Z + z + b, num(CUARZO)); }
  }
  return { centro: p.en(0, 1, -18), puesto: p.en(4, 1, -18), muelle, puertas: [p.en(M + 1, 1, 0)] };

  function palmera(x: number, y: number, z: number, alto: number): void {
    const tronco = num(TRONCO), hoja = num(HOJA), si = (a: number, b: number, c: number) => { if (libre(a, b, c)) o.poner(a, b, c, hoja); };
    for (let k = 1; k <= alto; k++) o.poner(x, y + k, z, tronco);
    si(x, y + alto + 1, z);
    for (const [a, b] of LADOS) { si(x + a, y + alto + 1, z + b); si(x + a * 2, y + alto, z + b * 2); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) si(x + a, y + alto, z + b);
  }
}
