import { afterEach, describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { punto, sitio, viaje } from '../src/paquetes/caravanas/camino';
import { amanecer, atacan, avanzar, botin, type Caravana, cobra, cuando, cuantas, DESCANSO, dura, ENOJO, falta, type Guardado, leer, merma, nuevo, paga, PARADA, SACOS, siguiente, vuelve } from '../src/paquetes/caravanas/reglas';
import { leer as leerFeudo, nuevo as feudoNuevo, sobraDe } from '../src/paquetes/feudo/reglas';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { armar, r } from './ayuda-reino';

const n = (id: string) => r.num(id), PIEDRA = n('base:pizarra');
const azarDe = (s: number) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
/** Tres islas planas en fila, con un cerro en la del medio. */
const islas = (): Mundo => {
  const m = new Mundo(r), isla = (cx: number, cz: number, rad: number, y: number) => { for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) m.poner(cx + x, y, cz + z, PIEDRA); };
  isla(-60, 0, 14, 20); isla(0, 0, 18, 24); isla(60, 0, 14, 16);
  for (let h = 1; h <= 14; h++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) m.poner(x - 14, 24 + h, z, PIEDRA);
  m.indexar();
  return m;
};
const carro = (mas: Partial<Caravana> = {}): Caravana => ({ id: 1, guia: 'Amparo', semilla: 3, de: 'a', a: 'b', fase: 'parada', t: 0, tramo: 0, sacos: SACOS, compras: [], cosas: [], ...mas });

describe('las reglas de las caravanas', () => {
  it('para, viaja, descansa a la mitad y llega; y lo que dice que falta es cierto', () => {
    const c = carro(), tramos = [60, 90], pasos: string[] = [];
    let queda = falta(c, tramos), t = 0;
    const promete = queda;
    while (!pasos.includes('llega') && t < 1000) { const p = avanzar(c, 0.1, tramos, false); t += 0.1; if (p) pasos.push(p); const f = falta(c, tramos); if (!pasos.includes('llega')) { expect(f).toBeLessThan(queda + 0.3); queda = f; } }
    expect(pasos).toEqual(['sale', 'descansa', 'sigue', 'llega']); expect(Math.abs(t - promete)).toBeLessThan(1);
    expect(promete).toBeCloseTo(PARADA + DESCANSO + dura(60) + dura(90));
  });
  it('la llamada trae la próxima; y nunca va a donde ya está', () => {
    for (let s = 1; s < 60; s++) { expect(siguiente(['a', 'b', 'propia'], 'a', 'propia', true, azarDe(s))).toBe('propia'); expect(siguiente(['a', 'b', 'c'], 'a', null, false, azarDe(s))).not.toBe('a'); }
    expect(siguiente(['a'], 'a', null, false, azarDe(1))).toBeNull(); expect([0, 1, 2, 3, 4, 9].map(cuantas)).toEqual([0, 0, 1, 1, 2, 2]);
  });
  it('poner monedas conviene si llega todo, y nunca se pierde más de la mitad', () => {
    expect(vuelve(60, SACOS)).toBe(78); expect(vuelve(60, 0)).toBe(36); expect(vuelve(60, SACOS, true)).toBe(84);
    const azar = azarDe(5); let suma = 0;
    for (let i = 0; i < 4000; i++) suma += vuelve(100, SACOS - merma(azar));
    expect(suma / 4000).toBeGreaterThan(108); expect(suma / 4000).toBeLessThan(130);
  });
  it('cuidarla paga por saco, y cada vez vienen más, con tope', () => {
    expect(cobra(40, 0)).toBe(0); expect(cobra(40, 2)).toBe(20); expect(cobra(40, 4)).toBe(45);
    expect(paga(200, 99)).toBe(paga(200, 8)); expect(atacan(0, false)).toBe(2); expect(atacan(99, false)).toBe(6); expect(atacan(99, true)).toBe(3);
    for (let k = 1; k <= 6; k++) { const l = cuando(k); expect(l).toHaveLength(k); expect(l[0]!).toBeGreaterThan(0.08); expect(l.at(-1)!).toBeLessThan(0.95); }
    const b = botin([{ id: 'base:tabla', cantidad: 5, soles: 9 }], 3, () => 0.5); expect(b.monedas).toBe(7); expect(b.cosa).toEqual({ id: 'base:tabla', cantidad: 3 }); expect(botin([], 0, () => 0).cosa).toBeNull();
  });
  it('el enojo se pasa, y las partidas viejas se leen', () => {
    const g = { ...nuevo(), enojo: ENOJO, hoy: true }; expect(Array.from({ length: ENOJO + 1 }, () => amanecer(g))).toEqual([false, false, true, false]); expect(g.hoy).toBe(false);
    for (const d of [undefined, null, 3, {}]) expect(leer(d)).toEqual(nuevo());
  });
  it('del granero se vende lo que sobra, nunca la comida de tres días', () => {
    const g = leerFeudo({ ...feudoNuevo(), gente: [{ id: 1 }, { id: 2 }], granero: { 'jardin:baya': 10, 'base:pizarra': 9 } });
    expect(sobraDe(g)).toEqual({ 'jardin:baya': 4, 'base:pizarra': 9 }); expect(sobraDe(feudoNuevo())).toEqual({});
  });
});

