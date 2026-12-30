import { Box3, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { calleA, sitiosDe } from '../src/paquetes/heroe/lugares';
import { ROLES, type Rol } from '../src/paquetes/poderes/reglas';
import { Pelea } from '../src/paquetes/villanos/pelea';
import { amanecer, type Ataque, elige, entra, frenar, FUGA, type Guardado, hayFuga, leer, NADIE, nuevo, OLEADAS, PAREJAS, POR_DIA, presos, puedeRetar, RENOMBRE, REVANCHA, RIVALES, TOPE, vencer, vidaDe, villanosDe } from '../src/paquetes/villanos/reglas';
import { FiguraForma } from '../src/paquetes/villanos/cuerpo';
import { ALIADOS_FORMAS, RIVALES_FORMAS, TODAS } from '../src/paquetes/villanos/formas';
import { nadie } from '../src/paquetes/villanos/trajes';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], c = ciudades[0]!;
m.indexar();
const s = r.sistemas.find((q) => q.id === 'villanos')!, sitios = sitiosDe(m, c), GOLPE = { dano: 12, empuje: 1, congela: 0 };

/** Un juego con lo justo, con un traje puesto y ya con renombre. */
const jugar = (d: Partial<Guardado> = {}, rol: Rol = 'centella') => {
  const inter = new Set<Interactuable>(), golpes = new Set<Golpeable>(), objetos = new Set<unknown>(), dichos: string[] = [], heridas: string[] = [], oye: Record<string, () => void> = {};
  const poder = { rol, titulo: 'X', puesto: true, nivel: 1, cargar() {}, drenado: 0, drenar(n: number) { this.drenado += n; } }, heroe = { oculto: true, publica: false, nivel: 1, renombre: RENOMBRE, ocupado: false, sumar(n: number) { this.renombre += n; return 0; } };
  const lienzo = { width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) };
  (globalThis as { document?: unknown }).document = { createElement: () => lienzo, getElementById: () => ({ hidden: false, firstElementChild: {}, querySelector: () => ({ style: {} }) }) };
  const t = (con.datos.vecindad as Poblado[]).find((p) => claveDe(p) === c.clave)!; t.origen ??= t.centro; t.centro = c.centro; pueblosVecinos.lista = () => [{ t, corazones: 0 } as never];
  let dialogo: Dialogo | null = null; const cosas: Record<number, number> = {};
  const j = {
    registro: r, mundo: m, islas: con.islas, archipielago: [0, 0], datos: { ciudades: [c], poderes: poder, heroe }, estado: 'juego', hora: 0.1, esNoche: false,
    jugador: { pos: [c.centro[0] + 0.5, c.centro[1], c.centro[2] + 0.5] as Vec3, vel: [0, 0, 0] as Vec3, get ojos() { return [j.jugador.pos[0], j.jugador.pos[1] + 1.6, j.jugador.pos[2]]; }, yaw: 0, enSuelo: true, montura: null }, interactuables: inter, golpeables: golpes,
    inventario: { sumar: (n: number, k: number) => { cosas[n] = (cosas[n] ?? 0) + k; } }, hablar: (x: Dialogo) => { dialogo = x; }, avisar: (x: string) => { dichos.push(x); }, guardar() {}, salud: { curar() {} },
    herir: (_: number, causa: string) => { heridas.push(causa); return true; },
    eventos: { on: (q: string, f: () => void) => { oye[q] = f; }, emitir() {} }, render: { objetos: { add: (...x: unknown[]) => { for (const o of x) objetos.add(o); }, remove: (...x: unknown[]) => { for (const o of x) objetos.delete(o); } }, particulas: { estallar() {} }, luces: new Set() },
  } as unknown as Juego;
  s.cargar!(j, { ...nuevo(), ...d }); s.iniciar!(j);
  return { j, inter, golpes, objetos, dichos, heridas, poder, heroe, cosas, oye, dialogo: () => dialogo, g: () => s.guardar!(j) as Guardado, correr: (seg: number, cada: () => void = () => {}) => { for (let k = 0; k < seg * 20; k++) { cada(); s.actualizar!(j, 0.05); } } };
};
const lugar = (j: Juego) => r.lugares.find((l) => l.id === 'villanos')!.lista(j)[0];
const medio = ([x, y, z]: Vec3): Vec3 => [x + 0.5, y, z + 0.5];
/** Una pelea suelta, en una calle despejada. */
const pelear = (rol: Rol | 'nadie', n = 1) => {
  const x = jugar(), az = crearAzar(n), p = new Pelea(x.j, az);
  let sitio = c.centro as Vec3, mejor = -1;
  for (let i = 0; i < 30; i++) { const q = calleA(sitios, c.centro, 0, 40, az)!, k = sitios.calles.filter((o) => Math.hypot(o[0] - q[0], o[2] - q[2]) < 7 && o[1] === q[1]).length; if (k > mejor) { mejor = k; sitio = q; } }
  const v = p.sumar(rol, rol === 'nadie' ? NADIE : RIVALES[rol], 1000, medio(sitio));
  x.j.jugador.pos = p.alLado(v.cuerpo.pos)!;
  return { ...x, p, v, sitio };
};

