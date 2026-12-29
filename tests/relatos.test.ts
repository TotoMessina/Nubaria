import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { type Intencion, Jugador } from '../src/motor/jugador';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Lugar, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CULTURAS, suman } from '../src/paquetes/ciudades';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import type { Habitante } from '../src/paquetes/ciudades/vida';
import type { Cual } from '../src/paquetes/cosido/dominios';
import type { Cosido } from '../src/paquetes/cosido/tejido';
import { costureraDe, type Guardado as Costura, nuevo as deCostura } from '../src/paquetes/costurera/reglas';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { lugares, repartir } from '../src/paquetes/relatos/canon';
import { ALTURA, buscarCielo, CUADROS, ENTRADAS, FONDO, GOMA, Hoja, LARGO, PALABRAS as SUELTAS, pisoEn, trazos } from '../src/paquetes/relatos/hoja';
import { Acecho, ACIERTA, Caldera, type Con, CON_HISTORIA, CARGA, HABLA, leMira, PASOS_VALS, Sueno, Vals, VE, VUELTAS, enMorse, golpes, type Guardado, HECHA, Izada, JUSTA, leer, LISTA, MENSAJE, nuevo, ordenDe, PALABRAS, SOSTENER, TIRONES, versiones, HERMANAS } from '../src/paquetes/relatos/reglas';
import { RELATOS } from '../src/paquetes/relatos/textos';
import { camino, paradas } from '../src/paquetes/relatos/historia';
import { ENTRE_FAROLES, pista } from '../src/paquetes/relatos/noche';
import { LEJOS, telas } from '../src/paquetes/relatos/selva';
import { ENTRE_POSTES, rueda } from '../src/paquetes/relatos/voltaje';
import { charlas, nuevo as deSenores, senoresDe, TODOS } from '../src/paquetes/senores/reglas';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes);
let m: Mundo, datos: Record<string, unknown>;
const ciudad = (id: string) => (datos.ciudades as Ciudad[]).find((c) => c.cultura === id)!;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
beforeAll(() => {
  const nada = (): unknown => ({ style: {}, classList: { toggle() {} }, querySelector: nada, append() {}, getContext: () => null });
  (globalThis as { document?: unknown }).document = { createElement: nada, getElementById: () => null };
  ({ mundo: m, datos } = generar(r, 7, 'tapiz'));
  m.indexar();
}, 270_000);

describe('las reglas', () => {
  it('con las versiones sale un solo orden, y no es siempre el mismo', () => {
    const salen = new Set<string>();
    for (let s = 0; s < 60; s++) {
      const o = ordenDe(s), [no, abajo, arriba] = versiones(o) as [string, string, string], n = HERMANAS.map((h) => h.nombre);
      salen.add(o.join()); expect([...o].sort()).toEqual([0, 1, 2]);
      // La que no nombra la primera versión va en el medio, y la segunda dice quién va abajo.
      expect(n.filter((x) => !no.includes(x))).toEqual([n[o[1]]]); expect(abajo.startsWith(n[o[2]]!)).toBe(true); expect(arriba).toContain(`lo de ${n[o[0]]}`);
    }
    expect(salen.size).toBe(6);
  });
  it('el estandarte sube en la calma, y tirar en la ráfaga lo baja', () => {
    const z = new Izada(); let t = 0;
    while (!z.arriba && t < 60) { if (z.viento !== 'rafaga') z.tirar(); z.pasar(0.05); t += 0.05; }
    expect(z.van).toBe(TIRONES); expect(t).toBeGreaterThan(3); expect(t).toBeLessThan(12);
    const b = new Izada(); b.tirar(); expect(b.tirar()).toBeNull(); b.pasar(1); b.tirar(); while (b.viento !== 'rafaga') b.pasar(0.1);
    expect(b.tirar()).toBe('baja'); expect(b.van).toBe(1);
  });
  it('el mensaje se lee con la tabla, y las otras palabras no suenan igual', () => {
    expect(PALABRAS).toContain(MENSAJE); expect(new Set(PALABRAS.map(enMorse)).size).toBe(PALABRAS.length);
    for (const p of PALABRAS) expect(enMorse(p)).not.toContain('undefined');
    expect(golpes(MENSAJE)).toHaveLength([...enMorse(MENSAJE)].filter((c) => c !== ' ').length);
  });
  it('la caldera se puede sostener cuidándola, no sola ni a paladas', () => {
    const jugar = (hace: (c: Caldera, t: number) => void) => { const c = new Caldera(); let t = 0; for (; t < 90 && !c.lista; t += 0.05) { hace(c, t); c.pasar(0.05); } return { t, c }; };
    let ultimo = 0;
    const bien = jugar((c, t) => { if (t - ultimo < 0.6) return; if (c.presion < JUSTA[0] + 6 && c.brasa < 1.5) { c.carbon(); ultimo = t; } else if (c.presion > JUSTA[1]) { c.valvula(); ultimo = t; } });
    expect(bien.c.lista).toBe(true); expect(bien.t).toBeGreaterThan(SOSTENER); expect(bien.t).toBeLessThan(60);
    expect(jugar(() => {}).c.bien).toBe(0); expect(jugar((c) => c.carbon()).c.lista).toBe(false);
  });
  it('lee partidas viejas o rotas', () => {
    for (const d of [undefined, null, 4, {}, { sigue: 'palmares', pasos: { corona: 'x', selva: null }, rastro: 'x', farol: 1.5, panos: [9, -1], piezas: [[1, 2]], halladas: [0], vuelta: [1, null, 3], final: 8 }]) expect(leer(d)).toEqual(nuevo());
    const g: Guardado = { sigue: 'canon', pasos: { ...nuevo().pasos, corona: HECHA, canon: 2, tinta: 1, noche: 2 }, gente: { ...nuevo().gente, corona: ['cronista'], canon: ['telegrafista'] }, rastro: 2, farol: 1, panos: [0, 2], piezas: [[1, 2, 3], [4, 5, 6], [7, 8, 9]], halladas: [1], presion: false, vuelta: [1, 2, 3], hoja: [4, 5, 6], final: 1 };
    expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
    // Una guardada cuando eran tres historias: las otras aparecen sin empezar.
    const { rastro: _r, farol: _f, ...tres } = g; expect(leer({ ...tres, pasos: { corona: HECHA, canon: 2, tinta: 1 }, gente: { corona: ['cronista'] } })).toMatchObject({ pasos: { corona: HECHA, canon: 2, voltaje: 0, selva: 0, noche: 0 }, gente: { noche: [] }, rastro: 0, farol: 0 });
  });
});

