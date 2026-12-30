import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { ACCIONES, Teclas, type Accion } from '../src/motor/teclas';
import { paquetes } from '../src/paquetes';
import { completar, enTexto, GUIA, guiaDe, receta } from '../src/paquetes/comienzo/guia';
import { AGUJA, buscarSitio, CERRADO, COSER, dondeTila, leerApertura, NADA, PISA, puntos, TRABAR, TRABAS } from '../src/paquetes/comienzo/apertura-reglas';
import { dondeNacer } from '../src/motor/arranque';
import { generar } from '../src/motor/generador';
import { caminoA, celdaDe, parable } from '../src/paquetes/pueblo/caminos';
import { actual, ALA, APERTURA, avanzar, CAMA, ESTANDARTE, hayTregua, LANA, leer, MESA, NOCHES, nuevo, PASOS, pasosDe, posibles, PUERTA, terminado, TRONCO, velado, type Vista } from '../src/paquetes/comienzo/reglas';

const r = crearRegistro(paquetes), teclas = new Teclas(), tecla = (a: Accion) => teclas.nombre(a);
/** Con todos los paquetes. Una copia vieja del proyecto puede no tenerlos. */
const todo = it.runIf(r.sistemas.some((s) => s.id === 'deseos'));
const lleva: Record<string, number> = {}, puestos = new Set<string>();
const ver = (v: Partial<Vista> = {}): Vista => ({
  tiene: (id) => lleva[id] ?? 0, puso: (id) => puestos.has(id), pico: false, encargo: 'nuevo', casa: false, vecinos: 0, ala: false, cruzo: false, destino: 'Pipa', tecla, ...v,
});

