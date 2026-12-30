import type { Rasgos } from './cara';
import type { Personaje } from './personajes';

type Forma = Omit<Rasgos, 'pestanas' | 'edad' | 'sonrisa'>;
/** Las formas de cara de las que sale todo el mundo. También son las que elige quien juega. */
export const FORMAS = {
  ovalada: { mandibula: 0.95, alto: 0.92, menton: 0.75, pomulos: 1.05, nariz: { largo: 0.017, ancho: 0.95, punta: 0.08, lomo: 0 }, ojo: 0.0212, abre: [0.46, 0.4], boca: 0.0222, labios: 1, cejas: 1, caida: 0.004, cuello: 0.93 },
  redonda: { mandibula: 1.04, alto: 0.84, menton: 0.4, pomulos: 0.7, mofletes: 1.3, nariz: { largo: 0.0135, ancho: 1.1, punta: 0.0815, lomo: 0 }, ojo: 0.0218, abre: [0.5, 0.44], boca: 0.0225, labios: 1.05, cejas: 1, caida: 0.002, cuello: 0.98 },
  fina: { mandibula: 0.84, alto: 0.94, menton: 0.95, pomulos: 1.5, nariz: { largo: 0.0175, ancho: 0.78, punta: 0.0795, lomo: 0.001 }, ojo: 0.0208, abre: [0.4, 0.38], boca: 0.0198, labios: 0.95, cejas: 0.8, caida: 0.006, cuello: 0.84 },
  cuadrada: { mandibula: 1.15, alto: 0.98, menton: 1.25, pomulos: 1.1, nariz: { largo: 0.0185, ancho: 1.2, punta: 0.0795, lomo: 0.0022 }, ojo: 0.0196, abre: [0.36, 0.34], separa: 0.0008, boca: 0.0248, labios: 0.85, cejas: 1.35, caida: 0.003, cuello: 1.08 },
  larga: { mandibula: 0.94, alto: 1.09, menton: 1.1, pomulos: 1.25, nariz: { largo: 0.0215, ancho: 0.9, punta: 0.077, lomo: 0.0026 }, ojo: 0.0198, abre: [0.4, 0.36], separa: -0.0008, boca: 0.0212, labios: 0.85, cejas: 1.05, caida: 0.007, cuello: 0.93 },
  ancha: { mandibula: 1.09, alto: 0.9, menton: 0.65, pomulos: 1.6, mofletes: 0.4, nariz: { largo: 0.0155, ancho: 1.35, punta: 0.081, lomo: 0 }, ojo: 0.0202, abre: [0.34, 0.36], separa: 0.0016, boca: 0.0256, labios: 1.3, cejas: 0.95, caida: 0.001, cuello: 1.02 },
} as const satisfies Record<string, Forma>;
export type FormaDeCara = keyof typeof FORMAS;
const LISTA = Object.values(FORMAS) as Forma[];

