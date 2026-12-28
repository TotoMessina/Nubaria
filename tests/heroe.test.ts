import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Persona, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { armar, type Auxilio } from '../src/paquetes/heroe/auxilios';
import { DEL_ROL, MIRAN, PIDEN } from '../src/paquetes/heroe/frases';
import { sitiosDe } from '../src/paquetes/heroe/lugares';
import { amanecer, ayudar, dificultad, type Guardado, heroeDe, leer, NIVELES, nivelDe, nuevo, POR_DIA, RINDE, sospechar, SUBE, type Clase } from '../src/paquetes/heroe/reglas';
import { ROLES, type Rol } from '../src/paquetes/poderes/reglas';
import { parable } from '../src/paquetes/pueblo/caminos';
import { criaderos } from '../src/paquetes/supervivencia/criadero';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], pueblos = con.datos.vecindad as Poblado[];
m.indexar();
const s = r.sistemas.find((q) => q.id === 'heroe')!, sitios = new Map(ciudades.map((c) => [c.clave, sitiosDe(m, c)]));

type Nacido = { vida: number; seVa: boolean; r: object; cuerpo: { pos: Vec3 } };
/** Un juego con lo justo, parado en la plaza de una ciudad y con el traje puesto. */
const jugar = (c: Ciudad, d: Partial<Guardado> = {}, rol: Rol = 'centella') => {
  const t = pueblos.find((p) => claveDe(p) === c.clave)!, inter = new Set<Interactuable>(), golpes = new Set<Golpeable>(), nacidos: Nacido[] = [], dichos: string[] = [], emitidos: [string, Record<string, unknown>][] = [], poder = { rol, titulo: 'Centella' as string | null, puesto: true, nivel: 1, maximo: 0, cargar(n: number) { this.maximo += n; } };
  let oro = 0, dialogo: Dialogo | null = null;
  t.origen ??= t.centro; t.centro = c.centro;
  pueblosVecinos.lista = () => [{ t, corazones: 0 } as never];
  const lienzo = { width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }, nada = { hidden: false, innerHTML: '', append() {}, classList: { toggle() {} }, querySelector: () => ({ textContent: '', style: {} }) };
  (globalThis as { document?: unknown }).document = { createElement: (q: string) => (q === 'canvas' ? lienzo : nada), getElementById: () => null };
  const de: Vec3 = [c.centro[0] + 0.5, c.centro[1], c.centro[2] + 0.5];
  const j = {
    registro: r, mundo: m, islas: con.islas, archipielago: [0, 0], datos: { ciudades: [c], poderes: poder }, estado: 'juego', hora: 0.1, esNoche: false, jugador: { pos: de, vel: [0, 0, 0], get ojos() { return [j.jugador.pos[0], j.jugador.pos[1] + 1.6, j.jugador.pos[2]]; }, yaw: 0, enSuelo: true, montura: null }, interactuables: inter, golpeables: golpes,
    inventario: { sumar: (_: number, k: number) => { oro += k; } }, hablar: (x: Dialogo) => { dialogo = x; }, avisar: (x: string) => { dichos.push(x); }, guardar() {},
    eventos: { on() {}, emitir: (q: string, x: Record<string, unknown>) => { emitidos.push([q, x]); } }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} }, luces: new Set() },
  } as unknown as Juego;
  criaderos.set(j, { nacer: (_, pos) => { const x: Nacido = { vida: 6, seVa: false, r: {}, cuerpo: { pos } }; nacidos.push(x); return x as never; }, tirar() {}, flecha() {} });
  s.cargar!(j, { ...nuevo(), ...d }); s.iniciar!(j);
  const persona = (id: string, p: Partial<Persona> = {}) => { const q: Interactuable = { radio: 0.7, nombre: id, rotulo: '', centro: () => [j.jugador.pos[0] + 2, j.jugador.pos[1] + 1, j.jugador.pos[2]], alUsar() {}, persona: { id, semilla: 1, ...p } }; inter.add(q); return q; };
  return { j, inter, golpes, nacidos, dichos, emitidos, poder, persona, oro: () => oro, dialogo: () => dialogo, g: () => s.guardar!(j) as Guardado, correr: (seg: number, dt = 0.1) => { for (let k = 0; k < Math.round(seg / dt); k++) s.actualizar!(j, dt); } };
};
/** Un pedido de esa clase, probando hasta que toque. */
const pedir = (x: ReturnType<typeof jugar>, c: Ciudad, clase: Clase, rol: Rol = 'centella', dif = 1): Auxilio => {
  for (let k = 0; k < 60; k++) { const a = armar(x.j, c, sitios.get(c.clave)!, rol, dif, null, crearAzar(k + 1)); if (a?.clase === clase) return a; a?.liberar(); }
  throw new Error(`no sale ${clase} en ${c.cultura}`);
};
const seguir = (a: Auxilio, seg: number, cada: () => void = () => {}): boolean => { for (let k = 0; k < seg * 20; k++) { cada(); if (a.actualizar(0.05)) return true; } return false; };

