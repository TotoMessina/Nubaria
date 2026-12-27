import { hash2 } from '../../motor/azar';
import type { ContextoGeneracion, Isla } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';
import { franja } from './islas';

type Poner = (x: number, y: number, z: number, b: number) => void;
/** Sólo donde hay aire: una copa no se come lo que tiene al lado. */
const enAire = ({ mundo }: ContextoGeneracion): Poner => (x, y, z, b) => { if (!mundo.get(x, y, z)) mundo.poner(x, y, z, b); };
/** Una copa chata y redonda, despareja en el borde. */
function copa(poner: Poner, x: number, y: number, z: number, r: number, b: number, s: number): void {
  const R = Math.ceil(r);
  for (let c = -R; c <= R; c++) for (let a = -R; a <= R; a++) {
    const d = Math.hypot(a, c) + hash2(x + a, z + c, s) * 0.8;
    if (d <= r) poner(x + a, y, z + c, b);
    if (d <= r - 1.5) poner(x + a, y + 1, z + c, b);
  }
}
/** El tronco baja hasta tocar tierra, así no queda en el aire en una ladera. */
function pie({ mundo: m }: ContextoGeneracion, x: number, y: number, z: number, b: number): void { for (let k = 0; k < 5 && !m.solido(x, y - k, z); k++) m.poner(x, y - k, z, b); }

/** Baobabs gordos de copa chata, pasto alto y termiteros. */
export function sabana(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo: m, num, semilla: s } = ctx, tronco = num('sabana:tronco'), hojas = num('sabana:hojas'), nido = num('sabana:termitero'), poner = enAire(ctx);
  for (let k = 0; k < I.r * (I.tipo === 'comarca' ? 0.12 : 0.2); k++) {
    const p = lugar(ctx, I, 5, 0.72);
    if (!p) continue;
    const gordo = I.r > 10 ? 1.5 + azar() * 0.9 : 0.9, alto = 6 + Math.floor(azar() * 5), giro = azar() * 6.28;
    for (let c = -3; c <= 3; c++) for (let a = -3; a <= 3; a++) for (let h = 1; h <= alto; h++) if (Math.hypot(a, c) <= gordo + (h < 2 ? 0.7 : 0) - (h / alto) * 0.5) { m.poner(p.x + a, p.y + h, p.z + c, tronco); if (h === 1) pie(ctx, p.x + a, p.y, p.z + c, tronco); }
    const ramas = gordo > 1 ? 5 : 3;
    for (let q = 0; q < ramas; q++) {
      const a = giro + (q / ramas) * 6.28, largo = 2 + azar() * 2 + gordo, sube = 1 + Math.floor(azar() * 2);
      for (let t = 0; t <= largo; t += 0.5) m.poner(Math.round(p.x + Math.cos(a) * t), p.y + alto + Math.round((t / largo) * sube), Math.round(p.z + Math.sin(a) * t), tronco);
      copa(poner, Math.round(p.x + Math.cos(a) * largo), p.y + alto + sube + 1, Math.round(p.z + Math.sin(a) * largo), 2 + azar() * 0.9, hojas, s);
    }
    copa(poner, p.x, p.y + alto + 1, p.z, 2.4, hojas, s);
  }
  for (let k = 0; k < I.r * 0.14; k++) {
    const p = lugar(ctx, I, 4, 0.8), alto = 2 + Math.floor(azar() * 4);
    if (p) for (let c = -1; c <= 1; c++) for (let a = -1; a <= 1; a++) for (let h = 1; h <= alto - 1.6 * Math.hypot(a, c); h++) { m.poner(p.x + a, p.y + h, p.z + c, nido); if (h === 1) pie(ctx, p.x + a, p.y, p.z + c, nido); }
  }
}

/** Árboles enormes con raíces, lianas que cuelgan y helechos en la sombra. */
export function selva(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo: m, num, semilla: s } = ctx, tronco = num('selva:tronco'), hojas = num('selva:hojas'), liana = num('selva:liana'), helecho = num('selva:helecho'), poner = enAire(ctx);
  for (let k = 0; k < I.r * (I.tipo === 'comarca' ? 0.35 : 0.55); k++) {
    const p = lugar(ctx, I, 4, 0.76);
    if (!p) continue;
    const grande = I.r > 10 && azar() < 0.45, alto = grande ? 11 + Math.floor(azar() * 6) : 5 + Math.floor(azar() * 4), W = grande ? 1 : 0;
    for (let c = 0; c <= W; c++) for (let a = 0; a <= W; a++) { for (let h = 1; h <= alto; h++) m.poner(p.x + a, p.y + h, p.z + c, tronco); pie(ctx, p.x + a, p.y, p.z + c, tronco); }
    if (grande) for (const [a, c] of [[-1, 0], [2, 1], [0, 2], [1, -1]] as const) for (let h = 1 + Math.floor(azar() * 3); h > -4; h--) if (!m.solido(p.x + a, p.y + h, p.z + c)) m.poner(p.x + a, p.y + h, p.z + c, tronco);
    const r = grande ? 4.4 + azar() * 1.2 : 2.6 + azar() * 0.8;
    copa(poner, p.x, p.y + alto, p.z, r, hojas, s);
    copa(poner, p.x, p.y + alto + 2, p.z, r * 0.65, hojas, s + 1);
    if (grande) copa(poner, p.x + Math.round(azar() * 4 - 2), p.y + alto - 4, p.z + Math.round(azar() * 4 - 2), 2.8, hojas, s + 2);
    // Las lianas salen del borde de la copa y no llegan al suelo: se pasa por abajo.
    for (let q = 0; q < (grande ? 7 : 2); q++) {
      const a = azar() * 6.28, x = Math.round(p.x + Math.cos(a) * (r - 1)), z = Math.round(p.z + Math.sin(a) * (r - 1)), largo = 2 + Math.floor(azar() * (alto * 0.55));
      if (m.get(x, p.y + alto, z) === hojas) for (let h = 1; h <= largo && !m.get(x, p.y + alto - h, z) && !m.solido(x, p.y + alto - h - 3, z); h++) m.poner(x, p.y + alto - h, z, liana);
    }
  }
  for (let k = 0; k < I.r * 1.1; k++) { const p = lugar(ctx, I, 2, 0.85); if (p && !m.get(p.x, p.y + 1, p.z)) m.poner(p.x, p.y + 1, p.z, helecho); }
}

