import { beforeAll, describe, expect, it } from 'vitest';
import { Dotes } from '../src/motor/dotes';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CULTURAS, habla } from '../src/paquetes/ciudades';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import type { Habitante } from '../src/paquetes/ciudades/vida';
import { type Cual, dominiosDe } from '../src/paquetes/cosido/dominios';
import { type Cosido, HILO } from '../src/paquetes/cosido/tejido';
import { precioDe } from '../src/paquetes/fama/reglas';
import { aplicar } from '../src/paquetes/habilidades/ramas';
import { Persona } from '../src/paquetes/habitantes/persona';
import { alcanzar, celdaDe } from '../src/paquetes/pueblo/caminos';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { armar, frontera, sobre } from '../src/paquetes/senores/encargos';
import { abrirPaso, amanecer, amigoDe, BIENVENIDO, CONFIANZA, DONES, type Guardado, hayTregua, jurar, leer, mover, nivelDe, nuevo, pactarTregua, precioCon, pueden, RIVALIDADES, rivalDe, romper, senoresDe, TODOS, trabaDe } from '../src/paquetes/senores/reglas';
import { genteDe } from '../src/paquetes/senores/ropa';
import { VOCES } from '../src/paquetes/senores/textos';
import type { Trazado } from '../src/paquetes/senores/trazado';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes);
let m: Mundo, datos: Record<string, unknown>;
beforeAll(() => { ({ mundo: m, datos } = generar(r, 7, 'cosido')); }, 270_000);

/** La ciudad de un dominio, si tiene, y dónde está su señor. */
const DOMINIOS = dominiosDe('cosido'), DE_ACA = DOMINIOS.map((d) => d.id);
const ciudadDe = (d: Cual) => { const id = DOMINIOS.find((x) => x.id === d)!.ciudad; return id ? (datos.ciudades as Ciudad[]).find((c) => c.cultura === id) : undefined; };
const lugarDe = (d: Cual): Vec3 => { const c = ciudadDe(d); return c ? c.lugares[CULTURAS[c.cultura]!.roles.find((x) => x.id === 'custodia')!.puesto!]![0]! : (datos.senores as Trazado).sedes[d]!; };

