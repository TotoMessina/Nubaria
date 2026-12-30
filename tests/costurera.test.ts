import { beforeAll, describe, expect, it } from 'vitest';
import { Dotes } from '../src/motor/dotes';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { type Cual, dominiosDe } from '../src/paquetes/cosido/dominios';
import { type Cosido, HILO } from '../src/paquetes/cosido/tejido';
import { pideArco, propios, vestir } from '../src/paquetes/costurera/arcos';
import { buscar, type Claro, medir } from '../src/paquetes/costurera/claro';
import { amanecer, elegir, type Final, FINALES, type Guardado, leer, nuevo, pleitoDe, QUIERE, retazoDe, SENORES, votos } from '../src/paquetes/costurera/reglas';
import { sueltos } from '../src/paquetes/costurera/fiesta';
import { delVecino, recuerdo, RETAL, VECINOS } from '../src/paquetes/costurera/recuerdos';
import { hojas, type Vida } from '../src/paquetes/costurera/repaso';
import { personajes } from '../src/paquetes/habitantes/personajes';
import { CUENTA, HEBRA, OPINA, PLEITOS } from '../src/paquetes/costurera/textos';
import { aplicar } from '../src/paquetes/habilidades/ramas';
import { buscarSitio, cruces } from '../src/paquetes/nadie/reglas';
import { alcanzar, celdaDe } from '../src/paquetes/pueblo/caminos';
import { charlas, nuevo as deSenores, RIVALIDADES, senoresDe, TODOS } from '../src/paquetes/senores/reglas';
import type { Guardado as Confianza } from '../src/paquetes/senores/reglas';
import type { Trazado } from '../src/paquetes/senores/trazado';

const r = crearRegistro(paquetes), ORO = 'costurera:hilo-oro', hilo = r.num(HILO), oro = r.num(ORO);
const OCHO = dominiosDe('cosido').map((d) => d.id).filter((d) => d !== 'costura');
let m: Mundo, datos: Record<string, unknown>, arcos: number[], claro: Claro;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
beforeAll(() => {
  const nada = (): unknown => ({ style: {}, classList: { toggle() {} }, querySelector: nada, append() {} });
  (globalThis as { document?: unknown }).document ??= { createElement: nada, getElementById: () => null };
  ({ mundo: m, datos } = generar(r, 7, 'cosido'));
  m.indexar();
  arcos = datos.arcos as number[];
  claro = buscar(m, datos.cosido as Cosido, (datos.senores as Trazado).sedes.costura!, () => false)!;
}, 270_000);

describe('las reglas del final', () => {
  it('cada señor da una hebra y tiene una opinión, y cada final tiene quien lo quiera', () => {
    expect(SENORES).toHaveLength(12); expect(OCHO).toHaveLength(8);
    for (const d of SENORES) { expect(HEBRA[d], d).toBeTruthy(); expect(OPINA[d], d).toBeTruthy(); expect(FINALES).toContain(QUIERE[d]); }
    for (const f of FINALES) { expect(votos(f).length).toBeGreaterThan(1); expect(CUENTA[f].pasa.length).toBeGreaterThan(1); }
    for (const q of RIVALIDADES) expect(PLEITOS.filter((p) => p.entre === q.id), q.id).toHaveLength(2);
    // En un mundo de nueve dominios salen los de siempre, en el mismo orden.
    expect([0, 1, 7, 8].map((dias) => pleitoDe({ ...nuevo(), dias }, OCHO).entre)).toEqual(['corona-voltaje', 'escarcha-canon', 'palmares-noche', 'corona-voltaje']);
  });
  it('el premio grande es uno solo, cada final paga una vez y cambiar no repite lo del día', () => {
    const g = nuevo();
    expect(elegir(g, 'dejar')).toEqual({ estrena: true, paga: 120 }); g.cobrado = true;
    expect(elegir(g, 'gobernar')).toEqual({ estrena: true, paga: 30 }); expect(g.cobrado).toBe(true);
    expect(elegir(g, 'dejar')).toEqual({ estrena: false, paga: 0 });
    amanecer(g); expect([g.cobrado, g.dias]).toEqual([false, 1]);
    const salen = new Set<Cual>(); for (let i = 0; i < 8; i++) { salen.add(retazoDe(g, OCHO)); amanecer(g); } expect(salen.size).toBe(8);
  });
  it('lee partidas viejas o rotas', () => {
    for (const d of [undefined, null, 3, {}, { fase: 9, hebras: ['nadie', 'costura'], sitio: [1, 'x', 2], eleccion: 'romper', dias: -4 }]) expect(leer(d)).toEqual(nuevo());
    const g: Guardado = { ...nuevo(), fase: 2, hebras: [...OCHO], sitio: [1, 2, 3], conocida: true, dias: 3 }; elegir(g, 'descoser');
    expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
  });
});