/** Mesetas en franjas, agujas de roca y cactus. */
export function canon(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo: m, num, semilla: s } = ctx, cactus = num('canon:cactus');
  for (let k = 0; k < I.r * (I.tipo === 'comarca' ? 0.06 : 0.13); k++) {
    const p = lugar(ctx, I, 6, 0.66);
    if (!p) continue;
    const r = I.r > 10 ? 1.8 + azar() * 3.6 : 1.6, alto = 5 + Math.floor(azar() * (I.r > 10 ? 10 : 4)), R = Math.ceil(r + 1.5);
    for (let c = -R; c <= R; c++) for (let a = -R; a <= R; a++) {
      const x = p.x + a, z = p.z + c, d = Math.hypot(a, c) + hash2(x, z, s + 12) * 0.9, piso = m.cima(x, z);
      if (piso < p.y - 6) continue;
      // Más ancha abajo, por lo que se fue desmoronando.
      for (let y = piso + 1; y <= p.y + alto; y++) if (d <= r + 1.4 * Math.max(0, 1 - (y - p.y) / 3)) m.poner(x, y, z, num(franja(x, y, z, s)));
    }
  }
  for (let k = 0; k < I.r * 0.45; k++) {
    const p = lugar(ctx, I, 3, 0.82), alto = 2 + Math.floor(azar() * 4), [a, c] = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)[Math.floor(azar() * 4)]!;
    if (!p || m.solido(p.x + a, p.y + 2, p.z + c)) continue;
    for (let h = 1; h <= alto; h++) m.poner(p.x, p.y + h, p.z, cactus);
    if (alto > 3) for (const h of [2, 3]) m.poner(p.x + a, p.y + h, p.z + c, cactus);
  }
}

/** Palmeras inclinadas y corales que quedaron en seco. */
export function palmares(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo: m, num } = ctx, tronco = num('palmares:tronco'), hojas = num('palmares:hojas'), corales = [num('palmares:coral'), num('palmares:coral-dorado')], poner = enAire(ctx);
  for (let k = 0; k < I.r * (I.tipo === 'comarca' ? 0.3 : 0.5); k++) {
    const p = lugar(ctx, I, 4, 0.82), alto = 6 + Math.floor(azar() * 5), a = azar() * 6.28, vence = 1 + azar() * 2.4;
    if (!p) continue;
    let x = p.x, z = p.z;
    for (let h = 1; h <= alto; h++) {
      const t = (h / alto) ** 1.8 * vence, X = Math.round(p.x + Math.cos(a) * t), Z = Math.round(p.z + Math.sin(a) * t);
      if (X !== x || Z !== z) m.poner(X, p.y + h - 1, Z, tronco);
      x = X; z = Z;
      m.poner(x, p.y + h, z, tronco);
    }
    const y = p.y + alto + 1;
    poner(x, y, z, hojas);
    for (let q = 0; q < 8; q++) {
      const b = (q / 8) * 6.28 + 0.2, largo = q % 2 ? 3 : 4;
      for (let t = 1; t <= largo; t++) poner(Math.round(x + Math.cos(b) * t), y - (t > 3 ? 2 : t > 2 ? 1 : 0), Math.round(z + Math.sin(b) * t), hojas);
    }
  }
  for (let k = 0; k < I.r * 0.25; k++) {
    const p = lugar(ctx, I, 3, 0.9), b = corales[Math.floor(azar() * 2)]!, alto = 1 + Math.floor(azar() * 3);
    if (!p) continue;
    for (let h = 1; h <= alto; h++) m.poner(p.x, p.y + h, p.z, b);
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (azar() < 0.4 && m.solido(p.x + a, p.y, p.z + c)) poner(p.x + a, p.y + 1, p.z + c, b);
  }
}
