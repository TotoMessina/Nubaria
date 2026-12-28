import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import type { Dialogo, Interactuable, Vec3 } from '../src/motor/tipos';
import { demorar, nuevo as asedioNuevo } from '../src/paquetes/asedio/reglas';
import { PLATOS as COMIDAS } from '../src/paquetes/cocina/platos';
import { Banquete } from '../src/paquetes/corte/cena';
import { entrada, pistas, sillas } from '../src/paquetes/corte/escena';
import { INVITADOS, invitadoDe, saboresDe } from '../src/paquetes/corte/gente';
import { armar as intrigar, GUIONES, posibles } from '../src/paquetes/corte/intrigas';
import { AMIGO, amanecer, type Cena, cerrar, corteDe, DURA, espadasDe, leer, nivelDe, nuevo, pelea, probar, puntuar, servir, tratoDe, vienen } from '../src/paquetes/corte/reglas';
import { mirar } from '../src/paquetes/reino/castillo';
import { armar, r } from './ayuda-reino';

const n = (id: string) => r.num(id), PIEDRA = n('base:pizarra'), TRONO: Vec3 = [48, 11, 45];
const azarDe = (s: number) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
/** Un salón de 13 × 11 con trono, cuatro mesas en fila y ocho sillas. */
const salon = (): Mundo => {
  const m = new Mundo(r);
  for (let x = 0; x < 96; x++) for (let z = 0; z < 96; z++) m.poner(x, 10, z, PIEDRA);
  m.indexar();
  for (let x = 41; x <= 55; x++) for (let z = 43; z <= 55; z++) { if (x === 41 || x === 55 || z === 43 || z === 55) for (let y = 11; y <= 13; y++) m.cambiar(x, y, z, PIEDRA); m.cambiar(x, 14, z, PIEDRA); }
  m.cambiar(48, 12, 55, 0); m.cambiar(48, 11, 55, n('pueblo:puerta')); m.cambiar(...TRONO, n('reino:trono')); m.cambiar(42, 11, 44, n('base:lampara'));
  for (let x = 46; x <= 49; x++) { m.cambiar(x, 11, 49, n('muebles:mesa')); m.cambiar(x, 11, 48, n('muebles:silla')); m.cambiar(x, 11, 50, n('muebles:silla')); }
  return m;
};
const celdas = (m: Mundo) => { const v = mirar(m, r, TRONO, { trono: n('reino:trono'), puerta: n('pueblo:puerta'), pendones: new Set([n('reino:pendon')]) }); expect(v.casa.falta).toBeFalsy(); return v.casa.celdas; };
const cena = (ids: string[], mas: Partial<Cena> = {}): Cena => ({ gente: ids.map((id) => ({ id, platos: [], charlo: false, suma: 0 })), juglar: false, bailaron: false, bufon: false, broma: null, adornos: 0, intriga: 'nada', discusion: 'nada', ...mas });

describe('la gente', () => {
  it('cada quien tiene dos gustos, uno que no, y puede comer dos platos que le encanten', () => {
    for (const i of INVITADOS) {
      expect(i.gusta).not.toContain(i.odia);
      expect(COMIDAS.filter((p) => probar(i, p.id).cara === 'encanta').length).toBeGreaterThanOrEqual(4);
      expect(COMIDAS.some((p) => probar(i, p.id).cara === 'mal')).toBe(true);
      if (i.rival) expect(invitadoDe(i.rival)?.rival).toBe(i.id);
    }
    expect(new Set(COMIDAS.flatMap((p) => saboresDe(p.lleva))).size).toBe(6);
  });
  it('al principio vienen cinco, y la reina recién con una gran corte', () => {
    const g = nuevo();
    expect(vienen(g)).toHaveLength(5); g.prestigio = 41; expect(vienen(g).some((x) => x.id === 'aldara')).toBe(false); g.prestigio = 42; expect(vienen(g)).toHaveLength(INVITADOS.length); expect(nivelDe(9999)).toBe(3);
  });
});