describe('los arcos', () => {
  it('se sueltan, se doran y vuelven exactamente a como estaban, sin anotar ningún cambio', () => {
    const antes = m.celdas.slice(), mios = propios(m, arcos, hilo);
    expect(mios.length).toBeGreaterThan(2000);
    const t = performance.now(); vestir(m, mios, pideArco('descoser', hilo, oro)); console.log('arcos', mios.length, 'en', (performance.now() - t).toFixed(0), 'ms');
    expect(mios.every((i) => !m.celdas[i])).toBe(true); expect(m.cambios.size).toBe(0);
    vestir(m, mios, pideArco('gobernar', hilo, oro)); expect(mios.every((i) => m.celdas[i] === oro)).toBe(true);
    vestir(m, mios, pideArco('dejar', hilo, oro)); expect(m.celdas.every((v, i) => v === antes[i])).toBe(true);
    expect(m.cambios.size).toBe(0);
  });
  it('lo que tocó quien juega se respeta', () => {
    const mios = propios(m, arcos, hilo), [a, b] = [mios[10]!, mios[400]!];
    m.cambiar(...m.posicion(a), 0); m.cambiar(...m.posicion(b), r.num('base:tabla'));
    vestir(m, mios, 0); vestir(m, mios, hilo);
    expect([m.celdas[a], m.celdas[b]]).toEqual([0, r.num('base:tabla')]);
    expect(propios(m, arcos, hilo)).toHaveLength(mios.length - 2);
    for (const i of [a, b]) { m.cambiar(...m.posicion(i), hilo); m.cambios.delete(i); }
  });
  it('descosido, se sigue llegando a pie a los nueve dominios', () => {
    const mios = propios(m, arcos, hilo), c = datos.cosido as Cosido, casa = c.tela.casa;
    vestir(m, mios, 0);
    const y = m.cima(casa.x + 3, casa.z + 3), l = alcanzar(m, celdaDe(m, [casa.x + 3.5, y + 1, casa.z + 3.5])!, 900_000).lugares, van = new Set<Cual>();
    for (const p of l) if (c.tela.en(p[0], p[2]).borde > 14) { const d = c.dominioEn(p[0], p[2]); if (d) van.add(d.id); }
    vestir(m, mios, hilo);
    expect([...van].sort()).toEqual(['costura', ...OCHO].sort());
  }, 120_000);
});

describe('el claro', () => {
  it('en un mundo de nueve también hay lugar para el agujero de Nadie, y la aguja entra igual', () => {
    const c = datos.cosido as Cosido, sede = (datos.senores as Trazado).sedes.costura!, q = buscarSitio(m, sede, (x, z) => c.dominioEn(x, z)?.id === 'costura')!; expect(q.ruta.length).toBeGreaterThan(90); expect(cruces(q.ruta).length).toBeGreaterThan(2);
    expect(buscar(m, c, sede, (x, z) => Math.hypot(q.sitio[0] - x, q.sitio[2] - z) < 16)).toBeTruthy();
  });
  it('queda en La Costura, cerca de Retal, con lugar para los ocho', () => {
    const { centro, puestos, suya } = claro, c = datos.cosido as Cosido;
    expect(c.dominioEn(centro[0], centro[2])?.id).toBe('costura'); expect(plano(centro, (datos.senores as Trazado).sedes.costura!)).toBeLessThan(136);
    const l = new Set(alcanzar(m, centro, 900).lugares.map(String));
    for (const p of [...puestos, suya]) expect(l.has(String(p))).toBe(true);
    for (const [i, p] of puestos.entries()) for (const q of puestos.slice(i + 1)) expect(plano(p, q)).toBeGreaterThan(2.4);
    expect(medir(m, centro)).toEqual(claro);
  });
});

