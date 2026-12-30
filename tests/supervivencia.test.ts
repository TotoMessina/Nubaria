import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { Eventos } from '../src/motor/eventos';
import { choca } from '../src/motor/fisica';
import { generar } from '../src/motor/generador';
import { aArchivo, deArchivo, desempacar, empacar, VERSION, type Partida } from '../src/motor/guardado';
import { Inventario } from '../src/motor/inventario';
import { Juego } from '../src/motor/juego';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { Salud } from '../src/motor/salud';
import { CUERPO, type Golpeable, type Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Cueva } from '../src/paquetes/cuevas/trazado';
import { buscarSitio, HONDO, hondura, quien } from '../src/paquetes/supervivencia/aparicion';
import { ARCO, ESCUDO, METALES, PIEZAS, USOS } from '../src/paquetes/supervivencia/equipo';
import { MOLDES, PARTES } from '../src/paquetes/supervivencia/cuerpos';
import { FiguraMonstruo } from '../src/paquetes/supervivencia/figuras';
import { JEFES, MOMIA } from '../src/paquetes/estructuras/jefes';
import { volar, type Vuelo } from '../src/paquetes/supervivencia/flechas';
import { comun, elegir, MINERALES } from '../src/paquetes/supervivencia/minerales';
import { apuntarA, Monstruo, RASGOS, type Clase, type Suceso } from '../src/paquetes/supervivencia/monstruo';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), DT = 1 / 60;
const nuevo = () => new Inventario(registro, new Eventos());
const PICO = 'herramientas:cincel', CASCO = 'supervivencia:casco-hierro';

describe('desgaste', () => {
  it('se rompe al llegar al límite y sigue con la de repuesto, nueva', () => {
    const inv = nuevo(), num = n(PICO), total = inv.aguanta(num);
    inv.sumar(num, 2);
    expect(total).toBe(USOS[PICO]);
    for (let i = 1; i < total; i++) expect(inv.desgastar(num)).toBe(false);
    expect(inv.queda(num)).toBeCloseTo(1 / total);
    expect(inv.desgastar(num)).toBe(true);
    expect([inv.cuenta(num), inv.queda(num)]).toEqual([1, 1]);
  });
  it('lo que no tiene límite no se gasta, y en creativo nada', () => {
    const inv = nuevo();
    inv.sumar(n('gancho:gancho'));
    for (let i = 0; i < 2000; i++) inv.desgastar(n('gancho:gancho'));
    expect(inv.cuentaDe('gancho:gancho')).toBe(1);
    const c = nuevo();
    c.llenar();
    c.desgastar(n(PICO), 50);
    expect(c.queda(n(PICO))).toBe(1);
  });
  it('cada una tiene su propio desgaste, también tirada en el piso', () => {
    const inv = nuevo(), num = n(PICO);
    inv.sumar(num, 2);
    inv.elegir(1);
    inv.desgastar(num, 30);
    expect(inv.casillas.slice(0, 2).map((c) => c.gasto)).toEqual([0, 30]);
    const c = inv.sacar(1);
    expect(inv.queda(num)).toBe(1);
    inv.sumar(c.num, c.k, c.gasto);
    expect(inv.queda(num)).toBeCloseTo(1 - 30 / inv.aguanta(num));
  });
  it('la que se hace después de romper la última sale nueva', () => {
    const inv = nuevo(), r = registro.recetas.find((x) => x.da === PICO)!;
    for (const [id, k] of Object.entries(r.pide)) inv.sumar(n(id), k * 2);
    inv.fabricar(r);
    inv.desgastar(n(PICO), 100);
    inv.gastar(n(PICO));
    inv.fabricar(r);
    expect(inv.queda(n(PICO))).toBe(1);
  });
  it('todo lo que se gasta existe', () => { for (const id of Object.keys(USOS)) expect(registro.def(n(id)).herramienta?.usos, id).toBe(USOS[id]); });
});

