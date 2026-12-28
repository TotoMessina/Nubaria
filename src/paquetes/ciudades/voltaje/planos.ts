import { CAMA, tramo } from '../partes';
import type { Pincel } from '../pincel';
import type { Azar, Paleta, Plano } from '../tipos';
import { CARTEL, CHAPA, CRISTAL, NEON, NUCLEO, PLACA, ROSA } from './bloques';

const MESA = 'muebles:mesa', SILLA = 'muebles:silla', ESTANTE = 'muebles:estante', MACETA = 'muebles:maceta', BARRIL = 'vecindad:barril', ESCALON = 'formas:escalera-piedra', VIGA = 'ciudades:viga-hierro', REJILLA = 'ciudades:rejilla';
export const PALETA: Paleta = { calle: [CHAPA, PLACA], muralla: CHAPA, almena: NEON, poste: VIGA, techo: '', teja: CHAPA, farol: NEON, escalera: ESCALON, estandarte: CARTEL };

/** Un prisma hueco de chapa con ventanales, una franja de luz por piso y la planta baja abierta. Devuelve la altura de la terraza. */
function torre(p: Pincel, W: number, D: number, pisos: number, luz: string, cada = 4): number {
  const alto = pisos * cada;
  for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) {
    const lado = Math.abs(u) === W, punta = v === 0 || v === D, esquina = lado && punta;
    for (let h = 0; h <= alto; h++) {
      const losa = h % cada === 0;
      if (lado || punta) p.poner(u, h, v, esquina ? CHAPA : losa && h ? luz : h === 0 ? CHAPA : (lado ? v : u + W) % 2 ? CRISTAL : CHAPA); else p.poner(u, h, v, losa ? (h ? CHAPA : PLACA) : '');
    }
  }
  for (const h of [1, 2]) p.poner(0, h, 0, '');
  return alto;
}
/** Antena con una luz en la punta. */
const antena = (p: Pincel, u: number, h: number, v: number, alto: number, luz: string) => { for (let k = 1; k <= alto; k++) p.poner(u, h + k, v, VIGA); p.poner(u, h + alto + 1, v, luz); };

const capsula: Plano = {
  id: 'capsula', nombre: 'Torre de cápsulas', ancho: 5, fondo: 5, cuantos: 9, lejos: 0.7, alto: 18,
  hacer(p, azar) {
    const luz = azar() < 0.5 ? NEON : ROSA, k = azar() < 0.5 ? 1 : -1, h = torre(p, 2, 4, 2 + Math.floor(azar() * 3), luz);
    p.cama(k, 1, 3, CAMA); p.poner(-k, 1, 3, ESTANTE); p.poner(-k, 1, 1, MACETA); p.poner(0, 3, 3, luz);
    antena(p, k, h, 3, 2, luz);
  },
};
const bloque: Plano = {
  id: 'bloque', nombre: 'Bloque de vivienda', ancho: 7, fondo: 5, cuantos: 4, lejos: 0.55, alto: 14,
  hacer(p, azar) {
    const luz = azar() < 0.5 ? NEON : ROSA, h = torre(p, 3, 4, 2 + Math.floor(azar() * 2), luz);
    for (const u of [-2, 2]) p.cama(u, 1, 3, CAMA);
    p.poner(0, 1, 3, ESTANTE); p.poner(-2, 1, 1, MESA); p.poner(-1, 1, 1, SILLA); p.poner(2, 1, 1, MACETA); p.poner(0, 3, 2, luz);
    for (let u = -3; u <= 3; u++) for (const v of [0, 4]) p.poner(u, h + 1, v, Math.abs(u) === 3 ? luz : VIGA);
  },
};
const taberna: Plano = {
  id: 'taberna', nombre: 'El Cortocircuito', ancho: 7, fondo: 7, cuantos: 1, lejos: 0.05, alto: 9,
  hacer(p) {
    torre(p, 3, 6, 1, ROSA, 5);
    for (const u of [-2, -1, 0, 1]) p.poner(u, 1, 4, u === -2 ? CHAPA : MESA);
    p.marcar('barra', 0, 1, 4);
    // Botellas a contraluz.
    for (const u of [-2, 0, 2]) p.poner(u, 3, 5, u ? NEON : ROSA);
    for (const u of [-2, -1, 1]) p.poner(u, 1, 5, BARRIL);
    for (const u of [-2, 2]) { p.poner(u, 1, 1, MESA); p.poner(u, 1, 2, SILLA); }
    p.poner(0, 4, 2, ROSA); p.marcar('taberna', 0, 1, 2);
    for (const u of [-2, 2]) p.poner(u, 3, -1, CARTEL);
  },
};
const taller: Plano = {
  id: 'taller', nombre: 'El taller de repuestos', ancho: 7, fondo: 5, cuantos: 1, lejos: 0.3, alto: 9,
  hacer(p) {
    torre(p, 3, 4, 1, NEON, 5);
    p.poner(-1, 1, 3, 'ciudades:pulidor'); p.marcar('repuestos', -1, 1, 3); p.poner(-2, 1, 1, BARRIL); p.poner(1, 1, 3, ESTANTE); p.cama(2, 1, 3, CAMA); p.poner(2, 1, 1, MESA);
    p.poner(0, 4, 2, NEON); p.poner(2, 3, -1, CARTEL);
  },
};
const invernadero: Plano = {
  id: 'invernadero', nombre: 'El último jardín', ancho: 7, fondo: 5, cuantos: 1, lejos: 0.4, alto: 8,
  hacer(p) {
    torre(p, 3, 4, 1, NEON, 5);
    for (const u of [-2, 2]) for (const v of [1, 3]) { p.poner(u, 0, v, 'base:musgo'); p.poner(u, 1, v, v === 1 ? 'base:fronda' : 'base:tronco'); if (v === 3) { p.poner(u, 2, v, 'base:tronco'); p.poner(u, 3, v, 'base:fronda'); } }
    p.poner(0, 0, 3, 'base:musgo'); p.poner(0, 1, 3, MACETA); p.marcar('jardin', 0, 1, 3); p.poner(0, 4, 2, ROSA);
  },
};
/** Una antena enrejada: se trabaja al pie. */
const emisora: Plano = {
  id: 'emisora', nombre: 'La emisora', ancho: 5, fondo: 5, cuantos: 1, lejos: 0.75, alto: 20,
  hacer(p) {
    torre(p, 2, 4, 1, ROSA);
    p.poner(1, 1, 3, 'muebles:tocadiscos'); p.marcar('emisora', 1, 1, 3); p.poner(-1, 1, 3, ESTANTE); p.poner(0, 3, 2, NEON);
    for (let h = 5; h <= 15; h++) { const r = h < 9 ? 1 : 0; for (const [a, b] of r ? ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) : ([[0, 0]] as const)) p.poner(a, h, 2 + b, VIGA); if (h === 8 || h === 12) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) p.poner(a, h, 2 + b, (a + b) % 2 ? NEON : VIGA); }
    p.poner(0, 8, 2, VIGA); p.poner(0, 16, 2, ROSA);
  },
};

