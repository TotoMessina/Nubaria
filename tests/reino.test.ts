import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import type { Vec3 } from '../src/motor/tipos';
import { CULTURAS } from '../src/paquetes/ciudades';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { aguja, anchoDe, calidadDe, CALIDADES, GOLPES, idDe, marcaDe, PIEZAS, puntuar as martillazo } from '../src/paquetes/herreria/reglas';
import { mirar, puestos } from '../src/paquetes/reino/castillo';
import { BLASONES, cobrar, consejo, DISCIPLINAS, JUNTA, leer, listo, nivelDe, nuevo, pruebas, punteria, puntuar, respuesta, RIVALES, TOQUES, TRIBUTO, veredicto } from '../src/paquetes/reino/reglas';
import { CARRERA, Combate, dondeLiza, Justa, Tiro } from '../src/paquetes/reino/torneo';
import { armar, r } from './ayuda-reino';

const n = (id: string) => r.num(id), PIEDRA = n('base:pizarra');
const llano = (): Mundo => { const m = new Mundo(r); for (let x = 0; x < 96; x++) for (let z = 0; z < 96; z++) m.poner(x, 10, z, PIEDRA); m.indexar(); return m; };
const TRONO: Vec3 = [48, 11, 48];
const numeros = { trono: n('reino:trono'), puerta: n('pueblo:puerta'), pendones: new Set([n('reino:pendon')]) };
/** Una sala de 7 × 7 por dentro, con puerta, luz y trono. */
const salon = (m: Mundo, conTecho = true) => {
  for (let x = 44; x <= 52; x++) for (let z = 44; z <= 52; z++) {
    const borde = x === 44 || x === 52 || z === 44 || z === 52;
    if (borde) for (let y = 11; y <= 13; y++) m.cambiar(x, y, z, PIEDRA);
    if (conTecho) m.cambiar(x, 14, z, PIEDRA);
  }
  m.cambiar(48, 12, 52, 0); m.cambiar(48, 11, 52, numeros.puerta);
  m.cambiar(...TRONO, numeros.trono);
  m.cambiar(46, 11, 46, n('base:lampara'));
};
const muralla = (m: Mundo) => { for (let k = 30; k <= 66; k++) for (const [x, z] of [[k, 30], [k, 66], [30, k], [66, k]] as const) if (!(z === 66 && (k === 48 || k === 47))) for (let y = 11; y <= 13 + (k % 2); y++) m.cambiar(x, y, z, PIEDRA); };
const torres = (m: Mundo) => { for (const a of [30, 65]) for (const b of [30, 65]) for (let x = a; x < a + 2; x++) for (let z = b; z < b + 2; z++) for (let y = 11; y < 19; y++) m.cambiar(x, y, z, PIEDRA); };

const ciudad = { cultura: Object.keys(CULTURAS)[0]!, centro: [48, 11, 48] } as unknown as Ciudad;
const golpe = { dano: 1, empuje: 1, congela: 0 };

describe('la herrería', () => {
  it('cada pieza tiene sus tres calidades y la mejor dura y pega más', () => {
    for (const p of PIEZAS) {
      const l = CALIDADES.map((_, i) => r.def(n(idDe(p, i))).herramienta!);
      expect(l[2]!.usos!).toBeGreaterThan(l[1]!.usos!); expect(l[1]!.usos!).toBeGreaterThan(l[0]!.usos!);
      if (p.id !== 'ballesta') expect(l[2]!.golpe!.dano!).toBeGreaterThan(l[0]!.golpe!.dano!);
    }
  });
  it('el peso se nota: la maza es lenta y la lanza llega más lejos', () => {
    const lanza = r.def(n('herreria:lanza')).herramienta!, maza = r.def(n('herreria:maza')).herramienta!;
    expect(maza.cadencia!).toBeGreaterThan(lanza.cadencia!);
    expect(lanza.alcance!).toBeGreaterThan(maza.alcance ?? 3.8);
    expect(maza.golpe!.dano!).toBeGreaterThan(lanza.golpe!.dano!);
    expect(lanza.galope).toBeGreaterThan(0);
  });
  it('la marca siempre queda adentro y la aguja la alcanza', () => {
    for (let s = 0; s < 300; s++) for (let g = 0; g < GOLPES; g++) for (const h of [0, 50]) {
      const a = anchoDe(h), c = marcaDe(s, g, a);
      expect(c - a / 2).toBeGreaterThanOrEqual(0); expect(c + a / 2).toBeLessThanOrEqual(1);
      let mejor = 0;
      for (let t = 0; t < 3; t += 1 / 60) mejor = Math.max(mejor, martillazo(aguja(t, g), c, a));
      expect(mejor).toBe(2);
    }
  });
  it('la calidad sale de los puntos', () => expect([0, 4, 5, 7, 8, 10].map(calidadDe)).toEqual([0, 0, 1, 1, 2, 2]));
});

