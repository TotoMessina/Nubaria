import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { AGACHADO, CORREN, creen, CUANTOS, ESCONDERSE, guardiasDe, libre, llama, MAX, MULTA, multaDe, nuevo, PARTE, perder, ROTOS, ve, type Guardado } from '../src/paquetes/guardias/reglas';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], pueblos = con.datos.vecindad as Poblado[], s = r.sistemas.find((q) => q.id === 'guardias')!;
m.indexar();

describe('las reglas', () => {
  it('cada estrella trae más guardias, más rápidos y más caros, pero siempre se los puede dejar atrás corriendo', () => {
    for (const l of [CUANTOS, CORREN, MULTA]) { expect(l.length).toBe(MAX + 1); for (let i = 1; i < l.length; i++) expect(l[i]!).toBeGreaterThan(l[i - 1]!); }
    expect(CORREN[1]).toBeGreaterThan(4.6);
    expect(CORREN[MAX]).toBeLessThan(7.2);
  });
  it('la multa nunca deja sin nada', () => {
    expect(multaDe(3, 0)).toBe(0);
    expect(multaDe(3, 100)).toBe(100 * PARTE);
    expect(multaDe(3, 5000)).toBe(MULTA[3]);
  });
  it('escondido se van de a una, y agachado, antes', () => {
    expect(perder(2, ESCONDERSE - 0.1).estrellas).toBe(2);
    expect(perder(2, ESCONDERSE).estrellas).toBe(1);
    expect(perder(2, ESCONDERSE * 5)).toEqual({ estrellas: 0, seg: 0 });
    expect(AGACHADO).toBeGreaterThan(1);
  });
  it('se perdonan las primeras, y sólo una estrella se arregla hablando', () => {
    const g = nuevo(), l = Array.from({ length: ROTOS * 2 }, () => llama(g, 'rotos'));
    expect(l.filter(Boolean)).toHaveLength(2);
    expect(l[0]).toBe(false);
    expect(creen(1, 4)).toBeGreaterThan(creen(1, 0));
    expect([creen(1, 99) < 1, creen(2, 4), creen(3, 4)]).toEqual([true, 0, 0]);
  });
  it('ven hacia adelante, hasta cierta distancia, y no a través de una pared', () => {
    const plano = { get: () => 0, solido: () => false, forma: () => null, dentro: () => true } as never;
    expect(ve(plano, [0, 0, 0], 0, [0, 0, 5], 9, 0.6)).toBe(true);
    expect(ve(plano, [0, 0, 0], 0, [0, 0, -5], 9, 0.6)).toBe(false);
    expect(ve(plano, [0, 0, 0], 0, [5, 0, 1], 9, 0.6)).toBe(false);
    expect(ve(plano, [0, 0, 0], 0, [0, 0, 10], 9, 0.6)).toBe(false);
    const c = ciudades[0]!, pies = alcanzar(m, [c.centro[0] + 2, c.centro[1], c.centro[2]], 3000).lugares.map((p): Vec3 => [p[0] + 0.5, p[1], p[2] + 0.5]);
    const tapados = pies.filter((p) => !libre(m, pies[0]!, p));
    expect(tapados.length).toBeGreaterThan(0);
    expect(tapados.length).toBeLessThan(pies.length);
  });
});