/** Quien avanza y salta en las orillas, sin ninguna habilidad. El botón se mantiene apretado mientras sube. */
const correr = (h: Hoja, u: Jugador, hasta: number, corre: boolean, cadaPaso: (dt: number, a: number) => boolean) => {
  const dt = 1 / 60;
  for (let t = 0; t < 40; t += dt) {
    const a = u.pos[0] - h.o[0], c = Math.floor(a), aca = pisoEn(c), sigue = pisoEn(Math.floor(a + 0.45));
    const i: Intencion = { lateral: 0, avance: 1, salta: u.enSuelo ? aca !== null && (sigue === null || sigue > aca) : u.vel[1] > 0, corre };
    u.yaw = Math.PI / 2; u.mover(m, r, i, dt);
    if (!cadaPaso(dt, u.pos[0] - h.o[0]) || u.pos[1] < h.o[1] + 0.6) return { llego: false, t, a };
    if (u.pos[0] - h.o[0] >= hasta) return { llego: true, t, a };
  }
  return { llego: false, t: 40, a: u.pos[0] - h.o[0] };
};
describe('el dibujo de Tinta', () => {
  it('entra en el cielo, no anota nada y se borra entero', () => {
    const antes = m.celdas.slice(), cambios = m.cambios.size, o = buscarCielo(m, ciudad('pliego').centro)!;
    expect(o).toBeTruthy(); expect(o[1] + ALTURA).toBeLessThan(64);
    for (const k of trazos().keys()) { const [a, h, b] = k.split(',').map(Number) as Vec3; expect(a < LARGO && h < ALTURA && b < FONDO && a >= 0 && h >= 0 && b >= 0, k).toBe(true); }
    const h = new Hoja(m, o, (id) => r.num(id));
    expect(m.cambios.size).toBe(cambios); expect(m.solido(...h.lugar(ENTRADAS[0]).map((v, i) => Math.floor(v) - (i === 1 ? 1 : 0)) as Vec3)).toBe(true);
    m.cambiar(o[0] + 2, o[1] + 1, o[2] + 3, 0); m.cambiar(o[0] + 2, o[1] + 5, o[2] + 3, r.num('base:tabla')); h.borrar(40); h.corregir();
    expect(m.get(o[0] + 2, o[1] + 1, o[2] + 3)).toBeTruthy(); expect(m.get(o[0] + 2, o[1] + 5, o[2] + 3)).toBe(0); expect(m.get(o[0] + 40, o[1] + 2, o[2] + 3)).toBe(0);
    h.repasar(); expect(m.get(o[0] + 40, o[1] + 2, o[2] + 3)).toBeTruthy();
    h.quitar(); expect(m.cambios.size).toBe(cambios); expect(m.celdas.every((v, i) => v === antes[i])).toBe(true);
  });
  it('se puede pasar caminando y saltando, sin planear, y la goma alcanza a quien se queda', () => {
    const h = new Hoja(m, buscarCielo(m, ciudad('pliego').centro)!, (id) => r.num(id));
    for (const [i, [, a]] of CUADROS.entries()) {
      const u = new Jugador(); u.alas = false; u.pos = h.lugar(ENTRADAS[i]!);
      expect(correr(h, u, Math.min(a, SUELTAS[i]!.a), false, () => true), `cuadro ${i + 1}`).toMatchObject({ llego: true });
    }
    // Caminando se le gana a la goma por poco.
    let espera: number = GOMA.espera, borro: number = GOMA.desde; const u = new Jugador(); u.alas = false; u.pos = h.lugar(ENTRADAS[2]);
    const q = correr(h, u, SUELTAS[2].a, false, (dt, a) => { if (espera > 0) espera -= dt; else borro += GOMA.rapidez * dt; return a > borro + 0.5; });
    expect(q.llego).toBe(true); expect(borro).toBeGreaterThan(CUADROS[2][0] + 3);
    h.quitar();
  });
});

