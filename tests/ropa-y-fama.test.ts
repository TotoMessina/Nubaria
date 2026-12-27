import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { generarLejos } from '../src/motor/generador';
import { paquetes } from '../src/paquetes';
import { calificar, contar } from '../src/paquetes/casa/reglas';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { extraCon, NIVELES, nivelDe, nuevo as famaNueva, POR_DIA, precioCon, resumen, saludo, sumar } from '../src/paquetes/fama/reglas';
import { horaDe, VENTA } from '../src/paquetes/muebleria';
import { localesDe, TIENDAS } from '../src/paquetes/propiedades/locales';
import { telaDe, vestir } from '../src/paquetes/ropa/figura';
import { alDia, atuendoDe, BARBAS, COLORES, COMBINA, CORTES, estiloDe, lindo, nuevo, PRENDAS, type Aspecto } from '../src/paquetes/ropa/prendas';
import { ABRIGA, REFRESCA } from '../src/paquetes/temperatura/cuerpo';
import { tableroDe } from '../src/paquetes/trabajos/reglas';
import { manga } from '../src/render/brazo';

const registro = crearRegistro(paquetes);

describe('fama', () => {
  it('sube con lo que se hace, con tope por día y sin contar dos veces lo único', () => {
    const g = famaNueva();
    expect(sumar(g, 'reparto', 5)).toBe(5);
    expect(sumar(g, 'reparto', 50)).toBe(POR_DIA - 5);
    expect(sumar(g, 'reparto', 5)).toBe(0);
    expect(sumar(g, 'propiedad', 25, 'a')).toBe(25);
    expect(sumar(g, 'propiedad', 25, 'a')).toBe(0);
    g.hoy = {};
    expect(sumar(g, 'reparto', 5)).toBe(5);
    expect(g.puntos).toBe(POR_DIA + 30);
  });
  it('cada nivel abarata las tiendas y mejora la paga, sin regalar nada', () => {
    expect(NIVELES.map((n) => nivelDe(n.desde))).toEqual([0, 1, 2, 3, 4]);
    expect([0, 1, 4].map((n) => precioCon(100, n))).toEqual([100, 95, 80]);
    expect([0, 1, 4].map((n) => extraCon(100, n))).toEqual([0, 5, 20]);
    expect(precioCon(1, 4)).toBe(1);
    for (let n = 0; n < NIVELES.length; n++) expect(resumen(NIVELES[n]!.desde, n)).toContain(NIVELES[n]!.nombre.toLowerCase());
  });
  it('siempre hay algo para decir, y se comenta la ropa elegante', () => {
    const g = famaNueva();
    for (let n = 1; n < 5; n++) for (const t of [0, 0.35, 0.7, 0.99]) expect(saludo(g, n, null, () => t).length).toBeGreaterThan(5);
    expect(saludo(g, 1, 'ese saco', () => 0.1)).toContain('ese saco');
  });
});

