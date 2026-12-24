import { beforeAll, describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar, generarLejos } from '../src/motor/generador';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Isla, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { Aguila, DEFIENDE } from '../src/paquetes/altura/aguila';
import { ABRIGA, cambia, Frio, type Aire } from '../src/paquetes/altura/frio';
import { alturaEn, CATRE, CELESTITA, despejar, MONTE, NIDO, pisado, quitar, type Montana, type Refugio } from '../src/paquetes/altura/lugares';
import * as M from '../src/paquetes/altura/modelos';
import { FiguraAguila, FiguraMontes } from '../src/paquetes/altura/figuras';
import { alcanzar } from '../src/paquetes/pueblo/caminos';

const registro = crearRegistro(paquetes);
interface Hecho { s: string; mundo: Mundo; islas: Isla[]; refugios: Refugio[]; montes: Montana[]; sin?: Mundo }
let mundos: Hecho[] = [];
beforeAll(() => {
  const pelado = crearRegistro(paquetes);
  pelado.etapas.splice(0, pelado.etapas.length, ...pelado.etapas.filter((e) => e.id !== 'altura'));
  mundos = ([[1, 0], [7, 0], [12345, 0], [3, 2]] as const).map(([s, l], i) => {
    const hacer = (r: typeof registro) => (l ? generarLejos(r, s, l) : generar(r, s)), g = hacer(registro);
    g.mundo.indexar();
    return { s: `${s}/${l}`, mundo: g.mundo, islas: g.islas, refugios: g.datos.refugios as Refugio[], montes: g.datos.montes as Montana[], ...(i < 2 ? { sin: hacer(pelado).mundo } : {}) };
  });
});
const aire = (a: Partial<Aire> = {}): Aire => ({ alto: 20, noche: false, cae: 0, invierno: false, techo: false, fuego: false, abrigo: 0, ...a });
const todo = Object.values(ABRIGA).reduce((a, b) => a + b, 0);

describe('las montañas', () => {
  it('casi todas tienen vida, y hay refugios en cada mundo', () => {
    for (const { s, montes, refugios } of mundos) {
      expect(montes.length, s).toBeGreaterThan(0);
      expect(refugios.length, s).toBeGreaterThan(0);
      expect(montes.filter((q) => q.nido && q.pasto).length, s).toBeGreaterThanOrEqual(montes.length / 2);
      expect(montes.reduce((n, q) => n + q.celestitas.length, 0), s).toBeGreaterThan(4);
    }
  });
  it('nidos y celestita quedan apoyados y en lo alto', () => {
    for (const { s, mundo: m, islas, montes } of mundos) for (const q of montes) {
      for (const [p, id] of [...q.celestitas.map((c) => [c, CELESTITA] as const), ...(q.nido ? [[q.nido, NIDO] as const] : [])]) {
        expect(registro.def(m.get(...p)).id, `${s} ${p}`).toBe(id);
        expect(m.solido(p[0], p[1] - 1, p[2])).toBe(true);
        expect(alturaEn(islas, p)).toBeGreaterThan(MONTE);
      }
      // La punta queda libre: ahí crece la flor de las misiones.
      expect(m.get(...q.cima)).toBe(0);
    }
  });
  it('al refugio se entra caminando, y adentro está todo', () => {
    for (const { s, mundo: m, refugios } of mundos) for (const x of refugios) {
      const donde = `${s}, refugio ${x.id}`, llega = new Set(alcanzar(m, x.entrada, 600).lugares.map((l) => l.join()));
      expect(llega.has(x.centro.join()), donde).toBe(true);
      expect(m.get(...x.alacena), donde).toBe(registro.num('altura:alacena'));
      const cosas = new Set<string>();
      for (let y = 0; y < 2; y++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const n = m.get(x.centro[0] + a, x.centro[1] + y, x.centro[2] + b); if (n) cosas.add(registro.def(n).id); }
      expect(cosas, donde).toContain(CATRE);
      expect(cosas, donde).toContain('muebles:hogar');
    }
  });
  it('fuera de lo suyo no cambia nada', () => {
    for (const { s, mundo: m, sin, refugios, montes } of mundos) {
      if (!sin) continue;
      const suyas = new Set([...refugios.flatMap((x) => x.antes.map(([i]) => i)), ...montes.flatMap((q) => [...q.celestitas, ...(q.nido ? [q.nido] : [])].map((p) => m.indice(...p)))]);
      let distintas = 0;
      for (let i = 0; i < m.celdas.length; i++) if (m.celdas[i] !== sin.celdas[i] && !suyas.has(i)) distintas++;
      expect(distintas, s).toBe(0);
    }
  });
  it('en una partida de antes se saca sin dejar rastro, y no se pisa lo construido', () => {
    const { mundo: m, sin, refugios, montes } = mundos[0]!, x = refugios[0]!, q = montes.find((k) => k.celestitas.length)!, c = q.celestitas[0]!;
    expect(pisado(m, x)).toBe(false);
    m.cambiar(x.centro[0] + 5, x.centro[1] + 3, x.centro[2], registro.num('base:tabla'));
    expect(pisado(m, x)).toBe(true);
    quitar(m, x);
    for (const [i] of x.antes) expect(m.celdas[i]).toBe(sin!.celdas[i]);
    m.cambiar(c[0] + 1, c[1], c[2], registro.num('base:tabla'));
    despejar(m, registro, q);
    expect(m.get(...c)).toBe(0);
  });
});

