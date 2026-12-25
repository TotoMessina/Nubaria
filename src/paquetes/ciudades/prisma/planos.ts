import { CAMA, chimenea, PUERTA } from '../partes';
import type { Pincel } from '../pincel';
import type { Azar, Plano } from '../tipos';
import * as B from './bloques';

const HOGAR = 'muebles:hogar', MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', VENTANA = 'muebles:ventana', MACETA = 'muebles:maceta', ALFOMBRA = 'muebles:alfombra', BARRIL = 'vecindad:barril';

/** Una cúpula hueca, con su remate dorado. `u`, `h` y `v` son el medio de su base; por debajo de `h` no pone nada. */
export function cupula(p: Pincel, u: number, h: number, v: number, R: number, alto: number, color: string, tajo?: (a: number, b: number) => boolean): void {
  const L = Math.ceil(R), curva = (d: number, r: number, a: number) => (d >= r ? 0 : a * Math.sqrt(1 - (d / r) ** 2)), clave = (a: number, k: number, b: number) => `${a},${k},${b}`;
  const adentro = new Set<string>(), tapa = new Set<string>();
  for (let b = -L; b <= L; b++) for (let a = -L; a <= L; a++) for (let k = 0, n = curva(Math.hypot(a, b), R - 0.75, alto - 0.75); k < n; k++) adentro.add(clave(a, k, b));
  // La cáscara es lo que rodea al hueco, más lo que redondea por afuera.
  for (let b = -L; b <= L; b++) for (let a = -L; a <= L; a++) {
    const y = curva(Math.hypot(a, b), R + 0.35, alto), lleno = Math.floor(y);
    for (let k = 0; k <= alto + 1; k++) {
      const hueco = adentro.has(clave(a, k, b)), toca = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]].some(([x, z, w]) => adentro.has(clave(a + x!, k + z!, b + w!)));
      if (!hueco && (toca || (Math.hypot(a, b) <= R && k < lleno))) tapa.add(clave(a, k, b));
    }
    if (y - lleno >= 0.5 && Math.hypot(a, b) <= R && !adentro.has(clave(a, lleno, b)) && !tapa.has(clave(a, lleno, b))) p.poner(u + a, h + lleno, v + b, `${color}-losa`);
  }
  for (const c of adentro) { const [a, k, b] = c.split(',').map(Number) as [number, number, number]; p.poner(u + a, h + k, v + b, ''); }
  for (const c of tapa) { const [a, k, b] = c.split(',').map(Number) as [number, number, number]; if (tajo?.(a, b)) p.poner(u + a, h + k, v + b, ''); else p.poner(u + a, h + k, v + b, color); }
  if (!tajo) { let k = Math.ceil(alto) + 1; while (k > 0 && !p.hay(u, h + k, v)) k--; p.poner(u, h + k, v, B.CUPULAS.oro); p.poner(u, h + k + 1, v, `${B.CUPULAS.oro}-losa`); }
}

const ESMALTES = [B.CUPULAS.turquesa, B.CUPULAS.coral, B.CUPULAS.noche], alguno = (azar: Azar) => ESMALTES[Math.floor(azar() * ESMALTES.length)]!;
/** Casa cuadrada y blanca, con techo plano, una guarda de azulejos y una cúpula en el medio. Mide `W * 2 + 1` de lado. */
function casona(p: Pincel, W: number, H: number, color: string, alto: number): void {
  for (let v = 0; v <= W * 2; v++) for (let u = -W; u <= W; u++) {
    const pared = Math.abs(u) === W || !v || v === W * 2, d = Math.hypot(u, v - W);
    p.poner(u, 0, v, pared ? B.PARED : B.BALDOSA);
    for (let h = 1; h <= H; h++) p.poner(u, h, v, !pared ? '' : h === 1 && W > 3 ? B.AZULEJO : B.PARED);
    p.poner(u, H + 1, v, pared ? B.AZULEJO : d < W - 0.9 ? '' : B.PARED);
  }
  // Las cuatro esquinas suben un poco, como almenas.
  for (const u of [-W, W]) for (const v of [0, W * 2]) p.poner(u, H + 2, v, `${B.CUPULAS.oro}-losa`);
  cupula(p, 0, H + 2, W, W - 0.1, alto, color);
  p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, ''); p.poner(0, 3, 0, B.AZULEJO);
  for (const u of [-1, 1]) p.poner(u, 3, 0, B.AZULEJO);
  for (const u of [-W, W]) { p.poner(u, 2, W, VENTANA); p.poner(u, 3, W, B.AZULEJO); }
}
const fuego = (p: Pincel, u: number, v: number, hasta: number) => { p.poner(u, 1, v, HOGAR); chimenea(p, u, v, hasta, 'base:ladrillo'); };

