import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar, generarLejos } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { VENTA } from '../src/paquetes/muebleria/index';
import { anotar, decir, DURA, elegir, hablable, RECUERDAN, TEXTOS, type Hecho, type Tema } from '../src/paquetes/plaza/charlas';
import { ABRE, abierto, BIEN, entran, FIESTAS, lugaresPara, paga, SEMANA, surtir, tocaEl, vuelta } from '../src/paquetes/plaza/reglas';
import { alcanzar, celdaDe } from '../src/paquetes/pueblo/caminos';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';

const r = crearRegistro(paquetes), con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[], pueblos = con.datos.vecindad as Poblado[], s = r.sistemas.find((q) => q.id === 'plaza')!;
m.indexar();
Math.random = crearAzar(5);

describe('la semana', () => {
  it('cada ciudad tiene un mercado y una fiesta por semana, y nunca hay dos iguales el mismo día', () => {
    for (let i = 0; i < 6; i++) { const l = Array.from({ length: SEMANA }, (_, d) => tocaEl(d, i)); expect([l.filter((x) => x === 'mercado').length, l.filter((x) => x === 'fiesta').length]).toEqual([1, 1]); }
    for (let d = 0; d < SEMANA; d++) for (const c of ['mercado', 'fiesta']) expect([0, 1, 2, 3, 4, 5].filter((i) => tocaEl(d, i) === c).length).toBeLessThan(2);
    expect([abierto('mercado', ABRE.mercado[0]), abierto('mercado', ABRE.mercado[1]), abierto('fiesta', 0.55)]).toEqual([true, false, true]);
  });
});

describe('el mercado', () => {
  const armar = (c: string, n: number) => surtir('x', c, (id) => r.existe(id), VENTA.filter((x) => !x.fama), crearAzar(n));
  it('en todas las tierras hay qué vender, qué comer y un mueble', () => {
    for (const c of Object.keys(FIESTAS)) for (let n = 0; n < 10; n++) {
      const p = armar(c, n);
      expect([p.compras.length, p.comida.length, p.cosas.length, !!p.ganga], c).toEqual([3, 2, 4, true]);
      for (const x of [...p.compras, ...p.comida, ...p.cosas, p.ganga!]) expect(r.existe(x.id), x.id).toBe(true);
    }
  });
  it('revender lo comprado no da ganancia ni en la feria de la cosecha', () => {
    for (const c of Object.keys(FIESTAS)) for (let n = 0; n < 10; n++) for (const v of [...armar(c, n).comida, ...armar(c, n).cosas]) { const p = PRECIOS[v.id]; if (p) expect(v.soles, v.id).toBeGreaterThan((v.cantidad / p[0]) * p[1] * 2.3); }
  });
  it('compran hasta cansarse, y una semana de mercado vale menos que un día de buen trabajo', () => {
    const c = { id: 'jardin:baya', lotes: 4 };
    expect([entran(c, 100), entran(c, 2), entran(c, 0)]).toEqual([4, 2, 0]);
    for (const t of Object.keys(FIESTAS)) expect(armar(t, 3).compras.reduce((s, x) => s + paga(x.id, x.lotes), 0), t).toBeLessThan(110);
  });
});

describe('la plaza', () => {
  const casos = [['de casa', () => ({ mundo: m, datos: con.datos })], ['de los cerezos', () => generarLejos(r, 2, 1)], ['de la fragua', () => generarLejos(r, 2, 2)]] as const;
  for (const [cual, hacer] of casos) it(`en todas entran los puestos, el músico y la ronda (archipiélago ${cual})`, () => {
    const x = hacer(); x.mundo.indexar();
    for (const c of x.datos.ciudades as Ciudad[]) {
      const l = lugaresPara(x.mundo, c.centro, c.puertas, 6), v = vuelta(x.mundo, c.centro);
      expect(l.length, `${c.cultura} puestos`).toBeGreaterThanOrEqual(3);
      expect(v.length, `${c.cultura} ronda`).toBeGreaterThanOrEqual(4);
      for (const p of l) for (const q of l) if (p !== q) expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeGreaterThanOrEqual(2);
    }
  }, 300000);
});