describe('Cañón Rojo', () => {
  it('las piezas caen lejos entre sí, en su dominio, y se llega caminando', () => {
    const c = ciudad('vapor'), t = datos.cosido as Cosido, l = repartir(m, c, (x, z) => t.dominioEn(x, z)?.id === 'canon');
    expect(l).toHaveLength(3);
    for (const [i, p] of l.entries()) { expect(plano(p, c.centro)).toBeGreaterThan(40); expect(plano(p, c.centro)).toBeLessThan(96); for (const q of l.slice(i + 1)) expect(plano(p, q)).toBeGreaterThan(40); }
    const [a, b] = lugares(m, c.lugares.corazon![0]!)!; expect(plano(a, b)).toBeGreaterThanOrEqual(2);
  });
  it('a la soga de la torre se llega a pie', () => {
    const c = ciudad('corona'), t = c.lugares.torre![0]!, l = alcanzar(m, [c.puertas[0]![0], c.puertas[0]![1], c.puertas[0]![2]], 30_000).lugares;
    expect(l.some((p) => plano(p, t) < 2.5 && Math.abs(p[1] - t[1]) < 1.5)).toBe(true);
  });
});

describe('las reglas de Voltaje, la Selva y la Noche', () => {
  it('el sueño se repite de memoria, y equivocarse no hace perder lo ganado', () => {
    for (let s = 0; s < 30; s++) { const { orden } = new Sueno(s); expect(orden).toHaveLength(VUELTAS.at(-1)!); expect(orden.every((n, i) => n >= 0 && n < 4 && n !== orden[i - 1])).toBe(true); }
    const q = new Sueno(7), mirar = () => { const vio: number[] = []; let antes: number | null = null; for (let t = 0; t < 20 && q.estado === 'muestra'; t += 0.05) { if (q.prendida !== null && q.prendida !== antes) vio.push(q.prendida); antes = q.prendida; q.pasar(0.05); } return vio; };
    expect(q.tocar(0)).toBeNull(); q.mostrar();
    for (const [i, n] of VUELTAS.entries()) {
      const vio = mirar(); expect(vio).toEqual(q.orden.slice(0, n));
      if (i === 1) { expect(q.tocar((vio[0]! + 1) % 4)).toBe('mal'); expect(q.vuelta).toBe(1); expect(mirar()).toEqual(vio); }
      vio.forEach((x, k) => expect(q.tocar(x)).toBe(k < n - 1 ? 'bien' : n === VUELTAS.at(-1) ? 'lista' : 'vuelta'));
    }
    expect(q.lista).toBe(true);
  });
  it('a la tejedora se llega parando a tiempo, y no de corrido ni corriendo', () => {
    const jugar = (rapidez: (a: Acecho) => number) => { const a = new Acecho(); let d = VE + 2, t = 0, giros = 0; for (; t < 90 && d > HABLA; t += 0.05) { const v = rapidez(a); if (a.pasar(0.05, d, v) === 'visto') return { visto: true, t, giros }; if (a.estado === 'mira' && v === 0) giros++; d -= v * 0.05; } return { visto: false, t, giros }; };
    const bien = jugar((a) => (a.estado === 'teje' ? 4.6 : 0)); expect(bien.visto).toBe(false); expect(bien.giros).toBeGreaterThan(40); expect(bien.t).toBeLessThan(25);
    expect(jugar(() => 4.6).visto).toBe(true); expect(jugar(() => 7.2).visto).toBe(true); expect(jugar((a) => (a.estado === 'mira' ? 0 : 7.2)).visto).toBe(false);
    expect(jugar(() => 0)).toMatchObject({ visto: false });
  });
  it('mirar es tenerlo adelante, y el vals se aprueba pisando a tiempo', () => {
    // Con yaw 0 se mira para -z.
    expect([leMira(0, [0, 0, 0], [0, 0, -5]), leMira(0, [0, 0, 0], [0, 0, 5]), leMira(0, [0, 0, 0], [5, 0, 0]), leMira(Math.PI / 2, [0, 0, 0], [5, 0, 1])]).toEqual([true, false, false, true]);
    const bailar = (encima: (i: number) => boolean) => { const v = new Vals(); for (let t = 0; t < 60 && !v.termino; t += 0.05) v.pasar(0.05, encima(v.va)); return v; };
    expect(bailar(() => true).bien).toBe(PASOS_VALS); expect(bailar((i) => i % 2 === 0).bien).toBeLessThan(ACIERTA); expect(bailar(() => false).termino).toBe(true);
  });
  it('los recorridos salen de la plaza, quedan en su dominio y no cambian', () => {
    const j = { mundo: m, datos, semilla: 7 } as unknown as Juego;
    for (const [d, id] of [['voltaje', 'voltaje'], ['selva', 'raiz'], ['noche', 'medianoche']] as const) {
      const c = ciudad(id), l = camino(j, c, d)!, fin = l.at(-1)!;
      expect(plano(fin, c.centro), d).toBeGreaterThan(25); expect(plano(fin, c.centro), d).toBeLessThan(96); expect((datos.cosido as Cosido).dominioEn(fin[0], fin[2])?.id).toBe(d); expect(camino(j, c, d)).toEqual(l);
      for (const [i, p] of l.slice(1).entries()) expect(plano(p, l[i]!)).toBe(1);
    }
    expect(rueda(j, ciudad('voltaje').lugares.corazon![0]!)).toHaveLength(4);
    const p = pista(m, ciudad('medianoche').lugares.corazon![0]!)!; expect(p).toHaveLength(PASOS_VALS); for (const [i, q] of p.slice(1).entries()) expect(plano(q, p[i]!)).toBeLessThan(3.8);
    const t = telas(camino(j, ciudad('raiz'), 'selva', LEJOS)!); expect(t.rastros.length).toBeGreaterThanOrEqual(2); expect(paradas(camino(j, ciudad('medianoche'), 'noche')!, ENTRE_FAROLES).length).toBeGreaterThanOrEqual(2);
  });
});

