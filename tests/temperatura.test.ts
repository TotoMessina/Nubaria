import { describe, expect, it } from 'vitest';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { CALOR, cambia, Cuerpo, FRIO, grados, ropa, type Aire, type Ayuda } from '../src/paquetes/temperatura/cuerpo';

const r = crearRegistro(paquetes), n = (id: string) => r.num(id);
const MEDIODIA = 0.25, NOCHE = 0.75, VERANO = 7, INVIERNO = -11;
const aire = (a: Partial<Aire> = {}): Aire => ({ base: 19, epoca: 0, clima: 0, hora: 0.1, cae: 0, viento: 0.6, alto: 0, techo: false, sombra: false, hondo: false, lava: false, corre: false, mojado: false, ...a });
const nada: Ayuda = { fuego: false, refresca: false, abrigo: 0, ligero: 0, tibio: false, fresco: false };
const LANA = ropa(['altura:gorro', 'altura:abrigo', 'altura:botas']), LIVIANA = ropa(['temperatura:sombrero', 'temperatura:camisa', 'temperatura:sandalias']);
/** Cómo queda después de tantos segundos, y cuánta vida pierde. */
const pasar = (t: number, seg: number, a: Partial<Ayuda> = {}, desde = 0) => {
  const c = new Cuerpo(); c.nivel = desde; let duele = 0;
  for (let k = 0; k < seg; k += 0.1) { const q = c.actualizar(t, { ...nada, ...a }, 0.1); if (q === 'congela' || q === 'quema') duele++; }
  return { nivel: c.nivel, duele };
};

describe('los grados', () => {
  const bien = (a: Partial<Aire>) => { const t = grados(aire(a)); expect(t, JSON.stringify(a)).toBeGreaterThanOrEqual(FRIO); expect(t, JSON.stringify(a)).toBeLessThanOrEqual(CALOR); };
  it('al empezar, en primavera, se está bien de día y de noche', () => { for (const hora of [0, MEDIODIA, 0.5, NOCHE]) for (const viento of [0.6, 4.5]) bien({ hora, viento }); });
  it('el verano al sol da calor y la noche de invierno, frío; en casa y bajo tierra se está bien', () => {
    expect(grados(aire({ epoca: VERANO, hora: MEDIODIA }))).toBeGreaterThan(CALOR);
    expect(grados(aire({ epoca: INVIERNO, hora: NOCHE }))).toBeLessThan(FRIO);
    bien({ epoca: VERANO, hora: MEDIODIA, techo: true, sombra: true });
    bien({ epoca: INVIERNO, hora: NOCHE, techo: true, sombra: true });
    for (const epoca of [VERANO, INVIERNO]) for (const base of [1, 19, 31]) bien({ epoca, base, hora: NOCHE, hondo: true, techo: true, sombra: true, clima: -9 });
  });
  it('cada cosa empuja para su lado', () => {
    const t = grados(aire({ hora: MEDIODIA }));
    for (const a of [{ cae: 1 }, { viento: 5 }, { alto: 20 }, { mojado: true }, { sombra: true }, { hora: NOCHE }, { clima: -9 }]) expect(grados(aire({ hora: MEDIODIA, ...a })), JSON.stringify(a)).toBeLessThan(t);
    for (const a of [{ lava: true }, { corre: true }, { clima: 9 }]) expect(grados(aire({ hora: MEDIODIA, ...a })), JSON.stringify(a)).toBeGreaterThan(t);
  });
  it('en la cumbre hiela y en la nieve hace frío aun de día', () => {
    expect(grados(aire({ alto: 30, hora: MEDIODIA }))).toBeLessThan(0);
    expect(grados(aire({ base: 1, hora: 0.05 }))).toBeLessThan(FRIO);
    expect(grados(aire({ base: 31, hora: MEDIODIA }))).toBeGreaterThan(CALOR);
  });
});

