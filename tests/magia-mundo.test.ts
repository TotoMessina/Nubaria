import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CULTURAS } from '../src/paquetes/ciudades';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { Duelo, enfrente, FUERZAS, nivelDe, RIVALES, TOQUES, type Vista } from '../src/paquetes/magia/duelo';
import { DICEN, GRACIAS, Publico, RETAN } from '../src/paquetes/magia/mundo';
import { deEscuela, ESCUELAS, hechizo, HECHIZOS } from '../src/paquetes/magia/reglas';
import { alcanzaPunto, armarEncargo, LLEGA, pedido, PEDIDOS, trabajosDe, type Encargo } from '../src/paquetes/trabajos/encargos';
import { tableroDe } from '../src/paquetes/trabajos/reglas';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], pueblos = con.datos.vecindad as Poblado[];
m.indexar();
const nada = { hidden: false, innerHTML: '', append() {}, classList: { toggle() {} }, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), querySelector: () => ({ textContent: '', innerHTML: '', style: {} }) };
(globalThis as { document?: unknown }).document = { createElement: () => nada, getElementById: () => null };

/** Un juego con lo justo. */
const armar = (c: Ciudad) => {
  const t = pueblos.find((p) => claveDe(p) === c.clave)!, dicho: string[] = [], emitido: string[] = [], inter = new Set<Interactuable>(), golpeables = new Set<Golpeable>();
  let oro = 0, d: Dialogo | null = null;
  // El último de los más cercanos a la plaza: ahí se puede estar parado.
  const aca = alcanzar(m, [c.centro[0] + 2, c.centro[1], c.centro[2]], 60).lugares.at(-1)!;
  pueblosVecinos.lista = () => [{ t: { ...t, centro: c.centro, origen: t.origen ?? t.centro }, corazones: 0 } as never];
  const j = {
    registro: r, mundo: m, islas: con.islas, datos: { ciudades: [c] } as Record<string, unknown>, hora: 0.1, esNoche: false, creativo: false, estado: 'juego', interactuables: inter, golpeables,
    jugador: { pos: [aca[0] + 0.5, aca[1], aca[2] + 0.5] as Vec3, vel: [0, 0, 0], ojos: [0, 0, 0] as Vec3, yaw: 0, montura: null },
    inventario: { sumar: (_: number, k: number) => { oro += k; } }, hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {},
    eventos: { emitir: (k: string, v: { por?: string }) => { emitido.push(v?.por ? `${k}:${v.por}` : k); }, on() {} }, render: { objetos: { add() {}, remove() {} }, luces: new Set(), particulas: { estallar() {} } },
  };
  return { j, juego: j as unknown as Juego, dicho, emitido, inter, golpeables, oro: () => oro, elegir: (q: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(q)); o?.accion?.(); return !!o; } };
};

