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
import { pagaDe, Acecho, ACIERTA, acertijo, alFrente, ALCANZA_TE, Arrullo, ATAJA, BALANZA, BROTES, comodos, Farol, FIGURAS, HUECOS, latido, Lluvia, mesaDe, Ovillo, pistasDe, SE_DUERME, Tetera, Trazo, VA, Bajada, CASCO, LADO_MAR, MARES, Martillo, NUMEROS, POZOS, Tablero, TEMPLES, Caldera, type Con, CON_HISTORIA, CARGA, HABLA, leMira, PASOS_VALS, Sueno, Vals, VE, VUELTAS, enMorse, golpes, type Guardado, HECHA, Izada, JUSTA, leer, LISTA, MENSAJE, nuevo, ordenDe, PALABRAS, SOSTENER, TIRONES, relatosDe, versiones, HERMANAS } from '../src/paquetes/relatos/reglas';
import { PIDE, RELATOS } from '../src/paquetes/relatos/textos';
import { alLado, camino, hueco, paradas } from '../src/paquetes/relatos/historia';
import { HASTA, suelo } from '../src/paquetes/relatos/cerezo';
import { repartirBrotes } from '../src/paquetes/relatos/umbria';
import { ENTRE_FAROLES, pista } from '../src/paquetes/relatos/noche';
import { piso } from '../src/paquetes/relatos/brasa';
import { ARRIBA, Pista } from '../src/paquetes/relatos/escarcha';
import { repartirPozos } from '../src/paquetes/relatos/palmares';
import { LEJOS, telas } from '../src/paquetes/relatos/selva';
import { ENTRE_POSTES, rueda } from '../src/paquetes/relatos/voltaje';
import { charlas, nombreDe, nuevo as deSenores, senoresDe, TODOS } from '../src/paquetes/senores/reglas';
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
    for (const d of [undefined, null, 4, {}, { sigue: 'costura', pasos: { corona: 'x', selva: null }, rastro: 'x', farol: 1.5, panos: [9, -1], piezas: [[1, 2]], halladas: [0], vuelta: [1, null, 3], final: 8 }]) expect(leer(d)).toEqual(nuevo());
    const g: Guardado = { sigue: 'canon', ultima: null, pasos: { ...nuevo().pasos, corona: HECHA, canon: 2, tinta: 1, noche: 2 }, gente: { ...nuevo().gente, corona: ['cronista'], canon: ['telegrafista'] }, rastro: 2, farol: 1, pozo: 1, mar: 2, temple: 1, brote: 2, figura: 1, panos: [0, 2], piezas: [[1, 2, 3], [4, 5, 6], [7, 8, 9]], halladas: [1], presion: false, vuelta: [1, 2, 3], hoja: [4, 5, 6], final: 1 };
    expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
    // Una guardada cuando eran tres historias: las otras aparecen sin empezar.
    const { rastro: _r, farol: _f, pozo: _p, mar: _m, temple: _t, brote: _b, figura: _g, ...tres } = g; expect(leer({ ...tres, pasos: { corona: HECHA, canon: 2, tinta: 1 }, gente: { corona: ['cronista'] } })).toMatchObject({ pasos: { corona: HECHA, canon: 2, voltaje: 0, selva: 0, noche: 0 }, gente: { noche: [] }, rastro: 0, farol: 0 });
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

