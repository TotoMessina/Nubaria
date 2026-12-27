import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Caidos } from '../src/motor/caidos';
import { Dotes } from '../src/motor/dotes';
import { Eventos } from '../src/motor/eventos';
import { Experiencia } from '../src/motor/experiencia';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { deMas, MONEDAS, ENCANTOS, ESTANTES, mejorar, NIVELES, posibles } from '../src/paquetes/experiencia/encantos';
import { AGUANTE, Combate } from '../src/paquetes/hondo/combate';

const de = (id: string) => { const r = crearRegistro(paquetes); return r.def(r.num(id)).herramienta!; };

describe('niveles', () => {
  it('cada uno pide más, y gastar conserva el avance de la barra', () => {
    const e = new Experiencia();
    expect(e.sumar(6)).toBe(0);
    expect(e.sumar(1)).toBe(1);
    expect(e.sumar(200)).toBeGreaterThan(5);
    const { nivel, parte } = e;
    expect(e.gastar(nivel + 1)).toBe(false);
    expect(e.gastar(3)).toBe(true);
    expect(e.nivel).toBe(nivel - 3);
    expect(e.parte).toBeGreaterThan(parte - 0.15);
    expect(e.parte).toBeLessThan(1);
  });
});

describe('encantamientos', () => {
  it('hay costo y estantes para todos los grados', () => {
    const max = Math.max(...ENCANTOS.map((e) => e.max));
    for (const l of [NIVELES, MONEDAS, ESTANTES]) expect(l.length).toBeGreaterThanOrEqual(max);
  });
  it('cada herramienta recibe los suyos', () => {
    const ids = (id: string) => posibles(de(id), id).map((e) => e.id);
    expect(ids('herramientas:cincel')).toEqual(['eficiencia', 'fortuna']);
    expect(ids('herramientas:espada')).toEqual(['filo', 'empuje', 'hielo', 'arrasador', 'botin']);
    expect(ids('herramientas:garra')).toContain('filo');
    expect(ids('pesca:cana')).toEqual(['atraccion', 'suerte']);
  });
  it('mejoran una copia y dejan la original como estaba', () => {
    const pico = de('herramientas:cincel'), antes = pico.pica!.dura!;
    expect(mejorar(pico, { eficiencia: 2 }).pica!.dura).toBeGreaterThan(antes * 1.5);
    expect(pico.pica!.dura).toBe(antes);
    const lanza = mejorar(de('escarcha:lanza'), { filo: 2, hielo: 1 }).golpe!;
    expect(lanza.dano).toBe(4);
    expect(lanza.congela).toBeCloseTo(2.4);
    expect([deMas(0, () => 0.99), deMas(3, () => 0.99), deMas(3, () => 0)]).toEqual([0, 3, 0]);
  });
  it('ni la mejor espada suelta un nudo del Hondo de un golpe', () => {
    const c = new Combate();
    c.fase = 'posado';
    let golpes = 1;
    while (c.golpear(99) === 'dano') golpes++;
    expect(golpes).toBe(Math.ceil(AGUANTE / 2));
  });
});

describe('jugando', () => {
  const r = crearRegistro(paquetes), n = (id: string) => r.num(id), s = r.sistemas.find((x) => x.id === 'experiencia')!, PICO = 'herramientas:cincel', aca: Vec3 = [8, 5, 8];
  let j: Juego, dialogo: Dialogo | null;
  beforeEach(() => {
    dialogo = null;
    const eventos = new Eventos(), mundo = new Mundo(r), inventario = new Inventario(r, eventos);
    j = {
      registro: r, eventos, mundo, inventario, experiencia: new Experiencia(), caidos: new Caidos(), creativo: false, dotes: new Dotes(), jugador: {}, enMira: null, avisar: vi.fn(), guardar: vi.fn(), soltar: vi.fn(),
      hablar: (d: Dialogo) => { dialogo = d; }, render: { objetos: new THREE.Group(), particulas: { estallar() {} } },
    } as unknown as Juego;
  });
  const romper = (id: string, pos: Vec3 = aca) => j.eventos.emitir('bloque:romper', { pos, bloque: r.def(n(id)) });

  // El sistema se engancha a los eventos una sola vez por juego, así que todo va en la misma partida.
  it('de juntar puntos a mejorar el pico, guardar y volver', () => {
    s.iniciar!(j);
    const { experiencia: e, inventario: inv } = j;
    romper('base:pizarra');
    expect(e.puntos).toBe(0);
    romper('base:esquirla');
    expect(e.puntos).toBe(4);
    // Poner y volver a sacar un diamante no da nada.
    j.eventos.emitir('bloque:poner', { pos: aca, bloque: r.def(n('base:esquirla')) });
    romper('base:esquirla');
    expect(e.puntos).toBe(4);

    const mesa = r.def(n('experiencia:mesa')).alUsar!;
    mesa(j, aca);
    expect(dialogo).toBeNull();
    inv.sumar(n(PICO)); inv.elegir(inv.barra.indexOf(n(PICO)));
    mesa(j, aca);
    expect(dialogo!.opciones).toHaveLength(1);
    j.eventos.emitir('experiencia', { puntos: 500 });
    inv.sumar(n('base:moneda'), 100);
    const { nivel } = e, elegir = (que: string) => { mesa(j, aca); const o = dialogo!.opciones.find((x) => x.texto === que); o?.accion!(); return !!o; };
    expect(elegir('Eficiencia I')).toBe(true);
    expect([e.nivel, inv.cuentaDe('base:moneda')]).toEqual([nivel - 2, 100 - MONEDAS[0]]);
    expect(elegir('Eficiencia II')).toBe(true);
    // El tercer grado pide estantes.
    expect(elegir('Eficiencia III')).toBe(false);
    j.mundo.poner(9, 5, 9, n('muebles:estante')); j.mundo.poner(7, 5, 9, n('muebles:estante'));
    expect(elegir('Eficiencia III')).toBe(true);
    expect(elegir('Fortuna I')).toBe(true);
    expect(e.mejoradas.get(n(PICO))!.encantos).toEqual(['Eficiencia III', 'Fortuna I']);

    const azar = vi.spyOn(Math, 'random').mockReturnValue(0.9);
    romper('base:esquirla');
    expect(j.soltar).toHaveBeenCalledWith('base:esquirla', 1, aca);
    azar.mockRestore();

    const d = JSON.parse(JSON.stringify(s.guardar!(j))), quedan = e.nivel;
    e.reiniciar();
    s.cargar!(j, d); s.iniciar!(j);
    expect([e.nivel, e.mejoradas.get(n(PICO))!.encantos.length]).toEqual([quedan, 2]);
    const viaja = s.viaja as (a: unknown, b: unknown, p: Vec3) => { nivel: number; puestos: string[] };
    expect(viaja({ ...d, puestos: ['1,2,3'] }, undefined, aca)).toMatchObject({ nivel: quedan, puestos: [] });
    // Un mundo nuevo empieza de cero.
    s.iniciar!(j);
    expect([e.nivel, e.mejoradas.size]).toEqual([0, 0]);
  });
});
