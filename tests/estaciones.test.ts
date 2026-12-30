import { afterAll, describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { climas } from '../src/paquetes/clima/climas';
import { Pronostico } from '../src/paquetes/clima/pronostico';
import { tendencia } from '../src/paquetes/clima/tendencia';
import { DESCANSA, nuevoManso, pasar } from '../src/paquetes/corral/cria';
import { DEF, diaDe, DURA, ESTACIONES, estacionDe, llevarA, ritmoDe } from '../src/paquetes/estaciones/calendario';
import { Hielo } from '../src/paquetes/estaciones/hielo';
import { epoca } from '../src/paquetes/fauna/epoca';
import { abrir } from '../src/paquetes/feria/reglas';
import { ambiente } from '../src/paquetes/jardin/ambiente';
import { Cultivo, idEtapa } from '../src/paquetes/jardin/cultivo';
import { plantas } from '../src/paquetes/jardin/plantas';
import { comunes } from '../src/render/materiales';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), AGUA = n('liquidos:agua'), HIELO = n('estaciones:hielo');
const s = (id: string) => registro.sistemas.find((x) => x.id === id)!;
/** Una laguna de 5 × 5 en un campo. */
const laguna = () => {
  const m = new Mundo(registro);
  for (let x = 10; x < 40; x++) for (let z = 10; z < 40; z++) for (let y = 8; y <= 10; y++) m.poner(x, y, z, n('base:musgo'));
  for (let x = 20; x < 25; x++) for (let z = 20; z < 25; z++) m.poner(x, 10, z, AGUA);
  m.indexar();
  return m;
};
const congelarTodo = (h: Hielo, lejos: Vec3[] = []) => { h.buscar(); let k = 0; for (let i = 0; i < 9; i++) k += h.congelar(lejos); return k; };
const sueltas = { ambiente: { ...ambiente }, epoca: { ...epoca }, tendencia: { ...tendencia } };
afterAll(() => { Object.assign(ambiente, sueltas.ambiente); Object.assign(epoca, sueltas.epoca); Object.assign(tendencia, sueltas.tendencia); });

describe('el calendario', () => {
  it('da la vuelta en orden y cada estación dura lo mismo', () => {
    expect([0, DURA, DURA * 2, DURA * 3, DURA * 4].map(estacionDe)).toEqual([...ESTACIONES, 'primavera']);
    expect([diaDe(0), diaDe(DURA - 1), diaDe(DURA)]).toEqual([1, DURA, 1]);
    for (let d = 0; d < 40; d++) for (const e of ESTACIONES) { const q = llevarA(d, e); expect([estacionDe(q), q >= d, q - d < DURA * 4]).toEqual([e, true, true]); }
  });
  it('nombra plantas y climas que existen', () => {
    for (const e of ESTACIONES) {
      for (const p of Object.keys(DEF[e].plantas)) expect(plantas.some((x) => x.id === p), p).toBe(true);
      for (const c of Object.keys(DEF[e].clima)) expect(climas[c], c).toBeDefined();
    }
  });
});

describe('lo que cambia', () => {
  const ritmo = (e: (typeof ESTACIONES)[number], planta: string, mojada = true) => {
    const m = laguna(), pos: Vec3 = mojada ? [26, 11, 22] : [36, 11, 36];
    ambiente.estacion = (p, agua) => ritmoDe(e, p, agua);
    const c = new Cultivo(registro), p = plantas.find((x) => x.id === planta)!;
    m.cambiar(...pos, n(idEtapa(p, 1)));
    return c.ritmo(p, { mundo: m, registro, esNoche: false, lluvia: 0 }, m.indice(...pos));
  };
  it('la huerta: verano con agua, otoño para el trigo, invierno sólo zanahorias', () => {
    expect(ritmo('verano', 'papa')).toBeGreaterThan(ritmo('primavera', 'papa'));
    expect(ritmo('verano', 'baya', false)).toBeLessThan(ritmo('otono', 'baya', false));
    expect(ritmo('otono', 'trigo')).toBeGreaterThan(ritmo('verano', 'trigo'));
    expect(ritmo('invierno', 'tomate')).toBeLessThan(ritmo('invierno', 'nabo') / 2);
  });
  it('en un invernadero la época no cuenta', () => {
    const antes = ambiente.invernadero;
    ambiente.invernadero = () => true;
    expect(ritmo('invierno', 'tomate')).toBe(ritmo('verano', 'tomate'));
    ambiente.invernadero = antes;
  });
  it('en primavera los animales descansan menos', () => {
    const a = { ...nuevoManso('conejos', 0, [0, 0, 0]), descanso: DESCANSA };
    epoca.crias = () => DEF.primavera.crias;
    pasar(a, DESCANSA / 3);
    expect(a.descanso).toBeCloseTo(0);
    epoca.crias = () => 1;
  });
  it('el clima se inclina para donde dice la época', () => {
    const llueve = (e: (typeof ESTACIONES)[number]) => { tendencia.peso = (id) => DEF[e].clima[id] ?? 1; const p = new Pronostico(crearAzar(7)); let k = 0; for (let i = 0; i < 4000; i++) { p.queda = 0; p.avanzar(0.01); if (p.actual === 'lluvia') k++; } return k; };
    expect(llueve('primavera')).toBeGreaterThan(llueve('verano') * 1.3);
    tendencia.peso = () => 1;
  });
  it('la feria del otoño es más grande', () => {
    const existe = (id: string) => registro.existe(id), azar = crearAzar(3), comun = abrir([0, 0, 0], existe, azar), grande = abrir([0, 0, 0], existe, azar, true);
    expect([comun.compras.length, comun.cosecha, grande.compras.length, grande.ventas.length, grande.cosecha]).toEqual([4, undefined, 6, 7, true]);
  });
});