describe('las charlas', () => {
  const h = (tema: Tema, dia: number, mas: Partial<Hecho> = {}): Hecho => ({ tema, dia, ...mas });
  it('se habla unos días, y lo de una ciudad queda en esa ciudad', () => {
    expect([hablable(h('casa', 3), 3, 'a'), hablable(h('casa', 3), 3 + DURA, 'a'), hablable(h('mercado', 3), 4, 'a')]).toEqual([true, false, false]);
    expect([hablable(h('guardia', 3, { ciudad: 'a' }), 3, 'a'), hablable(h('guardia', 3, { ciudad: 'a' }), 3, 'b')]).toEqual([true, false]);
  });
  it('lo repetido se renueva y no se junta sin fin', () => {
    let l: Hecho[] = [];
    for (let i = 0; i < 40; i++) l = anotar(l, h('negocio', i, { dato: `n${i}` }));
    expect(l).toHaveLength(RECUERDAN);
    expect(anotar(l, h('negocio', 50, { dato: 'n39' })).filter((x) => x.dato === 'n39')).toEqual([h('negocio', 50, { dato: 'n39' })]);
  });
  it('nadie repite lo que ya dijo, y sin novedades se calla', () => {
    const l = [h('casa', 1), h('faro', 1)];
    expect(elegir(l, 1, 'a', (x) => x.tema === 'casa', Math.random)?.tema).toBe('faro');
    expect(elegir(l, 1, 'a', () => true, Math.random)).toBeNull();
  });
  it('todas las frases quedan completas y con mayúscula', () => {
    for (const [t, x] of Object.entries(TEXTOS)) for (const como of ['vos', 'entre'] as const) for (let i = 0; i < x[como].length; i++) {
      const f = decir(h(t as Tema, 1, { dato: 'la moto' }), como, () => (i + 0.5) / x[como].length);
      expect(f).not.toContain('{}');
      expect(f, f).toMatch(/^[¿¡]?\p{Lu}/u);
    }
  });
  it('del golpe nadie sospecha de quien juega', () => { for (const f of [...TEXTOS.golpe.vos, ...TEXTOS.golpe.entre]) expect(f).not.toMatch(/fuiste vos|robaste/i); });
});

