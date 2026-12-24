import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import { enNucleo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { alturaMarea, avanzar, EMPIEZA, NOCHES, nueva, TERMINA, TOPE, type Noche } from '../src/paquetes/noches/calendario';
import { DibujoNoches } from '../src/paquetes/noches/dibujo';
import { CAIDA, DURA, Lluvia, POR_NOCHE, type Suceso } from '../src/paquetes/noches/estrellas';
import { BRUMA } from '../src/paquetes/pesca/aguas';

/** Pasa `n` días enteros y devuelve qué tocó cada noche. */
const vivir = (n: number, posibles: readonly Noche[] = NOCHES, semilla = 1) => {
  const a = nueva(), azar = crearAzar(semilla), r: (Noche | null)[] = [];
  let avisos = 0;
  for (let d = 0; d < n; d++) { let hoy: Noche | null = null; for (let h = 0; h < 1; h += 0.004) { if (avanzar(a, h, posibles, azar)) avisos++; hoy ??= a.actual; } r.push(hoy); }
  return { r, avisos };
};

describe('calendario', () => {
  it('la primera noche es común, la segunda especial, y después cada dos o tres', () => {
    for (const s of [1, 2, 3]) {
      const { r, avisos } = vivir(60, NOCHES, s), cuales = r.flatMap((n, i) => (n ? [i] : []));
      expect(cuales[0]).toBe(1);
      cuales.slice(1).forEach((d, i) => { expect(d - cuales[i]!).toBeGreaterThanOrEqual(2); expect(d - cuales[i]!).toBeLessThanOrEqual(3); });
      expect(avisos).toBe(cuales.length);
      const seguidas = r.filter((n) => n);
      seguidas.slice(1).forEach((n, i) => expect(n).not.toBe(seguidas[i]));
      expect(new Set(seguidas)).toEqual(new Set(NOCHES));
    }
  });
  it('respeta lo que no se puede, y cargar a mitad de la noche no la cambia', () => {
    expect(vivir(40, ['estrellas']).r.filter((n) => n && n !== 'estrellas')).toEqual([]);
    const a = { ...nueva(), faltan: 0 };
    avanzar(a, 0.5, NOCHES, crearAzar(2));
    const b = JSON.parse(JSON.stringify(a));
    expect(avanzar(b, 0.7, NOCHES, crearAzar(9))).toBe(false);
    expect(b.actual).toBe(a.actual);
  });
  it('la marea sube, se queda y baja sin saltos', () => {
    let antes = alturaMarea(EMPIEZA), max = -99;
    expect(antes).toBeCloseTo(BRUMA);
    // 480 segundos por día: se mira cada medio segundo.
    for (let h = EMPIEZA; h < TERMINA; h += 1 / 960) { const y = alturaMarea(h); expect(Math.abs(y - antes)).toBeLessThan(0.7); antes = y; max = Math.max(max, y); }
    expect(max).toBeCloseTo(TOPE);
    expect(antes).toBeLessThan(BRUMA + 1);
    expect(alturaMarea(0.2)).toBe(BRUMA);
  });
  it('tapa varias islas y nunca la inicial', () => {
    const r = crearRegistro(paquetes);
    for (const s of [1, 2, 3, 4, 5, 6]) {
      const { islas, mundo } = generar(r, s), alto = (i: (typeof islas)[number]) => { let y = 60; while (y > 0 && mundo.get(i.x + 4, y, i.z) !== r.num(i.bioma!.suelo.cima)) y--; return y + 1; };
      expect(alto(islas[0]!) + 0.9, `semilla ${s}`).toBeGreaterThan(TOPE);
      const bajas = islas.filter((i) => { if (!enNucleo(i.x, i.z)) return false; const y = alto(i); return y > 5 && y < TOPE; }).length;
      expect(bajas).toBeGreaterThanOrEqual(3);
      expect(bajas).toBeLessThan(15);
    }
  });
});

describe('lluvia de estrellas', () => {
  const llover = (pies: (l: Lluvia) => Vec3, seg = 300) => {
    const l = new Lluvia(crearAzar(4)), azar = crearAzar(8), s: Suceso[] = [];
    let caidas = 0;
    for (let k = 0; k < seg * 30; k++) for (const x of l.actualizar(pies(l), caidas, true, () => [azar() * 40, 20, azar() * 40], 1 / 30)) { s.push(x); if (x.tipo === 'cae') caidas++; }
    return { l, s, de: (t: Suceso['tipo']) => s.filter((x) => x.tipo === t) };
  };
  it('caen las justas, una sola es grande, y lejos se apagan', () => {
    const { l, de } = llover(() => [500, 20, 500]);
    expect([de('cae').length, de('toca').length, de('apaga').length, de('junta').length]).toEqual([POR_NOCHE, POR_NOCHE, POR_NOCHE, 0]);
    expect(de('cae').filter((x) => x.estrella.grande)).toHaveLength(1);
    expect(l.vivas.size).toBe(0);
  });
  it('se juntan al llegar, y no mientras caen', () => {
    const { de, s } = llover((l) => { const e = [...l.vivas][0]; return e ? [...e.pos] : [500, 20, 500]; });
    expect(de('junta')).toHaveLength(POR_NOCHE);
    expect(s.filter((x) => x.tipo === 'junta').every((x) => x.estrella.seg >= CAIDA && x.estrella.seg < CAIDA + DURA)).toBe(true);
  });
});

it('el dibujo aguanta las tres noches y libera las estrellas', () => {
  const d = new DibujoNoches(), l = new Lluvia(crearAzar(1)), base = d.objeto.children.length;
  let caidas = 0;
  for (let k = 0; k < 900; k++) {
    for (const x of l.actualizar([0, 0, 0], caidas, true, () => [20, 20, 20], 1 / 30)) if (x.tipo === 'cae') caidas++;
    d.actualizar({ vivas: l.vivas, lluvia: true, marea: k / 30, peces: true }, [10, 30, 10], k / 30);
    d.objeto.updateMatrixWorld(true);
    d.objeto.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) throw Error(o.type); });
  }
  expect(d.objeto.children.length).toBeGreaterThan(base);
  d.actualizar({ vivas: new Set(), lluvia: false, marea: BRUMA, peces: false }, [0, 0, 0], 0);
  expect(d.objeto.children.length).toBe(base);
  expect(d.objeto.children.some((o) => o.visible)).toBe(false);
});