/** Un número propio y siempre igual para cada texto. */
export const deTexto = (t: string): number => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
export const azarDe = (semilla: number) => { let s = (semilla ^ 0x5bd1e995) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Canas: claro y casi sin color. */
export function canas(pelo: string): boolean { const [r, g, b] = [1, 3, 5].map((i) => parseInt(pelo.slice(i, i + 2), 16)) as [number, number, number]; return Math.min(r, g, b) > 120 && Math.max(r, g, b) - Math.min(r, g, b) < 28; }

type Quien = Pick<Personaje, 'id' | 'nombre' | 'piel' | 'pelo' | 'ojos' | 'cejas' | 'semilla' | 'ella' | 'nino'>;
const suyo = (p: Quien) => azarDe(deTexto(`${p.id}:${p.nombre}:${p.semilla ?? `${p.piel}${p.pelo}${p.ojos}`}`));
/** Si le tocó una cara suave: el mismo número que saca `rasgosDe`, para que el pelo y la ropa vayan con ella. */
export function esSuave(p: Quien): boolean { if (p.ella !== undefined) return p.ella; const azar = suyo(p); azar(); azar(); azar(); return azar() < 0.5; }
/** La cara de alguien, siempre igual para la misma persona. */
export function rasgosDe(p: Quien): Rasgos {
  const azar = suyo(p), en = (a: number, b: number) => a + (b - a) * azar();
  // Dos formas mezcladas: una manda y la otra la corre un poco.
  const a = LISTA[Math.floor(azar() * LISTA.length)]!, b = LISTA[Math.floor(azar() * LISTA.length)]!, t = azar() * 0.4, mezcla = (k: (f: Forma) => number, vario: number) => (k(a) + (k(b) - k(a)) * t) * en(1 - vario, 1 + vario);
  const suave = p.ella ?? azar() < 0.5, edad = canas(p.pelo) ? en(0.7, 1) : azar() < 0.22 ? en(0.25, 0.5) : 0, nariz = LISTA[Math.floor(azar() * LISTA.length)]!.nariz;
  const r: Rasgos = {
    mandibula: mezcla((f) => f.mandibula, 0.03) * (suave ? 0.95 : 1.02), alto: mezcla((f) => f.alto, 0.03) * (suave ? 0.97 : 1.01), menton: mezcla((f) => f.menton, 0.15) * (suave ? 0.8 : 1.1),
    pomulos: mezcla((f) => f.pomulos, 0.15), mofletes: mezcla((f) => f.mofletes ?? 0, 0.2), separa: mezcla((f) => f.separa ?? 0, 0.1) + en(-0.0006, 0.0006), orejas: en(0.9, 1.15) * (suave ? 0.95 : 1.04),
    nariz: { largo: nariz.largo * en(0.92, 1.12) * (suave ? 0.92 : 1.05), ancho: nariz.ancho * en(0.93, 1.07) * (suave ? 0.92 : 1.04), punta: nariz.punta + en(-0.001, 0.001), lomo: nariz.lomo * en(0.6, 1.3) * (suave ? 0.5 : 1) },
    ojo: mezcla((f) => f.ojo, 0.03) * (suave ? 1.03 : 0.98), abre: [mezcla((f) => f.abre[0], 0.1), mezcla((f) => f.abre[1], 0.08)], boca: mezcla((f) => f.boca, 0.06), labios: mezcla((f) => f.labios, 0.12) * (suave ? 1.12 : 0.9), sonrisa: en(0.15, 1.05),
    pestanas: suave ? en(0.9, 1.25) : en(0.35, 0.6), cejas: mezcla((f) => f.cejas, 0.12) * (suave ? 0.82 : 1.2) * (p.cejas ?? 1), caida: mezcla((f) => f.caida, 0.3), cuello: mezcla((f) => f.cuello, 0.03) * (suave ? 0.92 : 1.02), edad,
  };
  // Los chicos: ojos grandes, cachetes y todo lo demás a medio crecer.
  return p.nino ? { ...r, mandibula: 0.94 + (r.mandibula - 1) * 0.3, alto: 0.8, menton: 0.3, pomulos: 0.4, mofletes: 1.3, nariz: { ...r.nariz, largo: r.nariz.largo * 0.66, lomo: 0 }, ojo: 0.0228, abre: [0.56, 0.48], boca: r.boca * 0.88, cejas: r.cejas * 0.75, cuello: 0.8, edad: 0 } : r;
}
/** La de quien juega: la forma que eligió, sin nada librado al azar, y con los ojos un poco más grandes que los demás. */
export const rasgosElegidos = (forma: FormaDeCara, cejas: number): Rasgos => { const f: Forma = FORMAS[forma]; return { ...f, nariz: { ...f.nariz, largo: f.nariz.largo * 0.9 }, ojo: f.ojo * 1.07, abre: [f.abre[0] + 0.1, f.abre[1] + 0.07], separa: ('separa' in f ? f.separa! : 0) + 0.0008, cejas: f.cejas * cejas * 1.1, pestanas: 1, sonrisa: 0.85, cuello: f.cuello * 0.94, bolsa: 1.6, edad: 0 }; };

/** Inventa cosas, y algunas funcionan: cara redonda, ojos enormes y una sonrisa que no le entra. */
export const CARA_PIPA: Rasgos = {
  mandibula: 0.99, alto: 0.8, menton: 0.5, pomulos: 0.9, mofletes: 1.1, separa: 0.0012, orejas: 1.1, nariz: { largo: 0.0128, ancho: 1.28, punta: 0.0815, lomo: 0 }, ojo: 0.0228, abre: [0.56, 0.46],
  boca: 0.0252, labios: 1.3, sonrisa: 1.25, pestanas: 1, cejas: 1.15, caida: 0.001, cuello: 0.82, edad: 0,
};
/** Escucha más de lo que mira: cara larga y fina, párpados a media asta y la boca chica. */
export const CARA_LIRIO: Rasgos = {
  mandibula: 0.85, alto: 1.02, menton: 0.95, pomulos: 1.7, nariz: { largo: 0.0198, ancho: 0.76, punta: 0.0782, lomo: 0.0022 }, ojo: 0.0212, abre: [0.26, 0.38],
  boca: 0.0186, labios: 1.2, sonrisa: 0.3, pestanas: 1.35, cejas: 0.8, caida: 0.0085, cuello: 0.84, edad: 0,
};