describe('el cuerpo', () => {
  it('templado no pasa nada, y lo extremo llega de a poco al límite', () => {
    expect(pasar(20, 600)).toEqual({ nivel: 0, duele: 0 });
    for (const [t, signo] of [[-12, -1], [51, 1]] as const) {
      expect(Math.abs(pasar(t, 25).nivel)).toBeLessThan(0.5);
      expect(pasar(t, 200)).toMatchObject({ nivel: signo });
      expect(pasar(t, 200).duele).toBeGreaterThan(5);
    }
  });
  it('por un grado de más no se llega nunca a lastimar', () => { expect(pasar(FRIO - 0.8, 2000).duele).toBe(0); expect(pasar(CALOR + 0.8, 2000).duele).toBe(0); });
  it('la ropa que corresponde alcanza para casi todo, y la equivocada empeora', () => {
    expect(pasar(-12, 600, LANA).nivel).toBe(0);
    expect(pasar(44, 600, LIVIANA).nivel).toBeLessThan(pasar(44, 600).nivel);
    expect(pasar(38, 120, LANA).nivel).toBeGreaterThan(pasar(38, 120).nivel);
    expect(ropa(['supervivencia:peto-hierro']).ligero).toBeLessThan(0);
  });
  it('el fuego, el agua y un lugar templado reponen sin pasarse para el otro lado', () => {
    expect(pasar(-12, 11, { fuego: true }, -1).nivel).toBe(0);
    expect(pasar(45, 11, { refresca: true }, 1).nivel).toBeCloseTo(0);
    expect(pasar(20, 27, {}, 1).nivel).toBe(0);
    expect(pasar(20, 27, {}, -1).nivel).toBe(0);
  });
  it('tomar algo frena, y al límite se anda más lento sin quedar quieto', () => {
    expect(cambia(0, 45, { ...nada, fresco: true })).toBeLessThan(cambia(0, 45, nada) / 3);
    expect(cambia(0, -5, { ...nada, tibio: true })).toBeGreaterThan(cambia(0, -5, nada) / 3);
    const c = new Cuerpo();
    expect(c.temple).toBe(1); c.nivel = 0.5; expect(c.temple).toBe(1); c.nivel = -1; expect(c.temple).toBeCloseTo(0.65);
  });
});

describe('en la partida', () => {
  const armar = (extra: Record<string, unknown> = {}) => {
    const m = new Mundo(r), jugador = new Jugador(), avisos: string[] = [], oye: Record<string, (d: unknown) => void> = {}, heridas: string[] = [];
    for (let x = 40; x < 70; x++) for (let z = 40; z < 70; z++) m.poner(x, 10, z, n('base:musgo'));
    m.indexar();
    jugador.pos = [55.5, 11, 55.5];
    const inventario = new Inventario(r, { emitir() {} } as never), s = r.sistemas.find((x) => x.id === 'temperatura')!;
    const j = { registro: r, mundo: m, jugador, inventario, islas: [], hora: MEDIODIA, lluvia: 0, creativo: false, dimension: null, datos: { estacion: { actual: 'verano' }, clima: { grados: 9, viento: 0 } }, salud: { vida: 10, max: 10 },
      eventos: { on: (k: string, f: (d: unknown) => void) => { oye[k] = f; }, emitir() {} }, avisar: (t: string) => avisos.push(t), herir(k: number, causa: string) { j.salud.vida -= k; heridas.push(causa); return true; }, render: { gesto() {} }, ...extra };
    const juego = j as unknown as Juego, pasa = (seg: number) => { for (let k = 0; k < seg; k += 0.1) s.actualizar!(juego, 0.1); };
    s.iniciar!(juego);
    const nivel = () => (s.guardar!(juego) as { nivel: number }).nivel;
    return { j, juego, s, pasa, nivel, avisos, heridas, oye, inventario };
  };
  it('una ola de calor agobia, avisa y lastima, pero nunca del todo', () => {
    const x = armar();
    x.pasa(500);
    expect(x.nivel()).toBe(1);
    expect(x.j.jugador.temple).toBeCloseTo(0.65);
    expect(x.avisos.length).toBeGreaterThanOrEqual(2);
    expect(x.j.salud.vida).toBe(2);
    expect(new Set(x.heridas)).toEqual(new Set(['Te insolaste.']));
  });
  it('la cantimplora se vacía de a un trago y vuelve a quedar vacía', () => {
    const x = armar(), i = x.inventario;
    i.sumar(n('temperatura:cantimplora-2'));
    i.elegir(i.barra.indexOf(n('temperatura:cantimplora-2')));
    x.pasa(200);
    const antes = x.nivel();
    expect(r.def(i.actual).enMano!(x.juego, null)).toBe(true);
    expect(x.nivel()).toBeCloseTo(antes - 0.45);
    expect(r.def(i.actual).id).toBe('temperatura:cantimplora-1');
    r.def(i.actual).enMano!(x.juego, null);
    expect(r.def(i.actual).id).toBe('temperatura:cantimplora');
    expect(r.def(i.actual).enMano!(x.juego, null)).toBe(false);
  });
  it('en creativo no se siente nada, y lo que se siente se guarda', () => {
    const x = armar({ creativo: true });
    x.pasa(300);
    expect([x.nivel(), x.heridas.length]).toEqual([0, 0]);
    const y = armar(); y.pasa(100);
    const g = y.s.guardar!(y.juego), z = armar();
    z.s.cargar!(z.juego, g); z.s.iniciar!(z.juego);
    expect(z.nivel()).toBeCloseTo((g as { nivel: number }).nivel);
    y.s.iniciar!(y.juego);
    expect(y.nivel()).toBe(0);
  });
});