describe('equipo', () => {
  it('ponerse algo lo saca de la mochila, y lo que había vuelve', () => {
    const inv = nuevo(), otro = n('supervivencia:casco-diamante');
    inv.sumar(n(CASCO)); inv.sumar(otro);
    expect(inv.vestir(n(CASCO))).toBe(true);
    expect([inv.cuentaDe(CASCO), inv.defensa]).toEqual([0, 2]);
    inv.vestir(otro);
    expect([inv.cuentaDe(CASCO), inv.cuenta(otro), inv.defensa]).toEqual([1, 0, 3]);
    inv.desvestir(0);
    expect([inv.cuenta(otro), inv.defensa]).toEqual([1, 0]);
    expect(inv.vestir(n('base:tabla'))).toBe(false);
  });
  it('lo primero que se fabrica queda puesto', () => {
    const inv = nuevo(), r = registro.recetas.find((x) => x.da === ESCUDO)!;
    for (const [id, k] of Object.entries(r.pide)) inv.sumar(n(id), k * 2);
    inv.fabricar(r);
    expect([inv.escudo, inv.cuentaDe(ESCUDO)]).toEqual([n(ESCUDO), 0]);
    inv.fabricar(r);
    expect(inv.cuentaDe(ESCUDO)).toBe(1);
  });
  it('mejor metal, más ataja; nunca del todo', () => {
    const lleva = METALES.map((m) => { const inv = nuevo(); for (const p of PIEZAS) { inv.sumar(n(`supervivencia:${p.id}-${m.id}`)); inv.vestir(n(`supervivencia:${p.id}-${m.id}`)); } return inv; });
    expect(lleva.map((i) => i.defensa)).toEqual([10, 15, 20]);
    const promedio = lleva.map((i) => { let s = 0; for (let k = 0; k < 1000; k++) s += i.amortiguar(5, k / 1000); return s / 1000; });
    [3, 2, 1].forEach((v, i) => expect(promedio[i]).toBeCloseTo(v, 1));
    expect(nuevo().amortiguar(5, 0.5)).toBe(5);
  });
  it('al romperse deja el lugar vacío', () => {
    const inv = nuevo();
    inv.sumar(n(CASCO)); inv.vestir(n(CASCO));
    expect(inv.desgastar(n(CASCO), inv.aguanta(n(CASCO)))).toBe(true);
    expect([inv.puesto[0], inv.cuentaDe(CASCO)]).toEqual([0, 0]);
  });
  it('se guarda y se recupera; una partida de antes abre igual', () => {
    const inv = nuevo(), m = new Mundo(registro);
    inv.sumar(n(CASCO)); inv.vestir(n(CASCO)); inv.desgastar(n(CASCO), 7);
    inv.sumar(n(PICO)); inv.desgastar(n(PICO), 30);
    const resto = { version: VERSION, semilla: 1, hora: 0, sistemas: {}, jugador: { pos: [0, 0, 0] as Vec3, nacer: [0, 0, 0] as Vec3, yaw: 0, pitch: 0 } };
    const p = deArchivo(aArchivo({ ...resto, ...empacar(registro, m, inv) } as Partida)), b = nuevo();
    desempacar(registro, new Mundo(registro), b, p);
    expect([b.puesto, b.queda(n(CASCO)), b.queda(n(PICO))]).toEqual([inv.puesto, inv.queda(n(CASCO)), inv.queda(n(PICO))]);
    const { equipo: _, usado: __, casillas: ___, espera: ____, ...vieja } = p, c = nuevo();
    desempacar(registro, new Mundo(registro), c, deArchivo(aArchivo(vieja)));
    expect([c.defensa, c.queda(n(PICO)), c.cuentaDe(PICO)]).toEqual([0, 1, 1]);
    expect(() => deArchivo(aArchivo({ ...p, usado: { [PICO]: -3 } }))).toThrow();
  });
});