/** Los vientos que llevan el barco al puerto por el camino más corto. Null si desde ahí no se llega. */
const resolver = (mar: number, desde?: [number, number]): number[] | null => {
  const t = new Tablero(mar), inicio = desde ?? t.barco, vistos = new Set([inicio.join()]), cola: { p: [number, number]; v: number[] }[] = [{ p: inicio, v: [] }];
  for (const { p, v } of cola) for (let i = 0; i < 4; i++) { t.barco = [...p]; if (!t.soplar(i)) continue; if (t.llego) return [...v, i]; const k = t.barco.join(); if (!vistos.has(k)) { vistos.add(k); cola.push({ p: [...t.barco], v: [...v, i] }); } }
  return null;
};
describe('las reglas de los Palmares, Escarcha y Tierra Brasa', () => {
  it('los acertijos se pueden contar, y los pozos quedan donde dicen', () => {
    for (const n of Object.keys(NUMEROS).map(Number)) expect(acertijo({ este: n, sur: -n })).toBe(`Tantos pasos como ${NUMEROS[n]} para el este, y tantos como ${NUMEROS[n]} para el norte.`);
    const t = datos.cosido as Cosido, de = alLado(m, ciudad('marea').lugares.corazon![0]!)!, l = repartirPozos(m, de, 7, (x, z) => t.dominioEn(x, z)?.id === 'palmares')!;
    expect(l).toHaveLength(POZOS); let a = de; for (const { cuenta, pos } of l) { expect([pos[0] - a[0], pos[2] - a[2]]).toEqual([cuenta.este, cuenta.sur]); a = pos; }
    for (const q of PIDE) expect(q.mal as readonly string[]).not.toContain(q.bien);
  });
  it('los tres mares tienen salida, desde cualquier lado al que se llegue', () => {
    expect(MARES.map((_, i) => resolver(i)!.length)).toEqual([4, 6, 9]);
    for (const i of MARES.keys()) for (const f of MARES[i]!) expect(f).toHaveLength(LADO_MAR);
    for (const i of MARES.keys()) { const t = new Tablero(i), vistos = new Set<string>(), cola: [number, number][] = [t.barco]; for (const p of cola) for (let v = 0; v < 4; v++) { t.barco = [...p]; t.soplar(v); const k = t.barco.join(); if (t.llego || vistos.has(k)) continue; vistos.add(k); cola.push([...t.barco]); expect(resolver(i, [...t.barco]), `${i}: ${k}`).not.toBeNull(); } }
  });
  it('la bajada se pasa esquivando, y no yendo derecho', () => {
    for (let s = 0; s < 40; s++) {
      const jugar = (timon: (b: Bajada) => number) => { const b = new Bajada(80, s); for (let t = 0; t < 60 && !b.llego && !b.hundido; t += 1 / 60) b.pasar(1 / 60, timon(b)); return b; };
      // Quien juega se corre recién cuando ve el que viene.
      const bien = jugar((b) => { const t = b.tempanos.find((q) => q.en > b.va); if (!t || t.en - b.va > 7 || Math.abs(t.lado - b.corrido) > 1.05) return 0; return t.lado > 0 ? -1 : t.lado < 0 ? 1 : b.corrido >= 0 ? 1 : -1; });
      expect(bien.llego, `semilla ${s}`).toBe(true); expect(bien.golpes).toBe(0);
    }
    const quietos = Array.from({ length: 40 }, (_, s) => { const b = new Bajada(80, s); for (let t = 0; t < 60 && !b.llego && !b.hundido; t += 1 / 60) b.pasar(1 / 60, 0); return b.golpes; }); expect(quietos.filter((n) => n >= CASCO).length).toBeGreaterThan(15);
  });
  it('al martillo sólo se le entra clavado, y cada temple va más rápido', () => {
    const x = new Martillo(); expect(x.pegar()).toBe('suena'); expect(x.pasar(0.1, 30)).toBeNull(); expect(x.estado).toBe('camina');
    const espera: number[] = [];
    for (let k = 0; k < 40 && x.estado !== 'vencido'; k++) { while (x.pasar(0.02, 2) !== 'levanta') { /* se acerca */ } let t = 0.02; while (x.pasar(0.02, 2) !== 'golpea') t += 0.02; espera[x.temple] = t; for (let g = 0; g < 9; g++) x.pegar(); }
    expect(x.temple).toBe(TEMPLES); expect(espera[0]!).toBeGreaterThan(espera[1]!); expect(espera[1]!).toBeGreaterThan(espera[2]!); expect(espera[2]!).toBeGreaterThan(0.6); expect(new Martillo(TEMPLES).estado).toBe('vencido');
  });
  it('en Escarcha y Tierra Brasa hay lugar para todo alrededor de la sede', () => {
    const sedes = (datos.senores as { sedes: Record<string, Vec3> }).sedes, j = { mundo: m, datos, semilla: 7 } as unknown as Juego;
    expect(hueco(m, sedes.escarcha!, 1, 3, 26)).toBeTruthy();
    const l = camino(j, sedes.escarcha!, 'escarcha', ...ARRIBA)!, q = new Pista([...l].reverse().slice(0, l.length - 9)); expect(q.largo).toBeGreaterThan(25); expect(plano(l.at(-1)!, sedes.escarcha!)).toBeGreaterThan(25);
    // Nunca va enterrado más de lo que tapa el casco, ni salta de golpe.
    for (let a = 0; a < q.largo; a += 0.25) { const { pos } = q.en(a), { pos: b } = q.en(a + 0.25); expect(Math.hypot(b[0] - pos[0], b[1] - pos[1], b[2] - pos[2])).toBeLessThan(0.9); }
    const f = camino(j, sedes.brasa!, 'brasa', 40)!.at(-1)!; expect((datos.cosido as Cosido).dominioEn(f[0], f[2])?.id).toBe('brasa'); expect(piso(m, f[0] + 0.5, f[1], f[2] + 2.5)).not.toBeNull();
  });
});