describe('ropa', () => {
  it('lo de siempre es gratis y no suma; un conjunto de dos colores combina', () => {
    const g = nuevo();
    expect(estiloDe(g)).toEqual({ puntos: 0, combina: false });
    expect(lindo(g)).toBe(null);
    g.tiene = { ...g.tiene, 'ropa:saco': 1, 'ropa:vestir': 1, 'ropa:zapatos': 1 };
    Object.assign(g.puesto, { torso: 'ropa:saco', piernas: 'ropa:vestir', pies: 'ropa:zapatos' });
    expect(estiloDe(g)).toEqual({ puntos: 9 + 6 + 6 + COMBINA, combina: true });
    expect(lindo(g)).toBe('ese saco');
  });
  it('una partida rara se arregla sola', () => {
    const g = alDia({ tiene: { 'ropa:saco': 99, 'ropa:otra': 1 }, puesto: { torso: 'ropa:tapado', pies: 'ropa:saco' } as never, aspecto: { piel: 77, pelo: 2, corte: 'mohicano', barba: 'larga' } as never });
    expect(g.tiene['ropa:saco']).toBe(9);
    expect('ropa:otra' in g.tiene).toBe(false);
    expect(g.puesto).toEqual(nuevo().puesto);
    expect(g.aspecto).toMatchObject({ piel: 2, pelo: 2, corte: 'corto', barba: 'larga' });
  });
  it('todas las prendas y peinados se dibujan', () => {
    const cuerpo: Aspecto = nuevo().aspecto;
    for (const x of PRENDAS) {
      const g = nuevo(); g.puesto[x.lugar] = x.id; g.tiene[x.id] = x.color;
      const t = atuendoDe(g), p = vestir(t, cuerpo), tela = telaDe(t, cuerpo);
      expect(p.objeto.children.length, x.id).toBeGreaterThan(2);
      const n = manga(tela).getAttribute('position');
      expect(Array.from(n.array).every(Number.isFinite), x.id).toBe(true);
    }
    for (const corte of Object.keys(CORTES)) for (const barba of Object.keys(BARBAS)) for (const c of ['ropa:sin-gorro', 'ropa:galera']) { const g = nuevo(); g.puesto.cabeza = c; g.tiene[c] = 0; vestir(atuendoDe(g), { ...cuerpo, corte, barba } as Aspecto); }
  });
  it('lo que dice que abriga, abriga', () => {
    for (const x of PRENDAS) expect([ABRIGA[x.id], REFRESCA[x.id]], x.id).toEqual([x.abriga, x.refresca]);
    expect(new Set(PRENDAS.map((x) => x.id)).size).toBe(PRENDAS.length);
    for (const x of PRENDAS) expect(COLORES[x.color], x.id).toBeTruthy();
  });
});

describe('mueblería', () => {
  it('cada mueble existe, se dibuja y suma a la casa', () => {
    const m = new Mundo(registro), celdas = new Set<number>(), y = 20;
    for (let x = 10; x < 22; x++) for (let z = 10; z < 14; z++) { m.poner(x, y - 1, z, 1); celdas.add(m.indice(x, y, z)); }
    const casa = { celdas, camas: [], piso: 48, falta: null } as never, nota = () => calificar(contar(m, casa, (n) => registro.def(n).id)).total;
    let antes = nota();
    for (const [i, v] of VENTA.entries()) {
      const b = registro.def(registro.num(v.id)), g = b.modelo!(), chico = b.miniatura!();
      for (const q of [g, chico, b.vidrio?.()]) if (q) expect(Array.from(q.getAttribute('position').array).every(Number.isFinite), v.id).toBe(true);
      g.computeBoundingBox(); chico.computeBoundingBox();
      expect(g.boundingBox!.min.y, v.id).toBeGreaterThan(-0.02);
      expect(Math.max(g.boundingBox!.max.x, -g.boundingBox!.min.x), v.id).toBeLessThan(0.56);
      expect(chico.boundingBox!.max.y - chico.boundingBox!.min.y, v.id).toBeLessThan(0.55);
      m.poner(10 + i, y, 11, b.num); m.indexar();
      // La segunda cosa de una misma clase no suma: el tocadiscos ya cuenta como la música del piano.
      const ahora = nota(); if (v.id !== 'muebles:piano') expect(ahora, v.id).toBeGreaterThan(antes); antes = ahora;
    }
  });
  it('el reloj da la hora: amanece a las seis', () => {
    expect(horaDe(0)).toBe('Son las 6:00 de la mañana.');
    expect(horaDe(0.25)).toBe('Son las 12:00 del mediodía.');
    expect(horaDe(0.2917)).toBe('Es la 1:00 de la tarde.');
    expect(horaDe(0.75)).toBe('Son las 12:00 de la madrugada.');
  });
});

it('en una ciudad entran el tablero y todas las tiendas, cada una en su pared', () => {
  const { mundo, datos } = generarLejos(registro, 2, 1), ciudades = datos.ciudades as Ciudad[];
  expect(ciudades.length).toBeGreaterThan(0);
  for (const c of ciudades) {
    const l = localesDe(mundo, c), lugares = [tableroDe(mundo, c)?.pos, ...TIENDAS.map((t) => l[t]?.pos)];
    expect(lugares.every(Boolean), c.cultura).toBe(true);
    expect(new Set(lugares.map((p) => p!.join())).size).toBe(TIENDAS.length + 1);
  }
}, 120000);
