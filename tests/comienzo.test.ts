import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { ACCIONES, Teclas, type Accion } from '../src/motor/teclas';
import { paquetes } from '../src/paquetes';
import { completar, enTexto, GUIA, guiaDe, receta } from '../src/paquetes/comienzo/guia';
import { AGUJA, CERRADO, COSER, desde, dondeAguja, dondeTila, leerApertura, NADA, PISA, puntos, TRABAR, TRABAS } from '../src/paquetes/comienzo/apertura-reglas';
import { buscarClaro } from '../src/paquetes/comienzo/claro';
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
  todo.each([1, 7, 22, 44, 4242, 960911870, 424242424, 638034572, 662240403])('en el mundo %i la escena entra, se ve entera desde donde se aparece y todo se pisa', (semilla) => {
    type P = [number, number, number];
    const { mundo: m, datos } = generar(r, semilla, 'tapiz'), sale = dondeNacer(m, r), tila = (datos.habitantes as Record<string, P>).tila!, s = buscarClaro(m, sale, tila)!;
    expect(s).not.toBeNull();
    // Si ahí no había forma, se aparece un poco más allá, en un lugar parejo.
    const { nace } = s;
    expect(Math.hypot(nace[0] - sale[0], nace[2] - sale[2])).toBeLessThan(30);
    expect(celdaDe(m, nace)?.[1]).toBe(nace[1]);
    expect(Math.hypot(s.sitio[0] - nace[0], s.sitio[2] - nace[2])).toBeLessThan(14);
    // Sólo se saca lo que creció o es suelo: nada construido.
    for (const [x, y, z] of s.cambios) { const b = r.bloques[m.get(x, y, z)]; if (b) expect(['tierra', 'roca', 'mineral', 'corteza', 'hojas'].includes(b.texturas[1]!) || b.id.startsWith('jardin:'), b.id).toBe(true); }
    // Las copas de los árboles de cerca, contadas antes y después: ninguno queda mocho.
    const corteza = (x: number, y: number, z: number) => r.bloques[m.get(x, y, z)]?.texturas[1] === 'corteza', copas = (): Map<string, number> => {
      const l = new Map<string, number>(), [nx, ny, nz] = nace.map(Math.floor) as P;
      for (let x = nx - 18; x <= nx + 18; x++) for (let z = nz - 18; z <= nz + 18; z++) for (let y = ny - 4; y < ny + 22; y++) {
        if (!corteza(x, y, z) || corteza(x, y + 1, z)) continue;
        let k = 0;
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) if (r.bloques[m.get(x + a, y + b, z + c)]?.follaje === 'hojas') k++;
        l.set(`${x},${y},${z}`, k);
      }
      return l;
    }, antes = copas();
    for (const c of s.cambios) m.poner(...c);
    for (const [p, k] of copas()) expect(k, p).toBeGreaterThanOrEqual((antes.get(p) ?? 0) * 0.6);
    // Tila llega corriendo a un lugar seco, y las puntadas tampoco caen en el agua.
    const suyo = dondeTila(m, s)!, l = puntos(m, s), pie = dondeAguja(m, s), y0 = s.sitio[1];
    expect(parable(m, Math.floor(suyo[0]), suyo[1], Math.floor(suyo[2]))).toBe(true);
    expect(caminoA(m, celdaDe(m, tila)!, celdaDe(m, suyo)!, 6000)).not.toBeNull();
    for (const [x, y, z] of [suyo, pie, ...l]) for (const d of [-1, 0, 1]) expect(m.liquido(Math.floor(x) + d, y, Math.floor(z))).toBeFalsy();
    for (const p of [pie, ...l]) expect(celdaDe(m, [p[0], p[1] + 0.1, p[2]])?.[1]).toBe(y0);
    for (let i = 1; i < l.length; i++) expect(Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![2] - l[i - 1]![2])).toBeGreaterThan(PISA * 2);
    // Una línea desde los ojos a cada cosa, sin bloques en el medio ni ramas que asomen.
    const ojo: P = [nace[0], nace[1] + 1.6, nace[2]], en = (f: number, lado: number, h: number): P => { const [x, z] = desde(s, f, lado); return [x, y0 + h, z]; };
    const tapa = (q: P): boolean => {
      const n = Math.ceil(Math.hypot(q[0] - ojo[0], q[1] - ojo[1], q[2] - ojo[2]) / 0.12);
      for (let i = 1; i <= n; i++) {
        const [x, y, z] = ojo.map((o, k) => o + ((q[k]! - o) * i) / n) as P;
        if (m.solido(Math.floor(x), Math.floor(y), Math.floor(z))) return true;
        for (const [a, b, c] of [[0.6, 0, 0], [-0.6, 0, 0], [0, 0.6, 0], [0, -0.6, 0], [0, 0, 0.6], [0, 0, -0.6]] as const) if (r.bloques[m.get(Math.floor(x + a), Math.floor(y + b), Math.floor(z + c))]?.follaje === 'hojas') return true;
      }
      return false;
    };
    const mira: Record<string, P[]> = {
      aguja: [0.3, 0.9, 1.5].map((h) => [pie[0], y0 + h, pie[2]]), agujero: [-1.6, 0, 1.6].flatMap((x) => [0.7, 1.4, 2.2].map((h) => en(0.1, x, h))),
      mano: [0.3, 1, 1.6].flatMap((x) => [1.5, 2.3].map((h) => en(1, x, h))), miga: [en(0.35, -1.55, 1.2), en(1.9, -2, 0.4)], puntadas: l.map(([x, y, z]) => [x, y + 0.15, z]),
    };
    for (const [que, puntas] of Object.entries(mira)) expect(puntas.filter(tapa).length, que).toBe(0);
    // Ningún tronco cortado por la mitad queda en el aire.
    for (const [x, y, z, n] of s.cambios) if (!n) expect(r.bloques[m.get(x, y + 1, z)]?.texturas[1] === 'corteza', `${x},${y},${z}`).toBe(false);
  }, 400_000);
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