/** Un trazo que completa la figura saliendo de una estrella. Null si desde ahí no se puede. */
const dibujar = (k: number, desde: number): number[] | null => {
  const l = FIGURAS[k]!.lineas, seguir = (a: number, van: Set<number>): number[] | null => { if (van.size === l.length) return []; for (const [i, q] of l.entries()) { if (van.has(i) || !q.includes(a)) continue; const b = q[0] === a ? q[1]! : q[0]!, r = seguir(b, new Set([...van, i])); if (r) return [b, ...r]; } return null; }, r = seguir(desde, new Set());
  return r && [desde, ...r];
};
const RONDAS = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].flatMap((b) => [0, 1, 2, 3].flatMap((c) => [0, 1, 2, 3].map((d) => [a, b, c, d])))).filter((l) => new Set(l).size === 4);
describe('las reglas de Umbría, Prisma y Valle Cerezo', () => {
  it('el latido guía: más fuerte adelante, más seguido cerca, y nunca se calla del todo', () => {
    expect(latido(20, 1).fuerza).toBeGreaterThan(latido(20, 0).fuerza * 2); expect(latido(20, 1).tono).toBeGreaterThan(latido(20, -1).tono); expect(latido(5, 1).cada).toBeLessThan(latido(40, 1).cada); expect(latido(90, -1).fuerza).toBeGreaterThan(0);
    expect(alFrente(Math.PI / 2, [0, 0, 0], [5, 0, 0])).toBeCloseTo(1); expect(alFrente(0, [0, 0, 0], [0, 0, 5])).toBeCloseTo(-1);
  });
  it('se duerme acompañándolo, y no aporreando ni sin tocar', () => {
    const jugar = (toca: (x: Arrullo, t: number) => boolean) => { const x = new Arrullo(); let t = 0; for (; t < 60 && !x.duerme; t += 0.02) { x.pasar(0.02); if (toca(x, t)) x.tocar(); } return { x, t }; };
    // Con las manos de una persona: un poco antes o un poco después.
    let va = false; const bien = jugar((x) => { const cae = x.parte > 0.05 && x.parte < 0.2; if (!cae) { va = false; return false; } if (va) return false; va = true; return true; });
    expect(bien.x.calma).toBe(SE_DUERME); expect(bien.t).toBeLessThan(30);
    let otro = 0; expect(jugar((_, t) => { if (t - otro < 0.28) return false; otro = t; return true; }).x.duerme).toBe(false); expect(jugar(() => false).x.calma).toBe(0);
  });
  it('el hilo se desenrolla para un lado, caminando y sin irse', () => {
    const dar = (x: Ovillo, s: number, r = 2.5, v = 4) => { for (let a = 0; a < 400 && !x.suelto; a++) x.pasar(Math.cos(a * 0.06 * s) * r, Math.sin(a * 0.06 * s) * r, v); return x.queda; };
    expect(dar(new Ovillo(1), 1)).toBe(0); expect(dar(new Ovillo(-1), -1)).toBe(0); for (const x of [dar(new Ovillo(1), -1), dar(new Ovillo(1), 1, 9), dar(new Ovillo(1), 1, 2.5, 7)]) expect(x).toBe(new Ovillo(1).total);
  });
  it('cada figura sale de un solo trazo, pero en las dos primeras y la última no desde cualquier lado', () => {
    for (const [k, f] of FIGURAS.entries()) {
      const salen = f.puntos.map((_, i) => dibujar(k, i)); expect(salen.filter(Boolean)).toHaveLength(2);
      const t = new Trazo(f); for (const i of salen.find(Boolean)!) t.mirar(i); expect(t.lista).toBe(true);
      // Ninguna estrella está pegada a otra ni se sale de la noche.
      for (const [i, p] of f.puntos.entries()) { expect(Math.hypot(...p)).toBeLessThan(21); for (const q of f.puntos.slice(i + 1)) expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThan(7); }
    }
    const t = new Trazo(FIGURAS[0]!); for (const i of [0, 1, 2, 0]) t.mirar(i); expect(t.trabado).toBe(true); t.borrar(); expect([t.actual, t.hechas.size]).toEqual([null, 0]);
  });
  it('un solo hueco deja pareja a la balanza', () => {
    const espejo = (l: readonly (readonly [number, number])[]) => l.every(([x, y]) => l.some(([a, b]) => a === -x && b === y));
    expect(HUECOS.map((h) => espejo([...BALANZA.puntos, h]))).toEqual(HUECOS.map((_, i) => i === VA));
  });
  it('las estrellas se atajan caminando, y quedándose quieto no', () => {
    const lugares = Array.from({ length: 19 * 19 }, (_, i): Vec3 => [i % 19 - 9, 30, Math.floor(i / 19) - 9]);
    const jugar = (s: number, juega: boolean) => { const x = new Lluvia(lugares, s), u: Vec3 = [0.5, 30, 0.5]; let t = 0; for (; t < 90 && !x.lista; t += 0.05) { x.pasar(0.05, u); const e = juega && [...x.caen].sort((a, b) => a.falta - b.falta).find((q) => !q.negra); if (e) { const dx = e.en[0] + 0.5 - u[0], dz = e.en[2] + 0.5 - u[2], d = Math.hypot(dx, dz); if (d > 0.3) { u[0] += (dx / d) * 4.6 * 0.05; u[2] += (dz / d) * 4.6 * 0.05; } } } return { x, t }; };
    for (let s = 0; s < 20; s++) { const b = jugar(s, true); expect(b.x.lista, `semilla ${s}`).toBe(true); expect(b.t).toBeLessThan(60); expect(jugar(s, false).x.tiene).toBe(0); } expect(ATAJA).toBeLessThan(12);
  });
  it('las tres pistas dejan una sola ronda, sea cual sea la partida', () => {
    const salen = new Set<string>();
    for (let s = 0; s < 200; s++) { const x = mesaDe(s); expect(RONDAS.filter((l) => comodos(x, l))).toEqual([[...x.quien]]); expect(pistasDe(x).join()).not.toMatch(/undefined|a el /); salen.add(x.quien.join()); }
    expect(salen.size).toBe(24);
  });
  it('el té llega caminando con cuidado, y no corriendo ni saltando sin parar', () => {
    /** Va y dobla cada tanto. `frena`: espera quieto después de cada salto. */
    const llevar = (v: number, saltos: number, frena: boolean) => {
      const x = new Tetera(), vel: Vec3 = [0, 0, 0]; let va = 0, t = 0, espera = 1, aire = 0, vy = 0, prox = 60 / (saltos + 1);
      for (; va < 60 && t < 200; t += 1 / 60) {
        const k = 1 - Math.exp(-12 / 60), a = Math.sin(va / 7) * 0.5; espera -= 1 / 60;
        const r = espera > 0 ? 0 : v; vel[0] += (Math.cos(a) * r - vel[0]) * k; vel[2] += (Math.sin(a) * r - vel[2]) * k;
        if (va > prox && espera <= 0 && aire <= 0) { prox += 60 / (saltos + 1); vy = 8.4; aire = 0.7; } if (aire > 0) { aire -= 1 / 60; vy -= 24 / 60; if (aire <= 0) { vy = 0; if (frena) espera = 1; } } vel[1] = vy;
        x.pasar(1 / 60, vel); va += Math.hypot(vel[0], vel[2]) / 60;
      }
      return x.lleno;
    };
    expect(llevar(4.6, 0, false)).toBeGreaterThan(0.9); expect(llevar(4.6, 8, true)).toBeGreaterThan(0.65); expect(llevar(7.2, 25, false)).toBeLessThan(ALCANZA_TE);
  });
  it('el farol avanza a soplidos, sube los escalones y sin nadie se cae', () => {
    const f = new Farol([0, 1.9, 0]); let t = 0, n = 0; for (; t < 60 && f.pos[0] < 32; t += 1 / 30) { if (f.pos[1] < Math.floor(f.pos[0] / 8) + 1.2) { f.soplar([1, 0, 0]); n++; } expect(f.pasar(1 / 30, Math.floor(f.pos[0] / 8))).toBe(false); }
    expect(f.pos[0]).toBeGreaterThan(31); expect(n).toBeGreaterThan(5); expect(n).toBeLessThan(25); expect(Math.abs(f.pos[2])).toBeLessThan(3);
    const q = new Farol([0, 1.9, 0]); let s = 0; while (!q.pasar(1 / 30, 0) && s < 20) s += 1 / 30; expect(s).toBeGreaterThan(1.5); expect(s).toBeLessThan(6);
  });
  it('en los tres hay lugar para todo alrededor de la sede', () => {
    const sedes = (datos.senores as { sedes: Record<string, Vec3> }).sedes, t = datos.cosido as Cosido, j = { mundo: m, datos, semilla: 7 } as unknown as Juego;
    const b = repartirBrotes(m, sedes.umbria!, 7, (x, z) => t.dominioEn(x, z)?.id === 'umbria')!; expect(b).toHaveLength(BROTES); expect(plano(b[0]!, b[1]!)).toBeGreaterThan(20);
    // Alrededor del hongo grande se puede dar la vuelta.
    const g = camino(j, sedes.umbria!, 'umbria', 26)!.at(-1)!; for (let a = 0; a < 6.28; a += 0.4) { const x = Math.floor(g[0] + 0.5 + Math.cos(a) * 3), z = Math.floor(g[2] + 0.5 + Math.sin(a) * 3); expect(Math.abs(suelo(m, x, g[1] + 2, z) - g[1])).toBeLessThanOrEqual(2); }
    expect(hueco(m, sedes.prisma!, 1, 6, 26)).toBeTruthy(); expect(camino(j, sedes.prisma!, 'prisma', 30)).toBeTruthy(); expect(hueco(m, sedes.cerezo!, 1, 4, 26)).toBeTruthy(); expect(camino(j, sedes.cerezo!, 'cerezo', 40)!.length).toBeGreaterThan(26);
  });
});