describe('las reglas', () => {
  const todos = (): Guardado => { const g = nuevo(); for (const q of ROLES) g.vencidos[q] = 1; return g; };
  it('hay un rival con traje por rol, y cada uno hace algo distinto', () => {
    expect(new Set(ROLES.map((q) => RIVALES[q].nombre)).size).toBe(ROLES.length);
    expect(new Set(ROLES.map((q) => RIVALES[q].ataques[0])).size).toBe(ROLES.length);
    expect([...NADIE.ataques].sort()).toEqual([...new Set(ROLES.map((q) => RIVALES[q].ataques[0]))].sort());
    expect(PAREJAS.flat().sort()).toEqual([...ROLES].sort());
    { const t = nadie(); for (const l of [t.cabeza, t.ropa, t.piernas]) { expect(l.length).toBeGreaterThan(0); for (const q of l) expect(q.getAttribute('color')).toBeTruthy(); } }
  });
  it('pegarle sin aire conviene, y nadie cae de un golpe', () => {
    expect(entra(10, true)).toBeGreaterThan(entra(10, false) * 2); expect(entra(999, true)).toBeLessThanOrEqual(TOPE * 1.5);
    for (const q of [...ROLES.map((x) => RIVALES[x]), NADIE]) expect(vidaDe(q, 0) / entra(999, true)).toBeGreaterThan(3);
    expect(vidaDe(NADIE, 99)).toBe(vidaDe(NADIE, 4));
  });
  it('en guardia usa lo suyo; bravo, también lo otro; y si se está muy arriba, tira', () => {
    const ve = (brava: boolean, alto = 0) => { const l = new Set<Ataque>(); const a = crearAzar(3); for (let k = 0; k < 60; k++) l.add(elige(RIVALES.coloso, brava, 5, alto, null, a)); return [...l].sort(); };
    expect(ve(false)).toEqual(['onda']); expect(ve(true)).toEqual(['charco', 'onda']); expect(ve(true, 9)).toEqual(['abanico']);
    expect(elige(RIVALES.coloso, false, 14, 0, null, crearAzar(1))).not.toBe('onda');
  });
  it('piden renombre, un respiro por día y unos días entre revanchas', () => {
    const g = nuevo(); expect(puedeRetar(g, 'hilo', RENOMBRE - 1)).toBe(false); expect(puedeRetar(g, 'hilo', RENOMBRE)).toBe(true);
    const p = vencer(g, 'hilo'); expect(puedeRetar(g, 'hilo', 99)).toBe(false); expect(puedeRetar(g, 'iman', 99)).toBe(true); vencer(g, 'iman'); expect(g.hoy).toBe(POR_DIA); expect(puedeRetar(g, 'coloso', 99)).toBe(false);
    for (let k = 0; k < REVANCHA; k++) amanecer(g); expect(puedeRetar(g, 'hilo', 99)).toBe(true); expect(vencer(g, 'hilo').monedas).toBeLessThan(p.monedas);
  });
  it('la fuga llega con los seis presos, y después tarda en repetirse', () => {
    const g = nuevo(); for (let k = 0; k < 20; k++) amanecer(g); expect(hayFuga(g)).toBe(false);
    const h = todos(); expect(hayFuga(h)).toBe(false); for (let k = 0; k < FUGA; k++) amanecer(h); expect(hayFuga(h)).toBe(true); expect(puedeRetar(h, 'hilo', 99)).toBe(false);
    const p = frenar(h); expect(hayFuga(h)).toBe(false); amanecer(h); expect(hayFuga(h)).toBe(false); expect(frenar(h).monedas).toBeLessThan(p.monedas);
  });
  it('se guarda y se lee igual, y lo roto vuelve a cero', () => {
    const g = { ...todos(), oleada: 2, faltaFuga: 0, hoy: 1 }; expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
    for (const x of [null, 4, [], { vencidos: 'x', faltan: null, oleada: NaN, hoy: 'a' }]) expect(leer(x)).toEqual(nuevo());
    expect(leer({ oleada: 99 }).oleada).toBe(OLEADAS - 1);
  });
});