describe('golpes', () => {
  /** Lo justo de un juego para recibir golpes, sin pantalla. */
  const pelea = () => {
    const inventario = nuevo(), jugador = new Jugador(), salud = new Salud();
    const j = Object.assign(Object.create(Juego.prototype) as Juego, { eventos: new Eventos(), inventario, jugador, salud, registro, estado: 'juego', cubierto: false, render: { cuerpo: { sacudir() {} } } });
    Object.defineProperty(j, 'creativo', { value: false });
    return j;
  };
  // Mira hacia −z: lo que viene de adelante empuja hacia +z.
  const deFrente: Vec3 = [0, 2, 5], deAtras: Vec3 = [0, 2, -5];
  it('el escudo en alto frena lo de adelante y se gasta; lo de atrás pasa', () => {
    const j = pelea();
    j.inventario.sumar(n(ESCUDO)); j.inventario.vestir(n(ESCUDO));
    expect(j.herir(3, 'x', { empuje: deFrente })).toBe(true); // bajo no frena
    j.salud.reiniciar();
    j.cubierto = true;
    expect(j.herir(3, 'x', { empuje: deFrente })).toBe(false);
    expect([j.salud.vida, j.inventario.queda(n(ESCUDO)) < 1]).toEqual([10, true]);
    j.salud.reiniciar();
    expect(j.herir(3, 'x', { empuje: deAtras })).toBe(true);
    expect(j.salud.vida).toBe(7);
  });
  it('la armadura no sirve para las caídas ni se gasta con ellas', () => {
    const j = pelea();
    j.inventario.sumar(n(CASCO)); j.inventario.vestir(n(CASCO));
    j.herir(4, 'x', { siempre: true });
    expect([j.salud.vida, j.inventario.queda(n(CASCO))]).toEqual([6, 1]);
    j.salud.reiniciar();
    j.herir(4, 'x', { empuje: deAtras });
    expect(j.inventario.queda(n(CASCO))).toBeLessThan(1);
  });
});

describe('minerales', () => {
  // Las minas tienen los suyos, repartidos de otra manera, las ciudades y las maravillas nivelan el suelo, y los refugios de montaña eligen su lugar según la roca que ven.
  registro.etapas.splice(0, registro.etapas.length, ...registro.etapas.filter((e) => e.id !== 'estructuras' && e.id !== 'ciudades' && e.id !== 'maravillas' && e.id !== 'altura'));
  const mundos = [1, 2, 7].map((s) => { const g = generar(registro, s); return { s, ...g }; });
  const sin = crearRegistro(paquetes);
  sin.etapas.splice(0, sin.etapas.length, ...sin.etapas.filter((e) => e.id !== 'minerales' && e.id !== 'estructuras' && e.id !== 'ciudades' && e.id !== 'maravillas' && e.id !== 'altura'));
  it('cada uno aparece desde su profundidad y todos salen en cada mundo', () => {
    for (const { s, mundo: m } of mundos) {
      const hay = new Map<number, number>();
      m.celdas.forEach((b, i) => { if (MINERALES.some((x) => n(x.id) === b)) { const [x, y, z] = m.posicion(i); hay.set(b, (hay.get(b) ?? 0) + 1); expect(m.cima(x, z) - y).toBeGreaterThanOrEqual(3); } });
      for (const x of MINERALES) expect(hay.get(n(x.id)) ?? 0, `${x.nombre}, semilla ${s}`).toBeGreaterThan(x.suelta === 'base:esquirla' ? 25 : 60);
      // El diamante es raro de verdad.
      expect(hay.get(n('supervivencia:mineral-diamante'))!).toBeLessThan(hay.get(n('supervivencia:mineral-hierro'))! / 25);
      expect(hay.get(n('supervivencia:mineral-carbon'))!).toBeGreaterThan(hay.get(n('supervivencia:mineral-diamante'))! * 4);
    }
  });
  it('lo más hondo es lo mejor', () => {
    const [carbon, , hierro, diamante] = MINERALES as [never, never, never, never];
    expect(elegir(MINERALES, 3, 0.5)).toBe(carbon);
    expect(comun(diamante, 10)).toBe(0);
    expect(comun(diamante, 17)).toBeGreaterThan(comun(diamante, 12));
    expect(comun(hierro, 12)).toBeGreaterThan(comun(carbon, 12));
    expect(elegir(MINERALES, 1, 0.5)).toBeNull();
  });
  it('sólo cambia piedra: lo demás queda igual, y siempre sale lo mismo', () => {
    const { mundo: a } = mundos[0]!, { mundo: b } = generar(sin, 1), nums = new Set([...MINERALES.map((x) => n(x.id)), n('horizonte:oro')]), piedra = n('base:pizarra');
    let mal = 0;
    a.celdas.forEach((v, i) => { if (v !== b.celdas[i] && !(nums.has(v) && b.celdas[i] === piedra)) mal++; });
    expect(mal).toBe(0);
    const otra = generar(registro, 1).mundo.celdas;
    expect(a.celdas.every((v, i) => v === otra[i])).toBe(true);
  });
  it('sueltan cosas que ya sirven para algo', () => { for (const x of MINERALES) expect(registro.recetas.some((r) => x.suelta in r.pide) || x.suelta.startsWith('maquinas:'), x.id).toBe(true); });
});