/** Un juego con lo justo, parado en la plaza. */
const armar = (c: Ciudad, oro = 500) => {
  const t = pueblos.find((p) => claveDe(p) === c.clave)!, inter = new Set<Interactuable>(), oyen: Record<string, (d: never) => void> = {};
  let d: Dialogo | null = null, amistad = 0, puesto = ['saco'];
  const dicho: string[] = [];
  pueblosVecinos.lista = () => [{ t: { ...t, centro: c.centro, origen: t.origen ?? t.centro, obra: c.obra }, querer: (_: Juego, n: number) => { amistad += n; } } as never];
  const inicio = alcanzar(m, [c.centro[0] + 2, c.centro[1], c.centro[2]], 600).lugares.at(-1)!;
  const j = {
    registro: r, mundo: m, datos: { ciudades: [c], ropa: { puestas: () => puesto } }, hora: 0.1, esNoche: false, creativo: false, estado: 'juego', interactuables: inter,
    jugador: { pos: [inicio[0] + 0.5, inicio[1], inicio[2] + 0.5] as Vec3, vel: [0, 0, 0], ojos: [0, 0, 0], agachado: false, montura: null as unknown },
    inventario: { cuentaDe: () => oro, gastar: (_: number, k: number) => { oro -= k; return true; }, sumar() {} }, hablar: (x: Dialogo) => { d = x; (j as { estado: string }).estado = 'dialogo'; }, avisar: (x: string) => { dicho.push(x); }, guardar() {},
    eventos: { emitir() {}, on: (k: string, f: (d: never) => void) => { oyen[k] = f; } }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  };
  const nada = { hidden: false, innerHTML: '', append() {}, classList: { toggle() {} }, querySelector: () => ({ textContent: '', innerHTML: '', style: {} }) };
  (globalThis as { document?: unknown }).document = { createElement: () => nada, getElementById: () => null };
  const juego = j as unknown as Juego, pasar = (seg: number) => { for (let q = 0; q < seg && (j as { estado: string }).estado === 'juego'; q += 0.05) { j.jugador.ojos = [j.jugador.pos[0], j.jugador.pos[1] + 1.55, j.jugador.pos[2]]; s.actualizar!(juego, 0.05); } };
  s.cargar!(juego, {}); s.iniciar!(juego);
  return { j, juego, inter, pasar, dicho, g: () => s.guardar!(juego) as Guardado, dialogo: () => d, oro: () => oro, amistad: () => amistad, vestir: (x: string) => { puesto = [x]; },
    elegir: (q: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(q)); (j as { estado: string }).estado = 'juego'; o?.accion?.(); return !!o; } };
};
Math.random = crearAzar(11);

describe('en la ciudad', () => {
  it('en todas, si uno se queda quieto llegan caminando, y con la multa se terminó', () => {
    for (const c of ciudades) {
      const x = armar(c);
      guardiasDe(x.juego)!.alerta(c.clave, 2, 'Prueba.');
      expect(x.g().estrellas).toBe(2);
      x.pasar(40);
      expect(x.dialogo()?.nombre, `${c.cultura}: no llegaron`).toBe('La guardia');
      expect(x.elegir('Pagar 25')).toBe(true);
      expect(x.oro()).toBe(475);
      expect(x.g().estrellas).toBe(0);
      x.pasar(9);
      expect(x.g().estrellas).toBe(0);
    }
  }, 300000);
  it('sin plata se barre la plaza, y barrer deja contentos a todos', () => {
    const x = armar(ciudades[0]!, 0);
    guardiasDe(x.juego)!.alerta(ciudades[0]!.clave, 1, 'Prueba.');
    x.pasar(40);
    expect(x.dialogo()!.opciones.some((o) => o.texto.startsWith('Pagar'))).toBe(false);
    x.elegir('Barrer');
    x.pasar(0.1);
    const hojas = [...x.inter].filter((q) => q.nombre === 'Hojas secas');
    expect(hojas).toHaveLength(x.g().barrer.length);
    expect(hojas.length).toBeGreaterThan(1);
    for (const h of hojas) h.alUsar(x.juego);
    x.pasar(0.1);
    expect([...x.inter]).toHaveLength(0);
    expect(x.amistad()).toBeGreaterThan(0);
  });
  it('lejos y sin que lo vean, se cansan; con otra ropa, en el momento', () => {
    const c = ciudades[0]!, x = armar(c);
    guardiasDe(x.juego)!.alerta(c.clave, 2, 'Prueba.');
    x.j.jugador.pos = [c.centro[0] + 90, 90, c.centro[2]];
    x.pasar(ESCONDERSE * 2);
    expect(x.g().estrellas).toBe(0);
    x.pasar(16);
    guardiasDe(x.juego)!.alerta(c.clave, 3, 'Prueba.');
    x.pasar(0.2);
    expect(x.g().estrellas).toBe(3);
    x.vestir('capa');
    x.pasar(0.2);
    expect(x.g().estrellas).toBe(0);
  });
  it('en modo creativo no salen', () => {
    const x = armar(ciudades[0]!);
    x.j.creativo = true;
    guardiasDe(x.juego)!.alerta(ciudades[0]!.clave, 3, 'Prueba.');
    expect(x.g().estrellas).toBe(0);
  });
});