/** La torre central: tres pisos que se suben por adentro y una terraza desde donde se ve toda la ciudad. */
const central = (ancho: number): Plano => ({
  id: 'central', nombre: 'Torre Central', ancho, fondo: 9, cuantos: 1, lejos: 0, alto: 23,
  hacer(p) {
    const W = (ancho - 1) / 2, D = 8, PISO = 6, alto = torre(p, W, D, 3, NEON, PISO);
    // Las esquinas suben en dos colores.
    for (const s of [-1, 1]) for (const v of [0, D]) for (let h = 1; h < alto; h++) if (h % PISO) p.poner(s * W, h, v, s > 0 ? ROSA : NEON);
    p.caja(-1, 1, 1, 3, 0, 0, ''); for (const u of [-3, 3]) p.poner(u, 4, -1, CARTEL);
    for (let k = 0; k < 3; k++) { tramo(p, -3, k * PISO, D - 1, PISO, ESCALON, CHAPA); for (const u of [-2, 2]) p.poner(u, (k + 1) * PISO - 1, 3, k % 2 ? ROSA : NEON); }
    // Abajo, la consola; arriba, donde descansan; y el tercero, para mirar.
    p.poner(0, 1, 5, 'muebles:globo'); p.marcar('consola', 0, 1, 5); p.marcar('sala', 0, 1, 2); for (const u of [-1, 1]) p.poner(u, 1, 5, CHAPA);
    for (const u of [-(W - 1), W - 1]) { p.poner(u, 1, 2, MACETA); for (const v of [2, 4]) p.cama(u, PISO + 1, v, CAMA); }
    p.poner(0, PISO + 1, 3, MESA); p.poner(0, PISO + 1, 2, SILLA);
    for (const u of [-2, 0, 2]) p.poner(u, PISO * 2 + 1, 2, SILLA); p.poner(0, PISO * 2 + 1, 4, 'muebles:piano');
    for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) if (Math.abs(u) === W || v === 0 || v === D) p.poner(u, alto + 1, v, (u + v) & 1 ? CHAPA : CRISTAL);
    antena(p, 0, alto, 3, 4, ROSA); p.marcar('mirador', 2, alto + 1, 3);
  },
});
export const SALONES = [central(11), central(9)];
export const PLANOS = [taberna, taller, invernadero, emisora, { ...bloque, cuantos: 1 }, { ...capsula, cuantos: 2 }, { ...bloque, cuantos: 3 }, capsula];

/** El Núcleo en el medio, cuatro postes que lo cuidan y dos mostradores. */
export function plaza(p: Pincel): void {
  for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) p.poner(u, 0, v, u && v ? NEON : CHAPA);
  p.poner(0, 1, 0, NUCLEO); p.marcar('corazon', 0, 1, 0);
  for (const a of [-2, 2]) for (const b of [-2, 2]) { for (const h of [1, 2]) p.poner(a, h, b, VIGA); p.poner(a, 3, b, a * b > 0 ? NEON : ROSA); }
  for (const s of [-1, 1]) {
    for (const v of [-4, -3]) p.poner(s * 4, 1, v, MESA);
    for (const h of [1, 2]) p.poner(s * 5, h, -3, VIGA);
    for (const [u, v] of [[4, -4], [4, -3], [5, -3]] as const) p.poner(s * u, 3, v, v === -4 ? (s > 0 ? ROSA : NEON) : CHAPA);
    p.poner(s * 3, 1, 5, MACETA);
  }
  for (const v of [0, 2]) p.poner(5, 1, v, 'vecindad:banco');
}
/** Un poste de carga, y en el primero un respiradero. */
export function patio(p: Pincel, azar: Azar): void {
  p.marcar('patio', 0, 1, 0);
  if ((p.o.lugares.patio?.length ?? 0) < 2) { for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) p.poner(u, 0, v, REJILLA); return; }
  const alto = 3 + Math.floor(azar() * 3), luz = azar() < 0.5 ? NEON : ROSA;
  for (let h = 1; h <= alto; h++) p.poner(0, h, 0, h % 2 ? VIGA : luz);
}