describe('los primeros pasos', () => {
  it('van de a uno, en orden, y terminan', () => {
    const g = nuevo(), en = () => actual(g, PASOS)?.id, v: Partial<Vista> = {}, sigue = () => avanzar(g, PASOS, ver(v)).map((p) => p.id);
    expect(sigue()).toEqual([]);
    expect(en()).toBe('troncos');
    lleva[TRONCO] = 3; sigue(); expect(en()).toBe('mesa');
    puestos.add(MESA); sigue(); expect(en()).toBe('pico');
    v.pico = true; sigue(); expect(en()).toBe('encargo');
    v.encargo = 'aceptado'; sigue(); expect(en()).toBe('encargo');
    v.encargo = 'hecho'; sigue(); expect(en()).toBe('muebles');
    lleva[PUERTA] = 1; sigue(); expect(en()).toBe('muebles');
    lleva[CAMA] = 1; sigue(); expect(en()).toBe('casa');
    v.casa = true; sigue(); expect(en()).toBe('vecino');
    v.vecinos = 1; sigue(); expect(en()).toBe('ala');
    lleva[ALA] = 1; sigue(); expect(en()).toBe('ala');
    v.ala = true; sigue(); expect(en()).toBe('viaje');
    v.cruzo = true; sigue(); expect(en()).toBeUndefined();
  });
  it('lo que ya se hizo por cuenta propia se saltea', () => {
    const g = nuevo();
    avanzar(g, PASOS, ver({ pico: true, casa: true }));
    expect(actual(g, PASOS)?.id).toBe('vecino');
  });
  it('siempre dicen cómo seguir, sin huecos en el texto', () => {
    for (const p of PASOS) for (const v of [ver(), ver({ encargo: 'aceptado' }), ver({ destino: '' })]) {
      expect(p.como(v).length).toBeGreaterThan(20);
      expect(p.como(v)).not.toMatch(/undefined|\{|NaN/);
    }
    delete lleva[LANA]; puestos.delete(ESTANDARTE);
    expect(PASOS.find((p) => p.id === 'casa')!.como(ver())).toContain('lingote');
  });
  todo('en el juego completo están todos', () => {
    expect(posibles((q) => r.existe(q) || r.sistemas.some((s) => s.id === q))).toHaveLength(PASOS.length);
  });
  todo('las cantidades que dicen son las de las recetas', () => {
    const pide = (id: string) => r.recetas.find((x) => x.da === id)!.pide;
    expect(pide(MESA)).toEqual({ 'base:tabla': 4 });
    expect(pide('herramientas:pico-madera')).toEqual({ 'base:tabla': 3, [TRONCO]: 2 });
    expect(pide(PUERTA)).toEqual({ 'base:tabla': 6 });
    expect(pide(CAMA)).toEqual({ 'base:tabla': 3, [LANA]: 3 });
    expect(pide(ALA)).toEqual({ [LANA]: 4, [TRONCO]: 2 });
    expect(pide(LANA)).toEqual({ 'base:fronda': 3 });
    expect(pide(ESTANDARTE)).toEqual({ [TRONCO]: 3, [LANA]: 2, 'maquinas:lingote-cobre': 1 });
  });
});

describe('la escena del principio', () => {
  it('va primero, y después Retal y el ala antes que la casa', () => {
    const l = pasosDe(PASOS, true).map((p) => p.id);
    expect(l.slice(0, 6)).toEqual(['rotura', 'trabar', 'coser', 'retal', 'mesa', 'ala']);
    expect(new Set(l).size).toBe(l.length);
    // No se pierde ninguno, salvo juntar troncos, que ya se hizo para trabar.
    for (const p of PASOS) expect(l.includes(p.id), p.id).toBe(p.id !== 'troncos');
    expect(pasosDe(PASOS, false)).toEqual([...PASOS]);
  });
  it('avanza con lo que pasa en la escena, no con lo que se lleva encima', () => {
    const g = nuevo(), l = pasosDe(PASOS, true), en = (v: Partial<Vista>) => { avanzar(g, l, ver({ retal: false, ...v })); return actual(g, l)?.id; };
    for (const k of Object.keys(lleva)) delete lleva[k];
    puestos.clear();
    lleva[TRONCO] = 9;
    expect(en({ apertura: NADA })).toBe('rotura');
    expect(en({ apertura: AGUJA })).toBe('rotura');
    expect(en({ apertura: TRABAR })).toBe('trabar');
    expect(en({ apertura: COSER })).toBe('coser');
    expect(en({ apertura: CERRADO })).toBe('retal');
    expect(en({ apertura: CERRADO, retal: true })).toBe('mesa');
    for (const p of APERTURA) for (const a of [NADA, AGUJA, TRABAR, COSER, CERRADO]) expect(p.como(ver({ apertura: a })).length).toBeGreaterThan(20);
    expect(l.find((p) => p.id === 'trabar')!.como(ver())).not.toContain(`${TRABAS} troncos`);
    delete lleva[TRONCO];
    expect(l.find((p) => p.id === 'trabar')!.como(ver())).toContain(`${TRABAS} troncos`);
  });
  it('una guardada rota o de antes no la tiene', () => {
    for (const d of [undefined, null, {}, 'x', { sitio: [1, 2] }, { sitio: [1, 2, NaN] }]) expect(leerApertura(d)).toBeNull();
    const a = { paso: COSER, sitio: [4, 5, 6] as [number, number, number], giro: 1.2, conto: false };
    expect(leerApertura(JSON.parse(JSON.stringify(a)))).toEqual(a);
    expect(leer({ ...nuevo(), hechos: ['troncos'] }).apertura).toBeNull();
  });
  todo.each([1, 7, 4242, 960911870, 424242424])('en el mundo %i hay dónde abrirlo, cerca, y todas las puntadas se pueden pisar', (semilla) => {
    const { mundo: m, datos } = generar(r, semilla, 'tapiz'), nace = dondeNacer(m, r), tila = (datos.habitantes as Record<string, [number, number, number]>).tila!, s = buscarSitio(m, nace, [tila]);
    expect(s).not.toBeNull();
    expect(Math.hypot(s!.sitio[0] - nace[0], s!.sitio[2] - nace[2])).toBeLessThan(16);
    // Tila llega corriendo a un lugar seco, y las puntadas tampoco caen en el agua.
    const suyo = dondeTila(m, s!)!;
    expect(parable(m, Math.floor(suyo[0]), suyo[1], Math.floor(suyo[2]))).toBe(true);
    expect(caminoA(m, celdaDe(m, tila)!, celdaDe(m, suyo)!, 6000)).not.toBeNull();
    const l = puntos(m, s!);
    for (const [x, y, z] of [suyo, ...l]) for (const d of [-1, 0, 1]) expect(m.liquido(Math.floor(x) + d, y, Math.floor(z))).toBeFalsy();
    for (const p of l) expect(celdaDe(m, [p[0], p[1] + 0.1, p[2]])?.[1]).toBe(p[1]);
    for (let i = 1; i < l.length; i++) expect(Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![2] - l[i - 1]![2])).toBeGreaterThan(PISA * 2);
  }, 120_000);
});