/** Un juego con lo justo, parado en la plaza de la ciudad `i`, el día que toca eso. */
const jugar = (i: number, clase: 'mercado' | 'fiesta', hora: number) => {
  const c = ciudades[i]!, dia = Array.from({ length: SEMANA }, (_, d) => d).find((d) => tocaEl(d, i) === clase)!, inter = new Set<Interactuable>(), oyen: Record<string, ((d: never) => void)[]> = {}, tiene: Record<string, number> = { 'base:moneda': 500 }, dicho: string[] = [], vida = { mercado: false, fiesta: 0 };
  let d: Dialogo | null = null, amistad = 0;
  pueblosVecinos.lista = () => ciudades.map((x) => { const t = pueblos.find((p) => claveDe(p) === x.clave)!; return { t: { ...t, centro: x.centro, origen: t.origen ?? t.centro }, e: { conocido: true }, querer: (_: Juego, n: number) => { amistad += n; } } as never; });
  pueblosVecinos.vida = () => vida as never;
  const idDe = (n: number) => r.def(n).id;
  const j = {
    registro: r, mundo: m, datos: { ciudades } as Record<string, unknown>, hora, esNoche: false, creativo: false, estado: 'juego', interactuables: inter, archipielago: [0, 0],
    jugador: { pos: [c.centro[0] + 3, c.centro[1], c.centro[2]] as Vec3, vel: [0, 0, 0], ojos: [0, 0, 0], montura: null },
    inventario: { cuentaDe: (id: string) => tiene[id] ?? 0, gastar: (n: number, k: number) => { const id = idDe(n); if ((tiene[id] ?? 0) < k) return false; tiene[id]! -= k; return true; }, sumar: (n: number, k: number) => { tiene[idDe(n)] = (tiene[idDe(n)] ?? 0) + k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {},
    eventos: { emitir() {}, on: (k: string, f: (x: never) => void) => { (oyen[k] ??= []).push(f); } }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  };
  const nada = { hidden: false, innerHTML: '', append() {}, classList: { toggle() {} }, querySelector: () => ({ textContent: '', innerHTML: '', style: {} }) };
  (globalThis as { document?: unknown }).document = { createElement: () => nada, getElementById: () => null };
  const juego = j as unknown as Juego, pasar = (seg: number) => { for (let q = 0; q < seg; q += 0.05) s.actualizar!(juego, 0.05); };
  s.cargar!(juego, { dia }); s.iniciar!(juego);
  return { j, c, inter, tiene, dicho, vida, pasar, oyen, g: () => s.guardar!(juego) as { ronda: string; hechos: Hecho[]; dia: number }, dialogo: () => d!, amistad: () => amistad, elegir: (q: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(q)); o?.accion?.(); return !!o; } };
};

describe('un día en la ciudad', () => {
  it('el mercado se arma, compra, vende y se levanta', () => {
    const x = jugar(0, 'mercado', 0.1);
    x.pasar(1);
    expect(x.inter.size).toBe(3);
    expect(x.vida.mercado).toBe(true);
    const puesto = (q: string) => [...x.inter].find((i) => i.rotulo?.startsWith(q))!;
    puesto('Cosas usadas').alUsar(x.j as unknown as Juego);
    const antes = x.tiene['base:moneda']!;
    expect(x.elegir('Comprar 1 ×')).toBe(true);
    expect(x.tiene['base:moneda']).toBeLessThan(antes);
    expect(Object.keys(x.tiene).some((id) => id.startsWith('muebles:'))).toBe(true);
    expect(x.dialogo().opciones.some((o) => o.texto.startsWith('Comprar 1 ×'))).toBe(false);
    puesto('Compra al paso').alUsar(x.j as unknown as Juego);
    const quiere = x.dialogo().tratos![0]!.pide[0]!, id = (quiere as { id: string }).id;
    x.tiene[id] = 999;
    puesto('Compra al paso').alUsar(x.j as unknown as Juego);
    const oro = x.tiene['base:moneda']!;
    expect(x.elegir('Vender')).toBe(true);
    expect(x.tiene['base:moneda']).toBeGreaterThan(oro);
    expect(x.tiene[id]).toBeGreaterThan(0);
    x.j.hora = 0.41;
    x.pasar(1);
    expect(x.inter.size).toBe(0);
    expect(x.vida.mercado).toBe(false);
  });
  it('en la fiesta se baila la ronda, y el premio se da una sola vez', () => {
    const x = jugar(1, 'fiesta', 0.45);
    x.pasar(1);
    expect(x.vida.fiesta).toBeGreaterThan(0);
    const musico = [...x.inter][0]!, aros = vuelta(m, x.c.centro);
    const bailar = (pisar: boolean) => { musico.alUsar(x.j as unknown as Juego); expect(x.elegir('Bailar')).toBe(true); for (let k = 0; k < 400; k++) { if (pisar) { const a = aros[(k >> 1) % aros.length]!; x.j.jugador.pos = [a[0] + 0.5, a[1], a[2] + 0.5]; } x.pasar(0.1); } };
    x.j.jugador.pos = [x.c.centro[0] + 20, x.c.centro[1], x.c.centro[2]];
    bailar(false);
    expect(x.g().ronda).toBe('');
    bailar(true);
    expect(x.tiene['feria:farolito-amarillo']).toBe(2);
    expect(x.amistad()).toBeGreaterThan(0);
    bailar(true);
    expect(x.tiene['feria:farolito-amarillo']).toBe(2);
    expect(BIEN).toBeLessThan(1);
  });
  it('en todas las ciudades la ronda se gana caminando, sin correr', () => {
    ciudades.forEach((c, i) => {
      const x = jugar(i, 'fiesta', 0.45), u = x.j.jugador, aros = vuelta(m, c.centro);
      u.pos = [aros[0]![0] + 0.5, aros[0]![1], aros[0]![2] + 0.5];
      x.pasar(0.6);
      [...x.inter][0]!.alUsar(x.j as unknown as Juego);
      expect(x.elegir('Bailar')).toBe(true);
      for (let k = 1; k <= aros.length; k++) {
        const meta = aros[k % aros.length]!, l = alcanzar(m, celdaDe(m, u.pos)!, 3000, (p) => p.join() === meta.join());
        expect(l.hallado, `${c.cultura}: no se llega al aro ${k}`).not.toBeNull();
        for (const p of l.ruta(l.hallado!).slice(1)) { x.pasar(1 / 4.6); u.pos = [p[0] + 0.5, p[1], p[2] + 0.5]; }
        x.pasar(0.1);
      }
      expect(x.g().ronda, c.cultura).not.toBe('');
    });
  });
  it('la gente comenta al pasar lo que se hizo, y deja leer los otros avisos', () => {
    const x = jugar(2, 'mercado', 0.5), p = x.j.jugador.pos;
    for (const [nombre, d] of [['Ana', 1], ['Beto', 2.5]] as const) x.inter.add({ radio: 0.7, nombre, centro: () => [p[0] + d, p[1] + 1, p[2]], alUsar() {}, persona: { id: `ciudad:${nombre}`, semilla: 1, ocupado: false } } as never);
    // Los oyentes se anotan una sola vez, en la primera partida.
    x.g().hechos.unshift({ tema: 'negocio', dia: x.g().dia, dato: 'La herrería' });
    x.pasar(8);
    expect(x.dicho).toHaveLength(0);
    x.pasar(60);
    expect(x.dicho.length).toBeGreaterThan(0);
    expect(x.dicho.every((t) => /^(Ana|Beto)( a (Ana|Beto))?: «.+»$/.test(t) || t.startsWith('Hoy hay'))).toBe(true);
  });
});