describe('el camino', () => {
  const m = islas(), a = sitio(m, [-60, 21, 0], 7, 12)!, b = sitio(m, [60, 17, 0], 7, 12)!;
  it('para en un lugar parejo, y si no entra no para', () => {
    for (const s of [a, b]) expect(m.solido(Math.floor(s.pos[0]), s.pos[1] - 1, Math.floor(s.pos[2]))).toBe(true);
    expect(sitio(m, [-60, 21, 40], 0, 6)).toBeNull();
  });
  it('descansa en la isla del medio y nunca atraviesa nada', () => {
    const t = viaje(m, a, b, [[-60, 21, 0], [60, 17, 0]]);
    expect(t).toHaveLength(2); expect(Math.abs(t[0]!.b.pos[0])).toBeLessThan(18);
    for (const q of t) {
      let antes = punto(q, 0).pos; const fin = dura(q.metros);
      expect(antes).toEqual(q.a.pos);
      for (let s = 0; s <= fin; s += 0.05) { const { pos } = punto(q, s); expect(m.solido(Math.floor(pos[0]), Math.floor(pos[1] + 0.01), Math.floor(pos[2]))).toBe(false); expect(Math.hypot(pos[0] - antes[0], pos[1] - antes[1], pos[2] - antes[2])).toBeLessThan(0.75); antes = pos; }
      expect(Math.hypot(antes[0] - q.b.pos[0], antes[1] - q.b.pos[1], antes[2] - q.b.pos[2])).toBeLessThan(0.2);
    }
  });
});