describe('el oficio de mago', () => {
  it('cada pedido usa un hechizo que existe', () => { for (const p of PEDIDOS) expect([hechizo(p.hechizo as never)?.nombre, hechizo(p.hechizo as never)?.signo]).toEqual([p.nombre, p.signo]); });
  it('en todas las ciudades y niveles hay lugares separados, y sólo piden lo que se sabe', () => {
    const azar = crearAzar(5);
    for (const c of ciudades) {
      const p = tableroDe(m, c)!.pos, de: Vec3 = [p[0], p[1] - 1, p[2]];
      expect(armarEncargo(m, c, de, 1, () => false, azar)).toBeNull();
      let antes = 0;
      for (const n of [1, 2, 3, 4, 5]) {
        const e = armarEncargo(m, c, de, n, (h) => h === 'brote', azar)!;
        expect(e, `${c.cultura} ${n}`).not.toBeNull();
        expect([e.hechizo, e.puntos.length]).toEqual(['brote', e.total]);
        expect(e.paga).toBeGreaterThan(antes);
        antes = e.paga;
        e.puntos.forEach((a, i) => e.puntos.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], (a[1] - b[1]) * 2, a[2] - b[2])).toBeGreaterThanOrEqual(8)));
      }
    }
  });
  it('sirve sólo ese hechizo y de cerca', () => {
    const e: Encargo = { clase: 'magia', id: 1, ciudad: '', hechizo: 'chispa', puntos: [[10, 5, 10]], total: 1, paga: 5 };
    expect([alcanzaPunto(e, 'chispa', [10.5, 5, 12]), alcanzaPunto(e, 'luz', [10.5, 5, 12]), alcanzaPunto(e, 'chispa', [10.5, 5, 10.6 + LLEGA])]).toEqual([0, -1, -1]);
  });
  it('se toma en el tablero, se hace y se cobra una vez; sin magia no aparece', () => {
    const c = ciudades[0]!, a = armar(c), s = r.sistemas.find((q) => q.id === 'trabajos')!;
    s.cargar!(a.juego, {}); s.iniciar!(a.juego); s.actualizar!(a.juego, 0.1);
    const abrir = () => { a.j.jugador.pos = [...tableroDe(m, c)!.pos]; s.actualizar!(a.juego, 0.1); [...a.inter].find((i) => i.nombre === 'Tablero de trabajos')!.alUsar(a.juego); };
    abrir(); expect(a.elegir('Magia')).toBe(false);
    a.j.datos.magia = { sabe: (h: string) => h === 'chispa' };
    abrir(); expect(a.elegir('Magia')).toBe(true); a.elegir('Me ocupo');
    const e = structuredClone((s.guardar!(a.juego) as { encargo: Encargo }).encargo), t = trabajosDe(a.juego)!;
    expect(pedido(e.hechizo).cosa).toBe('farol');
    for (const p of e.puntos) {
      a.j.jugador.pos = [p[0] + 0.5, p[1], p[2] + 0.5];
      expect(t.hechizo(a.juego, 'luz')).toBeNull();
      expect(t.hechizo(a.juego, 'chispa')).toEqual(p);
      expect(t.hechizo(a.juego, 'chispa')).toBeNull();
    }
    expect([a.oro(), t.hechos.magia, a.emitido.includes('fama:magia')]).toEqual([e.paga, 1, true]);
    abrir(); expect(a.elegir('Magia')).toBe(false);
  });
});

describe('la gente que mira', () => {
  const con = (id = 'ciudad:1') => {
    const a = armar(ciudades[0]!), [x, y, z] = a.j.jugador.pos, hizo: string[] = [], suma: number[] = [], sustos: string[] = [];
    let llaman = false;
    a.inter.add({ radio: 0.7, rotulo: '', nombre: 'Lía', centro: () => [x + 0.3, y + 1, z], alUsar() {}, persona: { id, semilla: 1, reaccionar: (q) => { hizo.push(q); } } });
    a.j.datos.trato = { sumar: (_: unknown, k: number) => { suma.push(k); }, expresar() {} };
    a.j.datos.guardias = { susto: (c: string) => { sustos.push(c); return llaman; } };
    return { ...a, hizo, suma, sustos, aca: [x + 0.3, y + 1, z] as Vec3, llamar: () => { llaman = true; } };
  };
  it('le gusta, y suma una vez por día', () => {
    const a = con(), p = new Publico(() => 0);
    p.mirar(a.juego, 'cura'); p.mirar(a.juego, 'cura'); p.mirar(a.juego, 'helada');
    expect([a.suma, a.hizo.length, a.dicho.length]).toEqual([[1], 2, 1]);
  });
  it('se enoja con lo que le pasa cerca, y avisa a la guardia sólo en la ciudad', () => {
    const a = con(), p = new Publico(() => 0);
    expect([p.asustar(a.juego, a.aca, 1), p.asustar(a.juego, a.aca, 1)]).toEqual([true, false]);
    expect([a.hizo, a.suma, a.sustos, a.dicho]).toEqual([['enoja'], [-4], [ciudades[0]!.clave], [`Lía: «${RETAN[0]}»`]]);
    // Si llaman a la guardia, habla la guardia.
    p.pasar(5); a.llamar(); p.asustar(a.juego, a.aca, 1);
    expect(a.dicho.length).toBe(1);
    const b = con('pueblo:1');
    new Publico(() => 0).asustar(b.juego, b.aca, 1);
    expect(b.sustos).toEqual([]);
  });
  it('con un monstruo cerca nadie se queja, y agradecen', () => {
    const a = con(), p = new Publico(() => 0);
    a.golpeables.add({ radio: 0.5, hostil: true, centro: () => a.aca, alGolpear() {} });
    expect(p.asustar(a.juego, a.aca, 1)).toBe(false);
    p.agradecer(a.juego, a.aca);
    expect(a.dicho[0]).toContain(GRACIAS[0]);
  });
  it('ningún hechizo que se comenta es de pelea', () => { for (const k of Object.keys(DICEN)) if (k !== 'nino') expect(['fuego', 'chispa', 'helada', 'raices', 'sueno', 'empujon']).not.toContain(k); });
});

