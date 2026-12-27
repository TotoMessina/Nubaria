import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar, generarLejos } from '../src/motor/generador';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { cajaFuerte } from '../src/paquetes/golpe/dibujo';
import { acierta, aguja, ALCANCE, alcanceDe, armarSitio, cuidan, entradaDe, falta, GANZUAS, marcaDe, modoDe, MODOS, pagaDe, sospechar, TRABAS, type Plan } from '../src/paquetes/golpe/reglas';
import { alcanzar, parable } from '../src/paquetes/pueblo/caminos';

const r = crearRegistro(paquetes);

describe('las reglas', () => {
  it('los siguientes pagan más hasta un tope, y sin que lo vean, más todavía', () => {
    expect(pagaDe(1, false)).toBeGreaterThan(pagaDe(0, false));
    expect(pagaDe(0, true)).toBeGreaterThan(pagaDe(0, false));
    expect(pagaDe(50, true)).toBe(pagaDe(5, true));
    expect([0, 1, 2, 4, 40].map(cuidan)).toEqual([2, 2, 3, 4, 4]);
    for (const m of MODOS) expect(m.cuesta).toBeLessThan(pagaDe(0, false) / 2);
    expect(r.existe(GANZUAS[0])).toBe(true);
    expect(r.existe('golpe:caja')).toBe(true);
  });
  it('agachado o con uniforme ven desde más cerca, y de cerca sospechan antes', () => {
    const s = modoDe('sombra'), d = modoDe('disfraz');
    expect(alcanceDe(false, s)).toBe(ALCANCE);
    expect(alcanceDe(true, s)).toBeLessThan(ALCANCE);
    expect(alcanceDe(false, d)).toBeLessThan(ALCANCE);
    expect(sospechar(0, 1, 9, 0.2)).toBeGreaterThan(sospechar(0, 8, 9, 0.2));
    expect(sospechar(0.5, null, 9, 0.2)).toBeLessThan(0.5);
    // Cruzar de golpe por adelante, de lejos, no alcanza para que den la alarma.
    let x = 0;
    for (let i = 0; i < 12; i++) x = sospechar(x, 8, 9, 0.05);
    expect(x).toBeLessThan(0.6);
  });
  it('en cada traba la marca entra entera, y se puede acertar', () => {
    for (let s = 0; s < 40; s++) TRABAS.forEach(([v, ancho], k) => {
      const m = marcaDe(s, k);
      expect(m - ancho / 2).toBeGreaterThanOrEqual(0);
      expect(m + ancho / 2).toBeLessThanOrEqual(1);
      const n = 400, bien = Array.from({ length: n }, (_, i) => acierta((i / n) / v, k, m)).filter(Boolean).length / n;
      expect(bien).toBeGreaterThan(ancho * 0.8);
      // Lo que dura la aguja en la marca: más de lo que tarda una persona en reaccionar.
      expect(ancho / (v * 2)).toBeGreaterThan(0.1);
    });
    expect([aguja(0, 0), aguja(0.5 / TRABAS[0]![0], 0)]).toEqual([0, 1]);
  });
  it('dice lo que falta, en orden', () => {
    const p = { sitio: { mirar: [[0, 0, 0], [1, 0, 0]] }, visto: [0], ganzuas: false, etapa: 'plan', sono: false } as unknown as Plan;
    expect(falta(p)).toHaveLength(3);
    p.visto.push(1); p.ganzuas = true; p.modo = 'sombra';
    expect(falta(p)).toEqual([]);
  });
  it('la caja fuerte es liviana de dibujar', () => { expect(cajaFuerte().getAttribute('position').count / 3).toBeLessThan(9000); });
});

describe('en las ciudades', () => {
  const casos = [['de casa', () => generar(r, 1)], ['de otra casa', () => generar(r, 5039337)], ['de los cerezos', () => generarLejos(r, 2, 1)], ['de la fragua', () => generarLejos(r, 2, 2)]] as const;
  for (const [cual, hacer] of casos) it(`en cada una hay un lugar que sirve, al que se entra y se sale caminando (archipiélago ${cual})`, () => {
    const { mundo: m, datos } = hacer();
    m.indexar();
    if (cual === 'de los cerezos' || cual === 'de la fragua') expect((datos.ciudades as Ciudad[]).map((c) => c.cultura)).toContain(cual === 'de la fragua' ? 'volcan' : 'cerezos');
    let varios = 0;
    for (const c of datos.ciudades as Ciudad[]) {
      const inicio = entradaDe(m, c)!, pies = new Set(alcanzar(m, inicio, 30000).lugares.map(String)), lugares = new Set<string>();
      for (let i = 0; i < 6; i++) {
        const s = armarSitio(m, c, () => false, crearAzar(i));
        expect(s, `${c.cultura}`).not.toBeNull();
        lugares.add(s!.edificio);
        for (const p of [s!.caja, s!.entrega, ...s!.mirar, ...s!.ronda, ...s!.adentro] as Vec3[]) { expect(parable(m, ...p)).toBe(true); expect(pies.has(String(p)), `${c.cultura} ${p}`).toBe(true); }
        // Con la caja puesta se sigue pudiendo salir de al lado de ella.
        const sin = alcanzar(m, s!.adentro[1]!, 30000, (p) => p.join() === s!.entrega.join(), (x, y, z) => [x, y, z].join() === s!.caja.join());
        expect(sin.hallado, c.cultura).not.toBeNull();
        expect(s!.mira.map(Math.abs).reduce((a, b) => a + b)).toBe(1);
      }
      varios += Number(lugares.size > 1);
      expect(armarSitio(m, c, () => true, crearAzar(1))).toBeNull();
    }
    // En una ciudad chica puede haber uno solo; en casi todas hay para elegir.
    expect(varios).toBeGreaterThan((datos.ciudades as Ciudad[]).length / 2);
  }, 300000);
});