describe('las intrigas', () => {
  it('con cualquier grupo de tres a seis se arma una, y hay una sola persona que pudo ser', () => {
    const l = INVITADOS, grupos: (typeof l)[number][][] = [], azar = azarDe(7);
    for (let k = 0; k < 1 << l.length; k++) { const g = l.filter((_, i) => k & (1 << i)); if (g.length >= 3 && g.length <= 6) grupos.push(g); }
    const sin = grupos.filter((g) => { const x = intrigar(g, [], azar); if (x) { expect(posibles(g, x.dichos)).toEqual([x.culpable]); expect(Object.keys(x.dichos)).toHaveLength(g.length); } return !x; });
    expect(sin.map((g) => g.map((x) => x.id).join())).toEqual([]);
    expect(intrigar(l.slice(0, 2), [], azar)).toBeNull();
  });
  it('no repite una hasta haber visto las demás', () => {
    const vistas = GUIONES.slice(1).map((x) => x.id);
    for (let s = 1; s < 20; s++) expect(intrigar(INVITADOS.slice(0, 4), vistas, azarDe(s))!.guion).toBe(GUIONES[0]!.id);
  });
});

describe('los puntos', () => {
  it('una mesa vacía y muda saca una estrella; una completa, cinco', () => {
    const ids = ['roque', 'celia', 'ovidia'];
    expect(puntuar(cena(ids)).estrellas).toBe(1);
    const c = cena(ids, { juglar: true, bailaron: true, bufon: true, broma: 'bien', adornos: 4, intriga: 'cuenta' });
    for (const x of c.gente) { x.charlo = true; for (const p of [...COMIDAS].sort((a, b) => probar(invitadoDe(x.id)!, b.id).puntos - probar(invitadoDe(x.id)!, a.id).puntos).slice(0, 2)) servir(x, invitadoDe(x.id)!, p.id); }
    const t = puntuar(c);
    expect(t.estrellas).toBe(5); expect(t.total).toBeLessThanOrEqual(100); expect(t.comida).toBeGreaterThan(30);
    expect(servir(c.gente[0]!, invitadoDe('roque')!, 'cocina:pan')).toBe('lleno');
  });
  it('comer bien hace amistades en pocas cenas, y lo malo tiene tope', () => {
    const g = nuevo();
    let veces = 0;
    while (tratoDe(g, 'roque') < AMIGO && veces < 10) { const c = cena(['roque', 'celia'], { juglar: true, bailaron: true }); for (const x of c.gente) { x.charlo = true; for (const p of ['cocina:cazuela', 'cocina:guiso-verduras', 'cocina:pizza', 'cocina:humita']) servir(x, invitadoDe(x.id)!, p); } cerrar(g, c); veces++; }
    expect(veces).toBeGreaterThan(1); expect(veces).toBeLessThanOrEqual(4);
    expect(espadasDe(g)).toBeGreaterThan(0);
    const antes = tratoDe(g, 'aurelia'), mala = cena(['aurelia', 'celia']); mala.gente[0]!.suma = -99; cerrar(g, mala);
    expect(antes - tratoDe(g, 'aurelia')).toBeLessThanOrEqual(12);
  });
  it('avisa el día, y si no hubo nadie se van; las partidas viejas se leen', () => {
    const g = nuevo(); g.cita = { quienes: ['roque', 'celia'], juglar: false, bufon: false, faltan: 1 };
    expect([amanecer(g), amanecer(g), amanecer(g)]).toEqual(['hoy', 'nadie', null]); expect(g.cita).toBeNull();
    for (const d of [undefined, null, 4, {}]) expect(leer(d)).toEqual(nuevo());
    expect(leer({ cita: { quienes: ['nadie', 'roque'], juglar: true, bufon: true, faltan: 1 } }).cita).toBeNull();
    expect(pelea(['celia', 'anselmo', 'roque'])).toEqual(['anselmo', 'roque']); expect(pelea(['celia', 'roque'])).toBeNull();
  });
  it('los planos descubiertos demoran el asedio', () => {
    const g = asedioNuevo(); g.calma = 2; demorar(g, 3); expect(g.calma).toBe(-1); g.faltan = 2; demorar(g, 3); expect(g.faltan).toBe(5); g.faltan = 0; demorar(g, 3); expect(g.faltan).toBe(0);
  });
});

