import { beforeAll, describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CULTURAS } from '../src/paquetes/ciudades';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { Vida } from '../src/paquetes/ciudades/vida';
import type { Maravilla } from '../src/paquetes/confines/maravillas';
import { DOMINIOS } from '../src/paquetes/cosido/dominios';
import type { Cosido } from '../src/paquetes/cosido/tejido';
import { Persona } from '../src/paquetes/habitantes/persona';
import { fichasDe } from '../src/paquetes/mapa/fichas';
import { TIPOS } from '../src/paquetes/propiedades/catalogo';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { GENTES } from '../src/paquetes/vecindad/gentes';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';
import { acercar, ambiente, SIN_TINTE, tenir } from '../src/render/ambiente';

const registro = crearRegistro(paquetes), con = DOMINIOS.filter((d) => d.ciudad), propias = con.map((d) => d.ciudad!);
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'].map((id) => registro.num(id));
let m: Mundo, datos: Record<string, unknown>, ciudades: Ciudad[];
beforeAll(() => {
  ({ mundo: m, datos } = generar(registro, 7, 'cosido'));
  ciudades = (datos.ciudades as Ciudad[]).filter((c) => propias.includes(c.cultura));
}, 270_000);

describe('las ciudades de los dominios', () => {
  it('hay una en el medio de cada dominio que la tiene, y figura entre los vecinos', () => {
    const { dominioEn } = datos.cosido as Cosido;
    expect(ciudades.map((c) => c.cultura).sort()).toEqual([...propias].sort());
    for (const c of ciudades) {
      const d = con.find((x) => x.ciudad === c.cultura)!;
      for (const [i] of c.obra) { const [x, , z] = m.posicion(i); if (dominioEn(x, z)?.id !== d.id) expect.fail(`${d.nombre}: se sale en ${x},${z}`); }
      expect((datos.vecindad as Poblado[]).filter((t) => claveDe(t) === c.clave && t.bioma === c.cultura)).toHaveLength(1);
      expect(c.edificios.length).toBeGreaterThanOrEqual(10);
      expect(c.camas.length).toBeGreaterThanOrEqual(10);
    }
  });
  it('las que buscan lugar no tapan una maravilla, un faro ni otro pueblo', () => {
    const cosas = [...(datos.maravillas as Maravilla[]).map((q) => [q.centro, q.radio] as const), ...(datos.faros as Vec3[]).map((p) => [p, 8] as const)];
    for (const c of ciudades) if (con.find((d) => d.ciudad === c.cultura)!.suelta) {
      for (const [i] of c.obra) { const [x, , z] = m.posicion(i); for (const [p, r] of cosas) if (Math.hypot(p[0] - x, p[2] - z) < r) expect.fail(`${c.cultura} pisa ${p}`); }
      for (const t of datos.vecindad as Poblado[]) if (claveDe(t) !== c.clave) expect(Math.hypot(t.centro[0] - c.centro[0], t.centro[2] - c.centro[2]), c.cultura).toBeGreaterThan(60);
    }
  });
  it('se llega caminando a cada cama, a cada puesto y a lo alto del edificio principal', () => {
    for (const c of ciudades) {
      const l = new Set(alcanzar(m, c.puertas[0]!, 60_000, undefined, (x, y, z) => ESTORBAN.includes(m.get(x, y, z))).lugares.map((p) => p.join()));
      const llega = ([x, y, z]: Vec3) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => [0, 1, -1].some((d) => l.has([x + a!, y + d, z + b!].join())));
      const { muralla: _, ...lugares } = c.lugares;
      expect(lugares.mirador, c.cultura).toHaveLength(1);
      for (const [k, q] of [...[...c.camas, c.puesto, c.muelle, ...c.puertas].map((p) => ['cama, puesto o puerta', p] as const), ...Object.entries(lugares).flatMap(([k, v]) => v.map((p) => [k, p] as const))]) expect(llega(q), `${c.cultura}: ${k} ${q}`).toBe(true);
    }
  });
  it('cada oficio tiene su lugar, y vive gente grande y chica', () => {
    for (const c of ciudades) {
      const cultura = CULTURAS[c.cultura]!, vida = new Vida({ registro, mundo: m, semilla: 7 } as unknown as Juego, c, cultura, 0, () => ({}));
      for (const rol of cultura.roles) if (rol.puesto && rol.puesto !== 'puesto') expect(c.lugares[rol.puesto], `${c.cultura}: ${rol.id}`).toBeTruthy();
      expect(vida.quien('custodia')).toBeTruthy();
      expect(vida.gente.length).toBeGreaterThanOrEqual(10);
      expect(vida.gente.some((h) => h.rol.nino) && vida.gente.some((h) => h.rol.vela)).toBe(true);
    }
  });
});