/** Una partida de mentira con los señores de verdad. */
const partida = (g: Partial<Guardado> = {}, puntos = 30, faros = true) => {
  let d: Dialogo | null = null;
  const bolsa: Record<string, number> = { 'base:moneda': 50 }, dicho: string[] = [], hazanas: string[] = [], sis = ['costurera', 'fronteras', 'senores'].map((id) => r.sistemas.find((s) => s.id === id)!), [yo, , sen] = sis as [(typeof sis)[0], (typeof sis)[0], (typeof sis)[0]];
  const jugador = { pos: [0, 0, 0] as Vec3, vel: [0, 0, 0] as Vec3, yaw: 0, enSuelo: true, montura: null as unknown, liberar() {}, dotes: new Dotes(), get ojos(): Vec3 { return [this.pos[0], this.pos[1] + 1.55, this.pos[2]]; } };
  const j = {
    registro: r, mundo: m, datos: { ...datos } as Record<string, unknown>, dimension: null, hora: 0.1, esNoche: false, creativo: false, soloCubre: false, estado: 'juego', interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador, dotes: jugador.dotes,
    esBloque: () => faros,
    inventario: { cuentaDe: (id: string) => bolsa[id] ?? 0, gastar: (n: number, k = 1) => { const { id } = r.def(n); if ((bolsa[id] ?? 0) < k) return false; bolsa[id]! -= k; return true; }, sumar: (n: number, k: number) => { const { id } = r.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {}, eventos: { emitir: (t: string, x: { id: string }) => { if (t === 'hazana') hazanas.push(x.id); }, on() {} }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} }, luces: new Set() },
  };
  const juego = j as unknown as Juego;
  const abrir = () => {
    sen.cargar!(juego, { ...deSenores(), puntos: Object.fromEntries(TODOS.map((x) => [x, puntos])), conocidos: [...TODOS] }); yo.cargar!(juego, { ...nuevo(), ...g });
    for (const s of sis) s.iniciar!(juego);
  };
  abrir();
  const fijos = j.interactuables.size;
  const p = {
    /** Con quién se puede hablar en el claro, sin contar los pasos de los faros. */
    aca: () => j.interactuables.size - fijos, j, juego, bolsa, dicho, hazanas, g: () => yo.guardar!(juego) as Guardado, conf: () => sen.guardar!(juego) as Confianza, d: () => d!,
    pasar: (seg: number, dt = 0.05) => { for (let t = 0; t < seg; t += dt) yo.actualizar!(juego, dt); },
    amanece() { j.hora = 0.9; yo.actualizar!(juego, 0.05); j.hora = 0.05; yo.actualizar!(juego, 0.05); },
    elegir: (t: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(t)); if (!o || o.apagada) return false; o.accion?.(); return true; },
    /** Lo que este paquete suma a la charla con un señor. */
    con(c: Cual) { d = { nombre: '', color: '#fff', parrafos: [], opciones: [...charlas].flatMap((f) => f(juego, c, 'Alguien', () => {})) }; },
    ir(a: Readonly<Vec3>) { jugador.pos = [a[0] + 0.5, a[1], a[2] + 0.5]; },
    ella() { [...j.interactuables].find((i) => i.nombre === 'La Costurera')!.alUsar(juego); },
    /** Pide un final, da la vuelta a la ronda y espera a que termine. */
    hacer(f: Final) {
      p.ella(); if (p.g().eleccion) p.elegir('Cambiar de idea');
      expect(p.elegir(CUENTA[f].nombre)).toBe(true); expect(p.elegir('Decidido')).toBe(true);
      for (const q of claro.puestos) { p.ir(q); p.pasar(0.1); }
      expect(p.g().eleccion).not.toBe(f);
      p.ir(claro.centro); d = null; p.pasar(6);
      expect(p.g().eleccion).toBe(f);
    },
  };
  return p;
};
const lista = (puntos = 30) => { const p = partida({ fase: 2, hebras: [...OCHO], sitio: claro.centro }, puntos); p.ir(claro.centro); p.pasar(0.6); return p; };
const limpiar = () => { vestir(m, arcos.filter((i) => [0, hilo, oro].includes(m.celdas[i]!)), hilo); };