describe('el renombre y el secreto', () => {
  it('sube de nivel una sola vez cada uno, y el misterio rinde más', () => {
    const a = nuevo(), b = { ...nuevo(), publica: true }; let juntas = 0;
    for (let k = 0; k < 200; k++) { if (ayudar(a, 'techo')) juntas++; ayudar(b, 'techo'); }
    expect(juntas).toBe(NIVELES.length - 1); expect(nivelDe(a)).toBe(NIVELES.length - 1); expect(a.renombre / b.renombre).toBeCloseTo(RINDE.secreta / RINDE.publica); expect(a.hechos.techo).toBe(200);
    expect(MIRAN.length).toBe(NIVELES.length); expect([0, 1, 2, 3, 4].map(dificultad)).toEqual([1, 1, 2, 3, 3]);
  });
  it('sospechan más si ven más, se olvida con los días, y al final se sabe', () => {
    const g = nuevo(); expect(sospechar(g, 0)).toBe(false); expect(g.sospecha).toBe(0); sospechar(g, 1); const uno = g.sospecha; sospechar(g, 9); expect(g.sospecha).toBe(uno * 4);
    const h = { ...g, saben: ['a', 'b'] }; amanecer(g); amanecer(h); expect(h.sospecha).toBeLessThan(g.sospecha);
    let n = 0; while (!sospechar(g, 3)) n++; expect(n).toBeGreaterThan(0); expect([g.publica, g.sospecha]).toEqual([true, 0]); expect(sospechar(g, 3)).toBe(false);
  });
  it('se guarda y se lee igual, y lo roto vuelve a cero', () => {
    const g: Guardado = { ...nuevo(), renombre: 30, mejor: 2, sospecha: 24, saben: ['x'], hoy: 3 }; expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
    for (const x of [null, 7, [], { renombre: 'x', saben: 3, hechos: null, mejor: NaN }]) expect(leer(x)).toEqual(nuevo());
  });
});

describe('los lugares', () => {
  it('toda ciudad tiene calles al aire libre y algún techo donde quedarse arriba', () => {
    expect(ciudades.length).toBeGreaterThan(0);
    for (const c of ciudades) {
      const { calles, techos } = sitios.get(c.clave)!; expect(calles.length, c.cultura).toBeGreaterThan(150); expect(techos.length, c.cultura).toBeGreaterThan(0);
      for (const { pos, alto } of techos) { expect(parable(m, ...pos)).toBe(true); expect(alto).toBeGreaterThanOrEqual(4); }
    }
  });
  it('cada rol recibe pedidos que puede resolver', () => {
    for (const c of ciudades) { const x = jugar(c); for (const rol of ROLES) for (let k = 0; k < 12; k++) { const a = armar(x.j, c, sitios.get(c.clave)!, rol, 3, null, crearAzar(k * 7 + 1)); expect(a, `${c.cultura} ${rol}`).toBeTruthy(); if (!SUBE[rol]) expect(a!.clase).not.toBe('techo'); a!.liberar(); } expect([x.inter.size, x.golpes.size]).toEqual([0, 0]); }
    for (const rol of ROLES) expect(DEL_ROL[rol].length).toBeGreaterThan(1);
  });
});