describe('las formas', () => {
  const quieta = { t: 0, paso: 0, anda: 0, gesto: 0, flojo: 0 };
  /** Lo que ocupa dibujada, de pie. */
  const medida = (f: (typeof TODAS)[number]) => { const x = new FiguraForma(f); x.objeto.updateMatrixWorld(true); const b = new Box3().setFromObject(x.objeto, true); x.liberar(); return b; };
  it('hay de todos los tamaños, y ninguna se repite', () => {
    const altos = TODAS.map((f) => { const b = medida(f); return b.max.y - b.min.y; });
    expect(Math.min(...altos)).toBeLessThan(1.3); expect(Math.max(...altos)).toBeGreaterThan(3.4); expect(altos.filter((a) => a > 1.5 && a < 1.95).length).toBeLessThan(4);
    expect(new Set(ROLES.map((q) => RIVALES_FORMAS[q].partes)).size).toBe(6); expect(new Set(ROLES.map((q) => ALIADOS_FORMAS[q].partes)).size).toBe(6);
  });
  it('miden lo que dicen, pisan el suelo y se les pega donde están', () => {
    TODAS.forEach((f, i) => { const b = medida(f), alto = b.max.y - b.min.y; expect(Math.abs(alto - f.mide), `${i}: ${alto}`).toBeLessThan(0.35); if (!f.flota) expect(Math.abs(b.min.y), `${i}: ${b.min.y}`).toBeLessThan(0.12); expect(f.centro).toBeGreaterThan(b.min.y); expect(f.centro).toBeLessThan(b.max.y); expect(f.radio).toBeGreaterThan(alto * 0.25); expect(f.alto).toBeLessThanOrEqual(2.8); });
  });
  it('se mueven sin romperse, y al avisar cambian de pose', () => {
    for (const f of TODAS) for (const q of [quieta, { t: 3, paso: 9, anda: 1, gesto: 1, flojo: 0 }, { t: 5, paso: 2, anda: 0, gesto: 0, flojo: 1 }]) for (const p of f.partes()) { expect(p.g.getAttribute('color')).toBeTruthy(); const o = new Object3D(); o.position.set(...p.en); p.mueve?.(o, q); for (const n of [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()]) expect(Number.isFinite(n)).toBe(true); }
    for (const f of TODAS) { const pose = (gesto: number) => f.partes().map((p) => { const o = new Object3D(); o.position.set(...p.en); p.mueve?.(o, { ...quieta, gesto }); return [...o.position.toArray(), o.rotation.x, o.rotation.z, o.scale.x].map((n) => n.toFixed(2)).join(); }).join('|'); expect(pose(1)).not.toBe(pose(0)); }
  });
});

