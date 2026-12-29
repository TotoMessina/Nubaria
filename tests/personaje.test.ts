import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { ACCIONES } from '../src/motor/teclas';
import type { Persona } from '../src/motor/tipos';
import { precioDe } from '../src/paquetes/fama/reglas';
import { Necesidades } from '../src/paquetes/necesidades/reglas';
import { CUANTOS, juntar, LARGO, leer, limpiar, llamar, nuevo, poner, RASGOS } from '../src/paquetes/personaje/rasgos';
import { vestir } from '../src/paquetes/ropa/figura';
import { alAzar, alDia, atuendoDe, BARBAS, CEJAS, CORTES, CUERPOS, MARCAS, nuevo as ropaNueva, OJOS } from '../src/paquetes/ropa/prendas';
import { chance, nuevo as sinTrato, relacionDe } from '../src/paquetes/trato/reglas';

describe('los rasgos', () => {
  it('se eligen dos, y los opuestos no van juntos', () => {
    let l: string[] = [];
    for (const id of ['fiesta', 'tranquila', 'diente', 'aventura']) l = poner(l, id).lista;
    expect(l).toEqual(['fiesta', 'diente']);
    expect(l).toHaveLength(CUANTOS);
    expect(poner(['fiesta'], 'tranquila').traba).toContain('Alma de fiesta');
    expect(poner(l, 'fiesta')).toEqual({ lista: ['diente'], traba: '' });
    for (const x of RASGOS) if (x.choca) expect(RASGOS.find((y) => y.id === x.choca)!.choca).toBe(x.id);
  });
  it('cada uno ayuda en algo y pide algo, y ninguno rompe las cuentas', () => {
    expect(new Set(RASGOS.map((x) => x.id)).size).toBe(RASGOS.length);
    for (const x of RASGOS) {
      expect([x.bien.length > 15, x.mal.length > 15], x.id).toEqual([true, true]);
      const { gasta, llena, practica, rapido, rebaja } = juntar([x.id]);
      for (const k of [...Object.values(gasta), ...Object.values(llena), ...Object.values(practica), rapido]) { expect(k, x.id).toBeGreaterThan(0.4); expect(k, x.id).toBeLessThan(2); }
      expect(rebaja).toBeLessThan(0.2);
    }
    expect(juntar([])).toEqual({ gasta: {}, llena: {}, trato: {}, practica: {}, rapido: 1, rebaja: 0, alegra: {}, descansa: 0 });
    expect(juntar(['diente', 'cocina']).gasta.hambre).toBeCloseTo(1.25 * 1.15);
  });
  it('se notan: el cansancio, el trato y los precios', () => {
    const a = new Necesidades(), b = new Necesidades(), { gasta, llena, rapido } = juntar(['piernas', 'fiesta']);
    b.natural = { gasta, llena, rapido };
    for (const n of [a, b]) n.pasar(300);
    expect(b.niveles.energia).toBeGreaterThan(a.niveles.energia);
    expect(b.niveles.higiene).toBeLessThan(a.niveles.higiene);
    for (const n of [a, b]) { n.niveles.compania = 20; n.llenar('compania', 10); }
    expect([a.niveles.compania, b.niveles.compania]).toEqual([30, 34]);
    b.llenar('compania', -4);
    expect(b.niveles.compania).toBe(30);
    const p = { id: 'x', semilla: 3 } as Persona, r = relacionDe(sinTrato(), 'x'), yo = { animo: 0, sucio: 0 };
    expect(chance('chiste', p, r, 1, { ...yo, talento: juntar(['chispa']).trato })).toBeGreaterThan(chance('chiste', p, r, 1, yo));
    const j = { datos: { personaje: { rebaja: juntar(['comercio']).rebaja } } } as unknown as Juego;
    expect([precioDe(j, 100), precioDe(j, 1), precioDe(j, 0), precioDe({ datos: {} } as unknown as Juego, 100)]).toEqual([90, 1, 0, 100]);
  });
});

describe('el nombre y lo guardado', () => {
  it('queda un nombre que se puede mostrar', () => {
    expect([limpiar('  Ana   Luz'), limpiar('<b>Zoé</b>'), limpiar(7), limpiar('x'.repeat(50)).length]).toEqual(['Ana Luz', 'bZoéb', '', LARGO]);
    const j = (nombre: string) => ({ datos: { personaje: { nombre } } }) as unknown as Juego;
    expect([llamar(j('Ana'), 'Hola.', 1), llamar(j(''), 'Hola.', 1), llamar(j('Ana'), 'Hola.', 0)]).toEqual(['¡Ana! Hola.', 'Hola.', 'Hola.']);
  });
  it('una partida vieja o rota se arregla', () => {
    expect(leer(undefined)).toEqual(nuevo());
    expect(leer({ nombre: 3, rasgos: ['fiesta', 'tranquila', 'nada', 4, 'oido', 'cocina'], listo: 1 })).toEqual({ nombre: '', rasgos: ['fiesta', 'oido'], listo: true });
    const { aspecto } = alDia({ aspecto: { piel: 4, pelo: 99, corte: 'largo', barba: 'corta' } as never });
    expect(aspecto).toEqual({ piel: 4, pelo: 1, ojos: 0, corte: 'largo', barba: 'corta', cejas: 'normales', marca: 'ninguna', cuerpo: 'media', rostro: 'ovalada' });
  });
  it('tiene tecla propia', () => { expect(new Set(Object.values(ACCIONES).map((a) => a[1])).size).toBe(Object.keys(ACCIONES).length); });
});

describe('la cara', () => {
  it('se dibuja con cualquier combinación, con y sin sombrero', () => {
    const base = ropaNueva(), t = atuendoDe(base), con = { ...t, cabeza: { id: 'ropa:gorra', color: t.torso.color } };
    const caras = [
      ...Object.keys(CORTES).map((corte) => ({ corte })), ...Object.keys(BARBAS).map((barba) => ({ barba })), ...Object.keys(CEJAS).map((cejas) => ({ cejas })),
      ...Object.keys(MARCAS).map((marca) => ({ marca })), ...Object.keys(CUERPOS).map((cuerpo) => ({ cuerpo })), ...OJOS.map((_, ojos) => ({ ojos })),
    ];
    for (const c of caras) for (const ropa of [t, con]) {
      let n = 0;
      vestir(ropa, { ...base.aspecto, ...c } as never).objeto.traverse((o) => { const p = (o as unknown as { geometry?: { attributes: { position?: { array: ArrayLike<number> } } } }).geometry?.attributes.position; if (p) { n += p.array.length; expect(Array.from(p.array).every(Number.isFinite), JSON.stringify(c)).toBe(true); } });
      expect(n).toBeGreaterThan(1000);
    }
  });
  it('al azar siempre sale una cara válida', () => { for (let i = 0; i < 60; i++) { const aspecto = alAzar(); expect(alDia({ aspecto }).aspecto).toEqual(aspecto); } });
});
