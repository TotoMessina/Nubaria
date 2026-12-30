import { describe, expect, it } from 'vitest';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { desvio, DE_SIEMPRE, esculpir, Fisico, MEDIO, nombreDe, type Haciendo, type Niveles } from '../src/paquetes/fisico/reglas';
import { APARATOS, Serie } from '../src/paquetes/fisico/serie';
import { DE_QUIEN_JUEGA } from '../src/paquetes/habitantes/talle';
import { DIBUJOS, sobre, tenida, type Dibujo } from '../src/paquetes/ropa/dibujos';
import { gruesoDe, telaDe, vestir } from '../src/paquetes/ropa/figura';
import { alDia, atuendoDe, igualAdorno, nuevo, PRENDAS } from '../src/paquetes/ropa/prendas';

const pasar = (f: Fisico, minutos: number, h: Haciendo = {}) => { for (let t = 0; t < minutos * 60; t += 0.5) f.pasar(0.5, h); return f; };
const con = (n: Partial<Niveles>): Niveles => ({ ...DE_SIEMPRE, ...n });
const finitos = (o: ReturnType<typeof vestir>) => { let bien = true, n = 0; o.objeto.traverse((x) => { const p = (x as unknown as { geometry?: { attributes: { position?: { array: ArrayLike<number> } } } }).geometry?.attributes.position; if (p) { n += p.array.length; bien &&= Array.from(p.array).every(Number.isFinite); } }); return bien && n > 1000; };

describe('el físico', () => {
  it('al empezar, el cuerpo es justo el que se eligió', () => {
    for (const t of Object.values(DE_QUIEN_JUEGA)) expect(esculpir(t, DE_SIEMPRE)).toBe(t);
    expect(nombreDe(DE_SIEMPRE)).toBe('Pareja');
    expect(new Fisico().ayuda).toEqual({ pica: 1, paso: 1, abrigo: 0 });
    expect(gruesoDe(nuevo().aspecto, DE_SIEMPRE)).toBe(1);
  });
  it('picar da fuerza y correr, resistencia; las dos bajan el peso', () => {
    const pica = pasar(new Fisico(), 15, { pica: true }), corre = pasar(new Fisico(), 15, { corre: true });
    expect(pica.niveles.fuerza).toBeGreaterThan(50); expect(pica.niveles.aguante).toBe(MEDIO);
    expect(corre.niveles.aguante).toBeGreaterThan(55); expect(corre.niveles.fuerza).toBe(MEDIO);
    expect(corre.niveles.grasa).toBeLessThan(pica.niveles.grasa); expect(pica.niveles.grasa).toBeLessThan(MEDIO);
  });
  it('comer lo justo mantiene el peso, y comer de más engorda', () => {
    // La barra de comida dura 25 minutos: eso son 16 medios corazones y pico.
    const justo = new Fisico(), harto = new Fisico();
    for (let i = 0; i < 40; i++) { pasar(justo, 6.25); justo.comer(4, 75); pasar(harto, 6.25); harto.comer(8, 90); }
    expect(Math.abs(justo.niveles.grasa - MEDIO)).toBeLessThan(8);
    expect(harto.niveles.grasa).toBeGreaterThan(60);
    expect(['Rellena', 'Redonda']).toContain(nombreDe(harto.niveles));
    pasar(harto, 60, { corre: true });
    expect(harto.niveles.grasa).toBeLessThan(45);
  });
  it('lo entrenado se pierde muy despacio y no pasa del principio', () => {
    const f = new Fisico({ fuerza: 80, aguante: 80 });
    pasar(f, 60); expect(f.niveles.fuerza).toBeGreaterThan(75);
    pasar(f, 1500); expect([f.niveles.fuerza, f.niveles.aguante]).toEqual([MEDIO, MEDIO]);
  });
  it('nunca se va de escala ni resta', () => {
    for (const fuerza of [0, 30, 100]) for (const aguante of [0, 30, 100]) for (const grasa of [0, 30, 100]) {
      const f = new Fisico({ fuerza, aguante, grasa });
      for (const x of Object.values(f.ayuda)) expect(x).toBeGreaterThanOrEqual(0);
      expect(f.ayuda.pica).toBeGreaterThanOrEqual(1); expect(f.ayuda.paso).toBeLessThanOrEqual(1.071);
      f.sumar({ fuerza: 500, grasa: -500 });
      for (const n of Object.values(f.niveles)) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(100); }
      expect(nombreDe(f.niveles)).toBeTruthy();
    }
    expect(new Fisico({ fuerza: NaN, grasa: 900 } as never).niveles).toEqual({ fuerza: MEDIO, aguante: MEDIO, grasa: 100 });
    expect([desvio(0), desvio(MEDIO), desvio(100)]).toEqual([-1, 0, 1]);
  });
  it('cada cuerpo se nota y tiene su nombre', () => {
    const t = DE_QUIEN_JUEGA.media, flaca = esculpir(t, con({ grasa: 0 })), gorda = esculpir(t, con({ grasa: 90 })), fuerte = esculpir(t, con({ fuerza: 90 }));
    expect(flaca.cintura).toBeLessThan(t.cintura); expect(gorda.panza).toBeGreaterThan(0.9); expect(gorda.cintura - fuerte.cintura).toBeGreaterThan(0.4);
    expect(fuerte.hombros).toBeGreaterThan(t.hombros + 0.25); expect(fuerte.miembros).toBeGreaterThan(gorda.miembros); expect(fuerte.musculo).toBeGreaterThan(0.7);
    expect([con({ grasa: 0 }), con({ grasa: 90 }), con({ fuerza: 90 }), con({ fuerza: 60, aguante: 70 }), con({ fuerza: 80, grasa: 80 }), con({ aguante: 80 })].map(nombreDe)).toEqual(['Muy flaca', 'Redonda', 'Musculosa', 'Atlética', 'Robusta', 'Ágil']);
  });
  it('todas las combinaciones se dibujan, y los brazos al jugar también cambian', () => {
    const g = nuevo(); g.puesto.torso = 'ropa:musculosa'; g.tiene['ropa:musculosa'] = 0;
    for (const n of [con({ grasa: 0, fuerza: 0 }), con({ grasa: 100 }), con({ fuerza: 100, aguante: 100, grasa: 100 }), con({ fuerza: 100, grasa: 0 })]) expect(finitos(vestir(atuendoDe(g), g.aspecto, undefined, n))).toBe(true);
    expect(telaDe(atuendoDe(g), g.aspecto, con({ fuerza: 100 })).grueso).toBeGreaterThan(1.3);
    expect(telaDe(atuendoDe(g), g.aspecto, con({ grasa: 0 })).grueso).toBeLessThan(0.8);
  });
});