describe('cómo se plantan', () => {
  const pose = (f: (typeof TODAS)[number], q: object) => f.partes().map((p) => { const o = new Object3D(); o.position.set(...p.en); p.mueve?.(o, { t: 0, paso: 0, anda: 0, gesto: 0, flojo: 0, ...q }); return [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z]; });
  const lejos = (a: number[][], b: number[][]) => Math.max(...a.flatMap((l, i) => l.map((n, k) => Math.abs(n - b[i]![k]!))));
  it('quietos no paran de hacer algo, y el aviso de un golpe no se confunde con eso', () => {
    for (const f of TODAS) {
      const quietas = Array.from({ length: 60 }, (_, i) => pose(f, { t: i / 6 }));
      expect(Math.max(...quietas.map((q) => lejos(q, quietas[0]!)))).toBeGreaterThan(0.05);
      for (const [i, q] of quietas.entries()) expect(lejos(q, pose(f, { t: i / 6, gesto: 1 }))).toBeGreaterThan(0.25);
    }
  });
});
describe('las peleas', () => {
  it('todos alcanzan a quien se queda quieto, y todos se quedan sin aire', () => {
    for (const rol of [...ROLES, 'nadie'] as const) {
      const x = pelear(rol), quieto = [...x.j.jugador.pos] as Vec3; let aire = false; x.v.empezar();
      for (let k = 0; k < 60 * 20; k++) { const u = x.j.jugador; if (k % 80 === 0) { u.pos = [...quieto]; u.vel = [0, 0, 0]; } u.pos[0] += u.vel[0] * 0.05; u.pos[2] += u.vel[2] * 0.05; u.vel = [u.vel[0] * 0.8, 0, u.vel[2] * 0.8]; x.p.actualizar(0.05); if (x.v.estado === 'cansado') aire = true; if (x.v.estado === 'mide') x.v.cuerpo.pos.forEach((q) => { expect(Number.isFinite(q)).toBe(true); }); }
      expect(x.heridas.length, rol).toBeGreaterThan(2); expect(aire, rol).toBe(true);
      if (rol === 'centella') expect(x.poder.drenado).toBeGreaterThan(0);
      x.p.liberar(); expect([x.golpes.size, x.objetos.size], rol).toEqual([0, 0]);
    }
  });
  it('nadie se queda adentro de nadie, ni encima de quien juega', () => {
    const x = pelear('baluarte'); x.p.llamar(ROLES.filter((q) => q !== 'hilo')); const u = x.j.jugador, l = [x.v, ...x.p.aliados].map((q) => q.cuerpo); for (const q of l) q.mudar(u.pos);
    for (let k = 0; k < 20 * 4; k++) { u.vel = [0, 0, 0]; x.p.actualizar(0.05); }
    for (const q of l) { expect(Math.hypot(q.pos[0] - u.pos[0], q.pos[2] - u.pos[2])).toBeGreaterThan(0.6); for (const w of l) if (w !== q) expect(Math.hypot(q.pos[0] - w.pos[0], q.pos[2] - w.pos[2])).toBeGreaterThan(0.4); expect(Math.abs(q.pos[1] - u.pos[1])).toBeLessThan(4); }
    x.p.liberar(); expect(x.objetos.size).toBe(0);
  });
  it('en el aire no llegan las ondas', () => {
    const x = pelear('coloso'), q = x.j.jugador.pos; x.p.peligros.onda([q[0] - 3, q[1], q[2]], 0, '#ffffff', 4, 'onda'); const de = q[1];
    for (let k = 0; k < 40; k++) { x.j.jugador.pos[1] = de + 1.2; x.p.peligros.actualizar(0.05); } expect(x.heridas).toEqual([]);
    x.j.jugador.pos[1] = de; x.p.peligros.onda([q[0] - 3, q[1], q[2]], 0, '#ffffff', 4, 'onda'); for (let k = 0; k < 40; k++) x.p.peligros.actualizar(0.05); expect(x.heridas).toEqual(['onda']); expect(x.p.peligros.hay).toBe(0); x.p.liberar();
  });
  it('un charco avisa antes de lastimar', () => {
    const x = pelear('armazon'); x.p.peligros.charco(x.j.jugador.pos, 0, '#ffffff', 2, 'charco'); for (let k = 0; k < 16; k++) x.p.peligros.actualizar(0.05); expect(x.heridas).toEqual([]); for (let k = 0; k < 8; k++) x.p.peligros.actualizar(0.05); expect(x.heridas.length).toBe(1); x.p.liberar();
  });
  it('los otros trajes ayudan, y nadie más que uno va por quien juega', () => {
    const x = pelear('hilo'), w = x.p.sumar('iman', RIVALES.iman, 1000, x.p.alLado(x.v.cuerpo.pos)!); x.p.llamar(ROLES.filter((q) => q !== 'centella')); expect(x.p.aliados.length).toBe(5);
    x.v.empezar(); w.empezar(); for (let k = 0; k < 20 * 20; k++) { x.p.actualizar(0.05); expect(Number(x.v.conYo) + Number(w.conYo)).toBe(1); } const saca = (2000 - x.v.vida - w.vida) / 20; expect(saca).toBeGreaterThan(0.5); expect(saca).toBeLessThan(5); x.p.liberar(); expect(x.objetos.size).toBe(0);
  });
});