describe('en el juego', () => {
  const lista = pueblosVecinos.lista;
  afterEach(() => { pueblosVecinos.lista = lista; });
  const partida = () => {
    const m = islas(), { j, juego } = armar(m), dichos: string[] = [], mochila: Record<number, number> = { [n('base:moneda')]: 100 }, hechos: string[] = [], ch: { d: Dialogo | null } = { d: null };
    const pueblo = (nombre: string, bioma: string, centro: Vec3) => ({ t: { nombre, bioma, centro } });
    pueblosVecinos.lista = () => [pueblo('Oeste', 'bosque', [-60, 21, 0]), pueblo('Este', 'escarcha', [60, 17, 0])] as never;
    Object.assign(juego, {
      hora: 0.2, estado: 'juego', creativo: false, salud: { vida: 20 }, cubierto: false, guardar() {}, herir(k: number) { juego.salud.vida -= k; }, hablar: (d: Dialogo) => { ch.d = d; }, avisar: (t: string) => dichos.push(t), eventos: { emitir() {}, on() {} },
      render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
      datos: { bandos: { nivel: (b: string) => (b === 'bandada' ? 1 : 0), precio: (_: string, k: number) => k, extra: () => 0, hecho: (q: string) => hechos.push(q) } },
      inventario: { casillas: [], cuentaDe: (id: string) => mochila[n(id)] ?? 0, cuenta: (k: number) => mochila[k] ?? 0, gastar(k: number, q = 1) { if ((mochila[k] ?? 0) < q) return false; mochila[k]! -= q; return true; }, sumar(k: number, q = 1) { mochila[k] = (mochila[k] ?? 0) + q; } },
    });
    const s = r.sistemas.find((q) => q.id === 'caravanas')!;
    s.cargar!(juego, undefined as never); s.iniciar!(juego);
    j.jugador.pos = [-55, 21, 8];
    const pasar = (seg: number, cada = () => {}) => { for (let t = 0; t < seg; t += 0.05) { s.actualizar!(juego, 0.05); const mt = j.jugador.montura as { llevar?(...a: unknown[]): void } | null; mt?.llevar?.(j.jugador, m, { lateral: 0, avance: 0 }, 0.05); cada(); } };
    const g = () => s.guardar!(juego) as Guardado, elegir = (t: string) => { const o = ch.d!.opciones.find((x) => x.texto.includes(t)); if (!o) throw new Error(`no está «${t}»: ${ch.d!.opciones.map((x) => x.texto).join(' | ')}`); expect(o.apagada).toBeUndefined(); o.accion?.(); };
    const usar = () => { const c = g().lista[0]!; [...j.interactuables].find((x) => x.nombre === c.guia)!.alUsar(juego); };
    /** La deja parada en un pueblo, con quien juega al lado. */
    const enParada = () => { pasar(0.2); const c = g().lista[0]!; c.t = 0; j.jugador.pos = c.de.startsWith('-') ? [-55, 21, 8] : [55, 17, 8]; pasar(0.2); return c; };
    return { m, j, juego, dichos, hechos, ch, pasar, g, elegir, usar, enParada, oro: () => mochila[n('base:moneda')]! };
  };
  it('se la cuida: atacan, se los espanta y paga completo', () => {
    const p = partida(), c = p.enParada();
    p.usar(); p.elegir('Poner 60'); expect(p.oro()).toBe(40);
    p.elegir('Cuidarles'); expect(p.j.jugador.montura).toBeTruthy();
    let vinieron = 0;
    p.pasar(90, () => { for (const q of [...p.j.golpeables]) if (q.hostil) { vinieron++; q.alGolpear(p.juego, [1, 0, 0], { dano: 9, empuje: 1, congela: 0 }); } });
    expect(vinieron).toBeGreaterThan(0); expect(c.fase).toBe('parada'); expect(p.g().escoltas).toBe(1); expect(p.hechos).toContain('escolta');
    expect(p.oro()).toBeGreaterThan(40 + 78); expect(p.g().inversiones).toEqual([]); expect(p.j.golpeables.size).toBe(0);
  });
  it('por donde hay pelea avisa, paga más y aparece alguien más', () => {
    const p = partida(); p.enParada(); p.usar(); const paga = () => Number(/pagan (\d+)/.exec(p.ch.d!.opciones.map((o) => o.texto).join())![1]), tranquila = paga();
    p.juego.datos.conquista = { peligro: () => 'Vía Muerta' }; p.usar(); expect(p.ch.d!.parrafos.join()).toContain('Hay que cruzar Vía Muerta'); expect(paga()).toBeGreaterThan(tranquila * 1.25);
    let mas = 0; p.elegir('Cuidarles'); const vistos = new Set<unknown>(); p.pasar(90, () => { for (const q of p.j.golpeables) if (q.hostil) vistos.add(q); }); mas = vistos.size; expect(mas).toBe(2);
  });
  it('sin defenderla se llevan sacos, y se cobra menos', () => {
    const p = partida(); p.enParada(); p.usar(); p.elegir('Cuidarles'); p.pasar(90);
    expect(p.dichos.some((t) => t.startsWith('Se llevaron un saco'))).toBe(true); expect(p.dichos.some((t) => /con [0-3] de 4 sacos/.test(t))).toBe(true); expect(p.hechos).not.toContain('escolta');
  });
  it('se la asalta en el descanso: custodia, sacos, enojo y perdón', () => {
    const p = partida(), c = p.enParada(); c.fase = 'descansa'; c.t = 0; p.j.jugador.pos = [0, 25, 10]; p.pasar(0.3);
    p.usar(); p.elegir('Arriba las manos'); p.elegir('En serio'); expect(p.hechos).toContain('asalto'); expect([...p.j.golpeables].filter((q) => q.hostil)).toHaveLength(2);
    p.pasar(6); p.pasar(3, () => { for (const q of [...p.j.golpeables]) q.alGolpear(p.juego, [1, 0, 0], { dano: 9, empuje: 1, congela: 0 }); });
    const antes = p.oro(); for (let i = 0; i < SACOS; i++) p.usar();
    expect(p.oro()).toBeGreaterThanOrEqual(antes + SACOS * 5); expect(c.sacos).toBe(0); p.pasar(1); expect(c.fase).toBe('viaja'); expect(p.juego.salud.vida).toBeGreaterThanOrEqual(2);
    p.usar(); expect(p.ch.d!.opciones).toHaveLength(2); p.elegir('perdón'); expect(p.g().enojo).toBe(0);
  });
  it('si se cierra el juego viajando, al volver se sigue a bordo', () => {
    const p = partida(); p.enParada(); p.usar(); p.elegir('Ir hasta'); p.pasar(12); const s = r.sistemas.find((q) => q.id === 'caravanas')!, d = JSON.parse(JSON.stringify(p.g())) as Guardado, en = [...p.j.jugador.pos];
    expect(d.arriba).toBe(d.lista[0]!.id); p.j.jugador.montura = null; s.cargar!(p.juego, d as never); s.iniciar!(p.juego); p.pasar(0.1);
    expect(p.j.jugador.montura).toBeTruthy(); expect(Math.hypot(p.j.jugador.pos[0] - en[0]!, p.j.jugador.pos[1] - en[1]!, p.j.jugador.pos[2] - en[2]!)).toBeLessThan(3);
    p.j.jugador.montura = null; p.pasar(0.1); expect(p.g().arriba).toBeNull();
  });
  it('se comercia, se viaja de pasajero y la posta propia la llama', () => {
    const p = partida(); p.enParada(); p.usar(); p.elegir('Ver qué compran'); const v = p.ch.d!.opciones.find((o) => o.texto.startsWith('Comprar'))!; v.accion!(); expect(p.oro()).toBeLessThan(100);
    p.usar(); p.elegir('Ir hasta'); const de = p.j.jugador.pos[0]; p.pasar(75); expect(Math.sign(p.j.jugador.pos[0])).toBe(-Math.sign(de));

    p.m.cambiar(0, 25, 12, n('caravanas:posta')); p.j.jugador.montura = null; p.pasar(6);
    r.def(n('caravanas:posta')).alUsar!(p.juego, [0, 25, 12]); p.elegir('bandera'); expect(p.g().llamada).toBe(true);
    p.pasar(400); expect(p.g().llamada).toBe(false);
    // Con los pueblos sin cargar, no se pierde ninguna.
    const hay = p.g().lista.length; pueblosVecinos.lista = () => []; p.m.cambiar(0, 25, 12, 0); p.pasar(11); expect(p.g().lista).toHaveLength(hay);
  });
});