describe('los auxilios', () => {
  const c = ciudades[0]!;
  it('monstruos: aparecen al acercarse y termina cuando no queda ninguno', () => {
    const x = jugar(c), a = pedir(x, c, 'monstruos', 'centella', 3); x.j.jugador.pos = [a.pos[0] + 3, a.pos[1], a.pos[2]]; expect(a.actualizar(0.05)).toBe(false); expect(x.nacidos.length).toBe(4);
    x.nacidos[0]!.seVa = true; a.actualizar(0.05); expect(x.nacidos.length).toBe(5);
    for (const n of x.nacidos) n.vida = 0; expect(a.actualizar(0.05)).toBe(true); a.liberar();
  });
  it('ladrón: corre y se aleja, y se rinde al alcanzarlo o con un poder', () => {
    const x = jugar(c), a = pedir(x, c, 'ladron'), de = [...a.pos]; seguir(a, 4); expect(Math.hypot(a.pos[0] - de[0]!, a.pos[2] - de[2]!)).toBeGreaterThan(3);
    const b = [...x.golpes].find((q) => q.nombre === 'Ladrón')!; expect(b.hostil).toBe(true); b.alGolpear(x.j, [1, 0, 0], { dano: 1, empuje: 1, congela: 0 }); expect(a.actualizar(0.05)).toBe(true); a.festejar(); expect(x.golpes.size).toBe(0); a.liberar();
    const e = pedir(x, c, 'ladron'); x.j.jugador.pos = [...e.pos]; expect(e.actualizar(0.05)).toBe(true); e.liberar();
  });
  it('techo: hay que subir, cargarle y bajar hasta la calle', () => {
    const x = jugar(c), a = pedir(x, c, 'techo'), arriba = [...a.pos] as Vec3; x.j.jugador.pos = arriba; expect(seguir(a, 1)).toBe(false);
    [...x.inter].find((q) => q.rotulo.startsWith('Ayudar'))!.alUsar(x.j); expect(seguir(a, 1)).toBe(false); expect(a.que).toContain('Bajá');
    x.j.jugador.pos = [...a.pos]; (x.j.jugador as { enSuelo: boolean }).enSuelo = false; expect(seguir(a, 1)).toBe(false); (x.j.jugador as { enSuelo: boolean }).enSuelo = true; expect(seguir(a, 1)).toBe(true); a.festejar();
    const q = [...x.inter].find((y) => y.rotulo.startsWith('Hablar'))!; a.despedir(0.05); expect(Math.hypot(q.centro()[0] - x.j.jugador.pos[0], q.centro()[2] - x.j.jugador.pos[2])).toBeLessThan(2); a.liberar(); expect(x.inter.size).toBe(0);
  });
  it('incendio: se apaga a mano o con un poder, uno por uno', () => {
    const x = jugar(c), a = pedir(x, c, 'incendio', 'iman', 2), l = [...x.golpes]; expect(l.length).toBeGreaterThan(1); l[0]!.alGolpear(x.j, [0, 0, 1], { dano: 1, empuje: 0, congela: 0 }); expect(a.actualizar(0.05)).toBe(false); expect(a.que).toContain('1 de');
    for (const q of [...x.inter]) if (q.nombre === 'Fuego') q.alUsar(x.j); expect(a.actualizar(0.05)).toBe(true); expect([x.golpes.size, x.j.render.luces.size]).toEqual([0, 0]); a.liberar(); expect(x.inter.size).toBe(0);
  });
});