describe('en la ciudad', () => {
  const buscar = (x: ReturnType<typeof jugar>) => { for (let k = 0; k < 300 && !lugar(x.j); k++) x.correr(0.5); return lugar(x.j); };
  const golpear = (x: ReturnType<typeof jugar>) => { for (const q of [...x.golpes]) q.alGolpear(x.j, [1, 0, 0], GOLPE); };
  it('no aparece nadie sin traje, sin renombre o en medio de un auxilio', () => {
    for (const f of [(x) => { x.poder.puesto = false; }, (x) => { x.heroe.renombre = 0; }, (x) => { x.heroe.ocupado = true; }] as ((x: ReturnType<typeof jugar>) => void)[]) { const x = jugar(); f(x); x.correr(90); expect(lugar(x.j)).toBeUndefined(); }
  });
  it('reta el rival del traje puesto, espera a que se acepte, y al perder queda preso', () => {
    const x = jugar({}, 'baluarte'), l = buscar(x)!; expect(l.nombre).toBe('Ariete'); expect(villanosDe(x.j)!.ocupado).toBe(true);
    x.j.jugador.pos = [l.pos[0] + 3, l.pos[1], l.pos[2]]; x.correr(0.1); expect(x.dialogo()!.nombre).toBe('Ariete'); x.correr(5); expect(x.heridas).toEqual([]);
    x.dialogo()!.opciones[0]!.accion!(); x.correr(40, () => { x.j.jugador.pos = [l.pos[0] + 3, l.pos[1], l.pos[2]]; golpear(x); });
    expect(x.g().vencidos.baluarte).toBe(1); expect(presos(x.g())).toBe(1); expect(x.cosas[r.num('base:moneda')]).toBeGreaterThan(0); expect([x.golpes.size, x.inter.size, x.objetos.size]).toEqual([0, 0, 0]); expect(villanosDe(x.j)!.ocupado).toBe(false);
  });
  it('perder o irse no cuesta nada', () => {
    const x = jugar(), l = buscar(x)!; x.j.jugador.pos = [l.pos[0] + 3, l.pos[1], l.pos[2]]; x.correr(0.1); x.dialogo()!.opciones[0]!.accion!(); x.correr(2); x.oye['jugador:caido']!(); expect(lugar(x.j)).toBeUndefined(); expect([x.g().vencidos.centella, x.g().hoy, Object.keys(x.cosas).length, x.objetos.size]).toEqual([0, 0, 0, 0]);
  });
  it('la fuga: tres parejas, después Nadie, y lo ganado no se pierde al caer', () => {
    const vencidos = Object.fromEntries(ROLES.map((q) => [q, 1])) as Record<Rol, number>, x = jugar({ vencidos, faltaFuga: 0 }), ir = () => { const l = buscar(x)!; expect(l.nombre).toBe('La fuga'); const p: Vec3 = [l.pos[0] + 3, l.pos[1], l.pos[2]]; x.j.jugador.pos = p; x.correr(0.1); x.dialogo()!.opciones[0]!.accion!(); return p; };
    let p = ir(); for (let k = 0; k < 60 && x.g().oleada < 2; k++) x.correr(1, () => { x.j.jugador.pos = [...p]; golpear(x); }); expect(x.g().oleada).toBe(2);
    x.oye['jugador:caido']!(); expect(x.g().oleada).toBe(2); expect(x.objetos.size).toBe(0);
    p = ir(); x.correr(90, () => { x.j.jugador.pos = [...p]; golpear(x); }); expect([x.g().fugas, x.g().oleada]).toEqual([1, 0]); expect(x.cosas[r.num('base:esquirla')]).toBe(1); expect(hayFuga(x.g())).toBe(false); expect(x.objetos.size).toBe(0);
  });
});
