import { describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { ANILLO, Familia } from '../src/paquetes/pueblo/familia';
import { conjuntoDe } from '../src/paquetes/habitantes/vestuario';
import { alguienNuevo, aspecto, otroNombreDe, type Datos } from '../src/paquetes/pueblo/gente';
import type { Pueblo } from '../src/paquetes/pueblo/pueblo';
import { leerReino, reinoNuevo, type DatosPueblo } from '../src/paquetes/pueblo/reino';
import { anotar, BEBE, corazones, CRECE, dicho, ganados, gustoDe, juntar, lugares, querer, semillaDeCria, talla, TITULOS, vale, vidaNueva, type Hechos } from '../src/paquetes/pueblo/vida';

const registro = crearRegistro(paquetes);
const persona = (id: number, mas: Partial<Datos> = {}): Datos => ({ ...alguienNuevo([], id, [0, 0, 0], () => ((id * 37) % 100) / 100), nombre: `P${id}`, ...mas });
const cama = (n: number): Vec3 => [n, 10, 0];

describe('amistad', () => {
  it('sube de a corazones y no se pasa', () => {
    const d = persona(1);
    expect(corazones(d)).toBe(0);
    querer(d, 60);
    expect(corazones(d)).toBe(3);
    querer(d, 999);
    expect([corazones(d), d.amistad]).toEqual([5, 100]);
  });
  it('a cada quien le gusta algo que existe y se puede regalar, siempre lo mismo', () => {
    const vistos = new Set<string>();
    for (let i = 1; i < 60; i++) { const d = persona(i), g = gustoDe(d, (id) => registro.existe(id)); expect(PRECIOS[g], g).toBeDefined(); expect(gustoDe(d, (id) => registro.existe(id))).toBe(g); vistos.add(g); }
    expect(vistos.size).toBeGreaterThan(6);
    expect(vale('a', 'a', false)).toBeGreaterThan(vale('b', 'a', true));
    expect(vale('b', 'a', true)).toBeGreaterThan(vale('b', 'a', false));
  });
  it('siempre hay algo para decir', () => {
    const v = { ...vidaNueva(), pareja: 9 };
    for (const d of [persona(1, { amistad: 20 }), persona(1, { amistad: 100 }), persona(9), persona(2, { hijo: true, edad: 1 }), persona(2, { hijo: true })]) expect(dicho(v, d, () => 0.99)).toBeTruthy();
  });
});

describe('familia', () => {
  it('ocupa las camas de tu casa y quien estaba cambia con ella, sin tocar la tuya', () => {
    const v = { ...vidaNueva(), pareja: 1 }, a = persona(1, { cama: cama(9) }), b = persona(2, { cama: cama(2) }), casa = [cama(1), cama(2)];
    juntar(casa, [a, b], cama(1), v);
    expect([a.cama, b.cama]).toEqual([cama(2), cama(9)]);
    expect(lugares(casa, [a, b], cama(1), v)).toEqual([]);
    const nene = persona(3, { hijo: true, edad: 0, cama: cama(8) });
    juntar(casa, [a, b, nene], cama(1), v);
    expect([a.cama, nene.cama]).toEqual([cama(2), cama(8)]);
  });
  it('las crías se parecen a la familia, crecen y terminan de tamaño adulto', () => {
    for (let i = 1; i < 30; i++) {
      const de = persona(i), cria = persona(99, { semilla: semillaDeCria(de.semilla, Math.random), hijo: true, edad: 0 }), [x, y] = [aspecto(de), aspecto(cria)];
      expect([y.piel, y.pelo]).toEqual([x.piel, x.pelo]);
      // Ropa de chicos: sin barba y sin nada encima.
      expect(conjuntoDe(y)).toMatchObject({ barba: null, encima: null });
    }
    const t = [0, 1, CRECE].map((edad) => talla(persona(1, { edad })));
    expect(t[0]! < t[1]! && t[1]! < t[2]! && t[2]! < 1).toBe(true);
    expect(talla(persona(1))).toBe(1);
  });
  it('los nombres nuevos no se repiten', () => expect(otroNombreDe('Alma', ['Alma', 'Bruno'])).toBe('Candela'));
});

describe('títulos e historia', () => {
  const nada: Hechos = { amigos: 0, mejores: 0, hijos: 0, grandes: 0, vecinos: 0, rango: 0, completo: () => false };
  it('se ganan una sola vez y todos se pueden ganar', () => {
    const v = vidaNueva();
    expect(ganados(v, nada)).toEqual([]);
    expect(ganados(v, { ...nada, vecinos: 3 }).map((t) => t.id)).toEqual(['piedra']);
    expect(ganados(v, { ...nada, vecinos: 3 })).toEqual([]);
    Object.assign(v, { dia: 21, pareja: 1, regalos: 5 });
    ganados(v, { amigos: 5, mejores: 1, hijos: 3, grandes: 1, vecinos: 30, rango: 4, completo: () => true });
    expect(v.titulos.length).toBe(TITULOS.length);
    for (const id of ['faros', 'biomas', 'cuevas']) expect(registro.contadores.some((c) => c.id === id), id).toBe(true);
  });
  it('la historia guarda sólo lo último', () => { const v = vidaNueva(); for (let i = 0; i < 60; i++) anotar(v, `${i}`); expect([v.historia.length, v.historia.at(-1)!.texto]).toEqual([40, '59']); });
});

it('una partida de antes empieza sin familia, y lo guardado vuelve igual', () => {
  const g = leerReino(registro, { nombre: 'Loma Serena', gente: [{ id: 1, nombre: 'Alma', oficio: 'telar', semilla: 3, cama: null, pos: [0, 0, 0], sinCasa: 0, regalo: true }] });
  expect([g.vida, g.pueblos[0]!.gente[0]!.amistad]).toEqual([vidaNueva(), 0]);
  g.vida.pareja = 1;
  expect(leerReino(registro, JSON.parse(JSON.stringify(g)))).toEqual(g);
  g.vida.pareja = 77;
  expect(leerReino(registro, JSON.parse(JSON.stringify(g))).vida.pareja).toBeNull();
});

describe('charlas', () => {
  const armar = () => {
    const inventario = new Inventario(registro, new Eventos()), avisos: string[] = [];
    let dicho: Dialogo | null = null;
    const j = { registro, inventario, esNoche: false, eventos: { emitir() {} }, guardar() {}, avisar: (t: string) => { avisos.push(t); }, hablar(x: Dialogo) { dicho = x; }, jugador: { pos: [0, 0, 0] }, caidos: { soltar() {} }, render: { particulas: { estallar() {} } } } as unknown as Juego;
    const g = reinoNuevo(), a = persona(1), p: DatosPueblo = { id: 1, nombre: 'X', estandarte: [0, 0, 0], gente: [a, persona(2)], nivel: 0, deposito: {}, mercado: null, hambre: false };
    g.pueblos.push(p);
    const pueblo = { g: p, casaMia: [cama(1), cama(2)] as Vec3[] | null, hayLugar: true, revisa: 9, revisar() {}, festejo() {}, convidar() {}, enCasaMia: () => true, puertaMia: () => [0, 0, 0], sumarFamilia(_: Juego, d: Datos) { p.gente.push(d); } };
    const f = new Familia(g, () => [pueblo as unknown as Pueblo], registro);
    const elegir = (t: RegExp) => { const o = dicho!.opciones.find((x) => t.test(x.texto)); if (!o) throw Error(`${t} no está en ${dicho!.opciones.map((x) => x.texto).join(' | ')}`); o.accion?.(); };
    return { j, g, a, f, pueblo, inventario, avisos, elegir, dicho: () => dicho!, ops: () => f.charla(j, a).opciones.map((o) => o.texto).join() };
  };
  it('charlar y regalar cuentan una vez por día', () => {
    const { j, g, a, f, inventario: i, elegir, ops } = armar(), gusto = gustoDe(a, (id) => registro.existe(id));
    i.sumar(registro.num(gusto), 3);
    f.charla(j, a); f.charla(j, a);
    expect(a.amistad).toBe(5);
    f.regalar(j, a); elegir(new RegExp(`^${registro.def(registro.num(gusto)).nombre}$`));
    expect([a.amistad, i.cuentaDe(gusto), g.vida.regalos]).toEqual([23, 2, 1]);
    expect(ops()).not.toMatch(/regalo/);
    g.vida.dia++;
    expect(ops()).toMatch(/regalo/);
  });
  it('la pareja pide amistad, anillo y otra cama; la cría llega al amanecer y crece', () => {
    const { j, g, a, f, pueblo, inventario: i, elegir, dicho, ops } = armar();
    expect(ops()).not.toMatch(/compartir la vida/);
    a.amistad = 100;
    expect(ops()).toMatch(/compartir la vida/);
    f.proponer(j, a);
    expect(dicho().parrafos.join()).toMatch(/anillo/);
    i.sumar(registro.num(ANILLO), 1);
    pueblo.casaMia = [cama(1)];
    f.proponer(j, a);
    expect(dicho().parrafos.join()).toMatch(/otra cama/);
    pueblo.casaMia = [cama(1), cama(2)];
    f.proponer(j, a); elegir(/Darle/);
    expect([g.vida.pareja, i.cuentaDe(ANILLO)]).toEqual([1, 0]);
    expect(ops()).toMatch(/Agrandar/);
    g.vida.llega = true;
    pueblo.hayLugar = false;
    f.amanecer(j);
    expect(pueblo.g.gente.length).toBe(2);
    pueblo.hayLugar = true;
    f.amanecer(j);
    const nene = pueblo.g.gente[2]!;
    expect([nene.hijo, nene.edad, g.vida.llega]).toEqual([true, -BEBE, false]);
    for (let k = 0; k < CRECE + BEBE; k++) f.amanecer(j);
    expect([nene.edad, nene.hijo]).toEqual([undefined, true]);
    // Quien se adopta ya camina, y no hace falta pareja.
    g.vida.pareja = null;
    f.diario(j); elegir(/Adoptar/); elegir(/Que venga/);
    f.amanecer(j);
    expect([pueblo.g.gente.length, pueblo.g.gente[3]!.edad, g.vida.llega, g.vida.adopta]).toEqual([4, 0, false, undefined]);
    // Alguien de la familia nunca puede ser pareja.
    nene.amistad = 100; g.vida.pareja = null;
    expect(f.charla(j, nene).opciones.map((o) => o.texto).join()).not.toMatch(/compartir/);
  });
  it('la fiesta cobra, alegra a todos y no se repite enseguida', () => {
    const { j, g, pueblo, f, dicho } = armar(), fiesta = () => f.fiesta(j, pueblo as unknown as Pueblo)[0]!.accion!();
    fiesta();
    expect(dicho().parrafos.join()).toMatch(/Hacen falta/);
    g.soles = 25; pueblo.g.deposito = { 'jardin:baya': 5 };
    fiesta(); fiesta();
    expect([g.soles, pueblo.g.gente.map((d) => d.amistad)]).toEqual([15, [8, 8]]);
  });
  it('el diario abre todas sus hojas', () => {
    const { j, f, elegir, dicho } = armar();
    for (const h of [/Amistades/, /Títulos/, /Tu historia/]) { f.diario(j); elegir(h); expect(dicho().parrafos.length).toBeGreaterThan(0); elegir(/Volver/); expect(dicho().nombre).toBe('Tu vida'); }
  });
});
