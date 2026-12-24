import { describe, expect, it } from 'vitest';
import { Dotes, sale } from '../src/motor/dotes';
import { Experiencia } from '../src/motor/experiencia';
import { Jugador, type Intencion } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { Salud } from '../src/motor/salud';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { aplicar, estadoDe, gastados, HABILIDADES, paraPuntos, puntosDe, type Grados } from '../src/paquetes/habilidades/ramas';
import { arbolDesde } from '../src/paquetes/habilidades/tala';

const de = (id: string) => HABILIDADES.find((h) => h.id === id)!;

describe('puntos', () => {
  it('salen de toda la experiencia, y encantar no los quita', () => {
    const e = new Experiencia();
    e.sumar(paraPuntos(4));
    expect(puntosDe(e.total)).toBe(4);
    e.gastar(3);
    expect(puntosDe(e.total)).toBe(4);
    expect(puntosDe(paraPuntos(5) - 1)).toBe(4);
  });
  it('una partida de antes recibe los de su nivel', () => {
    const e = new Experiencia(), vieja = new Experiencia();
    e.sumar(300);
    vieja.reiniciar(e.nivel, e.puntos);
    expect(vieja.total).toBe(300);
  });
});

describe('árbol', () => {
  it('se puede completar entero, y cada una dice qué hace', () => {
    const g: Grados = {};
    for (let vueltas = 0, sigue = true; sigue && vueltas < 200; vueltas++) {
      const h = HABILIDADES.find((x) => estadoDe(x, g, Infinity) === 'lista');
      if (h) g[h.id] = (g[h.id] ?? 0) + 1; else sigue = false;
    }
    for (const h of HABILIDADES) { expect(g[h.id]).toBe(h.max); expect(h.detalle(1)).toBeTruthy(); }
    expect(new Set(HABILIDADES.map((h) => h.id)).size).toBe(HABILIDADES.length);
    expect(gastados(g)).toBeGreaterThan(40);
  });
  it('pide la anterior y los puntos', () => {
    expect(estadoDe(de('caida'), {}, 9)).toBe('cerrada');
    expect(estadoDe(de('caida'), { paso: 1 }, 1)).toBe('cara');
    expect(estadoDe(de('caida'), { paso: 1 }, 2)).toBe('lista');
    expect(estadoDe(de('caida'), { paso: 1, caida: 2 }, 9)).toBe('completa');
  });
  it('sin nada aprendido todo queda como siempre', () => {
    const d = new Dotes();
    aplicar(d, { pica: 3, 'segundo-aire': 1 });
    expect([d.pica > 1, d.segundoAire > 0]).toEqual([true, true]);
    aplicar(d, {});
    expect({ ...d }).toEqual({ ...new Dotes() });
    expect(sale(0, () => 0)).toBe(false);
  });
});

describe('efectos', () => {
  const r = crearRegistro(paquetes), n = (id: string) => r.num(id);
  const alto = (salto: number): number => {
    const m = new Mundo(r), j = new Jugador(), i: Intencion = { lateral: 0, avance: 0, salta: false, corre: false };
    for (let x = 25; x < 35; x++) for (let z = 25; z < 35; z++) m.poner(x, 10, z, n('base:musgo'));
    j.pos = [30, 11, 30]; j.dotes.salto = salto;
    let max = 0;
    for (let k = 0; k < 70; k++) { j.mover(m, r, { ...i, salta: k > 5 && k < 30 }, 1 / 60); max = Math.max(max, j.pos[1] - 11); }
    return max;
  };
  it('Salto de cabra llega a dos bloques; sin ella, no', () => {
    const d = new Dotes();
    aplicar(d, { salto: 1 });
    expect(alto(1)).toBeLessThan(2);
    expect(alto(d.salto)).toBeGreaterThan(2);
    expect(alto(d.salto)).toBeLessThan(2.5);
  });
  it('Buena salud cura antes', () => {
    const tarda = (prisa: number) => { const s = new Salud(); s.herir(4); let t = 0; while (s.vida < s.max && t < 100) { s.actualizar(0.1, false, prisa); t += 0.1; } return t; };
    expect(tarda(1.6)).toBeLessThan(tarda(1) * 0.7);
  });
  it('Leñador tira el árbol de ahí para arriba, y nunca algo construido', () => {
    const m = new Mundo(r), corte: Vec3 = [30, 11, 30];
    const arbol = () => arbolDesde(corte, (p) => m.get(...p) === n('base:tronco'), (p) => m.get(...p) === n('base:fronda'));
    m.poner(30, 10, 30, n('base:tronco'));
    for (let y = 12; y < 16; y++) m.poner(30, y, 30, n('base:tronco'));
    expect(arbol()).toEqual([]);
    m.poner(31, 16, 30, n('base:fronda'));
    expect(arbol().map((p) => p[1])).toEqual([12, 13, 14, 15]);
  });
});
