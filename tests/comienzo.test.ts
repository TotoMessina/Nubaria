import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { ACCIONES, Teclas, type Accion } from '../src/motor/teclas';
import { paquetes } from '../src/paquetes';
import { completar, enTexto, GUIA, guiaDe, receta } from '../src/paquetes/comienzo/guia';
import { actual, ALA, avanzar, CAMA, ESTANDARTE, hayTregua, LANA, leer, MESA, NOCHES, nuevo, PASOS, posibles, PUERTA, terminado, TRONCO, velado, type Vista } from '../src/paquetes/comienzo/reglas';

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
    for (const q of ['contador:clima', 'contador:frio', 'contador:aire', 'nota:pueblo']) expect(velado(g, q, () => '')).toBe(false);
    g.hechos.push('casa');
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