/** El juego es uno solo, y se escucha una sola vez. */
const oyen: Record<string, (x: never) => void> = {};
/** Una partida de mentira con los señores, la Costurera y las historias de verdad. */
const partida = (g?: Partial<Guardado>, costura: Partial<Costura> = {}, puntos = 0, como: { creativo?: boolean; vacia?: boolean } = {}) => {
  let d: Dialogo | null = null;
  const bolsa: Record<string, number> = {}, dicho: string[] = [], marcas: string[] = [];
  const [yo, cos, sen] = ['relatos', 'costurera', 'senores'].map((id) => r.sistemas.find((s) => s.id === id)!) as [(typeof r.sistemas)[0], (typeof r.sistemas)[0], (typeof r.sistemas)[0]];
  const jugador = new Jugador();
  const j = {
    registro: r, mundo: m, semilla: 7, datos: { ...datos } as Record<string, unknown>, dimension: null, hora: 0.1, esNoche: false, creativo: !!como.creativo, soloCubre: false, estado: 'juego', interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador, dotes: jugador.dotes, velo: null,
    esBloque: () => false,
    inventario: { cuentaDe: (id: string) => bolsa[id] ?? 0, gastar: () => true, sumar: (n: number, k: number) => { const { id } = r.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {}, eventos: { emitir() {}, on(t: string, f: (x: never) => void) { oyen[t] = f; } }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  };
  const juego = j as unknown as Juego;
  j.datos.mapa = { revelar: (l: Lugar) => { marcas.push(l.id); }, faltan: () => [], sigue: () => null };
  pueblosVecinos.lista = () => (datos.vecindad as Poblado[]).map((t) => ({ t }) as never);
  pueblosVecinos.vida = () => ({ quien: () => !como.vacia, actualizar() {}, caminan: [] }) as never;
  if (sen.cargar) sen.cargar(juego, { ...deSenores(), puntos: Object.fromEntries(TODOS.map((x) => [x, puntos])) });
  cos.cargar!(juego, { ...deCostura(), ...costura });
  if (g) yo.cargar!(juego, { ...nuevo(), ...g });
  for (const s of [sen, cos, yo]) s.iniciar!(juego);
  const p = {
    j, juego, bolsa, dicho, marcas, oyen, g: () => yo.guardar!(juego) as Guardado, cos: () => cos.guardar!(juego) as Costura, d: () => d!,
    pasar(seg: number, dt = 0.05) { for (let t = 0; t < seg; t += dt) yo.actualizar!(juego, dt); },
    elegir(t: string) { const o = d!.opciones.find((x) => x.texto.startsWith(t)); if (!o || o.apagada) return false; o.accion?.(); return true; },
    con(c: Cual) { d = { nombre: '', color: '#fff', parrafos: [], opciones: [...charlas].flatMap((f) => f(juego, c, 'Alguien', () => {})) }; },
    /** Charla con alguien de una ciudad. */
    hablar(cultura: string, rol: string) { const x = CULTURAS[cultura]!.roles.find((q) => q.id === rol)!; d = { nombre: '', color: '#fff', parrafos: [], opciones: [...suman].flatMap((f) => f(juego, cultura, { rol: x, nombre: 'Alguien' } as Habitante)) }; },
    ir(a: Readonly<Vec3>) { jugador.pos = [a[0] + 0.5, a[1], a[2] + 0.5]; },
    usar(nombre: string) { const i = [...j.interactuables].find((x) => x.nombre === nombre); i?.alUsar(juego); return !!i; },
    nota: () => r.notas.find((n) => n.id === 'relatos')!.renglones(juego), lugar: () => r.lugares.find((l) => l.id === 'relatos')!.lista(juego),
    empezar(c: Con) { p.con(c); expect(p.elegir(RELATOS[c].pregunta)).toBe(true); expect(p.elegir(RELATOS[c].acepta)).toBe(true); },
  };
  return p;
};
beforeEach(() => { for (const i of [...m.cambios.keys()]) m.cambios.delete(i); });

describe('en una partida', () => {
  it('Retal ofrece de a tres, marca la que se elige y arranca la búsqueda de hebras', () => {
    const p = partida(); expect(p.nota()[0]!.titulo).toBe('Retal te espera');
    p.con('costura'); expect(p.elegir('¿Por dónde empiezo?')).toBe(true); expect(p.elegir('¿Qué lugares')).toBe(true); expect(p.d().opciones.map((o) => o.texto)).toEqual(['Ir a La Corona', 'Ir a Cañón Rojo', 'Ir a Tinta', 'Lo pienso']);
    expect(p.elegir('Ir a Cañón Rojo')).toBe(true); expect(p.marcas.at(-1)).toBe('senor:canon'); expect(p.cos().fase).toBe(1);
  });
  it('La Corona, entera: las tres versiones, el orden, la torre y la hebra', () => {
    const p = partida(undefined, { fase: 1 }), o = ordenDe(7);
    p.con('corona'); expect(p.elegir('Pedir una hebra')).toBe(false);
    p.empezar('corona'); expect(p.g().pasos.corona).toBe(1); expect(p.lugar()).toHaveLength(1);
    for (const q of p.g().gente.corona) { p.hablar('corona', q); expect(p.elegir('Preguntar por el estandarte')).toBe(true); }
    expect(p.g().pasos.corona).toBe(2);
    p.con('corona'); p.elegir('Ordenar'); p.elegir(`El de ${HERMANAS[o[1]]!.nombre}`); p.elegir(`El de ${HERMANAS[o[0]]!.nombre}`); expect(p.g().pasos.corona).toBe(2);
    p.elegir('Probar otra vez'); p.elegir(`El de ${HERMANAS[o[0]]!.nombre}`); p.elegir(`El de ${HERMANAS[o[1]]!.nombre}`); expect(p.g().pasos.corona).toBe(3);
    p.ir(ciudad('corona').lugares.torre![0]!); p.pasar(0.1);
    // Tirando siempre que se pueda, algún tirón cae en la ráfaga, pero termina subiendo.
    for (let t = 0; t < 60 && p.g().pasos.corona === 3; t++) { p.usar('La soga'); p.pasar(0.4); }
    expect(p.g().pasos.corona).toBe(LISTA); p.pasar(0.1); expect(p.usar('La soga')).toBe(false); expect(p.nota()[0]!.listo).toBe(true);
    p.con('corona'); expect(p.elegir('Contar cómo salió')).toBe(true);
    expect(p.g().pasos.corona).toBe(HECHA); expect(p.cos().hebras).toEqual(['corona']); expect(p.bolsa['base:moneda']).toBe(30);
    expect([senoresDe(p.juego)!.puntos('corona'), senoresDe(p.juego)!.puntos('voltaje')]).toEqual([12, 0]);
    p.con('corona'); expect(p.d().opciones.some((x) => /estandarte|hebra/.test(x.texto))).toBe(false);
  });
  it('Cañón Rojo, entera: el mensaje, las piezas, la caldera y el tren', () => {
    const p = partida(undefined, {}, 25); p.empezar('canon');
    p.hablar('vapor', 'telegrafista'); p.elegir('Escuchar'); expect(p.elegir('VAPOR')).toBe(true); expect(p.g().pasos.canon).toBe(1); expect(p.elegir('VIENE')).toBe(true); expect(p.g().pasos.canon).toBe(2);
    for (const q of [...p.g().piezas]) { p.ir(q); p.pasar(0.1); }
    expect(p.g().pasos.canon).toBe(3);
    p.ir(ciudad('vapor').lugares.corazon![0]!); p.pasar(0.1); expect(p.usar('La válvula')).toBe(true);
    // Una caldera igual, al lado, hace de reloj de presión.
    const c = new Caldera();
    for (let t = 0; t < 200 && !p.g().presion; t++) {
      if (!t || (c.presion < JUSTA[0] + 6 && c.brasa < 1.5)) { p.usar('El carbón'); c.carbon(); } else if (c.presion > JUSTA[1]) { p.usar('La válvula'); c.valvula(); }
      p.pasar(0.5); for (let k = 0; k < 0.5; k += 0.05) c.pasar(0.05);
    }
    expect(p.g().presion).toBe(true); expect(p.usar('El carbón')).toBe(false);
    p.pasar(10); expect(p.usar('El tren que nunca llegó')).toBe(true); expect(p.g().pasos.canon).toBe(LISTA); p.pasar(0.2); expect(p.usar('El tren que nunca llegó')).toBe(false);
    p.con('canon'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['canon']); expect(p.bolsa['base:moneda']).toBe(45);
  });
  it('Tinta, entera: el frasco, las tres palabras en orden y cómo sigue', () => {
    const p = partida(); p.empezar('tinta'); p.hablar('pliego', p.g().gente.tinta[0]!); expect(p.elegir('Pedir tinta')).toBe(true);
    const casa: Vec3 = [ciudad('pliego').centro[0] + 0.5, 40, ciudad('pliego').centro[2] + 0.5], entrar = () => { p.j.jugador.pos = [...casa]; p.con('tinta'); p.elegir('Entrar'); p.elegir('Saltar'); };
    entrar(); const o = p.g().hoja!, en = (a: number): Vec3 => [o[0] + a + 0.5, o[1] + pisoEn(a)! + 1, o[2] + FONDO / 2]; expect(p.g().vuelta).toEqual(casa);
    // Saltearse una palabra no vale, y caerse devuelve al principio del cuadro.
    p.j.jugador.pos = en(50); p.pasar(0.05); expect(p.j.jugador.pos[0]).toBeLessThan(o[0] + 4);
    p.j.jugador.pos = [o[0] + 9, o[1] - 1, o[2] + 3]; p.pasar(0.05); expect(p.j.jugador.pos[1]).toBeGreaterThan(o[1] + 1);
    // Lo que se pone adentro vuelve a la mochila.
    const q: Vec3 = [o[0] + 4, o[1] + 1, o[2] + 3]; m.cambiar(...q, r.num('base:tabla')); p.oyen['bloque:poner']!({ pos: q, bloque: r.def(r.num('base:tabla')) } as never); p.pasar(0.05); expect(m.get(...q)).toBe(0); expect(p.bolsa['base:tabla']).toBe(1);
    // Salir y volver a entrar no traba nada.
    expect(p.usar('La hoja doblada')).toBe(true); expect([p.g().hoja, p.j.jugador.pos]).toEqual([null, casa]); expect(m.cambios.size).toBe(0);
    entrar(); for (const w of SUELTAS.slice(0, 2)) { p.j.jugador.pos = en(w.a); p.pasar(0.05); }
    p.j.jugador.pos = en(36); p.pasar(5); expect(p.dicho.some((x) => x.includes('La goma te alcanzó'))).toBe(true); expect(p.g().pasos.tinta).toBe(2);
    p.j.jugador.pos = en(50); p.pasar(0.05); expect(p.g().pasos.tinta).toBe(LISTA); expect(p.j.jugador.pos).toEqual(casa); expect(m.cambios.size).toBe(0);
    p.con('tinta'); p.elegir('Contar cómo sigue'); p.elegir('Había una vez, y'); p.elegir('Y así'); expect([p.g().final, p.g().pasos.tinta, p.cos().hebras]).toEqual([2, HECHA, ['tinta']]);
  });
  it('Voltaje, entera: las luces en orden y la carga hasta la primera lámpara', () => {
    const p = partida(); p.empezar('voltaje'); p.hablar('voltaje', 'mecanica'); p.elegir('¿Cómo se le'); p.elegir('Voy al'); expect(p.g().pasos.voltaje).toBe(2);
    const c = ciudad('voltaje').lugares.corazon![0]!, luz = (i: number) => p.usar(`La luz ${['celeste', 'rosa', 'amarilla', 'verde'][i]}`), { orden } = new Sueno(7);
    p.ir([c[0] + 2, c[1], c[2] + 2]); p.pasar(0.1); expect(luz(0)).toBe(true);
    for (const n of VUELTAS) { p.pasar(8); for (const i of orden.slice(0, n)) luz(i); }
    expect(p.g().pasos.voltaje).toBe(3); p.pasar(0.1); expect(luz(0)).toBe(false);
    // Quedarse con la carga encima la apaga, y se puede volver a tomar.
    expect(p.usar('El poste del Núcleo')).toBe(true); p.pasar(14); expect(p.dicho.at(-1)).toContain('se apagó');
    const l = camino(p.juego, ciudad('voltaje'), 'voltaje')!, postes = paradas(l, ENTRE_POSTES);
    p.usar('El poste del Núcleo'); for (const q of postes) { p.ir(q); p.pasar(0.1); }
    expect(p.g().pasos.voltaje).toBe(LISTA); expect(p.d().nombre).toBe('La primera lámpara'); p.pasar(0.1); expect(p.usar('El poste del Núcleo')).toBe(false);
    p.con('voltaje'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['voltaje']);
  });
  it('la carga alcanza corriendo por el camino, con lugar para dudar', () => {
    const l = camino({ mundo: m, datos, semilla: 7 } as unknown as Juego, ciudad('voltaje'), 'voltaje')!, postes = [l[0]!, ...paradas(l, ENTRE_POSTES)];
    // Celda por celda, sin cortar ninguna esquina, a 7,2 metros por segundo.
    let queda: number = CARGA.sale; for (const [i, q] of postes.slice(1).entries()) { queda -= (l.indexOf(q) - l.indexOf(postes[i]!)) / 7.2; expect(queda).toBeGreaterThan(5); queda = Math.min(CARGA.tope, queda + CARGA.suma); }
  });
  it('la Selva, entera: las telas, el susto y la tejedora', () => {
    const p = partida(); p.empezar('selva'); p.hablar('raiz', 'botica'); p.elegir('¿Cómo se sigue'); p.elegir('Despacio'); expect(p.g().pasos.selva).toBe(2);
    const { rastros, ella } = telas(camino(p.juego, ciudad('raiz'), 'selva', LEJOS)!);
    expect(p.lugar()[0]!.pos).toEqual(rastros[0]);
    for (const [i, q] of rastros.entries()) { p.ir(q); p.pasar(0.1); expect(p.g().rastro).toBe(i + 1); if (i < rastros.length - 1) expect(p.lugar()[0]!.pos).toEqual(q); }
    expect(p.g().pasos.selva).toBe(3);
    const u = p.j.jugador, cerca: Vec3 = [ella[0] + 10, ella[1], ella[2]];
    p.ir(cerca); u.vel = [0, 0, 0]; u.enSuelo = true; p.pasar(12); expect(p.g().pasos.selva).toBe(3); expect(plano(u.pos, ella)).toBeGreaterThan(9); expect(plano(u.pos, ella)).toBeLessThan(11);
    u.vel = [4.6, 0, 0]; p.pasar(8); expect(p.dicho.at(-1)).toContain('te envolvió'); expect(u.pos[0]).toBe(rastros.at(-1)![0] + 0.5);
    u.vel = [0, 0, 0]; p.ir(ella); p.pasar(0.1); expect(p.g().pasos.selva).toBe(LISTA); p.con('selva'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['selva']);
  });
  it('la Noche, entera: el novio que no se mira, los faroles y el vals', () => {
    const p = partida(); p.empezar('noche'); p.hablar('medianoche', 'jardinero'); p.elegir('Preguntar'); p.elegir('No voy'); expect(p.g().pasos.noche).toBe(2);
    const vuelta = [...camino(p.juego, ciudad('medianoche'), 'noche')!].reverse(), u = p.j.jugador;
    /** Camina de espaldas a él, a esa rapidez, desde un punto del camino. */
    const caminar = (desde: number, rapidez: number, mira = false, hasta = () => false) => { for (let k = desde; k < vuelta.length - 1 && p.g().pasos.noche === 2 && !hasta(); k++) { const a = vuelta[k]!, b = vuelta[k + 1]!; u.yaw = Math.atan2(b[0] - a[0], -(b[2] - a[2])) + (mira ? Math.PI : 0); p.ir(b); p.pasar(1 / rapidez, 1 / rapidez / 5); } };
    const pedir = () => { expect(p.usar('El novio')).toBe(true); p.elegir('Venga'); };
    p.ir(vuelta[2]!); p.pasar(0.1); pedir(); caminar(2, 4.6, true, () => p.dicho.at(-1)!.includes('Lo miraste')); expect(p.dicho.at(-1)).toContain('en el árbol');
    pedir(); caminar(2, 9, false, () => p.dicho.at(-1)!.includes('se perdió')); expect(p.dicho.at(-1)).toContain('se perdió');
    const f = p.g().farol, k = f ? vuelta.indexOf(paradas(vuelta, ENTRE_FAROLES)[f - 1]!) : 2; p.ir(vuelta[k]!); p.pasar(0.1);
    expect(p.usar('El novio')).toBe(true); if (!f) p.elegir('Venga'); caminar(k, 4.6); p.pasar(2);
    expect(p.dicho.at(-1)).toContain('Llegamos'); expect(p.g().pasos.noche).toBe(3); expect(p.g().farol).toBeGreaterThan(0);
    // Quieto no se aprueba; siguiendo la luz, sí.
    const pasos = pista(m, ciudad('medianoche').lugares.corazon![0]!)!; p.ir(pasos[0]!); p.pasar(0.1); expect(p.usar('El novio')).toBe(true); p.pasar(30); expect(p.dicho.at(-1)).toContain('¿De nuevo?'); expect(p.g().pasos.noche).toBe(3);
    p.pasar(0.1); p.usar('El novio'); const v = new Vals(); while (!v.termino && p.g().pasos.noche === 3) { p.ir(pasos[v.va]!); p.pasar(0.05); v.pasar(0.05, true); }
    expect(p.g().pasos.noche).toBe(LISTA); p.pasar(0.1); expect(p.usar('El novio')).toBe(false); p.con('noche'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['noche']);
  });
  it('al terminar las primeras, Retal ofrece las que siguen', () => {
    const p = partida({ pasos: { ...nuevo().pasos, corona: HECHA, canon: HECHA, tinta: HECHA } }, { fase: 1 }); p.con('costura'); expect(p.elegir('¿Y ahora')).toBe(true);
    expect(p.d().opciones.map((o) => o.texto)).toEqual(['Ir a Voltaje', 'Ir a Selva Honda', 'Ir a Noche Larga', 'Lo pienso']); expect(p.d().parrafos[0]).toContain('3 historias, y quedan 3');
    const q = partida({ pasos: Object.fromEntries(CON_HISTORIA.map((d) => [d, HECHA])) as Guardado['pasos'] }, { fase: 1 }); q.con('costura'); expect(q.elegir('Contarle del hilo negro')).toBe(true);
  });
  it('una partida cerrada adentro del dibujo vuelve a la ciudad, y el cielo queda limpio', () => {
    const o = buscarCielo(m, ciudad('pliego').centro)!; m.cambiar(o[0] + 3, o[1] + 4, o[2] + 2, r.num('base:tabla'));
    const p = partida({ pasos: { ...nuevo().pasos, tinta: 2 }, hoja: o, vuelta: [1, 40, 3] }); expect(p.g().hoja).toBeNull(); expect(m.cambios.size).toBe(0); expect(m.get(o[0] + 3, o[1] + 4, o[2] + 2)).toBe(0);
  });
  it('las hebras de antes valen, los demás dominios siguen con confianza y sin ciudad no se pide historia', () => {
    const p = partida(undefined, { fase: 1, hebras: ['corona'] }, 25);
    p.con('palmares'); expect(p.elegir('Pedir una hebra')).toBe(true); p.con('canon'); expect(p.elegir('Pedir una hebra')).toBe(false);
    p.con('costura'); p.elegir('Las hebras'); expect(p.d().parrafos.join(' ')).toContain('Voltaje, Cañón Rojo, Selva Honda, Noche Larga y Tinta la dan'); expect(p.d().parrafos.join(' ')).not.toMatch(/undefined/);
    expect(costureraDe(p.juego)!.dar('corona')).toBe(false);
    p.j.datos.vecindad = (datos.vecindad as Poblado[]).filter((t) => claveDe(t) !== ciudad('vapor').clave); p.con('canon'); expect(p.d().opciones.some((o) => o.texto === RELATOS.canon.pregunta)).toBe(false); expect(p.elegir('Pedir una hebra')).toBe(true);
  });
  it('con la ciudad vacía la historia no se traba, y en creativo no molesta', () => {
    const p = partida(undefined, {}, 0, { vacia: true });
    for (const d of CON_HISTORIA) p.empezar(d);
    expect(p.g().pasos).toEqual({ corona: 2, canon: 1, tinta: 1, voltaje: 1, selva: 1, noche: 1 }); p.con('canon'); expect(p.elegir('Escuchar')).toBe(true); p.con('tinta'); expect(p.elegir('Pedir tinta')).toBe(true);
    for (const [d, dice] of [['voltaje', '¿Cómo se le'], ['selva', '¿Cómo se sigue'], ['noche', 'Preguntar por el novio']] as const) { p.con(d); expect(p.elegir(dice), d).toBe(true); }
    const c = partida(undefined, {}, 0, { creativo: true }); expect([c.nota(), c.lugar()]).toEqual([[], []]);
  });
});