/** Un juego con inventario y diálogos de mentira. */
const mesa = (m: Mundo, cosas: Record<string, number>) => {
  const { j, juego } = armar(m), dichos: string[] = [], casillas = Object.entries(cosas).map(([id, k]) => ({ num: n(id), k }));
  const charla: { d: Dialogo | null } = { d: null };
  Object.assign(juego, {
    datos: {}, hora: 0.5, estado: 'juego', creativo: false, guardar() {}, hablar: (d: Dialogo) => { charla.d = d; }, avisar: (t: string) => dichos.push(t), eventos: { emitir() {}, on() {} },
    render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
    inventario: { casillas, elegido: 0, get actual() { return casillas[0]?.num ?? 0; }, cuenta: (k: number) => casillas.filter((c) => c.num === k).reduce((s, c) => s + c.k, 0), cuentaDe(id: string) { return this.cuenta(n(id)); }, gastar(k: number, q = 1) { if (this.cuenta(k) < q) return false; casillas.find((c) => c.num === k)!.k -= q; return true; }, sumar(k: number, q = 1) { const c = casillas.find((x) => x.num === k); if (c) c.k += q; else casillas.push({ num: k, k: q }); } },
  });
  j.jugador.pos = [48.5, 11, 46.5];
  const elegir = (t: string) => { const o = charla.d!.opciones.find((x) => x.texto.includes(t)); if (!o) throw new Error(`no está «${t}» en ${charla.d!.opciones.map((x) => x.texto).join(' | ')}`); expect(o.apagada).toBeUndefined(); o.accion?.(); };
  return { j, juego, dichos, charla, elegir, con: (nombre: string) => { [...j.interactuables].find((x: Interactuable) => x.nombre === nombre)!.alUsar(juego); } };
};