describe('los duelos', () => {
  const vista: Vista = { chispa() {}, borra() {}, carga() {}, toque() {}, marcador() {} };
  const batirse = (c: Ciudad, n: 0 | 1 | 2, ampara = () => false) => {
    const a = armar(c), azar = crearAzar(7), pos = enfrente(m, a.j.jugador.pos, azar)!;
    expect(pos, c.cultura).not.toBeNull();
    const d = new Duelo(a.juego, c, n, pos, vista, ampara, azar);
    return { a, d, pasar: (seg: number, cada?: () => void) => { for (let t = 0; t < seg && !d.final; t += 0.05) { a.j.jugador.ojos = [a.j.jugador.pos[0], a.j.jugador.pos[1] + 1.55, a.j.jugador.pos[2]]; cada?.(); d.actualizar(0.05); } } };
  };
  const toque = { dano: 1, empuje: 0.5, congela: 0 };
  it('cada escuela tiene sus tres rivales, cada vez mejores', () => {
    expect(Object.keys(RIVALES).sort()).toEqual(Object.keys(ESCUELAS).sort());
    // Nadie de la ciudad se llama igual.
    for (const c of Object.values(CULTURAS)) for (const l of Object.values(RIVALES)) for (const n of l) expect([...c.nombres.ella, ...c.nombres.el]).not.toContain(n);
    expect([nivelDe(0), nivelDe(1), nivelDe(2), nivelDe(9)]).toEqual([0, 1, 2, 2]);
    for (const [a, b] of [[0, 1], [1, 2]] as const) expect(FUERZAS[a]!.cada > FUERZAS[b]!.cada && FUERZAS[a]!.chispa < FUERZAS[b]!.chispa).toBe(true);
    // La chispa de quien juega siempre es más rápida que la del rival, y de costado se la esquiva.
    for (const h of HECHIZOS) if (h.escuela) expect(deEscuela(h.escuela.ciudad).length).toBe(2);
  });
  it('quien se queda quieto pierde en cualquier ciudad, sin perder vida', () => {
    for (const c of ciudades) for (const n of [0, 2] as const) { const { d, pasar } = batirse(c, n); pasar(90); expect([d.final, d.suyos], `${c.cultura} ${n}`).toEqual(['perdio', TOQUES]); }
  });
  it('gana quien toca tres veces; durante la cuenta no vale, y el mejor para el primero', () => {
    for (const [n, golpes] of [[0, 3], [2, 4]] as const) {
      const { d, pasar } = batirse(ciudades[0]!, n);
      d.blanco.alGolpear(null as never, [0, 0, 1], toque);
      expect(d.mios).toBe(0);
      pasar(3.1);
      let dados = 0;
      for (; !d.final && dados < 9; dados++) { d.blanco.alGolpear(null as never, [0, 0, 1], toque); d.blanco.alGolpear(null as never, [0, 0, 1], toque); (d as unknown as { suyos: number }).suyos = 0; pasar(1.3); }
      expect([d.final, dados]).toEqual(['gano', golpes]);
    }
  });
  it('con escudo no lo tocan; congelado no tira, y si uno se va se termina', () => {
    let paro = 0;
    const con = batirse(ciudades[0]!, 1, () => { paro++; return true; });
    con.pasar(30);
    expect([con.d.suyos, paro > 2]).toEqual([0, true]);
    const { a, d, pasar } = batirse(ciudades[0]!, 2);
    pasar(20, () => d.blanco.alGolpear(null as never, [0, 0, 1], { dano: 0, empuje: 0, congela: 1 }));
    expect([d.suyos, d.final]).toEqual([0, null]);
    a.j.jugador.pos[0] += 60; pasar(1);
    expect(d.final).toBe('nada');
  });
});
