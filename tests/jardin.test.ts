import { describe, expect, it } from 'vitest';
import { choca, rayo } from '../src/motor/fisica';
import { generar } from '../src/motor/generador';
import { Mundo, trozoEn } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { Cultivo, idEtapa } from '../src/paquetes/jardin/cultivo';
import { plantas } from '../src/paquetes/jardin/plantas';
import { BYTES, mallar } from '../src/render/mallador';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id);
const [baya] = plantas as [typeof plantas[number]];
const huerta = (suelo = 'base:musgo') => {
  const m = new Mundo(registro);
  for (let x = 0; x < 9; x++) for (let z = 0; z < 9; z++) m.poner(x, 5, z, n(suelo));
  m.indexar();
  m.cambiar(4, 6, 4, n(idEtapa(baya, 1)));
  return m;
};
const madura = (m: Mundo, que: { esNoche?: boolean; lluvia?: number } = {}) => {
  const c = new Cultivo(registro);
  for (let t = 1; t < 2000; t++) {
    c.crecer({ mundo: m, registro, esNoche: false, lluvia: 0, ...que }, 1);
    if (m.get(4, 6, 4) === n(idEtapa(baya, 3))) return t;
  }
  return Infinity;
};

describe('crecimiento', () => {
  it('la lluvia lo acelera, un techo la tapa', () => {
    const seco = madura(huerta());
    expect(madura(huerta(), { lluvia: 1 })).toBeLessThan(seco / 2);
    const m = huerta();
    m.cambiar(4, 9, 4, n('base:tabla'));
    expect(madura(m, { lluvia: 1 })).toBe(seco);
  });
  it('de noche es lento, salvo con una lámpara cerca', () => {
    const dia = madura(huerta()), m = huerta();
    expect(madura(huerta(), { esNoche: true })).toBeGreaterThan(dia * 2);
    m.cambiar(6, 6, 4, n('base:lampara'));
    expect(madura(m, { esNoche: true })).toBe(dia);
  });
  it('prefiere el suelo de su bioma', () => expect(madura(huerta('escarcha:nieve'))).toBeGreaterThan(madura(huerta())));
});

it('las plantas se atraviesan y se apuntan, y no agregan cubos a la malla', () => {
  const m = huerta(), caras = mallar(m, trozoEn(0, 0)).length / BYTES;
  expect(choca(m, 4.5, 6, 4.5, 0.3, 1.7)).toBe(false);
  expect(rayo(m, [4.5, 6.5, 1], [0, 0, 1], 6)?.num).toBe(n(idEtapa(baya, 1)));
  expect(rayo(m, [4.5, 6.5, 1], [0, 0, 1], 6, true)).toBeNull();
  expect(m.cima(4, 4)).toBe(5);
  m.sucios.clear();
  m.cambiar(4, 6, 4, 0);
  expect(m.sucios.size).toBe(0);
  expect(mallar(m, trozoEn(0, 0)).length / BYTES).toBe(caras);
});

it('crecen silvestres, apoyadas, en todos los mundos', () => {
  for (const s of [1, 2, 3, 4]) {
    const { mundo } = generar(registro, s);
    mundo.indexar();
    for (const p of plantas.filter((q) => !q.labrada)) expect([...mundo.sueltos.values()].filter((b) => b === n(idEtapa(p, 3))).length, p.id).toBeGreaterThan(3);
    // Las algas crecen una arriba de otra. Las estalactitas cuelgan del techo, y las telarañas y las rejas, de las paredes.
    for (const [i, b] of mundo.sueltos) if (b !== n('cuevas:estalactita') && !['ciudades:campana', 'ciudades:estandarte-norte', 'ciudades:estandarte-hoja', 'ciudades:estandarte-espiral', 'ciudades:farol-seta', 'ciudades:farol-estrella', 'ciudades:estandarte-astro', 'ciudades:farol-fragua', 'ciudades:estandarte-rueda', 'ciudades:engranaje', 'ciudades:farol-papel', 'ciudades:cintas', 'ciudades:estandarte-petalo', 'ciudades:astro-apagado', 'ciudades:farol-flor', 'ciudades:campanilla', 'ciudades:liana', 'ciudades:soga', 'muebles:farol-colgante', 'muebles:farol-pared'].map(n).includes(b) && b !== n('estructuras:telarana') && b !== n('estructuras:reja')) { const [x, y, z] = mundo.posicion(i); expect(mundo.solido(x, y - 1, z) || (b === n('mar:alga') && mundo.get(x, y - 1, z) === b), `${registro.def(b).id} en ${x},${y},${z}`).toBe(true); }
  }
});

it('las que quedaron sin suelo se sacan al cargar', () => {
  const m = huerta();
  m.cambiar(4, 5, 4, 0);
  new Cultivo(registro).limpiar(m);
  expect(m.get(4, 6, 4)).toBe(0);
});

it('cada etapa tiene un modelo que entra en su celda', () => {
  for (const p of plantas) for (const e of [1, 2, 3] as const) {
    const g = registro.def(n(idEtapa(p, e))).modelo!();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(min.y).toBeGreaterThan(-0.2);
    expect(Math.max(max.x, -min.x, max.z, -min.z)).toBeLessThan(0.65);
    expect(max.y).toBeLessThan(1);
    expect(g.getAttribute('color').count).toBe(g.getAttribute('position').count);
  }
});