describe('entrenar', () => {
  const r = crearRegistro(paquetes);
  const armar = (id: 'pesas' | 'bolsa') => { const m = new Mundo(r), j = new Jugador(), num = r.num(`fisico:${id}`); m.poner(10, 10, 10, num); j.pos = [10.5, 10, 11.5]; const s = new Serie(APARATOS[id], [10, 10, 10], num); j.montura = s; return { m, j, s }; };
  const quieto = { lateral: 0, avance: 0, salta: false, corre: false };
  it('una serie termina sola, donde empezó, y cuenta cada repetición', () => {
    for (const id of ['pesas', 'bolsa'] as const) {
      const { m, j, s } = armar(id); let n = 0;
      for (let t = 0; t < 40 && j.montura; t += 0.05) { s.llevar(j, m, quieto, 0.05); n += s.nuevas(); }
      expect([n, s.terminada, j.montura], id).toEqual([APARATOS[id].veces, true, null]);
      expect(j.pos).toEqual([10.5, 10, 11.5]);
    }
  });
  it('se corta al caminar', () => {
    const { m, j, s } = armar('pesas');
    for (let i = 0; i < 100; i++) s.llevar(j, m, quieto, 0.05);
    s.llevar(j, m, { ...quieto, avance: 1 }, 0.05);
    expect([j.montura, s.hechas]).toEqual([null, 2]);
  });
  it('cada serie del día rinde menos, y al otro día vuelve', () => {
    const f = new Fisico(); let antes = f.niveles.fuerza; const l: number[] = [];
    for (let i = 0; i < 4; i++) { f.serie('pesas', { fuerza: 5 }); l.push(f.niveles.fuerza - antes); antes = f.niveles.fuerza; }
    for (let i = 1; i < 4; i++) expect(l[i]!).toBeLessThan(l[i - 1]! * 0.7);
    expect(f.rinde('bolsa')).toBe(1); f.otroDia(); expect(f.rinde('pesas')).toBe(1);
  });
  it('los aparatos se dibujan y entran en su lugar', () => {
    for (const id of ['pesas', 'bolsa']) { const g = r.def(r.num(`fisico:${id}`)).modelo!(); g.computeBoundingBox(); const { min, max } = g.boundingBox!; expect(min.y).toBeGreaterThan(-0.02); expect(Math.max(max.x, -min.x)).toBeLessThan(0.56); }
  });
});

