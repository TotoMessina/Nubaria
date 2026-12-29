import { beforeAll, describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { Jugador } from '../src/motor/jugador';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Lugar, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Cual } from '../src/paquetes/cosido/dominios';
import type { Cosido } from '../src/paquetes/cosido/tejido';
import { buscar as buscarClaro } from '../src/paquetes/costurera/claro';
import { type Guardado as Costura, nuevo as deCostura } from '../src/paquetes/costurera/reglas';
import { buscarSitio, Carrera, CORRE, cruces, DECIDE, DUELO, ENTRE_HILOS, escape, type Guardado, HECHO, leer, libre, nadieDe, nuevo, PREMIO, PUNTADAS, puntadasDe, RONDAS, Volea } from '../src/paquetes/nadie/reglas';
import { NOMBRES, PIERDE } from '../src/paquetes/nadie/textos';
import { Andador } from '../src/paquetes/propiedades/escena';
import { CON_HISTORIA, HECHA, nuevo as deRelatos } from '../src/paquetes/relatos/reglas';
import { charlas, nuevo as deSenores, TODOS } from '../src/paquetes/senores/reglas';

const r = crearRegistro(paquetes);
let m: Mundo, datos: Record<string, unknown>;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
beforeAll(() => {
  const nada = (): unknown => ({ style: {}, classList: { toggle() {} }, querySelector: nada, append() {}, getContext: () => null });
  (globalThis as { document?: unknown }).document = { createElement: nada, getElementById: () => null };
  ({ mundo: m, datos } = generar(r, 7, 'tapiz')); m.indexar();
}, 420_000);
const sedeDe = (d: Record<string, unknown>) => (d.senores as { sedes: Record<string, Vec3> }).sedes.costura!;

describe('las reglas', () => {
  it('lee partidas viejas o rotas, y no se queda sin decisión', () => {
    for (const d of [undefined, 3, {}, { paso: 3 }, { paso: 2, sitio: [1, 'x', 2] }]) expect(leer(d, 3)).toEqual(nuevo());
    expect(leer({ paso: 4, sitio: [1, 2, 3], destino: 'romper' }, 3).paso).toBe(DECIDE); expect(leer({ paso: 9, sitio: [1, 2, 3], destino: 'cosido', nombre: 40, ronda: 8 }, 3)).toMatchObject({ paso: HECHO, nombre: 2, ronda: 3 });
    expect(PIERDE).toHaveLength(RONDAS.length); expect(new Set(NOMBRES.map((n) => n.nombre)).size).toBe(3);
  });
  /** Una ronda, con alguien que le pega cuando la ve a `a` metros. */
  const jugar = (ronda: number, a: number, dist = 7) => { const v = new Volea(ronda), n: Vec3 = [0, 1.2, 0], u: Vec3 = [dist, 1.2, 0]; let cosidas = 0; for (let t = 0; t < 60; t += 1 / 60) { const q = v.pasar(1 / 60, n, u); if (q === 'cose') cosidas++; if (q === 'corta') return { t, cosidas }; if (v.fase === 'viene' && plano(v.pos, u) < a) v.pegar(); } return { t: 60, cosidas }; };
  it('la aguja se devuelve a tiempo en las tres rondas, y sin pegarle no se gana', () => {
    for (const k of [0, 1, 2]) for (const d of [5, 7, 12]) { const x = jugar(k, 2.4, d); expect(x.cosidas, `ronda ${k} a ${d} m`).toBe(0); expect(x.t).toBeLessThan(25); }
    expect(jugar(0, 0).t).toBe(60); expect(jugar(2, 0).cosidas).toBeGreaterThan(5);
    // Pegado no tira, y entre que se la ve cerca y que llega hay tiempo de reaccionar.
    expect(jugar(0, 2, 2).t).toBe(60); const v = new Volea(2); v.van = 3; expect(3.6 / v.rapidez).toBeGreaterThan(0.28);
  });
  it('las puntadas van de un lado al otro y entran en el claro', () => {
    const l = puntadasDe([10, 30, 10]); expect(l).toHaveLength(PUNTADAS);
    for (const [i, p] of l.entries()) { expect(plano(p, [10.5, 0, 10.5])).toBeLessThan(3.5); if (i) expect(Math.sign(p[0] - 10.5)).toBe(-Math.sign(l[i - 1]![0] - 10.5)); }
  });
});