/* ---- Alrededor: siete por siete o nueve por nueve ---- */
const casa: Plano = {
  id: 'casa-cupula', nombre: 'Casa de cúpula', ancho: 7, fondo: 7, cuantos: 2, lejos: 0.5,
  hacer(p, azar) {
    const k = azar() < 0.5 ? 1 : -1;
    casona(p, 3, 3, alguno(azar), 2.4 + azar() * 0.6);
    for (const u of [-1, 1]) p.cama(u, 1, 5, CAMA);
    p.poner(0, 1, 5, ESTANTE); fuego(p, 2 * k, 4, 5);
    p.poner(-2 * k, 1, 3, MESA); p.poner(-2 * k, 1, 2, SILLA); p.poner(2 * k, 1, 1, MACETA); p.poner(0, 1, 3, ALFOMBRA);
    for (const u of [-2, 2]) p.poner(u, 3, 3, B.FAROL);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'La Media Luna', ancho: 7, fondo: 7, cuantos: 1, lejos: 0,
  hacer(p) {
    casona(p, 3, 3, B.CUPULAS.coral, 3);
    for (const u of [-1, 0]) p.poner(u, 1, 4, MESA);
    p.poner(-2, 1, 5, BARRIL); p.poner(-1, 1, 5, ESTANTE); p.marcar('barra', 0, 1, 4);
    p.cama(1, 1, 5, CAMA); fuego(p, 2, 4, 5);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); p.poner(u, 3, 3, B.FAROL); }
    p.poner(0, 1, 2, ALFOMBRA); p.marcar('taberna', 0, 1, 2);
    for (const u of [-2, 2]) p.poner(u, 2, -1, B.ESTANDARTE);
  },
};
const vidrieria: Plano = {
  id: 'vidrieria', nombre: 'La casa del vidrio', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.3,
  hacer(p) {
    casona(p, 3, 3, B.CUPULAS.oro, 2.8);
    p.poner(0, 1, 5, B.HORNO); p.marcar('horno', 0, 1, 5);
    p.poner(-1, 1, 5, 'prisma:arena'); p.poner(-2, 1, 3, MESA); p.poner(-2, 1, 4, B.ARENA); p.poner(2, 1, 2, ESTANTE); p.poner(1, 1, 5, BARRIL); p.cama(2, 1, 4, CAMA);
    for (const u of [-2, 2]) p.poner(u, 3, 3, B.FAROL);
    p.poner(2, 2, -1, B.ESTANDARTE);
  },
};
export const ALREDEDOR: readonly Plano[] = [taberna, { ...casa, cuantos: 1 }, vidrieria, { ...casa, cuantos: 4 }];

/* ---- Adentro del escalonado: salas de cinco por cuatro, con la puerta en la pared de afuera ---- */
export const ANCHO = 7, HONDO = 6;
function sala(p: Pincel): void {
  p.caja(-2, 2, 0, 0, 1, 4, B.BALDOSA);
  p.caja(-2, 2, 1, 3, 1, 4, '');
  p.poner(0, 1, 0, PUERTA); p.poner(0, 2, 0, '');
  for (const u of [-1, 0, 1]) p.poner(u, 3, 0, B.AZULEJO);
  for (const u of [-2, 2]) p.poner(u, 2, 0, VENTANA);
  p.poner(0, 3, 2, B.FAROL);
}
const lentes: Plano = {
  id: 'taller-lentes', nombre: 'El taller de lentes', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) { sala(p); p.poner(0, 1, 4, B.PULIDOR); p.marcar('pulido', 0, 1, 4); p.poner(-1, 1, 4, ESTANTE); p.poner(-2, 1, 4, BARRIL); p.cama(2, 1, 3, CAMA); p.cama(-2, 1, 2, CAMA); },
};
const escuela: Plano = {
  id: 'escuela', nombre: 'La escuela', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) { sala(p); p.poner(0, 1, 4, B.ARENA); p.marcar('escuela', 0, 1, 4); for (const u of [-1, 1]) p.poner(u, 1, 4, ESTANTE); p.poner(-2, 1, 2, SILLA); p.poner(-2, 1, 3, MESA); p.cama(2, 1, 2, CAMA); p.cama(2, 1, 4, CAMA); p.poner(0, 1, 2, ALFOMBRA); },
};
const mapas: Plano = {
  id: 'mapas', nombre: 'La sala de los mapas', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) { sala(p); p.poner(0, 1, 4, B.CARTA); p.marcar('mapas', 0, 1, 4); for (const h of [1, 2]) p.poner(-2, h, 4, ESTANTE); p.poner(1, 1, 4, MACETA); p.cama(2, 1, 2, CAMA); p.cama(-2, 1, 2, CAMA); },
};
const dormitorio: Plano = {
  id: 'dormitorio', nombre: 'El dormitorio', ancho: ANCHO, fondo: HONDO, cuantos: 1, lejos: 0,
  hacer(p) { sala(p); for (const [u, v] of [[-2, 1], [2, 1], [-2, 4], [2, 4]] as const) p.cama(u, 1, v, CAMA); p.poner(0, 1, 4, ESTANTE); p.poner(0, 1, 2, ALFOMBRA); },
};
export const SALAS: readonly Plano[] = [lentes, escuela, dormitorio, mapas];