describe('la noche', () => {
  it('encuentra las sillas, el lugar para bailar y por dónde se entra', () => {
    const m = salon(), c = celdas(m), s = sillas({ mundo: m }, c, n('muebles:silla'), n('muebles:mesa')), p = pistas({ mundo: m }, c, s, TRONO);
    expect(s).toHaveLength(8);
    for (let i = 0; i < 8; i += 2) expect(s[i]!.mesa).toEqual(s[i + 1]!.mesa);
    for (const x of s) expect(Math.abs(x.mesa[2] - 49.5)).toBeLessThan(0.01);
    expect(p.length).toBeGreaterThan(10);
    expect(c.has(m.indice(...entrada({ mundo: m }, c, p[0]!)))).toBe(false);
  });
  it('llegan caminando, comen, bailan, discuten, se resuelve la intriga y se van', () => {
    const m = salon(), c = celdas(m), { j, juego, dichos, charla, elegir, con } = mesa(m, { 'cocina:pizza': 9, 'cocina:cazuela': 9, 'base:moneda': 20 }), s = sillas({ mundo: m }, c, n('muebles:silla'), n('muebles:mesa'));
    const g = nuevo(), f = new Banquete(juego, g, { quienes: ['roque', 'celia', 'anselmo', 'ovidia'], juglar: true, bufon: true, faltan: 0 }, c, TRONO, s, 2, azarDe(3));
    const correr = (seg: number) => { let fin = false; for (let t = 0; t < seg; t += 0.05) fin = f.actualizar(0.05) || fin; return fin; };
    correr(40);
    expect(f.fase).toBe('mesa'); expect(f.mesa.every((l) => l.p.sentado)).toBe(true); expect(j.interactuables.size).toBe(6);
    con('Maese Roque');
    expect(f.cena.gente[0]!.platos).toHaveLength(1); expect(g.servido).toEqual(['cocina:pizza']);
    con('Maese Roque'); expect(charla.d!.nombre).toBe('Maese Roque'); elegir('cazuela'); expect(f.cena.gente[0]!.platos).toHaveLength(2);
    con('Maese Roque'); elegir('hazañas'); expect(g.oyo).toEqual(['roque']);
    con('Pocacosa'); elegir('Dama Celia'); expect(f.cena.broma).toBe('bien');
    con('Trina Laúd'); elegir('baile'); correr(8);
    expect(f.mesa.filter((l) => l.p.baila && l.p.llego).length).toBe(4);
    correr(35); expect(f.mesa.every((l) => l.p.sentado)).toBe(true);
    // La intriga: se pregunta a todos y se deduce sin saber quién fue.
    expect(f.cena.intriga).toBe('pendiente');
    const x = (f as unknown as { intriga: { culpable: string; dichos: Parameters<typeof posibles>[1] } }).intriga, [fue] = posibles(f.mesa.map((l) => l.i), x.dichos);
    expect(fue).toBe(x.culpable);
    f.cena.gente.forEach((q) => { q.platos = [...q.platos, { id: 'cocina:pan', puntos: 1 }, { id: 'cocina:humita', puntos: 1 }].slice(0, 2); });
    for (const l of f.mesa) { con(l.i.nombre); elegir('qué vio'); }
    con(invitadoDe(fue!)!.nombre); elegir('fuiste vos'); elegir('Guardarle'); expect(f.cena.intriga).toBe('calla');
    correr(76 - f.reloj);
    expect(dichos.some((t) => t.includes('empezaron a discutir'))).toBe(true);
    con('Don Anselmo'); elegir('brindis'); expect(f.cena.discusion).toBe('paz');
    expect(correr(DURA)).toBe(true);
    const { nota } = cerrar(g, f.cena); expect(nota.estrellas).toBeGreaterThanOrEqual(3); expect(g.servido).toEqual([]);
    f.despedir(); correr(45); expect(f.fase).toBe('fin'); expect(j.interactuables.size).toBe(0);
  });
  it('si nadie corta la discusión, vuela un pan; y si sacan una silla, sigue de pie', () => {
    const m = salon(), c = celdas(m), { juego, dichos } = mesa(m, {}), s = sillas({ mundo: m }, c, n('muebles:silla'), n('muebles:mesa')), f = new Banquete(juego, nuevo(), { quienes: ['roque', 'anselmo'], juglar: false, bufon: false, faltan: 0 }, c, TRONO, s, 0, azarDe(3));
    const correr = (seg: number) => { for (let t = 0; t < seg; t += 0.05) f.actualizar(0.05); };
    correr(150); expect(f.cena.discusion).toBe('mal'); expect(dichos.some((t) => t.includes('Voló un pan'))).toBe(true); expect(f.cena.intriga).toBe('nada');
    const l = f.mesa[0]!; m.cambiar(...l.silla.pos, 0); f.mueble(l.silla.pos); correr(1); expect(l.p.sentado).toBe(false);
  });
  it('desde el trono: se invita, se paga, llegan al otro día y al final queda anotado', () => {
    const m = salon(), c = celdas(m), { juego, charla, elegir, dichos } = mesa(m, { 'base:moneda': 40 }), x = r.sistemas.find((q) => q.id === 'corte')!, dt = 0.05;
    juego.datos.reino = { rango: 1, trono: TRONO, nivel: 1, salon: c, muro: [], caja: 0, quitar() {} };
    x.cargar?.(juego, undefined as never); x.iniciar!(juego);
    const correr = (seg: number) => { for (let t = 0; t < seg; t += dt) x.actualizar!(juego, dt); }, v = corteDe(juego)!;
    v.opciones(() => {})[0]!.accion!();
    expect(charla.d!.opciones.find((o) => o.texto.startsWith('Mandar'))!.apagada).toBeTruthy();
    elegir('Roque'); elegir('Celia'); elegir('Mandar'); expect(juego.inventario.cuentaDe('base:moneda')).toBe(28); expect(v.resumen()).toContain('Mañana');
    (juego as { hora: number }).hora = 0.9; correr(0.1); (juego as { hora: number }).hora = 0.1; correr(1); expect(v.cena).toBe(false); expect(v.resumen()).toContain('Hoy');
    (juego as { hora: number }).hora = 0.5; correr(1); expect(v.cena).toBe(true);
    correr(DURA + 50); expect(v.cena).toBe(false); expect(charla.d!.nombre).toBe('El banquete');
    // Otra noche, cortada por la mitad: lo servido vuelve y la cena sigue en pie.
    juego.inventario.sumar(n('cocina:pan'), 1);
    x.cargar!(juego, { ...nuevo(), cenas: 1, cita: { quienes: ['roque', 'celia'], juglar: false, bufon: false, faltan: 0 }, servido: ['cocina:pan', 'cocina:pan'] }); (juego as { estado: string }).estado = 'juego'; x.iniciar!(juego); correr(1);
    expect(juego.inventario.cuentaDe('cocina:pan')).toBe(3); expect(corteDe(juego)!.cena).toBe(true);
    corteDe(juego)!.opciones(() => {})[0]!.accion!(); expect(charla.d!.nombre).toBe('El banquete'); expect(charla.d!.oficio).toContain('de 5 estrellas');
    expect((x.guardar!(juego) as { cenas: number; cita: unknown })).toMatchObject({ cenas: 2, cita: null }); expect(dichos.length).toBeGreaterThan(2);
  });
});
