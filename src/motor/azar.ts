/** Azar repetible: la misma semilla da siempre la misma secuencia. */
export function crearAzar(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashTexto(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function hash2(x: number, z: number, s: number): number {
  let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1274126177)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** `ruido` para quien recorre el mundo en orden: se acuerda de las cuatro puntas del último cuadro, que casi siempre es el mismo. Da exactamente lo mismo. */
export class Ruido {
  private a = NaN; private b = NaN;
  private p = 0; private q = 0; private r = 0; private t = 0;
  constructor(private readonly s: number) {}
  en(x: number, z: number): number {
    const a = Math.floor(x), b = Math.floor(z), { s } = this;
    if (a !== this.a || b !== this.b) { this.a = a; this.b = b; this.p = hash2(a, b, s); this.q = hash2(a + 1, b, s); this.r = hash2(a, b + 1, s); this.t = hash2(a + 1, b + 1, s); }
    const fx = x - a, fz = z - b, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    return (this.p * (1 - u) + this.q * u) * (1 - v) + (this.r * (1 - u) + this.t * u) * v;
  }
}
/** Ruido suave entre 0 y 1. */
export function ruido(x: number, z: number, s: number): number {
  const a = Math.floor(x), b = Math.floor(z);
  let u = x - a, v = z - b;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash2(a, b, s) * (1 - u) + hash2(a + 1, b, s) * u) * (1 - v)
    + (hash2(a, b + 1, s) * (1 - u) + hash2(a + 1, b + 1, s) * u) * v;
}

/** Lo mismo que `Math.hypot(dx, dz) < r`, sin sacar la raíz salvo cuando está justo en el borde. Al hacer un mundo se pregunta millones de veces. */
export function aMenosDe(dx: number, dz: number, r: number): boolean {
  if (r <= 0) return false;
  const q = dx * dx + dz * dz, k = r * r;
  return q < k * 0.999999 || (q <= k * 1.000001 && Math.hypot(dx, dz) < r);
}