/** Un piso grande de piedra. */
const plano = (alto = 20) => { const m = new Mundo(registro); for (let x = 20; x < 80; x++) for (let z = 20; z < 80; z++) m.poner(x, alto - 1, z, n('base:pizarra')); m.indexar(); return m; };

describe('monstruos', () => {
  const seguir = (clase: Clase, m: Mundo, pos: Vec3, presa: Vec3, seg: number, aSalvo = false) => {
    const a = new Monstruo(clase, pos, () => 0.5), s: Suceso[] = [];
    for (let t = 0; t < seg; t += DT) { const x = a.actualizar(m, { pos: presa, aSalvo }, DT); if (x) s.push(x); }
    return { a, s };
  };
  it('ven, avisan y recién después pegan', () => {
    for (const c of ['errante', 'golem'] as const) {
      const { s } = seguir(c, plano(), [50.5, 20, 42.5], [50.5, 20, 50.5], 12);
      expect(s.slice(0, 3), c).toEqual(['nota', 'avisa', 'golpea']);
    }
  });
  it('si uno se corre durante el aviso, no llega', () => {
    const m = plano(), a = new Monstruo('errante', [50.5, 20, 46.5], () => 0.5), presa: Vec3 = [50.5, 20, 50.5], s: Suceso[] = [];
    for (let t = 0; t < 8; t += DT) { const x = a.actualizar(m, { pos: presa, aSalvo: false }, DT); if (x === 'avisa') presa[2] += 3; if (x) s.push(x); }
    expect(s).toContain('avisa');
    expect(s).not.toContain('golpea');
  });
  it('el esqueleto tira de lejos y no se arrima', () => {
    const { a, s } = seguir('esqueleto', plano(), [50.5, 20, 40.5], [50.5, 20, 52.5], 12);
    expect(s.filter((x) => x === 'dispara').length).toBeGreaterThan(2);
    expect(s).not.toContain('golpea');
    expect(Math.hypot(a.cuerpo.pos[0] - 50.5, a.cuerpo.pos[2] - 52.5)).toBeGreaterThan(4);
  });
  it('no atacan a quien está en la luz, salvo el gólem', () => {
    expect(seguir('errante', plano(), [50.5, 20, 44.5], [50.5, 20, 50.5], 8, true).s).toEqual([]);
    expect(seguir('golem', plano(), [50.5, 20, 44.5], [50.5, 20, 50.5], 8, true).s).toContain('golpea');
    const m = plano();
    m.cambiar(50, 20, 46, n('base:lampara'));
    expect(seguir('errante', m, [50.5, 20, 42.5], [50.5, 20, 50.5], 8).s).not.toContain('golpea');
  });
  it('no se caen al vacío persiguiendo a alguien', () => {
    const { a } = seguir('errante', plano(), [50.5, 20, 76.5], [50.5, 20, 88.5], 15);
    expect(a.cuerpo.pos[1]).toBeGreaterThanOrEqual(19.9);
  });
  it('los golpes sacan vida, y al gólem casi no lo mueven', () => {
    const m = plano(), corre = (c: Clase) => { const a = new Monstruo(c, [50.5, 20, 50.5], () => 0.5); a.golpear(3, [0, 0, 1], 1, 0); expect(a.vida).toBe(RASGOS[c].vida - 3); for (let i = 0; i < 12; i++) a.actualizar(m, { pos: [0, 0, 0], aSalvo: false }, DT); return a.cuerpo.pos[2] - 50.5; };
    expect(corre('errante')).toBeGreaterThan(corre('golem') * 3);
  });
  it('los jefes tienen cuerpo propio, y cada punto dice de qué material es', () => {
    for (const [id, m] of Object.entries(MOLDES)) for (const p of PARTES) {
      const g = m.partes[p](), n = g.getAttribute('position').count;
      expect(Array.from(g.getAttribute('position').array).every(Number.isFinite), `${id} ${p}`).toBe(true);
      expect(Array.from(g.getAttribute('normal').array).every(Number.isFinite), `${id} ${p}`).toBe(true);
      if (p !== 'ojos') { const a = g.getAttribute('materia').array; for (let i = 0; i < n * 4; i += 4) if (!(a[i]! | a[i + 1]! | a[i + 2]! | a[i + 3]!)) throw Error(`${id} ${p} sin material`); }
    }
    for (const j of Object.values(JEFES)) expect(Object.keys(MOLDES)).toContain(j.extra.id);
    expect(MOLDES[MOMIA.id]).toBeDefined();
  });
  it('en el juego se arma de a una parte por cuadro, y no se ve hasta estar entero', () => {
    const f = new FiguraMonstruo('errante', { id: 'faraon' }, true), a = new Monstruo('errante', [0, 0, 0], () => 0.5);
    a.presencia = 1;
    const vacias = () => { let n = 0; f.objeto.traverse((o) => { const g = (o as { geometry?: import('three').BufferGeometry }).geometry; if (g && !g.getAttribute('position')) n++; }); return n; };
    expect(vacias()).toBe(7);
    for (let k = 6; k >= 0; k--) { f.actualizar(a, 1 / 60); expect(vacias()).toBe(k); expect(f.objeto.visible).toBe(!k); }
    // El segundo igual ya encuentra todo hecho.
    const g = new FiguraMonstruo('errante', { id: 'faraon' }, true);
    g.actualizar(a, 1 / 60);
    expect(g.objeto.visible).toBe(true);
  });
  it('cada figura está de pie, mide lo que choca y es liviana', () => {
    for (const c of Object.keys(RASGOS) as Clase[]) {
      const f = new FiguraMonstruo(c);
      let mallas = 0, abajo = 9;
      f.objeto.updateMatrixWorld(true);
      f.objeto.traverse((o) => { const g = (o as { geometry?: import('three').BufferGeometry }).geometry; if (!g) return; mallas++; g.computeBoundingBox(); const b = g.boundingBox!.clone().applyMatrix4(o.matrixWorld); abajo = Math.min(abajo, b.min.y); expect(Number.isFinite(b.max.y)).toBe(true); });
      expect(f.objeto.name).toBe(c);
      expect(mallas).toBeLessThanOrEqual(7);
      expect(abajo, c).toBeGreaterThan(-0.08);
      expect(abajo, c).toBeLessThan(0.1);
    }
  });
});