describe('el hielo', () => {
  it('se congela, se derrite y no queda ningún cambio', () => {
    const m = laguna(), h = new Hielo(m, AGUA, HIELO);
    expect([congelarTodo(h), m.get(22, 10, 22), m.solido(22, 10, 22)]).toEqual([25, HIELO, true]);
    for (let i = 0; i < 9; i++) h.derretir();
    expect([m.get(22, 10, 22), h.celdas.size, m.cambios.size]).toEqual([AGUA, 0, 0]);
  });
  it('no toca lo que hizo quien juega, ni lo techado, ni lo que corre', () => {
    const obra = laguna();
    obra.cambiar(26, 11, 22, n('base:tabla'));
    const h = new Hielo(obra, AGUA, HIELO);
    congelarTodo(h);
    expect([obra.get(24, 10, 22), obra.get(20, 10, 22)]).toEqual([AGUA, HIELO]);
    const pozo = laguna();
    pozo.cambiar(30, 10, 30, AGUA);
    expect(new Hielo(pozo, AGUA, HIELO).puede(pozo.indice(30, 10, 30))).toBe(false);
    const techada = laguna();
    for (let x = 18; x < 27; x++) for (let z = 18; z < 27; z++) techada.poner(x, 16, z, n('base:tabla'));
    techada.indexar();
    expect(congelarTodo(new Hielo(techada, AGUA, HIELO))).toBe(0);
    const cascada = laguna();
    cascada.poner(25, 10, 22, 0);
    cascada.indexar();
    expect(new Hielo(cascada, AGUA, HIELO).puede(cascada.indice(24, 10, 22))).toBe(false);
  });
  it('deja agua alrededor de los botes y, al romperlo, abajo hay agua', () => {
    const m = laguna(), h = new Hielo(m, AGUA, HIELO), bote: Vec3 = [20.5, 10.8, 20.5];
    congelarTodo(h, [bote]);
    expect([m.get(20, 10, 20), m.get(24, 10, 24)]).toEqual([AGUA, HIELO]);
    h.abrir([[24.5, 10.8, 24.5]]);
    expect(m.get(24, 10, 24)).toBe(AGUA);
    m.cambiar(22, 10, 24, 0);
    const habia = h.celdas.has(m.indice(22, 10, 24));
    expect([h.romper([22, 10, 24]), m.get(22, 10, 24) === AGUA]).toEqual([habia, habia]);
  });
});

it('en el juego: pasa de estación al amanecer, congela, guarda y otra partida empieza en primavera', () => {
  const m = laguna(), avisos: string[] = [], j = { mundo: m, hora: 0.9, datos: {}, jugador: { pos: [35, 11, 35] }, eventos: { emitir() {}, on() {} }, avisar: (t: string) => avisos.push(t), aconsejar: (t: string) => !!avisos.push(t) } as unknown as Juego, q = s('estaciones'), h = s('hielo');
  const andar = (seg: number) => { for (let t = 0; t < seg; t += 0.1) { q.actualizar!(j, 0.1); h.actualizar!(j, 0.1); } };
  q.cargar!(j, { dia: DURA * 3 - 1 }); q.iniciar!(j); h.iniciar!(j);
  expect([(j.datos.estacion as { actual: string }).actual, comunes.uEpoca.value.toArray()]).toEqual(['otono', [0, 0, 1, 0]]);
  j.hora = 0.01; andar(90);
  expect([avisos.length, m.get(22, 10, 22), tendencia.nieva(), comunes.uEpoca.value.w > 0.95]).toEqual([1, HIELO, true, true]);
  const dato = JSON.parse(JSON.stringify(h.guardar!(j))) as number[];
  expect([q.guardar!(j), dato.length]).toEqual([{ dia: DURA * 3 }, 25]);
  // Se cierra en invierno y se abre: sigue sabiendo cuál era agua.
  h.cargar!(j, dato); h.iniciar!(j);
  q.cargar!(j, { dia: DURA * 4 }); q.iniciar!(j); andar(3);
  expect(m.get(22, 10, 22)).toBe(AGUA);
  q.iniciar!(j);
  expect(q.guardar!(j)).toEqual({ dia: 0 });
});