describe('el lugar', () => {
  it('hay claro en La Costura, se llega a pie y la aguja entra igual', () => {
    const w = m, d = datos, t = d.cosido as Cosido, q = buscarSitio(w, sedeDe(d), (x, z) => t.dominioEn(x, z)?.id === 'costura')!;
    expect(q).toBeTruthy(); expect(libre(w, q.sitio, 3)).toBe(true); expect(q.ruta.at(-1)).toEqual(q.sitio); expect(q.ruta.length).toBeGreaterThan(90); expect(escape(w, sedeDe(d), q.sitio, (x, z) => t.dominioEn(x, z)?.id === 'costura')).toEqual(q.ruta);
    const hilos = cruces(q.ruta); console.log('camino', q.ruta.length, 'hilos', hilos.length, 'a', Math.round(plano(q.sitio, sedeDe(d))));
    expect(hilos.length).toBeGreaterThan(0); for (const [i, h] of hilos.entries()) if (i) expect(h.en - hilos[i - 1]!.en).toBeGreaterThanOrEqual(ENTRE_HILOS);
    expect(buscarClaro(w, t, sedeDe(d), (x, z) => Math.hypot(q.sitio[0] - x, q.sitio[2] - z) < 16, 12)).toBeTruthy();
  }, 120_000);
  /** Corre atrás con el cuerpo de verdad, siguiendo las mismas celdas. */
  const correr = (w: Mundo, ruta: Vec3[], como: { corre: boolean; salta: boolean }) => {
    const c = new Carrera(ruta), n = new Andador([ruta[0]![0] + 0.5, ruta[0]![1], ruta[0]![2] + 0.5]), u = new Jugador(); u.pos = [n.pos[0], n.pos[1], n.pos[2]]; let k = 0, enredos = 0, saltos = 0, escapes = 0;
    for (let t = 0; t < 90; t += 1 / 60) {
      const va = c.espera ? 0 : ruta.length - 1 - n.ruta.length, que = c.pasar(1 / 60, va, n.pos, u.pos);
      if (que === 'arranca') n.ruta = ruta.slice(1).map((p) => [...p] as Vec3);
      if (que === 'enreda') enredos++; if (que === 'salta') saltos++; if (que === 'escapa') return { t, enredos, saltos, escapes: 1 }; if (que === 'llega') return { t, enredos, saltos, escapes };
      n.avanzar(1 / 60, c.rapidez(plano(n.pos, u.pos)));
      // Mira unas celdas más adelante, sin pasarse de quien persigue.
      while (k < va - 1 && k < ruta.length - 1 && plano([ruta[k]![0] + 0.5, 0, ruta[k]![2] + 0.5], u.pos) < 0.9) k++;
      const a = ruta[k]!, dx = a[0] + 0.5 - u.pos[0], dz = a[2] + 0.5 - u.pos[2]; u.yaw = Math.atan2(dx, -dz);
      const hilo = como.salta && c.hilos.some((h, i) => { if (!c.puesto(i, va)) return false; const s = (u.pos[0] - h.pos[0] - 0.5) * h.dx + (u.pos[2] - h.pos[2] - 0.5) * h.dz; return s > -1.5 && s < 0 && plano(u.pos, [h.pos[0] + 0.5, 0, h.pos[2] + 0.5]) < 2.2; });
      if (c.enredo) u.vel = [0, u.vel[1], 0]; else u.mover(w, r, { lateral: 0, avance: Math.hypot(dx, dz) > 0.3 ? 1 : 0, salta: u.enSuelo ? hilo || a[1] > u.pos[1] + 0.4 : u.vel[1] > 0, corre: como.corre }, 1 / 60);
    }
    return { t: 90, enredos, saltos, escapes };
  };
  it('se la alcanza corriendo, saltando los hilos o enredándose alguna vez, y parado se escapa', () => {
    {
      const w = m, d = datos, t = d.cosido as Cosido, l = buscarSitio(w, sedeDe(d), (x, z) => t.dominioEn(x, z)?.id === 'costura')!.ruta.slice(14), bien = correr(w, l, { corre: true, salta: true }), torpe = correr(w, l, { corre: true, salta: false }); console.log('salta', bien, 'se enreda', torpe);
      expect(bien.escapes).toBe(0); expect(bien.t).toBeLessThan(60); expect(bien.saltos).toBeGreaterThan(0); expect(bien.saltos).toBeGreaterThan(bien.enredos); expect(torpe.enredos).toBeGreaterThan(0); expect(torpe.escapes).toBe(0);
    }
    const c = new Carrera(cruces([]).length ? [] : Array.from({ length: 80 }, (_, i): Vec3 => [i, 30, 0])); expect(c.pasar(0.1, 0, [0, 30, 0], [-2, 30, 0])).toBe('arranca'); expect(c.pasar(0.1, 22, [22, 30, 0], [-2, 30, 0])).toBe('escapa'); expect(c.espera).toBe(true);
  }, 120_000);
});