describe('dónde aparecen', () => {
  it('afuera sólo de noche, lejos de la luz y nunca sobre lo construido', () => {
    const m = plano(), yo: Vec3 = [50, 20, 50];
    expect(buscarSitio(m, registro, yo, false)).toBeNull();
    for (let i = 0; i < 30; i++) { const s = buscarSitio(m, registro, yo, true)!; expect(s.hondo).toBe(0); expect(Math.hypot(s.pos[0] - 50, s.pos[2] - 50)).toBeGreaterThan(6.5); expect(choca(m, ...s.pos, 0.42, 1.9)).toBe(false); }
    for (let x = 20; x < 80; x++) for (let z = 20; z < 80; z++) m.cambios.set(m.indice(x, 19, z), n('base:pizarra'));
    expect(buscarSitio(m, registro, yo, true)).toBeNull();
    const l = plano();
    for (let x = 22; x < 80; x += 8) for (let z = 22; z < 80; z += 8) l.cambiar(x, 20, z, n('base:lampara'));
    expect(buscarSitio(l, registro, yo, true)).toBeNull();
  });
  it('en el fondo de las cuevas hay lugar, también de día', () => {
    // Se prueba cada 12 s: con uno de cada cuatro intentos alcanza para cruzarse con alguno por minuto.
    const azar = crearAzar(5);
    let salen = 0, van = 0;
    for (const s of [1, 2]) {
      const { mundo: m, datos } = generar(registro, s);
      m.indexar();
      for (const c of datos.cuevas as Cueva[]) {
        const p = c.ruta[Math.max(0, c.ruta.length - 5)]!;
        if (!hondura(m, ...p)) continue;
        for (let k = 0; k < 5; k++) { van++; const x = buscarSitio(m, registro, p, false, azar); if (x) { salen++; expect(x.hondo).toBeGreaterThan(0); } }
      }
    }
    expect(van).toBeGreaterThan(30);
    expect(salen / van).toBeGreaterThan(0.25);
  });
  it('los gólems sólo salen en lo hondo', () => {
    expect(quien(HONDO - 1, () => 0.1)).toBe('errante');
    expect([0.1, 0.5, 0.9].map((a) => quien(HONDO, () => a))).toEqual(['golem', 'errante', 'esqueleto']);
  });
});

