import { hash2 } from '../../motor/azar';
import type { ContextoGeneracion, Isla } from '../../motor/tipos';

/** Un punto al azar sobre el suelo del bioma, lejos del centro; null si ahí no hay lugar. */
export function lugar({ azar, mundo, num }: ContextoGeneracion, I: Isla, libre: number, hasta: number) {
  const a = azar() * Math.PI * 2, q = azar() * I.r * hasta;
  const x = Math.round(I.x + Math.cos(a) * q), z = Math.round(I.z + Math.sin(a) * q), y = mundo.cima(x, z);
  return q > libre && y >= 0 && mundo.get(x, y, z) === num(I.bioma!.suelo.cima) ? { x, y, z } : null;
}

/** Árboles paraguas. */
export function arboles(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo, num, semilla } = ctx, tronco = num('base:tronco'), fronda = num('base:fronda');
  for (let k = 0; k < I.r * 0.8; k++) {
    const p = lugar(ctx, I, 4, 0.78), alto = 4 + Math.floor(azar() * 3), copa = 2 + azar() * 1.3;
    if (!p) continue;
    for (let i = 1; i <= alto; i++) mundo.poner(p.x, p.y + i, p.z, tronco);
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dz), x = p.x + dx, z = p.z + dz, y = p.y + alto;
      if (d <= copa) mundo.poner(x, y + 1, z, fronda);
      if (d <= copa - 1.3) mundo.poner(x, y + 2, z, fronda);
      if (d > copa - 0.8 && d <= copa + 0.7 && hash2(x, z, semilla) > 0.35 && !mundo.get(x, y, z)) mundo.poner(x, y, z, fronda);
    }
  }
}

/** Esquirlas que asoman en la superficie. */
export function brotes(ctx: ContextoGeneracion): void {
  const esquirla = ctx.num('base:esquirla');
  for (const I of ctx.islas) for (let k = 0; k < 2 + I.r * 0.25; k++) {
    const p = lugar(ctx, I, 3, 0.7), doble = ctx.azar() > 0.5;
    if (!p) continue;
    ctx.mundo.poner(p.x, p.y + 1, p.z, esquirla);
    if (doble) ctx.mundo.poner(p.x, p.y + 2, p.z, esquirla);
  }
}
