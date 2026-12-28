import { DERECHA, FONDO, FRENTE, IZQUIERDA, type Pincel } from './pincel';

export const PUERTA = 'vecindad:puerta', CAMA = 'vecindad:cama';

export interface Cuerpo { ancho: number; fondo: number; /** Alto de las paredes. */ alto: number; muro: string; zocalo: string; poste: string; piso: string; techo: string; /** La cumbrera, si no es `techo` con `-losa`. */ losa?: string; teja: string; ventana: string; /** Cuánto sube el techo por cada paso hacia adentro. */ sube?: 1 | 2; remate?: string }

/** Casa rectangular con techo a dos aguas y el frente en punta. Devuelve la altura de la cumbrera. */
export function cuerpo(p: Pincel, c: Cuerpo): number {
  const W = (c.ancho - 1) / 2, D = c.fondo - 1, H = c.alto;
  for (let v = 0; v <= D; v++) for (let u = -W; u <= W; u++) {
    const lado = Math.abs(u) === W, punta = v === 0 || v === D;
    p.poner(u, 0, v, lado || punta ? c.zocalo : c.piso);
    for (let h = 1; h <= H; h++) p.poner(u, h, v, !lado && !punta ? '' : lado && punta ? c.poste : h === 1 ? c.zocalo : c.muro);
  }
  const alta = techo(p, c, W, D, H);
  p.poner(0, 1, 0, PUERTA);
  p.poner(0, 2, 0, '');
  if (H > 3) p.poner(0, 3, 0, c.poste);
  return alta;
}

function techo(p: Pincel, c: Cuerpo, W: number, D: number, H: number): number {
  const k = c.sube ?? 2, cumbre = H + (W + 1) * k;
  for (let v = -1; v <= D + 1; v++) for (let i = 0; i <= W + 1; i++) for (const s of i > W ? [0] : [-1, 1]) {
    const u = s * (W + 1 - i), y = H + i * k, adentro = v > 0 && v < D;
    // Lo que ya haya puesto una casa pegada queda como está.
    const cubre = (h: number, f: () => void) => { if (v < 0 || v > D || !i ? !p.hay(u, h, v) : true) f(); };
    if (i && v >= 0 && v <= D) for (let h = H + 1; h < y - k + 1; h++) p.poner(u, h, v, adentro ? '' : v === 0 || v === D ? c.muro : '');
    if (i) for (let h = Math.max(H + 1, y - k + 1); h < y; h++) cubre(h, () => p.poner(u, h, v, c.teja));
    cubre(y, () => (i > W ? p.poner(u, y, v, c.losa ?? `${c.techo}-losa`) : p.forma(u, y, v, c.techo, s < 0 ? DERECHA : IZQUIERDA)));
  }
  // Ventanita en lo alto del frente, y las puntas de las vigas cruzadas.
  if (k > 1 && W > 1) p.poner(0, H + 2, 0, c.ventana);
  if (c.remate) for (const v of [-1, D + 1]) if (p.o.m.solido(...p.en(0, cumbre, v)) && !p.hay(0, cumbre + 1, v)) p.poner(0, cumbre + 1, v, c.remate);
  return cumbre;
}

/** Chimenea que sale de un hogar y atraviesa el techo. */
export function chimenea(p: Pincel, u: number, v: number, hasta: number, piedra: string): void { for (let h = 2; h <= hasta; h++) p.poner(u, h, v, piedra); }

/** Techo de cuatro aguas sobre un cuadrado de medio lado `W`. */
export function punta(p: Pincel, W: number, h: number, v0: number, techo: string, teja: string, remate = `${techo}-losa`): void {
  for (let i = 0; i <= W; i++) {
    const r = W - i;
    for (let a = -r; a <= r; a++) {
      if (!r) { p.poner(0, h + i, v0, remate); continue; }
      p.forma(a, h + i, v0 - r, techo, FONDO); p.forma(a, h + i, v0 + r, techo, FRENTE);
      if (Math.abs(a) < r) { p.forma(-r, h + i, v0 + a, techo, DERECHA); p.forma(r, h + i, v0 + a, techo, IZQUIERDA); }
    }
    if (i) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) p.poner(a, h + i - 1, v0 + b, teja);
  }
}

/** Escalera recta que sube hacia la derecha, de un piso en `h` a otro `alto` metros más arriba, con el hueco para la cabeza. Se baja en `u + alto`. */
export function tramo(p: Pincel, u: number, h: number, v: number, alto: number, escalon: string, macizo: string): void {
  for (let n = 1; n <= alto; n++) {
    p.forma(u + n - 1, h + n, v, escalon, DERECHA);
    if (n > 1) p.poner(u + n - 1, h + n - 1, v, macizo);
    for (let k = 1; k <= 3; k++) p.poner(u + n - 1, h + n + k, v, '');
  }
}