const partida = (g: Partial<Guardado> = {}, hechas: readonly Cual[] = CON_HISTORIA, costura: Partial<Costura> = {}) => {
  let d: Dialogo | null = null;
  const bolsa: Record<string, number> = {}, dicho: string[] = [], marcas: string[] = [], [yo, rel, cos, sen] = ['nadie', 'relatos', 'costurera', 'senores'].map((id) => r.sistemas.find((s) => s.id === id)!) as [(typeof r.sistemas)[0], (typeof r.sistemas)[0], (typeof r.sistemas)[0], (typeof r.sistemas)[0]], jugador = new Jugador();
  const j = {
    registro: r, mundo: m, semilla: 7, datos: { ...datos } as Record<string, unknown>, dimension: null, hora: 0.1, esNoche: false, creativo: false, estado: 'juego', interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(), jugador, dotes: jugador.dotes, esBloque: () => true,
    inventario: { cuentaDe: (id: string) => bolsa[id] ?? 0, gastar: () => true, sumar: (n: number, k: number) => { const { id } = r.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {}, eventos: { emitir() {}, on() {} }, render: { objetos: { add() {}, remove() {} }, particulas: { estallar() {} } },
  }, juego = j as unknown as Juego;
  j.datos.mapa = { revelar: (l: Lugar) => { marcas.push(l.id); } };
  sen.cargar!(juego, { ...deSenores(), puntos: Object.fromEntries(TODOS.map((x) => [x, 30])), conocidos: [...TODOS] }); cos.cargar!(juego, { ...deCostura(), ...costura });
  rel.cargar!(juego, { ...deRelatos(), pasos: { ...deRelatos().pasos, ...Object.fromEntries(hechas.map((x) => [x, HECHA])) } }); yo.cargar!(juego, { ...nuevo(), ...g });
  for (const s of [sen, cos, rel, yo]) s.iniciar!(juego);
  const p = {
    j, juego, bolsa, dicho, marcas, g: () => yo.guardar!(juego) as Guardado, d: () => d!, nota: () => r.notas.find((n) => n.id === 'nadie')!.renglones(juego), lugar: () => r.lugares.find((l) => l.id === 'nadie')!.lista(juego),
    pasar(seg: number, dt = 0.05) { for (let t = 0; t < seg; t += dt) yo.actualizar!(juego, dt); }, costurera(seg: number) { for (let t = 0; t < seg; t += 0.05) cos.actualizar!(juego, 0.05); },
    elegir(t: string) { const o = d!.opciones.find((x) => x.texto.startsWith(t)); if (!o || o.apagada) return false; o.accion?.(); return true; },
    con(c: Cual) { d = { nombre: '', color: '#fff', parrafos: [], opciones: [...charlas].flatMap((f) => f(juego, c, 'Retal', () => {})) }; },
    ir(a: Readonly<Vec3>) { jugador.pos = [a[0] + 0.5, a[1], a[2] + 0.5]; }, hay: (n: string) => [...j.interactuables].find((x) => x.nombre === n), usar(n: string) { const i = p.hay(n); i?.alUsar(juego); return !!i; },
    /** Da las puntadas, de aro en aro. */
    coser() { for (const q of puntadasDe(p.g().sitio!)) { jugador.pos = [...q]; p.pasar(0.1); } },
    /** Gana lo que quede del duelo, pegándole a la aguja cuando llega. */
    duelo() { const s = p.g().sitio!; p.ir([s[0] + 8, s[1], s[2]]); for (let k = 0; k < 6000 && p.g().paso === DUELO; k++) { p.pasar(0.02, 0.02); const a = [...j.golpeables].find((x) => x.nombre === 'La aguja'); if (a && a.radio > 0 && plano(a.centro(), jugador.pos) < 2.6) a.alGolpear(juego, [0, 0, 1], { dano: 1, empuje: 1, congela: 0 }); } },
  };
  return p;
};

describe('en una partida', () => {
  it('Retal lo cuenta recién con todas las historias terminadas', () => {
    const p = partida({}, CON_HISTORIA.slice(1)); p.con('costura'); expect(p.elegir('Contarle del hilo negro')).toBe(false); expect(p.nota()).toEqual([]);
    const q = partida(); expect(q.nota()[0]).toMatchObject({ titulo: 'El hilo negro', listo: true }); q.con('costura'); expect(q.elegir('Contarle del hilo negro')).toBe(true); expect(q.d().parrafos[1]).toContain('los 12 hilos negros');
  });
  it('entero: la persecución, el duelo, coserlo con un nombre y el regalo de cada día', () => {
    const p = partida(), u = p.j.jugador; p.con('costura'); p.elegir('Contarle del hilo negro'); expect(p.elegir('Seguir el hilo')).toBe(true); expect(p.g().paso).toBe(CORRE);
    const sale = p.lugar()[0]!.pos as Vec3, s = p.g().sitio!; expect(plano(sale, sedeDe(datos))).toBeLessThan(30);
    p.ir([sale[0], sale[1], sale[2]]); p.pasar(0.1); expect(p.d().parrafos.join(' ')).toContain('descose');
    // Lo sigue de cerca, volando bajo sobre los hilos.
    const l = escape(m, sedeDe(datos), s, (x, z) => (datos.cosido as Cosido).dominioEn(x, z)?.id === 'costura')!.slice(14); for (const q of l) { u.pos = [q[0] + 0.5, q[1] + 0.6, q[2] + 0.5]; p.pasar(0.22); } p.ir([s[0] + 3, s[1], s[2]]); p.pasar(12);
    expect(p.g().paso).toBe(DUELO); expect(p.d().parrafos.join(' ')).toContain('agujero');
    p.duelo(); expect(p.g()).toMatchObject({ paso: DECIDE, ronda: 3 }); expect(p.dicho).toContain(PIERDE[0]);
    expect(p.elegir('Escuchar')).toBe(true); expect(p.elegir('Necesito')).toBe(true); expect(p.usar('Nadie')).toBe(true); expect(p.elegir('Coserte')).toBe(true); p.elegir('Hilván'); p.elegir('Empezar');
    // Irse por la mitad no decide nada.
    u.pos = [...puntadasDe(s)[0]!]; p.pasar(0.1); p.ir([s[0] + 30, s[1], s[2]]); p.pasar(0.1); expect(p.g().paso).toBe(DECIDE); expect(p.dicho.at(-1)).toContain('No pasó nada'); expect(nadieDe(p.juego)!.nombre).toBeNull();
    p.ir([s[0] + 4, s[1], s[2]]); p.pasar(0.2); p.usar('Nadie'); p.elegir('Coserte'); p.elegir('Hilván'); p.elegir('Empezar'); p.coser();
    expect(p.g()).toMatchObject({ paso: HECHO, destino: 'cosido', nombre: 1 }); expect(nadieDe(p.juego)!.nombre).toBe('Hilván'); expect(p.bolsa).toMatchObject({ 'base:moneda': PREMIO, 'nadie:bastidor': 1 }); expect(m.cambios.size).toBe(0);
    p.usar('Hilván'); expect(p.elegir('¿Qué encontraste')).toBe(false); p.j.hora = 0.9; p.pasar(0.05); p.j.hora = 0.05; p.pasar(0.05); p.usar('Hilván'); expect(p.elegir('¿Qué encontraste')).toBe(true); expect(p.bolsa['base:moneda']).toBe(PREMIO + 8);
    p.con('costura'); p.elegir('Contarle cómo terminó'); expect(p.d().parrafos[0]).toContain('Hilván');
  });
  it('cerrar el agujero vale lo mismo, y después se puede volver a abrir', () => {
    const sitio = buscarSitio(m, sedeDe(datos), (x, z) => (datos.cosido as Cosido).dominioEn(x, z)?.id === 'costura')!.sitio, p = partida({ paso: DECIDE, sitio, ronda: 3 }); p.ir(sitio); p.pasar(0.2);
    p.usar('Nadie'); p.elegir('Cerrar'); p.elegir('Cerrar'); p.coser(); expect(p.g()).toMatchObject({ paso: HECHO, destino: 'afuera' }); expect(p.bolsa).toMatchObject({ 'base:moneda': PREMIO, 'nadie:tijera': 1 });
    p.pasar(0.2); expect(p.usar('La costura cerrada')).toBe(true); expect(p.elegir('Descoser una puntada')).toBe(true); expect(p.g().paso).toBe(DECIDE); p.elegir('Hablar'); p.elegir('Coserte'); p.elegir('Ojal'); p.elegir('Empezar'); p.coser();
    // El premio grande es uno solo.
    expect(p.bolsa).toMatchObject({ 'base:moneda': PREMIO, 'nadie:bastidor': 1 }); expect(nadieDe(p.juego)!.nombre).toBe('Ojal');
  });
  it('en la asamblea aparece al lado de la Costurera, y ella lo sabe', () => {
    const t = datos.cosido as Cosido, sitio = buscarSitio(m, sedeDe(datos), (x, z) => t.dominioEn(x, z)?.id === 'costura')!.sitio, claro = buscarClaro(m, t, sedeDe(datos), (x, z) => Math.hypot(sitio[0] - x, sitio[2] - z) < 16, 12)!;
    const p = partida({ paso: HECHO, sitio, destino: 'cosido', nombre: 0, premiado: true }, CON_HISTORIA, { fase: 2, sitio: claro.centro }); p.ir(claro.centro); p.costurera(0.7);
    expect(p.usar('Ojal')).toBe(true); p.usar('La Costurera'); expect(p.d().parrafos).toHaveLength(4); expect(p.d().parrafos[2]).toContain('retazo');
    p.ir(sitio); p.pasar(0.5); expect([...p.j.interactuables].filter((x) => x.nombre === 'Ojal').length).toBeLessThanOrEqual(1);
  });
  it('en creativo no aparece, y una partida cerrada a mitad del duelo sigue donde iba', () => {
    const sitio = buscarSitio(m, sedeDe(datos), (x, z) => (datos.cosido as Cosido).dominioEn(x, z)?.id === 'costura')!.sitio, p = partida({ paso: DUELO, sitio, ronda: 2 }); p.duelo(); expect(p.g().paso).toBe(DECIDE);
    const q = partida({ paso: DUELO, sitio }); q.j.creativo = true; q.ir(sitio); q.pasar(1); expect(q.j.golpeables.size).toBe(0);
  });
});