describe('alianzas y rivales', () => {
  it('cada uno tiene un amigo y un rival, y el rival de mi amigo es amigo de mi rival', () => {
    for (const d of TODOS) {
      const a = amigoDe(d), b = rivalDe(d);
      if (d === 'costura') { expect([a, b]).toEqual([null, null]); continue; }
      expect(rivalDe(b!)).toBe(d); expect(amigoDe(a!)).toBe(d); expect(a).not.toBe(b);
      expect(rivalDe(a!)).toBe(amigoDe(b!));
    }
  });
  it('ayudar a uno acerca al amigo y aleja al rival, salvo que haya tregua', () => {
    const g = nuevo(), antes = { ...g.puntos };
    mover(g, 'corona', 10);
    expect([g.puntos.corona - antes.corona, g.puntos.escarcha - antes.escarcha, g.puntos.voltaje - antes.voltaje, g.puntos.costura - antes.costura]).toEqual([10, 5, -5, 0]);
    g.treguas.push('corona-voltaje');
    mover(g, 'corona', 10);
    expect(g.puntos.voltaje - antes.voltaje).toBe(-5);
  });
  it('se jura con confianza, nunca con los dos rivales, y romper cuesta caro', () => {
    const g = nuevo();
    expect(jurar(g, 'corona')).toBe(false);
    g.puntos.corona = CONFIANZA; g.puntos.voltaje = CONFIANZA;
    expect(jurar(g, 'corona')).toBe(true);
    expect(nivelDe(g, 'corona')).toBe(3);
    g.puntos.voltaje = 90;
    expect(trabaDe(g, 'voltaje')).toContain('rival');
    expect(jurar(g, 'voltaje')).toBe(false);
    romper(g, 'corona');
    expect(g.pactos).toEqual([]); expect(nivelDe(g, 'corona')).toBeLessThan(1);
    expect(trabaDe(g, 'costura')).toBeTruthy();
  });
  it('una alianza se cae sola si dejan de abrirte la puerta', () => {
    const g = nuevo(); g.puntos.corona = CONFIANZA; jurar(g, 'corona');
    expect(mover(g, 'corona', BIENVENIDO - g.puntos.corona)).toEqual([]);
    expect(mover(g, 'corona', -1)).toEqual(['corona']);
    expect(g.pactos).toEqual([]);
  });
  it('con una tregua se puede jurar con los dos', () => {
    const g = nuevo(), p = RIVALIDADES[0]!;
    expect(pactarTregua(g, p)).toBe(false);
    g.puntos.corona = g.puntos.voltaje = CONFIANZA;
    expect(pueden(g, p)).toBe(true); expect(pactarTregua(g, p)).toBe(true); expect(pueden(g, p)).toBe(false);
    expect(hayTregua(g, 'corona') && hayTregua(g, 'voltaje') && !hayTregua(g, 'selva')).toBe(true);
    expect(jurar(g, 'corona') && jurar(g, 'voltaje')).toBe(true);
  });
  it('se llega a una tregua ayudando a los dos de a uno por día', () => {
    const g = nuevo(); let dias = 0;
    while (!pueden(g, RIVALIDADES[0]!) && dias < 60) { mover(g, 'corona', 10); mover(g, 'voltaje', 10); amanecer(g); dias++; }
    expect(dias).toBeGreaterThan(2); expect(dias).toBeLessThan(12);
  });
  it('el enojo se pasa, el faro suma una vez y los precios van de caro a barato', () => {
    const g = nuevo(); g.puntos.noche = -60;
    for (let i = 0; i < 70; i++) amanecer(g);
    expect(g.puntos.noche).toBe(0);
    expect(abrirPaso(g, 'noche')).toBe(true); expect(abrirPaso(g, 'noche')).toBe(false); expect(g.puntos.noche).toBe(12);
    const p = ([-2, -1, 0, 1, 2, 3] as const).map((n) => precioCon(100, n));
    expect(p).toEqual([...p].sort((a, b) => b - a)); expect(p[2]).toBe(100);
  });
  it('lee partidas viejas o rotas', () => {
    expect(leer(undefined)).toEqual(nuevo());
    expect(leer({ puntos: { corona: 'x', selva: 900 }, pactos: ['nadie', 'selva', 'selva'], treguas: ['a-b'], encargo: { de: 'nadie' } })).toMatchObject({ pactos: ['selva'], treguas: [], encargo: null, puntos: { corona: 8, selva: 100 } });
    const g = nuevo(); g.pactos.push('tinta'); expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
  });
});

