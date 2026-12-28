import type { ContextoGeneracion, Isla } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';

/** Antenas de metal con una luz arriba. */
export function voltaje(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo: m, num } = ctx, chapa = num('voltaje:chapa'), neon = num('voltaje:neon');
  for (let k = 0; k < I.r * 0.22; k++) {
    const p = lugar(ctx, I, 5, 0.85), alto = 4 + Math.floor(azar() * 9);
    if (!p) continue;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!m.get(p.x + a, p.y + 1, p.z + c) && m.solido(p.x + a, p.y, p.z + c)) m.poner(p.x + a, p.y + 1, p.z + c, chapa);
    for (let h = 1; h <= alto; h++) m.poner(p.x, p.y + h, p.z, chapa);
    m.poner(p.x, p.y + alto + 1, p.z, neon);
  }
}

/** Árboles muertos, de ramas torcidas. */
export function noche(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo: m, num } = ctx, tronco = num('noche:tronco');
  for (let k = 0; k < I.r * 0.5; k++) {
    const p = lugar(ctx, I, 4, 0.85), alto = 5 + Math.floor(azar() * 5);
    if (!p) continue;
    for (let h = 1; h <= alto; h++) m.poner(p.x, p.y + h, p.z, tronco);
    for (let q = 0; q < 4; q++) {
      const a = azar() * 6.28, h = alto - Math.floor(azar() * 3), largo = 2 + azar() * 2;
      let x = p.x, z = p.z, y = p.y + h;
      for (let t = 1; t <= largo; t++) { const X = Math.round(p.x + Math.cos(a) * t), Z = Math.round(p.z + Math.sin(a) * t); if (X !== x && Z !== z && !m.get(X, y, z)) m.poner(X, y, z, tronco); x = X; z = Z; if (!m.get(x, y, z)) m.poner(x, y, z, tronco); if (azar() < 0.6 && !m.get(x, y + 1, z)) m.poner(x, ++y, z, tronco); }
    }
  }
}

/** Árboles planos, recortados: tinta en el borde y papel adentro. */
export function tinta(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo: m, num } = ctx, papel = num('tinta:papel'), negra = num('tinta:negra');
  for (let k = 0; k < I.r * 0.35; k++) {
    const p = lugar(ctx, I, 5, 0.85), alto = 3 + Math.floor(azar() * 3), r = 2 + Math.floor(azar() * 2), enX = azar() < 0.5;
    if (!p) continue;
    const poner = (u: number, h: number, b: number) => { const x = p.x + (enX ? u : 0), z = p.z + (enX ? 0 : u); if (!m.get(x, p.y + h, z)) m.poner(x, p.y + h, z, b); };
    for (let h = 1; h <= alto; h++) poner(0, h, negra);
    for (let h = -r; h <= r; h++) for (let u = -r; u <= r; u++) { const d = Math.hypot(u, h); if (d <= r + 0.3) poner(u, alto + r + h, d > r - 0.8 ? negra : papel); }
  }
  // Trazos sueltos en el suelo.
  for (let k = 0; k < I.r * 0.2; k++) {
    const p = lugar(ctx, I, 3, 0.9), a = azar() * 6.28;
    if (p) for (let t = 0; t < 5 + azar() * 6; t++) { const x = Math.round(p.x + Math.cos(a + t * 0.12) * t), z = Math.round(p.z + Math.sin(a + t * 0.12) * t), y = m.cima(x, z); if (y >= 0 && m.get(x, y, z) === papel) m.poner(x, y, z, negra); }
  }
}
