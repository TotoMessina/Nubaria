import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Golpeable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { COCCION, Fogon } from '../src/paquetes/cocina/fogon';
import { alcanza, Escudo, metales, oir, paso as destino } from '../src/paquetes/magia/escuelas';
import { atraer, brisa, brote, chispa, cura, DE_FAROS, deEscuela, empujon, escudo, ESCUELAS, farol, fuego, fundir, hechizo, HECHIZOS, helada, IDS, luz, Magia, oido, paso, PASOS, puente, raices, RECARGA, sueno, tope } from '../src/paquetes/magia/reglas';
import { agarrar, cercanas, etapas } from '../src/paquetes/magia/bosque';
import { camino, Puente } from '../src/paquetes/magia/puente';
import { Topon } from '../src/paquetes/criaturas/topon';
import { Arana } from '../src/paquetes/cuevas/arana';
import { Monstruo } from '../src/paquetes/supervivencia/monstruo';
import { choca } from '../src/motor/fisica';
import { Andante } from '../src/paquetes/criaturas/andante';
import { adelante, RAPIDEZ, volar, type Chispa } from '../src/paquetes/magia/vuelo';

const r = crearRegistro(paquetes);

describe('lo que enseñan los faros', () => {
  it('uno por faro, en orden, y con más fulgor', () => {
    const m = new Magia();
    expect([m.max, m.sabe('chispa'), m.aprender(0)]).toEqual([0, false, []]);
    DE_FAROS.forEach((h, i) => {
      expect(m.aprender(i + 1).map((x) => x.id)).toEqual([h.id]);
      expect([m.sabe(h.id), m.fulgor]).toEqual([true, tope(i + 1)]);
    });
    expect([m.max, m.aprender(9)]).toEqual([100, []]);
    expect(HECHIZOS.map((h) => h.id)).toEqual([...IDS]);
  });
  it('una partida con faros ya encendidos recibe todo junto, y nunca olvida', () => {
    const m = new Magia();
    expect(m.aprender(3).map((h) => h.id)).toEqual(['chispa', 'luz', 'atraer']);
    expect([m.aprender(1), m.faros]).toEqual([[], 3]);
  });
  it('con el primer faro alcanza para cualquiera', () => { for (const h of HECHIZOS) expect(h.cuesta).toBeLessThanOrEqual(tope(1)); });
});
describe('el fulgor y la maestría', () => {
  it('se gasta, no baja de cero y vuelve más rápido con luz', () => {
    const m = new Magia({ faros: 5, fulgor: 20, elegido: 'brisa' });
    m.gastar('brisa');
    expect([m.fulgor, m.alcanza('brisa'), m.alcanza('chispa')]).toEqual([4, false, false]);
    m.gastar('brisa');
    expect(m.fulgor).toBe(0);
    m.recargar('luz', 2);
    expect(m.fulgor).toBe(RECARGA.luz * 2);
    m.recargar('faro', 999);
    expect(m.fulgor).toBe(m.max);
    expect(RECARGA.oscuro < RECARGA.luz && RECARGA.luz < RECARGA.faro).toBe(true);
  });
  it('mejora dos veces al usarlo, y cada grado hace algo más', () => {
    const m = new Magia({ faros: 1 }), sube: (number | null)[] = [];
    for (let i = 0; i < PASOS[1] + 5; i++) { const g = m.practicar('chispa'); if (g) sube.push(g); }
    expect([sube, m.grado('chispa'), m.grado('luz')]).toEqual([[2, 3], 3, 1]);
    for (const g of [1, 2]) for (const f of [chispa, luz, atraer, empujon, brisa, helada, puente, brote, raices, sueno, oido, escudo, paso, fuego, fundir, cura, farol]) {
      const suma = (n: number) => Object.values(f(n)).reduce((a, b) => a + b, 0);
      expect(suma(g + 1)).toBeGreaterThan(suma(g));
    }
  });
  it('se guarda y se lee igual, y lo roto no rompe nada', () => {
    const m = new Magia({ faros: 2, fulgor: 33.4, elegido: 'luz', usos: { luz: 30 } });
    expect(new Magia(JSON.parse(JSON.stringify(m.guardar()))).guardar()).toEqual(m.guardar());
    for (const g of [null, 5, 'x', { faros: 'a', fulgor: NaN, elegido: 'nada', usos: 3 }, { faros: 1, elegido: 'brisa' }]) expect(new Magia(g).elegido).toBe('chispa');
    expect(new Magia({ faros: 99, fulgor: 999 }).guardar()).toMatchObject({ faros: 5, fulgor: 100 });
  });
});
describe('lo que vuela', () => {
  const m = new Mundo(r), bicho = (pos: Vec3, mas: Partial<Golpeable> = {}): Golpeable => ({ radio: 0.6, hostil: true, centro: () => pos, alGolpear() {}, ...mas });
  const nueva = (): Chispa => ({ pos: [40.5, 40.5, 40.5], dir: [1, 0, 0], queda: 16, dano: 1 });
  const seguir = (c: Chispa, vivos: Golpeable[]) => { for (let i = 0; i < 200 && c.queda > 0; i++) { const da = volar(c, m, 1 / 60, vivos); if (da) return da; } return null; };
  it('la chispa da en lo primero que encuentra y se apaga lejos', () => {
    const cerca = bicho([45.5, 40.5, 40.5]), atras = bicho([48.5, 40.5, 40.5]);
    expect(seguir(nueva(), [atras, cerca])?.quien).toBe(cerca);
    const c = nueva();
    expect(seguir(c, [bicho([45.5, 40.5, 40.5], { radio: 0 })])).toBeNull();
    expect(c.pos[0]).toBeCloseTo(56.5);
    expect(RAPIDEZ).toBeGreaterThan(20);
  });
  it('una pared la frena, y tapa el empujón', () => {
    const b = bicho([44.5, 40.5, 40.5]), ver = (g: Golpeable, mira: Vec3 = [1, 0, 0]) => adelante(m, [40.5, 40.5, 40.5], mira, [g], 5).length;
    expect([ver(b), ver(b, [-1, 0, 0]), ver(bicho([48.5, 40.5, 40.5])), ver(bicho([44.5, 40.5, 40.5], { hostil: false }))]).toEqual([1, 0, 0, 0]);
    m.poner(42, 40, 40, r.num('base:pizarra'));
    expect(seguir(nueva(), [b])).toMatchObject({ celda: [42, 40, 40] });
    expect(ver(b)).toBe(0);
    m.poner(42, 40, 40, 0);
  });
});
it('la chispa termina lo que se cocina, y nada más', () => {
  const f = new Fogon([0, 0, 0]);
  expect(f.apurar()).toBe(false);
  expect(f.echar('jardin:papa')).toBe(true);
  expect([f.apurar(), f.avanzar(1 / 60), f.estado, f.apurar()]).toEqual([true, true, 'listo', false]);
  expect(f.reloj).toBeGreaterThanOrEqual(COCCION);
});
it('la varita no se fabrica, y la magia anda también en las otras dimensiones', () => {
  expect(r.recetas.some((x) => x.da === 'magia:varita')).toBe(false);
  for (const d of r.dimensiones) expect(d.despiertos, d.id).toContain('magia');
  expect(hechizo('chispa').sigue).toBe(true);
});
describe('lo que enseñan las ciudades', () => {
  it('según la amistad, y sólo a quien ya tiene varita', () => {
    const m = new Magia();
    expect(m.estudiar('bosque', 5)).toEqual([]);
    m.aprender(1);
    expect([m.estudiar('bosque', 1), m.estudiar('sabana', 5)]).toEqual([[], []]);
    expect(m.estudiar('bosque', 2).map((h) => h.id)).toEqual(['brote']);
    expect([m.sabe('brote'), m.sabe('raices'), m.sabe('helada'), m.proximo('bosque')?.id]).toEqual([true, false, false, 'raices']);
    expect(m.estudiar('escarcha', 5).map((h) => h.id)).toEqual(['helada', 'puente']);
    expect([m.proximo('escarcha'), m.faros]).toEqual([undefined, 1]);
    const otra = new Magia(JSON.parse(JSON.stringify(m.guardar())));
    expect([otra.guardar(), otra.sabe('puente'), otra.sabe('luz')]).toEqual([m.guardar(), true, false]);
  });
  it('una partida de la primera magia sigue igual', () => {
    const m = new Magia({ faros: 5, fulgor: 50, elegido: 'brisa', usos: { chispa: 30, luz: 0, atraer: 0, empujon: 0, brisa: 2 } });
    expect([m.fulgor, m.elegido, m.grado('chispa'), m.sabe('helada'), m.grado('helada')]).toEqual([50, 'brisa', 2, false, 1]);
    expect(new Magia({ faros: 2, elegido: 'puente', ciudades: ['chispa', 'nada', 'brisa'] as never }).guardar()).toMatchObject({ elegido: 'chispa', ciudades: [] });
  });
  it('cada ciudad que enseña existe y tiene con qué', () => {
    for (const c of Object.keys(ESCUELAS)) { expect(r.tierras.some((b) => b.id === c), c).toBe(true); expect(deEscuela(c).length).toBe(2); }
    for (const h of HECHIZOS) if (h.escuela) expect(ESCUELAS[h.escuela.ciudad]).toBeTruthy();
  });
});
describe('el puente de hielo', () => {
  const hielo = r.num('magia:hielo'), piedra = r.num('base:pizarra'), agua = r.num('liquidos:agua'), id = (n: number) => r.def(n).id;
  it('va hacia donde se mira, sin huecos, y vuelve todo a como estaba', () => {
    const m = new Mundo(r), p = new Puente(m, hielo);
    m.poner(50, 40, 50, piedra); m.poner(50, 40, 47, agua);
    m.cambiar(49, 40, 48, 0);
    const antes = new Map(m.cambios), c = camino([50.5, 41, 50.5], 0, 6), nuevas = p.tender(c, 5);
    for (let z = 45; z <= 49; z++) expect(m.get(50, 40, z), `${z}`).toBe(hielo);
    expect([m.get(50, 40, 50), m.get(50, 40, 52), nuevas.length]).toEqual([piedra, 0, c.length - 1]);
    expect(p.tender(c, 5)).toEqual([]);
    p.pasar(4);
    expect(p.cuantas).toBe(nuevas.length);
    p.pasar(9);
    expect([p.cuantas, m.get(50, 40, 47), m.get(50, 40, 48)]).toEqual([0, agua, 0]);
    expect([...m.cambios]).toEqual([...antes]);
  });
  it('en diagonal se puede caminar', () => {
    const hay = new Set(camino([50.5, 41, 50.5], 0.8, 12).map((c) => c.pos.join()));
    for (let l = 0; l <= 12; l += 0.1) expect(hay.has([Math.floor(50.5 + Math.sin(0.8) * l), 40, Math.floor(50.5 - Math.cos(0.8) * l)].join())).toBe(true);
  });
  it('se guarda a medio derretir, y no pisa lo que se puso encima', () => {
    const m = new Mundo(r), p = new Puente(m, hielo);
    m.poner(50, 40, 47, agua);
    p.tender(camino([50.5, 41, 50.5], 0, 6), 5);
    const q = new Puente(m, hielo);
    q.recordar(JSON.parse(JSON.stringify(p.guardar(id))), (x) => r.num(x));
    expect(q.cuantas).toBe(p.cuantas);
    m.cambiar(50, 40, 48, piedra); m.cambiar(50, 40, 47, 0);
    q.pasar(0.1);
    expect([m.get(50, 40, 48), m.get(50, 40, 47)]).toEqual([piedra, agua]);
    q.pasar(99);
    expect([m.get(50, 40, 48), m.get(50, 40, 46), q.cuantas]).toEqual([piedra, 0, 0]);
  });
});
describe('la magia del bosque', () => {
  it('cada planta que crece pasa a la etapa siguiente, y las maduras no', () => {
    const e = etapas(r);
    expect([e.get(r.num('jardin:baya-1')), e.get(r.num('jardin:baya-2')), e.get(r.num('jardin:baya-3'))]).toEqual(['jardin:baya-2', 'jardin:baya-3', undefined]);
    const m = new Mundo(r), n = r.num('jardin:trigo-1');
    for (const x of [50, 51, 53]) m.poner(x, 40, 50, n);
    expect(cercanas(m, [50, 40, 50], 2.3, (k) => e.has(k))).toEqual([[50, 40, 50], [51, 40, 50]]);
  });
  it('las raíces agarran al que se mira y a los de al lado, si caminan', () => {
    const m = new Mundo(r), nuevo = (pos: Vec3, camina = true): Golpeable => ({ radio: 0.6, hostil: true, centro: () => pos, alGolpear() {}, ...(camina ? { atrapar() {} } : {}) });
    const uno = nuevo([50.5, 40.5, 40.5]), lado = nuevo([50.5, 40.5, 42]), lejos = nuevo([50.5, 40.5, 47]), vuela = nuevo([50.5, 40.5, 40.5], false);
    const ver = (l: Golpeable[], ancho = 2, mira: Vec3 = [1, 0, 0]) => agarrar(m, [40.5, 40.5, 40.5], mira, l, 14, ancho);
    expect(ver([lejos, lado, uno]).van).toEqual([lado, uno]);
    expect(ver([lado, uno], 1).van).toEqual([uno]);
    expect([ver([vuela]), ver([uno], 2, [0, 0, 1])]).toEqual([{ van: [], vuela: true }, { van: [], vuela: false }]);
  });
  it('agarrado no camina ni salta, y después sigue', () => {
    const m = new Mundo(r);
    for (let x = 40; x < 60; x++) for (let z = 48; z < 53; z++) m.poner(x, 39, z, r.num('base:pizarra'));
    const a = new Andante([45.5, 40, 50.5], 0.3, 1.7), andar = (s: number) => { for (let t = 0; t < s; t += 1 / 30) a.andar(m, 1, 0, 3, 1 / 30, true); };
    andar(0.3);
    const x = a.pos[0];
    a.preso = 2; a.vel[1] = 6;
    andar(1.8);
    expect([a.pos[0], a.pos[1]]).toEqual([x, 40]);
    andar(1.5);
    expect(a.pos[0]).toBeGreaterThan(x + 2);
  });
});
describe('Hongos, Prisma y Volcanes', () => {
  const piedra = r.num('base:pizarra'), suelo = () => { const m = new Mundo(r); for (let x = 36; x < 64; x++) for (let z = 36; z < 64; z++) m.poner(x, 39, z, piedra); return m; };
  const bicho = (pos: Vec3, mas: Partial<Golpeable> = {}): Golpeable => ({ radio: 0.6, hostil: true, centro: () => pos, alGolpear() {}, ...mas });
  it('dormido no hace nada, y un golpe lo despierta', () => {
    const m = suelo(), presa = { pos: [50.5, 40, 53] as Vec3, aSalvo: false };
    for (const nuevo of [() => new Monstruo('errante', [50.5, 40, 50.5]), () => new Topon([50.5, 40, 50.5]), () => new Arana([50.5, 40, 50.5])]) {
      const b = nuevo(), pasar = (s: number) => { const l: unknown[] = []; for (let t = 0; t < s; t += 1 / 30) { const x = b.actualizar(m, presa, 1 / 30); if (x) l.push(x); } return l; };
      b.dormir(8);
      expect([pasar(7.5), b.cuerpo.pos[0], b.cuerpo.pos[2]]).toEqual([[], 50.5, 50.5]);
      b.golpear(1, [0, 0, 1], 0, 0);
      expect(b.cuerpo.dormido).toBe(0);
      expect(pasar(8).length).toBeGreaterThan(0);
    }
  });
  it('se oyen los cofres cerrados y lo vivo, no los botes ni los cofres abiertos', () => {
    const m = suelo();
    m.cambiar(50, 40, 45, r.num('cofres:cofre')); m.cambiar(52, 40, 45, r.num('cofres:abierto')); m.cambiar(40, 40, 60, r.num('cuevas:cofre'));
    const cerca = bicho([50, 41, 52]), vaca = bicho([48, 41, 50], { hostil: false });
    const o = oir(m, r, [50, 41, 50], [cerca, vaca, bicho([50, 41, 90]), bicho([51, 41, 50], { cosa: true }), bicho([51, 41, 50], { radio: 0 })], 12);
    expect([o.cofres, o.vivos]).toEqual([[[50.5, 40.4, 45.5]], [cerca, vaca]]);
  });
  it('el paso de luz no atraviesa paredes, sigue el piso y sube un escalón', () => {
    const m = suelo(), cabe = (p: Vec3) => !choca(m, ...p, 0.3, 1.7), va = (d: Vec3, l = 6) => destino([50.5, 40, 50.5], d, l, cabe);
    expect(va([1, 0, 0])![0]).toBeCloseTo(56.5);
    expect(va([0.8, -0.6, 0])).toMatchObject({ 1: 40 });
    m.poner(54, 40, 50, piedra);
    expect(va([1, 0, 0])![1]).toBeCloseTo(41.01);
    for (let y = 40; y < 45; y++) for (let z = 45; z < 56; z++) m.poner(53, y, z, piedra);
    expect(va([1, 0, 0])![0]).toBeLessThan(52.71);
    for (let y = 40; y < 45; y++) m.poner(51, y, 50, piedra);
    expect(va([1, 0, 0])).toBeNull();
  });
  it('el escudo para lo que puede, y se apaga', () => {
    const e = new Escudo();
    expect([e.recibir(3), e.pasar(1)]).toEqual([3, false]);
    e.poner(4, 20);
    expect([e.recibir(3), e.resta, e.recibir(3), e.resta]).toEqual([0, 1, 2, 0]);
    e.poner(4, 20); e.poner(4, 20);
    expect([e.resta, e.pasar(19), e.pasar(2), e.resta]).toEqual([4, false, true, 0]);
  });
  it('sólo funde metales, de a uno', () => {
    const l = [...metales(r)].map(([a, b]) => `${r.def(a).id}>${r.def(b).id}`);
    expect(l).toEqual(expect.arrayContaining(['maquinas:hierro>maquinas:lingote-hierro', 'maquinas:cobre>maquinas:lingote-cobre']));
    expect(l.every((x) => x.includes('>maquinas:lingote-'))).toBe(true);
  });
  it('la bola de fuego alcanza a los monstruos de alrededor y a nadie más', () => {
    const uno = bicho([51, 41, 50]), dos = bicho([50, 41, 52.4]), lejos = bicho([50, 41, 55]), vecino = bicho([50, 41, 51], { hostil: false });
    expect(alcanza([50, 41, 50], [uno, dos, lejos, vecino], 2, () => false)).toEqual([uno, dos]);
    expect(alcanza([50, 41, 50], [uno, dos], 2, (h) => h[0] > 50)).toEqual([dos]);
  });
});