describe('los señores', () => {
  it('todo lo que piden y dan existe y vale menos de lo que pagan, sin regalar plata', () => {
    for (const d of TODOS) {
      const v = VOCES[d];
      for (const [id, n, paga] of v.pide) { expect(r.existe(id), id).toBe(true); const [lote, soles] = PRECIOS[id]!; expect(paga, `${d}: ${id}`).toBeGreaterThanOrEqual((n / lote) * soles); expect(paga, `${d}: ${id}`).toBeLessThan((n / lote) * soles + 20); }
      for (const [id, n] of v.da) { expect(r.existe(id), id).toBe(true); const [lote, soles] = PRECIOS[id]!; expect((n / lote) * soles, `${d}: ${id}`).toBeLessThan(8); }
      expect(!!v.faro).toBe(!!dominiosDe('tapiz').find((x) => x.id === d)!.faro);
      if (d !== 'costura') { expect(DONES[d]).toBeTruthy(); expect(v.jura && v.rompe && v.tributo && v.patrulla.nombre && v.pendon).toBeTruthy(); }
    }
  });
  it('los que no tienen ciudad tienen sede en su dominio, y se llega caminando desde afuera', () => {
    const { sedes } = datos.senores as Trazado, c = datos.cosido as Cosido;
    expect(Object.keys(sedes).sort()).toEqual(DOMINIOS.filter((d) => !d.ciudad).map((d) => d.id).sort());
    for (const [d, p] of Object.entries(sedes) as [Cual, Vec3][]) {
      expect(c.dominioEn(p[0], p[2])?.id).toBe(d);
      const pie = celdaDe(m, [p[0] + 0.5, p[1], p[2] + 0.5]);
      expect(pie?.join(), d).toBe(p.join());
      expect(alcanzar(m, pie!, 6000).lugares.some((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) > 16), d).toBe(true);
    }
  });
  it('quien tiene ciudad vive ahí con el nombre de siempre, y no queda ninguna sede vacía', () => {
    for (const { id, ciudad } of DOMINIOS) if (ciudad && VOCES[id].nombre) expect(CULTURAS[ciudad]!.roles.find((x) => x.id === 'custodia')!.nombre, id).toBe(VOCES[id].nombre);
  });
  it('en una partida de antes donde la ciudad no entró, el señor está igual, y se le puede hablar', () => {
    const c = ciudadDe('selva')!, p = partida({}, [], { vecindad: (datos.vecindad as Poblado[]).filter((t) => claveDe(t) !== c.clave) }), [x, , z] = c.centro;
    p.j.jugador.pos = [x + 0.5, m.cima(x, z) + 1, z + 3]; p.pasar(0.1);
    const q = [...p.j.interactuables].find((i) => i.nombre === VOCES.selva.nombre)!;
    q.alUsar(p.juego); expect(p.g().conocidos).toEqual(['selva']);
  });
  it('su gente se dibuja sin errores', () => {
    for (const d of TODOS) { const g = genteDe(d); if (g) for (const rol of g.roles) { let n = 0; new Persona(g.aspecto(rol, 77)).objeto.traverse((o) => { const p = (o as unknown as { geometry?: { getAttribute(k: string): { array: ArrayLike<number> } } }).geometry?.getAttribute('position'); if (p) { n += p.array.length; expect(Array.from(p.array).every(Number.isFinite), `${d} ${rol.id}`).toBe(true); } }); expect(n).toBeGreaterThan(1000); } }
  });
  it('siempre hay algo para pedir, y los pendones van sobre una puntada de la frontera del rival', () => {
    const c = datos.cosido as Cosido, l = datos.puntadas as { x: number; y: number; z: number }[], clases = new Set<string>();
    for (const d of DE_ACA) for (let i = 0; i < 30; i++) {
      const g = nuevo(); g.puntos[d] = 20;
      const e = armar(g, d, m, c, l, (x) => DE_ACA.includes(x), (id) => r.existe(id), Math.random);
      expect(e, d).toBeTruthy(); clases.add(e!.clase);
      if (e!.clase === 'carta') { expect(e!.a).not.toBe(d); expect(e!.a).not.toBe(rivalDe(d)); }
      if (e!.clase === 'pendon') { expect(e!.a).toBe(rivalDe(d)); const [x, y, z] = e!.punto!; expect(m.get(x, y - 1, z)).toBe(r.num(HILO)); }
    }
    expect([...clases].sort()).toEqual(['carta', 'pendon', 'traer']);
    for (const d of DE_ACA) if (d !== 'costura') expect(frontera(c, l, d, [80, 80]).slice(0, 6).filter((p) => sobre(m, p)).length, d).toBeGreaterThan(2);
  });
});