describe('los rangos', () => {
  it('se sube de a uno y cada prueba se puede cumplir', () => {
    const g = nuevo();
    expect(listo(pruebas(g, true))).toBe(false);
    g.monstruos = 5; g.ganados.arco = 1;
    expect([listo(pruebas(g, false)), listo(pruebas(g, true))]).toEqual([false, true]);
    g.rango = 1; g.monstruos = 20; g.buenas = 1; g.ganados = { arco: 2, espada: 1, justa: 1 };
    expect(listo(pruebas(g, false))).toBe(true);
    g.rango = 2; g.ganados = { arco: 3, espada: 2, justa: 2 };
    expect(listo(pruebas(g, false))).toBe(false);
    g.castillo = 2;
    expect(listo(pruebas(g, false))).toBe(true);
    g.rango = 3;
    expect(listo(pruebas(g, true))).toBe(false);
  });
  it('una partida de antes, o a medias, se lee sin perder nada', () => {
    expect(leer(undefined)).toEqual(nuevo());
    expect(leer({ rango: 2, ganados: { arco: 1 } as never })).toMatchObject({ rango: 2, ganados: { arco: 1, espada: 0, justa: 0 }, hoy: [] });
  });
  it('hay un rival por nivel y un pendón por blasón', () => {
    for (const d of DISCIPLINAS) expect(new Set(RIVALES[d]).size).toBe(3);
    expect([0, 1, 2, 3, 9].map(nivelDe)).toEqual([0, 1, 2, 2, 2]);
    BLASONES.forEach((_, i) => expect(r.existe(i ? `reino:pendon-${i}` : 'reino:pendon')).toBe(true));
  });
  it('el tributo se junta hasta un tope y no se pierde si el castillo baja', () => {
    let caja = 0;
    for (let i = 0; i < 20; i++) caja = cobrar(caja, 3);
    expect(caja).toBe(TRIBUTO[3] * JUNTA);
    expect([cobrar(caja, 1), cobrar(4, 0)]).toEqual([caja, 4]);
  });
});

describe('el castillo', () => {
  it('sin techo no hay salón; con techo sí, pero todavía no es castillo', () => {
    const m = llano(); salon(m, false);
    expect(mirar(m, r, TRONO, numeros).casa.falta).toBe('cerrar');
    const k = llano(); salon(k);
    const v = mirar(k, r, TRONO, numeros), p = puntuar(v.medidas);
    expect(v.casa.falta).toBeNull(); expect(v.medidas.piso).toBeGreaterThan(40);
    expect([v.medidas.cerco, v.medidas.torres, p.nivel]).toEqual([0, 0, 0]);
    expect(consejo(v.medidas)).toContain('muralla');
  });
  it('con muralla y torres llega a castillo, y con detalles a gran castillo', () => {
    const m = llano(); salon(m); muralla(m);
    const a = mirar(m, r, TRONO, numeros);
    expect(a.medidas.cerco).toBeGreaterThan(0.88); expect(a.medidas.almenas).toBeGreaterThan(12);
    expect(puntuar(a.medidas).nivel).toBe(2);
    torres(m);
    for (const x of [40, 42, 54, 56]) { m.cambiar(x, 11, 58, n('reino:pendon')); m.cambiar(x, 11, 38, n('base:lampara')); }
    m.cambiar(40, 11, 40, n('base:lampara'));
    const b = mirar(m, r, TRONO, numeros);
    expect([b.medidas.torres, b.medidas.pendones]).toEqual([4, 4]);
    expect(puntuar(b.medidas)).toMatchObject({ total: 100, nivel: 3 }); expect(consejo(b.medidas)).toBe('');
    const g = puestos(m, b.casa, 4);
    expect(g.length).toBe(4);
    for (const p of g) expect(b.casa.celdas.has(m.indice(...p))).toBe(false);
  });
  it('lo que ya estaba en la isla no cuenta, y una pared alta no es una torre', () => {
    const m = llano(); salon(m);
    for (let k = 30; k <= 66; k++) for (let y = 11; y < 20; y++) m.poner(k, y, 30, PIEDRA);
    expect(mirar(m, r, TRONO, numeros).medidas).toMatchObject({ cerco: 0, torres: 0 });
    for (let k = 30; k <= 66; k++) for (let y = 11; y < 20; y++) m.cambiar(k, y, 66, PIEDRA);
    const v = mirar(m, r, TRONO, numeros).medidas;
    expect(v.torres).toBe(0); expect(v.cerco).toBeGreaterThan(0.2);
  });
});

