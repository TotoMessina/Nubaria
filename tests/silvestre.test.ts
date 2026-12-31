import { describe, expect, it } from 'vitest';
import { Mundo, trozoEn } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { armar, FORMAS, type Cosa } from '../src/paquetes/silvestre/formas';
import { SECTORES } from '../src/paquetes/silvestre/sectores';
import { sembrar, type Suelos } from '../src/paquetes/silvestre/siembra';

const TODAS = Object.values(SECTORES).flatMap((s) => s.siembra);
describe('el campo abierto', () => {
  it('cada bioma del Mundo Cosido tiene lo suyo, y no se repite entre dominios', () => {
    const doce = ['bosque', 'voltaje', 'canon', 'selva', 'noche', 'escarcha', 'palmares', 'tinta', 'hongos', 'prisma', 'cerezos', 'volcan'], vistas = doce.flatMap((b) => SECTORES[b]!.siembra.map((s) => s.cosa));
    expect(new Set(vistas).size).toBe(vistas.length);
    for (const b of doce) expect(SECTORES[b]!.siembra.some((s) => s.grande), b).toBe(true);
  });
  it('cada modelo es liviano, apoya en el suelo y no queda enterrado', () => {
    const grandes = new Set(TODAS.filter((s) => s.grande).map((s) => s.cosa)), mal: string[] = [];
    for (const c of Object.keys(FORMAS) as Cosa[]) {
      const g = armar(c); g.computeBoundingBox();
      const caras = (g.index?.count ?? g.getAttribute('position').count) / 3, y = g.boundingBox!.min.y, tope = grandes.has(c) ? 2600 : 760;
      if (caras > tope) mal.push(`${c}: ${caras} caras`);
      if (![...g.getAttribute('position').array as Float32Array].every(Number.isFinite)) mal.push(`${c}: roto`);
      if (!['liana', 'rodadora', 'pelota'].includes(c) && (y < -0.45 || y > 0.06)) mal.push(`${c}: apoya en ${y}`);
      expect(g.getAttribute('vivo'), c).toBeTruthy();
    }
    expect(mal).toEqual([]);
  });
});

describe('dónde crece', () => {
  const r = crearRegistro(paquetes), de: string[] = [];
  for (const b of r.tierras) if (SECTORES[b.id]) de[r.num(b.suelo.cima)] ??= b.id;
  const s: Suelos = { de, hojas: Uint8Array.from(r.bloques, (b) => (b?.follaje === 'hojas' ? 1 : 0)) }, hoja = s.hojas.indexOf(1), pared = r.num('base:ladrillo');
  const llano = (bioma: string): Mundo => { const m = new Mundo(r), n = de.indexOf(bioma); for (let x = 0; x < 48; x++) for (let z = 0; z < 48; z++) { m.poner(x, 10, z, n); } return m; };
  const k = trozoEn(16, 16), todas = (m: Mundo, lejos = true) => { for (let x = 0; x < 48; x++) for (let z = 0; z < 48; z++) m.cima(x, z); const l = sembrar(m, s, k, 7, () => lejos), q: { cosa: Cosa; x: number; y: number; z: number }[] = []; for (const [cosa, v] of l) for (let i = 0; i < v.length; i += 5) q.push({ cosa, x: v[i]!, y: v[i + 1]!, z: v[i + 2]! }); return q; };
  it('sale lo del lugar, siempre lo mismo y apoyado en el suelo', () => {
    for (const b of Object.keys(SECTORES)) {
      if (!de.includes(b)) continue;
      const m = llano(b), l = todas(m), suyas = new Set(SECTORES[b]!.siembra.map((q) => q.cosa));
      expect(l, b).toEqual(todas(m));
      for (const q of l) { expect(suyas.has(q.cosa)).toBe(true); expect(q.y).toBe(11); }
    }
    expect(todas(llano('canon')).length).toBeGreaterThan(8);
  });
  it('donde hay algo construido no crece nada, y lo grande se queda lejos de la gente', () => {
    const m = llano('canon');
    for (let x = 16; x < 32; x++) for (let z = 16; z < 32; z++) m.poner(x, 14, z, pared);
    expect(todas(m)).toEqual([]);
    const grandes = new Set<Cosa>(TODAS.filter((q) => q.grande).map((q) => q.cosa));
    expect(todas(llano('canon'), false).some((q) => grandes.has(q.cosa))).toBe(false);
  });
  it('las lianas cuelgan de las hojas y no llegan al piso', () => {
    const m = llano('selva');
    for (let x = 16; x < 32; x++) for (let z = 16; z < 32; z++) m.poner(x, 18, z, hoja);
    const l = todas(m).filter((q) => q.cosa === 'liana');
    expect(l.length).toBeGreaterThan(3);
    for (const q of l) expect(q.y).toBe(18);
    expect(todas(llano('selva')).some((q) => q.cosa === 'liana')).toBe(false);
  });
});