describe('la vida con traje', () => {
  const c = ciudades[0]!, lugar = () => r.lugares.find((l) => l.id === 'heroe')!;
  it('sólo piden auxilio a quien patrulla con el traje, y si no llega a tiempo no pierde nada', () => {
    const x = jugar(c); x.poder.puesto = false; x.correr(60); expect(lugar().lista(x.j)).toEqual([]);
    const y = jugar(c); y.correr(40); expect(lugar().lista(y.j).length).toBe(1); expect(y.dichos.some((d) => Object.values(PIDEN).some((p) => p.grita.some((q) => d.includes(q))))).toBe(true);
    y.j.jugador.pos = [...y.j.jugador.pos.slice(0, 1), 900, 0] as Vec3; y.correr(0.2); expect(lugar().lista(y.j)).toEqual([]); expect([y.g().renombre, y.g().hoy, y.oro()]).toEqual([0, 1, 0]);
  });
  const salvar = (d: Partial<Guardado>, puesto = true) => { const x = jugar(c, d, 'iman'); for (let k = 0; k < 400 && !lugar().lista(x.j).length; k++) x.correr(0.1); x.poder.puesto = puesto; for (let k = 0; k < 40 && lugar().lista(x.j).length; k++) { const p = lugar().lista(x.j)[0]!.pos; x.j.jugador.pos = [...p] as Vec3; x.correr(0.1); for (const n of x.nacidos) n.vida = 0; for (const q of [...x.golpes]) q.alGolpear(x.j, [0, 0, 1], { dano: 9, empuje: 0, congela: 0 }); } return x; };
  it('en secreto suma renombre y no fama; a la vista de todos, las dos cosas y propina', () => {
    const a = salvar({}), fama = (x: typeof a) => x.emitidos.filter(([q, e]) => q === 'fama' && !e.unica).length; expect([a.g().renombre, fama(a), a.oro(), a.poder.maximo]).toEqual([RINDE.secreta, 0, 0, 25]);
    const b = salvar({ publica: true }); expect([b.g().renombre, fama(b)]).toEqual([RINDE.publica, 1]); expect(b.oro()).toBeGreaterThan(0);
    const d = salvar({ publica: true }, false); expect([d.g().renombre, fama(d)]).toEqual([0, 1]);
  });
  it('cambiarse delante de alguien levanta sospechas; a solas o ante quien lo sabe, no', () => {
    const x = jugar(c); x.correr(0.2); x.poder.puesto = false; x.correr(0.2); expect(x.g().sospecha).toBe(0);
    const q = x.persona('ciudad:1'); x.poder.puesto = true; x.correr(0.2); expect(x.g().sospecha).toBeGreaterThan(0); const era = x.g().sospecha;
    x.g().saben.push('0,0:ciudad:1'); x.poder.puesto = false; x.correr(0.2); expect(x.g().sospecha).toBe(era); x.inter.delete(q);
    x.persona('ciudad:2', { ocupado: true }); x.poder.puesto = true; x.correr(0.2); expect(x.g().sospecha).toBe(era);
    const y = jugar(c, { sospecha: 95 }); y.persona('ciudad:1'); y.correr(0.1); expect(heroeDe(y.j)!.oculto).toBe(true); y.poder.puesto = false; y.correr(0.1); expect(y.g().publica).toBe(true); y.poder.puesto = true; expect(heroeDe(y.j)!.oculto).toBe(false);
  });
  it('sacarse la máscara es una decisión: aparece con renombre y pide confirmar', () => {
    const v = pueblosVecinos.lista()[0]!, ver = (d: Partial<Guardado>) => { const x = jugar(c, d); return { x, o: pueblosVecinos.charla!(x.j, pueblosVecinos.lista()[0]!).find((q) => q.texto === 'Sacarme la máscara') }; }; expect(v).toBeTruthy();
    expect(ver({}).o).toBeUndefined(); expect(ver({ renombre: 60, publica: true }).o).toBeUndefined();
    const { x, o } = ver({ renombre: 60 }); o!.accion!(); expect(x.g().publica).toBe(false); x.dialogo()!.opciones[1]!.accion!(); expect(x.g().publica).toBe(true); expect(x.emitidos.some(([q, e]) => q === 'fama' && e.unica === 'heroe:cara')).toBe(true);
  });
  it('la charla de los pueblos suma lo de todos: misiones, auxilios y poderes', () => {
    const x = jugar(c), textos = () => pueblosVecinos.charla!(x.j, pueblosVecinos.lista()[0]!).map((q) => q.texto), antes = textos(); expect(antes).toContain('¿Hay alguna misión?'); expect(antes).toContain('¿Todo tranquilo por acá?');
    x.poder.puesto = false; expect(textos()).not.toContain('¿Todo tranquilo por acá?');
  });
  it('hay un tope por día', () => { const x = jugar(c, { hoy: POR_DIA }); x.correr(120); expect(lugar().lista(x.j)).toEqual([]); });
});