/** Una partida de mentira, parada donde se le diga. */
const partida = (g: Partial<Guardado> | null = {}, prendidos: number[] = [], cambia: Record<string, unknown> = {}) => {
  let d: Dialogo | null = null, guardado = 0;
  const bolsa: Record<string, number> = { 'base:moneda': 200 }, dicho: string[] = [], faros = datos.faros as Vec3[], on = new Set(prendidos), s = r.sistemas.find((q) => q.id === 'senores')!;
  const jugador = { pos: [0, 0, 0] as Vec3, vel: [0, 0, 0] as Vec3, yaw: 0, enSuelo: true, montura: null as unknown, liberar() {}, dotes: new Dotes(), get ojos(): Vec3 { return [this.pos[0], this.pos[1] + 1.55, this.pos[2]]; } };
  const j = {
    registro: r, mundo: m, datos: { ...datos, ...cambia } as Record<string, unknown>, dimension: null, forma: 'cosido', hora: 0.1, esNoche: false, creativo: false, soloCubre: false, estado: 'juego', interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador, dotes: jugador.dotes,
    esBloque: (p: Vec3, id: string) => id === 'faros:encendido' && faros.some((f, i) => on.has(i) && f.join() === p.join()),
    inventario: { cuentaDe: (id: string) => bolsa[id] ?? 0, gastar: (n: number, k = 1) => { const { id } = r.def(n); if ((bolsa[id] ?? 0) < k) return false; bolsa[id]! -= k; return true; }, sumar: (n: number, k: number) => { const { id } = r.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() { guardado++; }, eventos: { emitir() {}, on() {} }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  };
  const juego = j as unknown as Juego;
  if (g) s.cargar!(juego, { ...nuevo(), ...g, puntos: { ...nuevo().puntos, ...g.puntos } });
  s.iniciar!(juego);
  return {
    j, juego, bolsa, dicho, on, g: () => s.guardar!(juego) as Guardado, d: () => d!, guardado: () => guardado,
    pasar: (seg: number, dt = 0.05) => { for (let t = 0; t < seg; t += dt) s.actualizar!(juego, dt); },
    ir(c: Cual) {
      const [x, y, z] = lugarDe(c), ciudad = ciudadDe(c); jugador.pos = [x + 0.5, y, z + 3]; s.actualizar!(juego, 0.05);
      // En una ciudad se lo encuentra como a cualquier habitante.
      if (ciudad) { habla.de!(juego, ciudad.cultura, { rol: { id: 'custodia' }, nombre: VOCES[c].nombre } as Habitante).opciones![0]!.accion!(); return; }
      const q = [...j.interactuables].find((i) => i.nombre === VOCES[c].nombre)!; q.alUsar(juego);
    },
    elegir: (t: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(t)); if (!o || o.apagada) return false; o.accion?.(); return true; },
  };
};

describe('en una partida', () => {
  it('se habla, se hace un encargo y pagan una sola vez', () => {
    const p = partida({ encargo: { de: 'tinta', clase: 'traer', pide: { id: 'jardin:baya', cantidad: 10 }, paga: 16 } });
    p.ir('tinta');
    expect(p.g().conocidos).toEqual(['tinta']);
    expect(p.elegir('Entregar 10')).toBe(false);
    p.bolsa['jardin:baya'] = 12; p.ir('tinta');
    const o = p.d().opciones.find((x) => x.texto.startsWith('Entregar 10'))!;
    o.accion!(); o.accion!();
    expect([p.bolsa['jardin:baya'], p.bolsa['base:moneda'], p.g().encargo, p.g().puntos.tinta]).toEqual([2, 216, null, 10]);
  });
  it('un señor pide una cosa por día', () => {
    const p = partida(); p.ir('selva');
    p.elegir('¿Hace falta'); expect(p.elegir('Me ocupo')).toBe(true);
    expect(p.g().encargo?.de).toBe('selva');
    p.g().encargo = null; p.ir('selva'); p.elegir('¿Hace falta'); expect(p.elegir('Me ocupo')).toBe(false);
    p.j.hora = 0.9; p.pasar(0.1); p.j.hora = 0.05; p.pasar(0.1);
    p.ir('selva'); p.elegir('¿Hace falta'); expect(p.elegir('Me ocupo')).toBe(true);
  });
  it('la carta se entrega o se le vende al rival, que es traición', () => {
    const e = { de: 'selva', clase: 'carta', a: 'palmares', paga: 30 } as const, a = partida({ encargo: { ...e } });
    a.ir('palmares'); expect(a.elegir('Entregar la carta')).toBe(true); expect(a.g().puntos.selva).toBe(-9); expect(a.bolsa['base:moneda']).toBe(230);
    const b = partida({ encargo: { ...e } });
    b.ir('tinta'); expect(b.elegir('Mostrarle')).toBe(true); expect(b.elegir('Venderla')).toBe(true);
    expect([b.bolsa['base:moneda'], b.g().puntos.selva, b.g().puntos.tinta]).toEqual([245, -43, 14]);
  });
  it('jurar da el don y el tributo una vez por día; romper los saca', () => {
    const p = partida({ puntos: { ...nuevo().puntos, selva: 60 } });
    expect(p.j.dotes.cura).toBe(1);
    p.ir('selva'); expect(p.elegir('Jurar')).toBe(true); expect(p.elegir('Juro')).toBe(true);
    expect(p.j.dotes.cura).toBeCloseTo(1.35);
    // Cambiar las habilidades no lo pierde.
    aplicar(p.juego.dotes, {}); expect(p.j.dotes.cura).toBeCloseTo(1.35);
    p.ir('selva'); expect(p.elegir('Recibir')).toBe(true); expect(p.bolsa['jardin:baya']).toBe(4);
    p.ir('selva'); expect(p.elegir('Recibir')).toBe(false);
    p.elegir('Romper la'); expect(p.elegir('Romperla')).toBe(true);
    expect(p.j.dotes.cura).toBe(1); expect(p.g().pactos).toEqual([]);
  });
  it('Retal sienta a dos rivales a la mesa', () => {
    const p = partida({ puntos: { ...nuevo().puntos, corona: 30, voltaje: 30 } });
    p.ir('costura'); expect(p.elegir('Sentar')).toBe(true); expect(p.elegir('Pagar')).toBe(true);
    expect(p.g().treguas).toEqual(['corona-voltaje']); expect(p.bolsa['base:moneda']).toBe(140);
    p.ir('costura'); expect(p.elegir('Sentar')).toBe(false);
  });
  it('el pendón se ata al llegar, enoja al rival y se cobra al volver', () => {
    const c = datos.cosido as Cosido, punto = frontera(c, datos.puntadas as never, 'selva', [80, 80]).map((q) => sobre(m, q)).find((q) => q)!;
    const p = partida({ encargo: { de: 'tinta', clase: 'pendon', a: 'selva', punto, paga: 36 } });
    p.pasar(0.2); expect(p.g().encargo?.hecho).toBeUndefined();
    p.j.jugador.pos = [punto[0] + 0.5, punto[1], punto[2] + 0.5]; p.pasar(0.2);
    expect(p.g().encargo?.hecho).toBe(true); expect(p.g().puntos.selva).toBe(-28);
    p.ir('tinta'); expect(p.elegir('Contarle')).toBe(true); expect(p.g().puntos.tinta).toBe(14);
  });
  it('las tiendas del dominio cobran según cómo te ven', () => {
    const p = partida({ puntos: { ...nuevo().puntos, noche: -80 }, pactos: ['selva'] });
    p.j.jugador.pos = [...lugarDe('noche')]; expect(precioDe(p.juego, 100)).toBe(120); expect(senoresDe(p.juego)!.nivel('noche')).toBe(-2);
    p.j.jugador.pos = [...lugarDe('selva')]; expect(precioDe(p.juego, 100)).toBe(90);
    // Si la comarca es de otro, cobra como ese otro; y con pelea cerca, un poco más.
    const en = { nombre: 'X', casa: 'selva', dueno: 'noche', caliente: false }; p.j.datos.conquista = { en: () => en };
    expect(precioDe(p.juego, 100)).toBe(120); en.caliente = true; expect(precioDe(p.juego, 100)).toBe(138); expect(precioDe(p.juego, 2)).toBeGreaterThan(2);
  });
  it('donde te tienen en la lista negra sale una patrulla por día, que cobra un peaje y no lastima', () => {
    const p = partida({ puntos: { ...nuevo().puntos, tinta: -80 } }), [x, y, z] = lugarDe('tinta');
    p.j.jugador.pos = [x + 0.5, y, z + 4.5];
    p.pasar(60, 0.1);
    expect(p.g().salieron).toEqual(['tinta']);
    expect(p.dicho.some((t) => t.includes('Viene una patrulla'))).toBe(true);
    expect(p.dicho.some((t) => t.includes('peaje') && t.includes('cobró'))).toBe(true);
    expect(p.bolsa['base:moneda']).toBe(188);
  });
});

describe('los pasos', () => {
  it('hay uno por faro: el de casa cerca de donde se empieza, y el otro al lado de su faro', () => {
    const { pasos } = datos.senores as Trazado;
    expect(pasos.map((p) => p.dominio).sort()).toEqual(DOMINIOS.filter((d) => d.faro).map((d) => d.id).sort());
    for (const p of pasos) {
      expect(Math.hypot(p.casa[0] - 80, p.casa[2] - 80), p.dominio).toBeLessThan(26);
      expect(Math.hypot(p.alla[0] - p.faro[0], p.alla[2] - p.faro[2]), p.dominio).toBeLessThan(16);
      for (const q of [p.casa, p.alla]) expect(celdaDe(m, [q[0] + 0.5, q[1], q[2] + 0.5])?.join()).toBe(q.join());
      for (const q of pasos) if (q !== p) expect(Math.hypot(p.casa[0] - q.casa[0], p.casa[2] - q.casa[2])).toBeGreaterThan(4);
    }
  });
  it('está cerrado hasta encender el faro; después se cruza caminando, ida y vuelta, sin rebotar', () => {
    const { pasos } = datos.senores as Trazado, f = datos.faros as Vec3[], q = pasos[0]!, i = f.findIndex((x) => x.join() === q.faro.join()), p = partida(), u = p.j.jugador;
    const en = (v: Vec3) => Math.hypot(u.pos[0] - v[0] - 0.5, u.pos[2] - v[2] - 0.5) < 0.1;
    u.pos = [q.casa[0] + 0.5, q.casa[1], q.casa[2] + 0.5]; p.pasar(1);
    expect(en(q.casa)).toBe(true);
    const antes = p.g().puntos[q.dominio];
    u.pos = [q.casa[0] + 6, q.casa[1], q.casa[2]]; p.on.add(i); p.pasar(1);
    expect(p.g().pasos).toEqual([q.dominio]); expect(p.g().puntos[q.dominio] - antes).toBe(12);
    expect(p.dicho.some((t) => t.includes('Se aflojó una costura'))).toBe(true);
    u.pos = [q.casa[0] + 0.5, q.casa[1], q.casa[2] + 0.5]; p.pasar(2);
    expect(en(q.alla)).toBe(true);
    u.pos = [u.pos[0] + 3, u.pos[1], u.pos[2]]; p.pasar(0.2); u.pos = [q.alla[0] + 0.5, q.alla[1], q.alla[2] + 0.5]; p.pasar(2);
    expect(en(q.casa)).toBe(true);
  });
  it('en una partida que ya tenía faros encendidos, los pasos aparecen abiertos sin mover la confianza', () => {
    const p = partida(null, [0, 1]); p.pasar(1);
    expect(p.g().pasos).toHaveLength(2); expect(p.g().puntos).toEqual(nuevo().puntos);
  });
});