describe('los torneos', () => {
  it('arco: gana quien acierta, y sólo hay un blanco por vez, a la vista', () => {
    const { j, juego } = armar(llano()), t = new Tiro(juego, 0, { pone() {}, saca() {} }, () => 0.4);
    for (let i = 0; i < 4000 && !t.final; i++) { t.actualizar(0.05); const b = [...j.golpeables][0]!; if (t.blanco && i % 9 === 0) b.alGolpear(juego, [0, 0, 1], golpe); }
    expect([t.final, t.aciertos]).toEqual(['gano', 5]);
    t.cerrar(); expect(j.golpeables.size).toBe(0);
    const u = new Tiro(juego, 0, { pone() {}, saca() {} }, () => 0.4);
    for (let i = 0; i < 4000 && !u.final; i++) u.actualizar(0.05);
    expect(u.final).toBe('perdio'); expect(u.van).toBe(6);
  });
  it('espada: sin cubrirse se pierde; con el escudo no toca, y nunca saca vida', () => {
    for (const cubierto of [false, true]) {
      const { j, juego } = armar(llano()), c = new Combate(juego, ciudad, 0, [48.5, 11, 64.5], { avisa() {}, toque() {} }, () => 0.9);
      j.cubierto = cubierto;
      for (let i = 0; i < 1600 && !c.final; i++) c.actualizar(0.05);
      if (cubierto) { expect([c.final, c.suyos]).toEqual([null, 0]); for (let i = 0; i < 400 && !c.final; i++) { c.actualizar(0.05); c.blanco.alGolpear(juego, [0, 0, 1], golpe); } expect([c.final, c.mios]).toEqual(['gano', TOQUES]); }
      else expect([c.final, c.suyos]).toEqual(['perdio', TOQUES]);
      c.cerrar(); expect(j.golpeables.size).toBe(0);
    }
  });
  it('justa: apuntando bien se gana en tres pasadas, mirando al cielo no', () => {
    for (const bien of [true, false]) for (const rumbo of [0, Math.PI / 2]) {
      const { j, juego } = armar(llano()), choques: number[] = [], t = new Justa(juego, ciudad, 1, { pos: [48, 30, 48], rumbo }, { sale() {}, choca: (_, mio) => { choques.push(mio); } }, () => 0.5), u = j.jugador;
      expect(u.montura).toBe(t);
      for (let i = 0; i < 6000 && !t.final; i++) {
        if (bien) { const o = u.ojos, d = t.objetivo.map((v, k) => v - o[k]!); u.yaw = Math.atan2(d[0]!, -d[2]!); u.pitch = Math.atan2(d[1]!, Math.hypot(d[0]!, d[2]!)); } else u.pitch = 1.2;
        t.llevar(u as never, j.mundo, { avance: 0, lateral: 0, salta: false, corre: false, agacha: false } as never, 1 / 60);
        expect(Math.abs(u.pos[rumbo ? 0 : 2]! - 48.5)).toBeLessThan(CARRERA / 2 + 2);
      }
      expect([t.final, choques]).toEqual(bien ? ['gano', [2, 2, 2]] : ['perdio', [0, 0, 0]]);
      t.cerrar(); expect(u.montura).toBeNull();
    }
  });
  it('justa: al empezar se mira al rival, el escudo está de frente y se puede abandonar', () => {
    const { j, juego } = armar(llano()), t = new Justa(juego, ciudad, 0, { pos: [48, 30, 48], rumbo: 0 }, { sale() {}, choca() {} }, () => 0.5);
    expect(t.error(j.jugador as never)).toBeLessThan(6);
    t.llevar(j.jugador as never, j.mundo, { avance: 0, lateral: 0, agacha: true } as never, 0.1);
    expect(t.final).toBe('nada');
  });
  it('el empate se define con otra, y cubrirse ayuda', () => {
    expect([veredicto(2, 4, 0), veredicto(3, 2, 2), veredicto(3, 3, 2), veredicto(4, 2, 3)]).toEqual([null, null, 'gano', 'perdio']);
    expect([0, 5, 20].map(punteria)).toEqual([2, 1, 0]);
    for (const nivel of [0, 1, 2] as const) for (let a = 0; a < 1; a += 0.05) expect(respuesta(nivel, true, a)).toBeLessThanOrEqual(respuesta(nivel, false, a));
  });
  it('la pasarela no toca ningún bloque', () => {
    const m = llano(); salon(m); torres(m); m.indexar();
    const l = dondeLiza(m, [48, 11, 48], 48, 8), [x, y, z] = l.pos;
    for (let a = -24; a <= 24; a++) for (let b = -4; b <= 4; b++) for (let h = -1; h < 4; h++) { const [p, q] = l.rumbo ? [x + a, z + b] : [x + b, z + a]; if (m.dentro(p, y + h, q)) expect(m.get(p, y + h, q)).toBe(0); }
  });
});

describe('el reino en una partida', () => {
  it('si se cerró el juego en plena justa, se vuelve adonde se estaba', () => {
    const { j, juego } = armar(llano()), s = r.sistemas.find((q) => q.id === 'reino')!;
    Object.assign(j, { hora: 0.1, eventos: { emitir() {}, on() {} } });
    s.cargar!(juego, { rango: 1, vuelta: [40, 11, 40] }); s.iniciar!(juego);
    expect(j.jugador.pos).toEqual([40, 11, 40]);
    expect((s.guardar!(juego) as { vuelta?: unknown }).vuelta).toBeUndefined();
  });
  it('todas las recetas entran en la mesa', () => { for (const q of r.recetas) if (/^(reino|herreria):/.test(q.da)) expect(Object.values(q.pide).reduce((a, b) => a + b, 0), q.da).toBeLessThanOrEqual(9); });
});