describe('en una partida', () => {
  it('Retal cuenta la historia, los señores dan su hebra si abren la puerta, y recién con todo cae la aguja', () => {
    const p = partida({}, 10, false);
    p.con('selva'); expect(p.d().opciones.some((o) => o.texto.includes('hebra'))).toBe(false);
    p.con('costura'); expect(p.elegir('¿Quién cosió')).toBe(true); expect(p.elegir('Voy a juntar')).toBe(true); expect(p.g().fase).toBe(1);
    p.con('selva'); expect(p.elegir('Pedir una hebra')).toBe(false);
    p.conf().puntos.selva = 20; p.con('selva'); expect(p.elegir('Pedir una hebra')).toBe(true); expect(p.g().hebras).toEqual(['selva']);
    // Dada, no se pierde aunque después se enoje.
    p.conf().puntos.selva = -80; for (const d of OCHO) if (d !== 'selva') { p.conf().puntos[d] = 25; p.con(d); expect(p.elegir('Pedir una hebra'), d).toBe(true); }
    p.con('costura'); p.elegir('Las hebras'); expect(p.elegir('Llamar')).toBe(false);
    p.conf().pasos = (datos.senores as Trazado).pasos.map((x) => x.dominio);
    const nota = r.notas.find((n) => n.id === 'costurera')!; expect(nota.renglones(p.juego)[0]).toMatchObject({ listo: true });
    p.con('costura'); p.elegir('Las hebras'); expect(p.elegir('Llamar')).toBe(true);
    expect(p.g().fase).toBe(2); expect(p.g().sitio).toBeTruthy(); expect(r.lugares.find((l) => l.id === 'costurera')!.lista(p.juego)).toHaveLength(1);
  });
  it('en la asamblea están los ocho y ella; irse por la mitad no decide nada', () => {
    const p = lista(); expect(p.aca()).toBe(9);
    p.ella(); expect(p.d().parrafos.length).toBe(3); expect(p.elegir('Descoser')).toBe(true); p.elegir('Decidido');
    for (const q of claro.puestos.slice(0, 4)) { p.ir(q); p.pasar(0.1); }
    p.j.jugador.pos = [claro.centro[0] + 40, claro.centro[1], claro.centro[2]]; p.pasar(0.2);
    expect(p.g().eleccion).toBeNull(); expect(p.dicho.at(-1)).toContain('No pasó nada'); expect(p.aca()).toBe(9);
    p.j.jugador.pos = [claro.centro[0] + 150, 0, claro.centro[2]]; p.pasar(0.2); expect(p.aca()).toBe(0);
  });
  it('descoser: se van los arcos, quedan ocho puertas de ida y vuelta y no hay más batallas', () => {
    const p = lista(), antes = p.conf().puntos.selva, mios = propios(m, arcos, hilo); p.hacer('descoser');
    expect(mios.every((i) => !m.celdas[i])).toBe(true); expect(m.cambios.size).toBe(0);
    expect([p.bolsa['base:moneda'], p.bolsa['costurera:alfiletero'], p.conf().puntos.selva - antes]).toEqual([170, 1, 8]);
    expect(p.hazanas).toEqual(['costurera:descoser']); expect(p.j.dotes.salto).toBeCloseTo(1.12);
    expect(p.aca()).toBe(9);
    for (const [i, d] of OCHO.entries()) {
      p.ir(claro.centro); p.pasar(0.2); p.ir(claro.puestos[i]!); p.pasar(0.1);
      const s = senoresDe(p.juego)!.sitio(d)!, u = p.j.jugador.pos;
      expect(plano(u, [s[0] + 0.5, 0, s[2] + 0.5]), d).toBeLessThan(6); expect(celdaDe(m, u), d).toBeTruthy();
      p.con(d); expect(p.elegir('Volver a la aguja'), d).toBe(true);
      expect(plano(p.j.jugador.pos, claro.centro)).toBeLessThan(5); p.pasar(0.7); expect(plano(p.j.jugador.pos, claro.centro), d).toBeLessThan(5);
    }
    const f = r.sistemas.find((s) => s.id === 'fronteras')!;
    for (let i = 0; i < 8; i++) { p.j.hora = 0.9; f.actualizar!(p.juego, 0.05); p.j.hora = 0.05; f.actualizar!(p.juego, 0.05); }
    expect((f.guardar!(p.juego) as { faltan: unknown }).faltan).toBeNull();
    limpiar();
  });
  it('al abrir la partida, los arcos quedan como se eligió', () => {
    const mios = propios(m, arcos, hilo);
    partida({ fase: 2, eleccion: 'gobernar', sitio: claro.centro, premiados: ['gobernar'] });
    expect(mios.every((i) => m.celdas[i] === oro)).toBe(true); expect(m.cambios.size).toBe(0); limpiar();
  });
  it('dejar: el mapa no cambia y hay un retazo por día', () => {
    const antes = m.celdas.slice(), p = lista(); p.hacer('dejar');
    expect(m.celdas.every((v, i) => v === antes[i])).toBe(true); expect(p.j.dotes.cuida).toBeCloseTo(0.12); expect(p.conf().treguas).toEqual([]);
    const o = p.bolsa['base:moneda']!; p.ella(); expect(p.elegir('Recibir el retazo')).toBe(true); expect(p.bolsa['base:moneda']).toBe(o + 10);
    p.ella(); expect(p.elegir('Recibir el retazo')).toBe(false); p.amanece(); p.ella(); expect(p.elegir('Recibir el retazo')).toBe(true);
  });
  it('gobernar: arcos de oro, tregua entre todos, tributo y un pleito por día', () => {
    const p = lista(), mios = propios(m, arcos, hilo); p.hacer('gobernar');
    expect(mios.every((i) => m.celdas[i] === oro)).toBe(true); expect(p.conf().treguas).toHaveLength(4); expect(p.j.dotes.alcance).toBe(1);
    aplicar(p.juego.dotes, {}); expect(p.j.dotes.alcance).toBe(1);
    const o = p.bolsa['base:moneda']!; p.ella(); p.elegir('Recibir el tributo'); expect(p.bolsa['base:moneda']).toBe(o + 32); p.ella(); expect(p.elegir('Recibir el tributo')).toBe(false);
    const { corona, voltaje } = p.conf().puntos; p.ella(); p.elegir('Escuchar'); expect(p.elegir('Darle la razón a la Corona')).toBe(true);
    expect([p.conf().puntos.corona - corona, p.conf().puntos.voltaje - voltaje]).toEqual([5, -3]); p.ella(); expect(p.elegir('Escuchar')).toBe(false);
    p.amanece(); p.ella(); p.elegir('Escuchar'); expect(p.elegir('Partir')).toBe(true); expect(p.bolsa['base:moneda']).toBe(o + 20);
    limpiar();
  });
  it('se puede cambiar de idea: vuelven los ocho, el don se reemplaza y el premio grande no se repite', () => {
    const p = lista(); p.hacer('descoser'); p.hacer('dejar');
    expect(propios(m, arcos, hilo).length).toBeGreaterThan(2000); expect([p.j.dotes.salto, p.j.dotes.cuida]).toEqual([1, 0.12]);
    expect(p.bolsa['base:moneda']).toBe(200); expect(p.bolsa['costurera:alfiletero']).toBe(1);
    p.hacer('descoser'); expect(p.bolsa['base:moneda']).toBe(200); expect(p.g().premiados).toHaveLength(2);
    limpiar();
  });
  it('en creativo no hay asamblea ni don, y en las islas no pasa nada', () => {
    const p = partida({ fase: 2, sitio: claro.centro }); p.j.creativo = true; p.ir(claro.centro); p.pasar(1); expect(p.aca()).toBe(0);
    const q = partida(); delete q.j.datos.cosido; r.sistemas.find((s) => s.id === 'costurera')!.iniciar!(q.juego); q.pasar(1); expect(q.j.datos.costurera).toBeUndefined();
  });
});