describe('lo que espera', () => {
  it('una partida terminada o de antes ve todo desde el principio', () => {
    for (const g of [terminado(), leer(undefined), leer({}), leer('roto')]) {
      expect(g.fin).toBe(true);
      expect(hayTregua(g)).toBe(false);
      for (const q of ['nota:deseos', 'necesidades', 'contador:cofres', 'contador:faros']) expect(velado(g, q, () => '0/5')).toBe(false);
    }
  });
  it('los deseos y las barras llegan con la casa; los contadores, cuando cuentan algo', () => {
    const g = nuevo();
    expect(velado(g, 'nota:deseos', () => '')).toBe(true);
    expect(velado(g, 'necesidades', () => '')).toBe(true);
    expect(velado(g, 'contador:cofres', () => '0/104')).toBe(true);
    expect(velado(g, 'contador:cofres', () => '1/104')).toBe(false);
    expect(velado(g, 'contador:monedas', () => 5)).toBe(false);
    // Lo que avisa de algo que está pasando nunca se tapa.
    for (const q of ['contador:calor', 'contador:frio', 'contador:aire', 'nota:pueblo']) expect(velado(g, q, () => '')).toBe(false);
    expect(velado(g, 'contador:clima', () => 'Despejado 24°')).toBe(true);
    g.hechos.push('casa');
    expect(velado(g, 'contador:clima', () => 'Despejado 24°')).toBe(false);
    expect(velado(g, 'nota:deseos', () => '')).toBe(false);
    expect(velado(g, 'necesidades', () => '')).toBe(false);
  });
  todo('lo que se tapa existe', () => {
    for (const id of ['biomas', 'faros', 'estacion', 'monedas', 'cofres', 'cuevas']) expect(r.contadores.some((c) => c.id === id), id).toBe(true);
  });
  it('las noches tranquilas se terminan con la casa, o solas', () => {
    const g = nuevo();
    expect(hayTregua(g)).toBe(true);
    expect(hayTregua({ ...g, hechos: ['casa'] })).toBe(false);
    expect(hayTregua({ ...g, noches: NOCHES })).toBe(false);
  });
  it('se guarda y se lee igual', () => {
    const g = { ...nuevo(), hechos: ['troncos'], puestos: [MESA], noches: 1 };
    expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
  });
});

describe('la guía', () => {
  todo('nombra sólo teclas y cosas que existen', () => {
    for (const { que, como, de = [] } of GUIA.flatMap((c) => c.cosas)) for (const [, es, id] of como.matchAll(/\{(=?)([^}]+)\}/g)) {
      if (!es) expect(Object.keys(ACCIONES), que).toContain(id);
      else {
        expect(r.recetas.some((x) => x.da === id), `${que}: ${id}`).toBe(true);
        // Sin ese objeto el renglón no se muestra, así que tiene que estar anotado.
        expect(de, `${que}: ${id}`).toContain(id);
      }
    }
  });
  todo('en el juego completo no falta ningún renglón', () => {
    const l = new Set(guiaDe(r).flatMap((c) => c.cosas));
    expect(GUIA.flatMap((c) => c.cosas).filter((x) => !l.has(x)).map((x) => x.que)).toEqual([]);
  });
  it('sin un paquete, su renglón no aparece', () => {
    const chico = crearRegistro(paquetes.filter((p) => p.id === 'base' || p.id === 'comienzo')), l = guiaDe(chico).flatMap((c) => c.cosas);
    expect(l.length).toBeGreaterThan(5);
    for (const x of l) expect(completar(x.como, tecla, receta(chico))).not.toContain('{');
  });
  todo('GUIA.md dice lo mismo que el juego', async () => { await expect(enTexto(r, tecla)).toMatchFileSnapshot('../GUIA.md'); });
});