/** El juego es uno solo, y se escucha una sola vez. */
const oyen: Record<string, (x: never) => void> = {};
/** Una partida de mentira con los señores, la Costurera y las historias de verdad. */
const partida = (g?: Partial<Guardado>, costura: Partial<Costura> = {}, puntos = 0, como: { creativo?: boolean; vacia?: boolean } = {}) => {
  let d: Dialogo | null = null;
  const bolsa: Record<string, number> = {}, dicho: string[] = [], heridas: string[] = [], marcas: string[] = [];
  const [yo, cos, sen] = ['relatos', 'costurera', 'senores'].map((id) => r.sistemas.find((s) => s.id === id)!) as [(typeof r.sistemas)[0], (typeof r.sistemas)[0], (typeof r.sistemas)[0]];
  const jugador = new Jugador();
  const j = {
    registro: r, mundo: m, semilla: 7, datos: { ...datos } as Record<string, unknown>, dimension: null, hora: 0.1, esNoche: false, creativo: !!como.creativo, soloCubre: false, estado: 'juego', interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador, dotes: jugador.dotes, velo: null,
    esBloque: () => false,
    inventario: { cuentaDe: (id: string) => bolsa[id] ?? 0, gastar: () => true, sumar: (n: number, k: number) => { const { id } = r.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {}, herir: (_: number, c: string) => { heridas.push(c); return true; }, eventos: { emitir() {}, on(t: string, f: (x: never) => void) { oyen[t] = f; } }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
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
    /** Le pega a todo lo que se llame así. Dice a cuántos. */
    golpear(nombre: string, veces: number) { const l = [...j.golpeables].filter((x) => x.nombre === nombre); for (const x of l) for (let k = 0; k < veces; k++) x.alGolpear(juego, [0, 0, 1], { dano: 1, empuje: 1, congela: 0 }); return l.length; },
    heridas,
    nota: () => r.notas.find((n) => n.id === 'relatos')!.renglones(juego), lugar: () => r.lugares.find((l) => l.id === 'relatos')!.lista(juego),
    empezar(c: Con) { p.con(c); expect(p.elegir(RELATOS[c].pregunta)).toBe(true); expect(p.elegir(RELATOS[c].acepta)).toBe(true); },
  };
  return p;
};
beforeEach(() => { for (const i of [...m.cambios.keys()]) m.cambios.delete(i); });

describe('en una partida', () => {
  it('cada historia terminada suma tres monedas a la que sigue', () => {
    expect([pagaDe(0, false), pagaDe(0, true), pagaDe(11, false), pagaDe(11, true)]).toEqual([30, 45, 63, 78]);
    for (const n of [0, 1, 4, 11]) {
      const pasos = { ...nuevo().pasos }; for (const d of CON_HISTORIA.filter((x) => x !== 'corona').slice(0, n)) pasos[d] = HECHA; pasos.corona = LISTA;
      const p = partida({ pasos }); p.con('corona'); expect(p.elegir('Contar cómo salió')).toBe(true);
      // Paga una sola vez, y dice lo mismo que da.
      expect(p.bolsa['base:moneda']).toBe(30 + n * 3); expect(p.d().parrafos.at(-1)).toContain(`${30 + n * 3} monedas`); p.con('corona'); expect(p.elegir('Contar cómo salió')).toBe(false);
    }
  });
  it('desde la última que se terminó, sigue la más cercana, y el camino entero se acorta', () => {
    const s = senoresDe(partida().juego)!, lejos = (a: Cual, b: Cual) => plano(s.sitio(a)!, s.sitio(b)!), largo = (l: readonly Cual[]) => l.reduce((n, d, i) => n + lejos(i ? l[i - 1]! : 'costura', d), 0), van: Cual[] = [], pasos = { ...nuevo().pasos };
    while (van.length < CON_HISTORIA.length) { const ultima = (van.at(-1) ?? null) as Con | null, p = partida({ pasos, ultima }), primera = !van.length; p.con('costura'); p.elegir(primera ? '¿Por dónde empiezo?' : '¿Y ahora'); if (primera) p.elegir('¿Qué lugares'); const d = CON_HISTORIA.find((x) => p.d().opciones[0]!.texto === `Ir a ${nombreDe(x)}`)!; expect(d).toBeTruthy(); van.push(d); pasos[d] = HECHA; }
    expect(new Set(van).size).toBe(CON_HISTORIA.length); expect(largo(van)).toBeLessThan(largo(CON_HISTORIA) * 0.65);
    expect(leer({ pasos: { corona: 5 }, ultima: 'corona' }).ultima).toBe('corona'); expect(leer({ pasos: { corona: 2 }, ultima: 'corona' }).ultima).toBeNull(); expect(leer({ ultima: 'nada' }).ultima).toBeNull();
  });
  it('Retal ofrece de a tres, marca la que se elige y arranca la búsqueda de hebras', () => {
    const p = partida(); expect(p.nota()[0]!.titulo).toBe('Retal te espera');
    p.con('costura'); expect(p.elegir('¿Por dónde empiezo?')).toBe(true); expect(p.elegir('¿Qué lugares')).toBe(true); const dice = p.d().opciones.map((o) => o.texto), s = senoresDe(p.juego)!, lejos = (d: Cual) => plano(s.sitio('costura')!, s.sitio(d)!), tres = [...CON_HISTORIA].sort((a, b) => lejos(a) - lejos(b)).slice(0, 3);
    // Las tres más cerca de ella, de la más cercana a la más lejana.
    expect(dice).toEqual([...tres.map((d) => `Ir a ${nombreDe(d)}`), 'Lo pienso']);
    expect(p.elegir(`Ir a ${nombreDe(tres[1]!)}`)).toBe(true); expect(p.marcas.at(-1)).toBe(`senor:${tres[1]}`); expect(p.cos().fase).toBe(1);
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
  it('los Palmares, entera: los acertijos, los pozos y convencer al loro', () => {
    const p = partida(); p.empezar('palmares'); p.hablar('marea', 'tabernera'); p.elegir('¿Dónde está'); p.elegir('Voy a la plaza'); expect(p.g().pasos.palmares).toBe(2);
    const t = datos.cosido as Cosido, de = alLado(m, ciudad('marea').lugares.corazon![0]!)!, l = repartirPozos(m, de, 7, (x, z) => t.dominioEn(x, z)?.id === 'palmares')!, u = p.j.jugador; u.enSuelo = true;
    p.ir(de); p.pasar(3); expect(p.usar('El loro')).toBe(true); expect(p.d().parrafos.join()).toContain(acertijo(l[0]!.cuenta)); expect(p.g().pozo).toBe(0);
    p.ir([l[0]!.pos[0] + 6, l[0]!.pos[1], l[0]!.pos[2]]); p.pasar(2); expect(p.dicho.at(-1)).toContain('Tibio'); const van = p.dicho.length; p.pasar(5); expect(p.dicho).toHaveLength(van);
    u.vel = [4, 0, 0]; p.ir(l[0]!.pos); p.pasar(3); expect(p.g().pozo).toBe(0); u.vel = [0, 0, 0];
    for (const [i, q] of l.entries()) { p.ir(q.pos); p.pasar(1.5); expect(p.g().pozo).toBe(i + 1); expect(p.nota()[0]!.detalle).not.toContain('undefined'); }
    expect(p.g().pasos.palmares).toBe(3); p.pasar(0.1); p.usar('El loro'); p.elegir(PIDE[0].bien); p.elegir(PIDE[1].mal[0]); p.elegir('Probar otra vez'); for (const q of PIDE) expect(p.elegir(q.bien)).toBe(true);
    expect(p.g().pasos.palmares).toBe(LISTA); p.pasar(0.1); expect(p.usar('El loro')).toBe(false); p.con('palmares'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['palmares']);
  });
  it('Escarcha, entera y sin ciudad: los mares, el hielo y la bajada', () => {
    const p = partida(); p.empezar('escarcha'); expect(p.g().pasos.escarcha).toBe(1);
    p.ir(p.lugar()[0]!.pos as Vec3); p.pasar(0.1); const cuerno = (i: number) => p.usar(`Cuerno del ${['norte', 'este', 'sur', 'oeste'][i]}`);
    for (const i of MARES.keys()) for (const v of resolver(i)!) { expect(cuerno(v)).toBe(true); p.pasar(2); }
    expect(p.g().pasos.escarcha).toBe(2); p.ir(p.lugar()[0]!.pos as Vec3); p.pasar(0.1); expect(p.golpear('Hielo viejo', 2)).toBe(5); expect(p.g().pasos.escarcha).toBe(3);
    p.pasar(0.1); const u = p.j.jugador, nada: Intencion = { lateral: 0, avance: 0, salta: false, corre: false };
    const bajar = (timon: (b: Bajada, va: number) => number) => { expect(p.usar('El barco de la abuela')).toBe(true); expect(u.montura).toBeTruthy(); const sigue = new Bajada(largo, 7); for (let t = 0; t < 60 && u.montura; t += 1 / 60) { const lateral = timon(sigue, sigue.va); u.montura.llevar(u, m, { ...nada, lateral }, 1 / 60); sigue.pasar(1 / 60, lateral); p.pasar(1 / 60, 1 / 60); } };
    const l = camino(p.juego, senoresDe(p.juego)!.sitio('escarcha')!, 'escarcha', ...ARRIBA)!, largo = new Pista([...l].reverse().slice(0, l.length - 9)).largo;
    bajar((b, va) => { const t = b.tempanos.find((q) => q.en > va); return t ? Math.sign(t.lado - b.corrido) : 0; }); expect(p.dicho.at(-1)).toContain('El casco no dio más'); expect(p.g().pasos.escarcha).toBe(3); expect(u.montura).toBeNull();
    bajar((b, va) => { const t = b.tempanos.find((q) => q.en > va); return !t || Math.abs(t.lado - b.corrido) > 1.05 ? 0 : t.lado > 0 ? -1 : t.lado < 0 ? 1 : b.corrido >= 0 ? 1 : -1; });
    expect(p.g().pasos.escarcha).toBe(LISTA); expect(u.montura).toBeNull(); expect(u.cabe(m, u.pos)).toBe(true); expect(plano(u.pos, senoresDe(p.juego)!.sitio('escarcha')!)).toBeLessThan(14);
    p.con('escarcha'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['escarcha']);
  });
  it('Tierra Brasa, entera: el yunque, los tres temples y el hilo', () => {
    const p = partida(); p.empezar('brasa'); const f = p.lugar()[0]!.pos as Vec3, u = p.j.jugador; p.ir(f); p.pasar(0.1); expect(p.golpear('El Martillo Viejo', 1)).toBe(1); expect(p.g().temple).toBe(0);
    expect(p.usar('El yunque')).toBe(true); expect(p.g().pasos.brasa).toBe(2);
    // Quien se queda en el círculo, cobra; quien se va lejos, no pierde los temples.
    p.pasar(4); expect(p.heridas.length).toBeGreaterThan(0);
    for (let k = 0; k < 400 && !p.g().temple; k++) { p.pasar(0.1); p.golpear('El Martillo Viejo', 1); } expect(p.g().temple).toBe(1);
    p.ir([f[0] + 40, f[1], f[2]]); p.pasar(0.1); expect(p.dicho.at(-1)).toContain('se volvió a su lugar'); p.ir(f); p.pasar(0.1); p.usar('El yunque');
    for (let k = 0; k < 900 && p.g().pasos.brasa === 2; k++) { p.pasar(0.1); p.golpear('El Martillo Viejo', 1); } expect(p.g().pasos.brasa).toBe(3); expect(u.vel).toBeDefined();
    p.pasar(0.1); expect(p.usar('El Martillo Viejo')).toBe(true); expect(p.g().pasos.brasa).toBe(LISTA); p.pasar(0.1); expect(p.usar('El Martillo Viejo')).toBe(false);
    p.con('brasa'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['brasa']);
  });
  it('Umbría, entera: los brotes de oído, el arrullo y el hilo', () => {
    const p = partida(); p.empezar('umbria'); const u = p.j.jugador, sede = senoresDe(p.juego)!.sitio('umbria')!, t = datos.cosido as Cosido, l = repartirBrotes(m, sede, 7, (x, z) => t.dominioEn(x, z)?.id === 'umbria')!; u.vel = [0, 0, 0];
    for (const [i, q] of l.entries()) { p.ir([q[0] + 8, q[1], q[2]]); p.pasar(1); expect([...p.j.interactuables].find((x) => x.nombre === 'Un brote desvelado')!.radio).toBe(0); p.ir([q[0] + 1, q[1], q[2]]); p.pasar(1); expect([...p.j.interactuables].find((x) => x.nombre === 'Un brote desvelado')!.radio).toBeGreaterThan(0); p.usar('Un brote desvelado'); expect(p.g().brote).toBe(i + 1); }
    expect(p.g().pasos.umbria).toBe(2); const g = p.lugar()[0]!.pos as Vec3; p.ir([g[0] + 2, g[1], g[2]]); p.pasar(0.02, 0.02);
    // Un arrullo igual, al lado, dice cuándo tocar.
    const x = new Arrullo(); x.pasar(0.02); for (let k = 0; k < 3000 && p.g().pasos.umbria === 2; k++) { p.pasar(0.02, 0.02); if (x.pasar(0.02)) { p.usar('El que no puede dormir'); x.tocar(); } }
    expect(p.g().pasos.umbria).toBe(3); u.vel = [4, 0, 0]; for (let a = 0; a < 500 && p.g().pasos.umbria === 3; a++) { u.pos = [g[0] + 0.5 + Math.cos(a * 0.06) * 2.5, g[1], g[2] + 0.5 + Math.sin(a * 0.06) * 2.5]; p.pasar(0.05); }
    expect(p.g().pasos.umbria).toBe(LISTA); p.con('umbria'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['umbria']);
  });
  it('Prisma, entera: las figuras, las que caen y la balanza', () => {
    const p = partida(); p.empezar('prisma'); const u = p.j.jugador, s = p.lugar()[0]!.pos as Vec3, c = senoresDe(p.juego)!.sitio('prisma')!, rumbo = Math.atan2(s[0] - c[0], -(s[2] - c[2]));
    const mirar = ([x, y]: readonly [number, number], seg: number) => { u.yaw = rumbo + (x * Math.PI / 180) / Math.cos(38 * Math.PI / 180); u.pitch = (38 + y) * Math.PI / 180; p.pasar(seg); };
    p.ir([s[0] + 1, s[1], s[2]]); p.pasar(0.1);
    // Un trazo que se corta se borra solo y se puede volver a empezar.
    p.usar('El astrolabio'); for (const i of [0, 1, 2, 0]) mirar(FIGURAS[0]!.puntos[i]!, 0.4); expect(p.g().figura).toBe(0); mirar([0, 0], 2.5);
    for (const [k, f] of FIGURAS.entries()) { if (k) p.usar('El astrolabio'); for (const i of f.puntos.map((_, i) => dibujar(k, i)).find(Boolean)!) mirar(f.puntos[i]!, 0.4); expect(p.g().figura).toBe(k + 1); }
    expect(p.g().pasos.prisma).toBe(2); const q = p.lugar()[0]!.pos as Vec3; p.ir(q); p.pasar(0.05);
    const lugares = alcanzar(m, q, 900).lugares.filter((z) => plano(z, q) <= 9 && Math.abs(z[1] - q[1]) < 4), igual = new Lluvia(lugares, 7); igual.pasar(0.05, u.pos);
    for (let k = 0; k < 4000 && p.g().pasos.prisma === 2; k++) { const e = [...igual.caen].sort((a, b) => a.falta - b.falta)[0]; if (e && e.falta < 0.2) p.ir(e.negra ? [e.en[0] + 3, e.en[1], e.en[2]] : e.en); igual.pasar(0.05, u.pos); p.pasar(0.04, 0.05); }
    expect(p.g().pasos.prisma).toBe(3); p.ir([s[0] + 1, s[1], s[2]]); p.pasar(0.1); p.usar('El astrolabio'); mirar(HUECOS[0]!, 1.6); expect(p.dicho.at(-1)).toContain('se tuerce'); expect(p.g().pasos.prisma).toBe(3); mirar(HUECOS[VA]!, 3);
    expect(p.g().pasos.prisma).toBe(LISTA); p.con('prisma'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['prisma']);
  });
  it('Valle Cerezo, entera: la ronda, el té y el farol', () => {
    const p = partida(); p.empezar('cerezo'); const u = p.j.jugador, s = p.lugar()[0]!.pos as Vec3, x = mesaDe(7); p.ir([s[0] + 2, s[1], s[2]]); p.pasar(0.1);
    p.usar('La tarjeta'); expect(p.elegir('Así está bien')).toBe(true); expect(p.g().pasos.cerezo).toBe(1);
    const lugar = (i: number) => [...p.j.interactuables].find((q) => q.nombre?.endsWith(`, al ${['norte', 'este', 'sur', 'oeste'][i]}`))!, estan = x.quien.map((_, i) => x.quien[(i + 1) % 4]!);
    for (const i of [0, 1, 2]) { const k = estan.indexOf(x.quien[i]!); if (k === i) continue; lugar(k).alUsar(p.juego); lugar(i).alUsar(p.juego); [estan[k], estan[i]] = [estan[i]!, estan[k]!]; }
    p.usar('La tarjeta'); p.elegir('Así está bien'); expect(p.g().pasos.cerezo).toBe(2);
    const f = p.lugar()[0]!.pos as Vec3; u.vel = [0, 0, 0]; p.ir(f); p.pasar(0.1); p.usar('La fuente'); expect(p.lugar()[0]!.pos).toEqual(s);
    // A los sacudones se vuelca y la tetera vuelve; quieta, llega entera.
    for (let k = 0; k < 400 && !p.dicho.at(-1)!.includes('no llega para todos'); k++) { u.vel = [k % 2 ? 7 : -7, 0, 0]; p.pasar(0.1, 0.1); } expect(p.dicho.at(-1)).toContain('no llega para todos');
    u.vel = [0, 0, 0]; p.usar('La fuente'); p.pasar(1); p.ir([s[0] + 2, s[1], s[2]]); p.pasar(0.1); expect(p.g().pasos.cerezo).toBe(3); expect(p.d().oficio).toContain('100 %');
    const l = camino(p.juego, senoresDe(p.juego)!.sitio('cerezo')!, 'cerezo', 40)!.slice(0, HASTA); p.ir(l[5]!); p.pasar(0.1); const farol = () => [...p.j.golpeables].find((q) => q.nombre === 'El farol sin nombre')!;
    farol().alGolpear(p.juego, [0, 0, 1], { dano: 1, empuje: 1, congela: 0 }); p.pasar(8); expect(p.dicho.at(-1)).toContain('volvió');
    // Quien sigue el camino, soplando cuando baja, llega.
    let va = 5; for (let k = 0; k < 6000 && p.g().pasos.cerezo === 3; k++) { const c = farol().centro(); while (va < l.length - 1 && Math.hypot(l[va]![0] + 0.5 - c[0], l[va]![2] + 0.5 - c[2]) < 3) va++; if (p.dicho.at(-1)!.includes('volvió')) { va = l.reduce((a, q, i) => (Math.hypot(q[0] + 0.5 - c[0], q[2] + 0.5 - c[2]) < Math.hypot(l[a]![0] + 0.5 - c[0], l[a]![2] + 0.5 - c[2]) ? i : a), 0) + 2; p.dicho.push(''); }
      u.pos = [c[0], c[1] - 1, c[2]]; if (k % 20 === 0 && c[1] - suelo(m, ...c) < 2) farol().alGolpear(p.juego, [l[va]![0] + 0.5 - c[0], 0, l[va]![2] + 0.5 - c[2]], { dano: 1, empuje: 1, congela: 0 }); p.pasar(0.02, 0.03); }
    expect(p.g().pasos.cerezo).toBe(LISTA); p.con('cerezo'); p.elegir('Contar cómo salió'); expect(p.cos().hebras).toEqual(['cerezo']);
  });
  it('al terminar las primeras, Retal ofrece las que siguen', () => {
    const p = partida({ pasos: { ...nuevo().pasos, corona: HECHA, canon: HECHA, tinta: HECHA } }, { fase: 1 }); p.con('costura'); expect(p.elegir('¿Y ahora')).toBe(true);
    expect(p.d().opciones).toHaveLength(4); for (const d of ['La Corona', 'Cañón Rojo', 'Tinta']) expect(p.d().opciones.some((o) => o.texto.endsWith(d))).toBe(false); expect(p.d().parrafos[0]).toContain('3 historias, y quedan 9');
    const q = partida({ pasos: Object.fromEntries(CON_HISTORIA.map((d) => [d, HECHA])) as Guardado['pasos'] }, { fase: 1 }); q.con('costura'); expect(q.d().opciones.some((o) => o.texto.startsWith('¿Y ahora'))).toBe(false); expect(relatosDe(q.juego)!.quedan()).toBe(0); expect(relatosDe(q.juego)!.hechas()).toHaveLength(12);
  });
  it('una partida cerrada adentro del dibujo vuelve a la ciudad, y el cielo queda limpio', () => {
    const o = buscarCielo(m, ciudad('pliego').centro)!; m.cambiar(o[0] + 3, o[1] + 4, o[2] + 2, r.num('base:tabla'));
    const p = partida({ pasos: { ...nuevo().pasos, tinta: 2 }, hoja: o, vuelta: [1, 40, 3] }); expect(p.g().hoja).toBeNull(); expect(m.cambios.size).toBe(0); expect(m.get(o[0] + 3, o[1] + 4, o[2] + 2)).toBe(0);
  });
  it('las hebras de antes valen, y sin ciudad no se pide historia', () => {
    const p = partida(undefined, { fase: 1, hebras: ['corona'] }, 25);
    p.con('canon'); expect(p.elegir('Pedir una hebra')).toBe(false);
    p.con('costura'); p.elegir('Las hebras'); expect(p.d().parrafos.join(' ')).toMatch(/Falta la hebra .*Voltaje, .*Umbría.* la dan por una mano con su historia\./); expect(p.d().parrafos.join(' ')).not.toMatch(/undefined/);
    expect(costureraDe(p.juego)!.dar('corona')).toBe(false);
    p.j.datos.vecindad = (datos.vecindad as Poblado[]).filter((t) => claveDe(t) !== ciudad('vapor').clave); p.con('canon'); expect(p.d().opciones.some((o) => o.texto === RELATOS.canon.pregunta)).toBe(false); expect(p.elegir('Pedir una hebra')).toBe(true);
  });
  it('con la ciudad vacía la historia no se traba, y en creativo no molesta', () => {
    const p = partida(undefined, {}, 0, { vacia: true });
    for (const d of CON_HISTORIA) p.empezar(d);
    expect(p.g().pasos).toEqual({ corona: 2, canon: 1, tinta: 1, voltaje: 1, selva: 1, noche: 1, palmares: 1, escarcha: 1, brasa: 1, umbria: 1, prisma: 1, cerezo: 1 }); p.con('canon'); expect(p.elegir('Escuchar')).toBe(true); p.con('tinta'); expect(p.elegir('Pedir tinta')).toBe(true);
    for (const [d, dice] of [['voltaje', '¿Cómo se le'], ['selva', '¿Cómo se sigue'], ['noche', 'Preguntar por el novio'], ['palmares', '¿Dónde está el loro?']] as const) { p.con(d); expect(p.elegir(dice), d).toBe(true); }
    const c = partida(undefined, {}, 0, { creativo: true }); expect([c.nota(), c.lugar()]).toEqual([[], []]);
  });
});