describe('la fiesta', () => {
  const NADA: Vida = { dia: 0, final: 'dejar', historias: 0, quedan: 8, faros: [0, 5], nadie: null, abiertos: 0, alianzas: 0, conocidos: 0, amigos: 0, trabajos: {}, golpes: 0, hitos: [], heroe: null, casas: 0, negocios: 0, pueblos: [], vecinos: 0, pareja: null, hijos: [], rango: 0, castillo: 0, fama: { nivel: 0, puntos: 3 } };
  it('cada señor tiene un recuerdo de su historia y otro de haberte conocido, y remata según el final', () => {
    const vistos = new Set<string>();
    for (const [i, d] of SENORES.entries()) for (const historia of [true, false]) {
      const l = recuerdo(d, i, { historia, final: 'dejar', nivel: 1 });
      expect(l, d).toHaveLength(2); expect(l.join()).not.toContain('undefined'); vistos.add(l[0]!);
      for (const final of FINALES) expect(recuerdo(d, i, { historia, final, nivel: 1 })[1]).not.toBe(recuerdo(d, i, { historia, final: final === 'dejar' ? 'gobernar' : 'dejar', nivel: 1 })[1]);
    }
    expect(vistos.size).toBe(24); for (const f of FINALES) expect(RETAL[f].length).toBeGreaterThan(1);
    expect(recuerdo('corona', 0, { historia: true, final: 'dejar', nivel: 3 })).toHaveLength(3); expect(recuerdo('corona', 0, { historia: true, final: 'dejar', nivel: -1 })).toHaveLength(3);
  });
  it('los vecinos vienen sólo si se hizo algo por ellos, y se acuerdan de lo último', () => {
    const misiones = new Set(personajes.flatMap((p) => p.misiones.map((q) => q.id)));
    expect(Object.keys(VECINOS).sort()).toEqual(personajes.map((p) => p.id).sort());
    for (const [id, v] of Object.entries(VECINOS)) { expect(delVecino(id, () => false, false)).toBeNull(); for (const [e] of v.por) { expect(misiones.has(e), e).toBe(true); expect(delVecino(id, (x) => x === e, false)).toHaveLength(2); } }
    expect(delVecino('tila', () => false, true)).toHaveLength(2); expect(delVecino('ormo', () => false, true)).toBeNull();
    expect(delVecino('ormo', () => true, false)![0]).toContain('jabalí');
  });
  it('el libro cuenta sólo lo que se hizo, en singular y en plural', () => {
    expect(hojas(NADA).map((h) => h.titulo)).toEqual(['El mundo']); expect(hojas(NADA)[0]!.renglones).toHaveLength(1);
    const todo = hojas({ ...NADA, dia: 40, historias: 1, faros: [5, 5], nadie: { destino: 'cosido', nombre: 'Lázaro' }, amigos: 2, conocidos: 1, trabajos: { reparto: 7, caza: 1 }, hitos: ['dragon', 'asedio'], heroe: { nivel: 1, publica: false }, casas: 1, pueblos: ['Alba', 'Sur'], vecinos: 9, pareja: 'Nela', hijos: ['Ío', 'Bruno'], rango: 2, castillo: 1, fama: { nivel: 2, puntos: 95 } });
    expect(todo).toHaveLength(4);
    const l = todo.flatMap((h) => h.renglones.map((x) => `${x.cuanto ?? ''} ${x.que}`.trim()));
    for (const t of ['40 días en Nubaria', '1 historia terminada', '5 faros encendidos: no queda ninguno a oscuras', '1 persona conocida', '7 paquetes entregados', '1 cacería cumplida', '1 casa a tu nombre', '9 vecinos en Alba y Sur', 'Vieron crecer a Ío y Bruno', 'La Corona te nombró caballero']) expect(l).toContain(t);
    expect(l.join()).not.toMatch(/undefined|NaN/);
  });
  it('en el claro hay lugar para los que no son señores, sin pisarse', () => {
    const l = sueltos(m, claro, 9); expect(l.length).toBeGreaterThanOrEqual(7);
    const estan = [...claro.puestos, claro.suya]; for (const [i, p] of l.entries()) for (const q of [...estan, ...l.slice(i + 1)]) expect(plano(p, q)).toBeGreaterThan(1.5);
  });
  const lista2 = () => {
    const p = lista(), idas: string[] = [], bailan: string[] = [], habla: Record<string, () => void> = {};
    p.j.datos.vecinos = { lista: () => [{ id: 'tila', nombre: 'Tila' }, { id: 'ormo', nombre: 'Ormo' }], invitar: (id: string, a: { habla(j: Juego): void } | null) => { idas.push(`${id}:${a ? 'viene' : 'vuelve'}`); if (a) habla[id] = () => a.habla(p.juego); }, bailar: (id: string) => bailan.push(id) };
    p.j.datos.encargos = { hecho: (id: string) => id === 'tila-lena' };
    return { p, idas, bailan, habla };
  };
  it('después del final vienen todos, cada uno cuenta lo suyo, se brinda una vez y se van', () => {
    const { p, idas, bailan, habla } = lista2(), cambios = m.cambios.size; p.hacer('dejar');
    expect(p.elegir('Que empiece la fiesta')).toBe(true); expect(p.j.datos.costurera).toMatchObject({ deFiesta: true });
    expect(idas).toContain('tila:viene'); expect(idas).not.toContain('ormo:viene');
    // Ella, los ocho, Retal y Trina.
    expect(p.aca()).toBe(11); p.pasar(1);
    const invitados = [...p.j.interactuables].filter((i) => plano(i.centro(), claro.centro) < 12 && !['La Costurera', 'Trina Laúd'].includes(i.nombre ?? '')); expect(invitados).toHaveLength(9);
    for (const i of invitados) { i.alUsar(p.juego); expect(p.d().parrafos.length).toBeGreaterThan(1); expect(p.elegir('Yo también me acuerdo')).toBe(true); }
    invitados[0]!.alUsar(p.juego); expect(p.elegir('Yo también me acuerdo')).toBe(false); expect(p.elegir('Contámelo otra vez')).toBe(true); p.elegir('Linda historia');
    p.ella(); expect(p.d().parrafos.join()).toContain('9 de 10');
    habla.tila!(); p.elegir('Yo también'); expect(bailan).toEqual(['tila']); expect(p.dicho.at(-1)).toContain('Ya los escuchaste a todos');
    p.ella(); expect(p.elegir('Cambiar de idea')).toBe(false); expect(p.elegir('Brindar')).toBe(true);
    expect(p.g().brindado).toBe(true); expect(p.bolsa['feria:cohete']).toBe(6); expect(p.hazanas).toContain('costurera:fiesta'); p.pasar(9);
    p.ella(); expect(p.elegir('Brindar')).toBe(false); expect(p.elegir('Que se vayan')).toBe(true);
    expect(p.j.datos.costurera).toMatchObject({ deFiesta: false }); expect(idas.at(-2)).toBe('tila:vuelve'); expect(p.aca()).toBe(1);
    // Se puede repetir, sin otro regalo; y alejarse la termina.
    p.ella(); expect(p.elegir('Hacer otra fiesta')).toBe(true); p.ella(); p.elegir('Brindar'); expect(p.bolsa['feria:cohete']).toBe(6);
    p.ir([claro.centro[0] + 70, claro.centro[1], claro.centro[2]]); p.pasar(0.2); expect(p.j.datos.costurera).toMatchObject({ deFiesta: false }); expect(p.j.render.luces.size).toBe(0);
    expect(m.cambios.size).toBe(cambios);
  });
  it('en una partida ya terminada también se puede, y las puertas de descoser vuelven', () => {
    const p = partida({ fase: 2, eleccion: 'descoser', sitio: claro.centro, premiados: ['descoser'] }); p.ir(claro.centro); p.pasar(0.6);
    const antes = p.aca(); p.ella(); expect(p.elegir('Hacer una fiesta con todos')).toBe(true); p.pasar(0.3);
    expect([...p.j.interactuables].some((i) => i.nombre?.startsWith('Puerta'))).toBe(false);
    p.ella(); p.elegir('Que se vayan'); expect(p.aca()).toBe(antes); limpiar();
  });
});