describe('flechas', () => {
  const vivo = (pos: Vec3): Golpeable => ({ radio: 0.6, centro: () => pos, alGolpear() {} });
  const tirar = (f: Vuelo, m: Mundo, vivos: Golpeable[], pies: Vec3) => { for (let t = 0; t < 4; t += DT) { const r = volar(f, m, DT, vivos, pies); if (r) return r; } return null; };
  it('las mías dan en las criaturas y las de los esqueletos, en mí', () => {
    const m = plano(), blanco = vivo([50, 21, 60]);
    expect(tirar({ pos: [50, 21.4, 50], vel: [0, 1, 30], dano: 3, mia: true, reloj: 6 }, m, [blanco], [50, 20, 50])?.quien).toBe(blanco);
    const de: Vec3 = [50, 21.3, 62], a: Vec3 = [50, 21, 50];
    expect(tirar({ pos: de, vel: apuntarA(de, a, 17), dano: 2, mia: false, reloj: 6 }, m, [vivo([50, 21, 58])], [50, 20, 50])?.yo).toBe(true);
  });
  it('una pared las frena', () => {
    const m = plano();
    for (let y = 20; y < 24; y++) for (let x = 47; x < 54; x++) m.poner(x, y, 55, n('base:pizarra'));
    const r = tirar({ pos: [50, 21.4, 50], vel: [0, 1, 34], dano: 3, mia: true, reloj: 6 }, m, [vivo([50, 21, 60])], [50, 20, 50]);
    expect(r?.bloque).toBe(true);
    expect(r!.punto[2]).toBeCloseTo(55, 1);
  });
});

it('todo lo nuevo se puede fabricar y se explica', () => {
  const nuevas = registro.bloques.filter((b) => b?.id.startsWith('supervivencia:') && !b.id.includes(':mineral-')).map((b) => b!);
  expect(nuevas.length).toBe(3 + 2 + METALES.length * PIEZAS.length);
  for (const b of nuevas) { expect(registro.recetas.some((r) => r.da === b.id), b.id).toBe(true); expect(b.detalle).toBeTruthy(); if (b.equipo) expect(CUERPO).toContain(b.equipo.lugar); }
  expect(registro.def(n(ARCO)).herramienta?.usos).toBeGreaterThan(0);
});