describe('el frío', () => {
  const hasta = (a: Aire, seg: number) => { const f = new Frio(); let duele = 0; for (let t = 0; t < seg; t += 0.1) if (f.actualizar(a, 0.1) === 'duele') duele++; return { nivel: f.nivel, duele }; };
  it('abajo no hace frío, y arriba se siente de a poco', () => {
    expect(hasta(aire({ alto: 5, noche: true, cae: 1, invierno: true }), 200).nivel).toBe(0);
    expect(hasta(aire(), 30).nivel).toBeLessThan(0.5);
    expect(hasta(aire(), 200)).toMatchObject({ nivel: 1 });
    expect(hasta(aire(), 200).duele).toBeGreaterThan(5);
  });
  it('de noche, con nieve y más alto es peor; el techo y la ropa ayudan', () => {
    const base = cambia(aire());
    for (const peor of [{ noche: true }, { cae: 1 }, { invierno: true }, { alto: 26 }]) expect(cambia(aire(peor))).toBeGreaterThan(base);
    for (const mejor of [{ techo: true }, { abrigo: 0.4 }, { alto: 13 }]) expect(cambia(aire(mejor))).toBeLessThan(base);
  });
  it('con toda la ropa no hay frío de día, y el fuego lo saca enseguida', () => {
    expect(todo).toBeLessThan(1);
    expect(hasta(aire({ alto: 30, abrigo: todo }), 600).nivel).toBe(0);
    expect(cambia(aire({ alto: 30, noche: true, cae: 1, invierno: true, abrigo: todo }))).toBeLessThan(1 / 300);
    const f = new Frio(); f.nivel = 1;
    for (let t = 0; t < 10; t += 0.1) f.actualizar(aire({ fuego: true, noche: true }), 0.1);
    expect(f.nivel).toBe(0);
  });
});

describe('el águila', () => {
  const nido: Vec3 = [0, 40, 0], volar = (quien: Vec3, agachado: boolean, noche: boolean, seg: number) => {
    const a = new Aguila([18, 50, 0], nido, crearAzar(3)), pasa: Record<string, number> = {}, animos = new Set<string>();
    let lejos = 0;
    for (let t = 0; t < seg; t += 1 / 60) { const q = a.actualizar(quien, agachado, noche, 1 / 60); if (q) pasa[q] = (pasa[q] ?? 0) + 1; animos.add(a.animo); lejos = Math.max(lejos, Math.hypot(a.pos[0], a.pos[1] - 40, a.pos[2])); }
    return { pasa, animos, lejos };
  };
  it('planea cerca de su cumbre y se posa en el nido', () => {
    const { pasa, animos, lejos } = volar([200, 20, 0], false, false, 180);
    expect(pasa).toEqual({});
    expect(animos).toContain('posada');
    expect(lejos).toBeLessThan(50);
  });
  it('se tira sobre quien se acerca de pie, pero no si va agachado', () => {
    const cerca: Vec3 = [DEFIENDE - 4, 40, 0], { pasa } = volar(cerca, false, false, 60);
    expect(pasa.chilla).toBeGreaterThan(1);
    expect(pasa.golpea).toBeGreaterThan(0);
    expect(pasa.golpea!).toBeLessThanOrEqual(pasa.chilla!);
    expect(volar(cerca, true, false, 60).pasa).toEqual({});
  });
});

it('se puede hacer todo, y sin los otros paquetes igual carga', () => {
  for (const id of ['gorro', 'abrigo', 'botas', 'fogata', 'farol', 'piolet']) expect(registro.recetas.some((x) => x.da === `altura:${id}`), id).toBe(true);
  expect(registro.recetas.some((x) => x.da === 'supervivencia:flecha' && x.pide['altura:pluma'])).toBe(true);
  const solo = crearRegistro(paquetes.filter((p) => ['base', 'altura'].includes(p.id)));
  expect(solo.recetas.some((x) => x.da === 'altura:fogata')).toBe(true);
  expect(solo.recetas.some((x) => x.da === 'altura:piolet')).toBe(false);
});

it('los modelos y las figuras son livianos y están completos', () => {
  for (const g of [M.celestita(), M.pluma(), M.vellon(), M.nido(true), M.nido(false), M.fogata(), M.alacena(), M.farol(), M.piolet(), ...Object.values(M.chicos).map((f) => f())]) {
    const p = g.getAttribute('position');
    expect(p.count).toBeGreaterThan(50);
    expect(p.count).toBeLessThan(9000);
    expect([...p.array].every(Number.isFinite)).toBe(true);
  }
  expect(new FiguraMontes(0).objeto.name).toBe('cabra-montes');
  expect(new FiguraAguila().objeto.name).toBe('aguila');
});