describe('su gente', () => {
  it('se dibuja sin errores, y cada uno distinto', () => {
    for (const id of propias) for (const rol of new Map(CULTURAS[id]!.roles.map((x) => [x.id, x])).values()) {
      let n = 0;
      new Persona(CULTURAS[id]!.aspecto(rol, 77)).objeto.traverse((o) => { const p = (o as unknown as { geometry?: { getAttribute(k: string): { array: ArrayLike<number> } } }).geometry?.getAttribute('position'); if (p) { n += p.array.length; expect(Array.from(p.array).every(Number.isFinite), `${id}: ${rol.id}`).toBe(true); } });
      expect(n).toBeGreaterThan(1000);
    }
  });
  it('lo que cambia, lo que vende y lo que se le compra existe', () => {
    for (const id of propias) {
      const g = GENTES[id]!;
      for (const x of [...g.da, ...g.quiere, g.arte, ...CULTURAS[id]!.usa]) expect(registro.existe(x), `${id}: ${x}`).toBe(true);
      const planos = new Set(ciudades.find((c) => c.cultura === id)!.edificios.map((e) => e.plano));
      for (const [plano, t] of Object.entries(TIPOS[id]!)) { expect(planos.has(plano), `${id}: ${plano}`).toBe(true); if (t.surte) expect(registro.existe(t.surte[0])).toBe(true); }
    }
  });
  it('en los archipiélagos no se las nombra, ni a los señores', () => {
    const de = (cosido: boolean) => fichasDe(registro, cosido).filter((f) => f.cosido).length;
    // Las doce de la gente y las historias, y los quince animales del campo.
    expect([de(false), de(true)]).toEqual([0, 12 + 15 + 12]);
  });
});

describe('el cielo de cada dominio', () => {
  const a = ambiente(0.25);
  it('sin tinte es el de siempre', () => { const b = tenir(a, SIN_TINTE); for (const k of ['horizonte', 'cenit', 'colorSol'] as const) b[k].forEach((v, i) => expect(v).toBeCloseTo(a[k][i]!, 9)); });
  it('cambia de a poco y llega', () => {
    const meta = { ...SIN_TINTE, ...DOMINIOS.find((d) => d.id === 'canon')!.cielo }, medio = acercar(SIN_TINTE, meta, 0.5);
    expect(medio.horizonte[0]).toBeCloseTo((1 + meta.horizonte[0]) / 2, 9);
    expect(acercar(SIN_TINTE, meta, 1)).toEqual(meta);
  });
  it('el del cañón es más rojo que azul, el de la noche es oscuro de día y el de Tinta no tiene color', () => {
    const de = (id: string) => tenir(a, { ...SIN_TINTE, ...DOMINIOS.find((d) => d.id === id)!.cielo }), suma = (c: Vec3) => c[0] + c[1] + c[2];
    expect(de('canon').horizonte[0]).toBeGreaterThan(de('canon').horizonte[2]);
    expect(suma(de('noche').horizonte)).toBeLessThan(suma(a.horizonte) * 0.45);
    const [r, g, b] = de('tinta').horizonte;
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.08);
  });
});