describe('estampados y segundo color', () => {
  it('cada estampado usa los dos colores en cada parte del cuerpo', () => {
    for (const d of Object.keys(DIBUJOS) as Dibujo[]) for (const parte of ['torso', 'manga', 'pierna', 'pollera'] as const) {
      const t = tenida('#111111', { dibujo: d, otro: '#eeeeee' }, parte, 0.142), vistos = new Set<string>(), [a, b] = parte === 'torso' ? [0.9, 1.35] : parte === 'manga' ? [-0.25, 0] : [0.4, 0.9];
      for (let y = a!; y < b!; y += 0.004) for (let g = 0; g < 6.28; g += 0.03) vistos.add(typeof t === 'string' ? t : t(Math.sin(g), y, Math.cos(g), 0));
      expect(vistos.size, `${d} en ${parte}`).toBe(d === 'liso' ? 1 : 2);
    }
    const s = sobre((_x, y) => (y > 1 ? '#aa0000' : '#111111'), '#111111', { dibujo: 'mitades', otro: '#eeeeee' }, 'torso', 0.142);
    expect(typeof s !== 'string' && [s(0.1, 2, 0, 0), s(0.1, 0.5, 0, 0), s(-0.1, 0.5, 0, 0)]).toEqual(['#aa0000', '#eeeeee', '#111111']);
  });
  const ids = (Object.keys(DIBUJOS) as Dibujo[]).filter((d) => d !== 'liso');
  it.each(PRENDAS.filter((x) => x.dibuja || x.dos).map((x, i) => ({ x, id: x.id, d: ids[i % ids.length]! })))('$id se dibuja con estampado y segundo color', ({ x, d }) => {
    const g = nuevo(); g.puesto[x.lugar] = x.id; g.tiene[x.id] = x.color; g.adornos[x.id] = { ...(x.dibuja ? { dibujo: d } : {}), otro: 6 };
    expect(finitos(vestir(atuendoDe(g), g.aspecto))).toBe(true);
  });
  it('lo guardado se arregla solo, y lo de antes queda igual', () => {
    const vieja = alDia({ tiene: { 'ropa:remera': 4 }, puesto: { torso: 'ropa:remera' } as never });
    expect(vieja.adornos).toEqual({});
    expect(atuendoDe(vieja).torso).toEqual({ id: 'ropa:remera', color: '#b23a34' });
    const g = alDia({ tiene: { 'ropa:remera': 4, 'ropa:corbata': 1 }, adornos: { 'ropa:remera': { dibujo: 'lunares', otro: 0 }, 'ropa:corbata': { dibujo: 'rayas' }, 'ropa:saco': { otro: 3 }, 'ropa:camisa': { dibujo: 'nada', otro: 77 } } as never });
    expect(g.adornos).toEqual({ 'ropa:remera': { dibujo: 'lunares', otro: 0 } });
    expect([igualAdorno({}, { dibujo: 'liso' }), igualAdorno({ otro: 1 }, {})]).toEqual([true, false]);
  });
  it('hay para elegir en cada lugar', () => { for (const [l, n] of [['cabeza', 12], ['detalle', 12], ['torso', 20], ['piernas', 10], ['pies', 7]] as const) expect(PRENDAS.filter((x) => x.lugar === l).length, l).toBeGreaterThanOrEqual(n); });
});
