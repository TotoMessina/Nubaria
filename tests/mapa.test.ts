import { describe, expect, it } from 'vitest';
import { generar, generarLejos } from '../src/motor/generador';
import { celda, codigo, deArchivo, desempacar, empacar, aArchivo, type Partida } from '../src/motor/guardado';
import { Inventario } from '../src/motor/inventario';
import { ALTO, CENTRO, DESDE, enAnillo, enConfin, enNucleo, esquina, HASTA, Mundo, NUCLEO, TROZO, trozoEn, TROZOS, ZONA_ANILLO, ZONA_VIEJA } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Isla, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Corriente } from '../src/paquetes/corrientes/trazado';
import { TIERRAS } from '../src/paquetes/horizonte/continentes';
import { ronda } from '../src/paquetes/hondo/ronda';

const registro = crearRegistro(paquetes), hechos = [1, 2, 99].map((s) => ({ s, ...generar(registro, s) }));
const afuera = (I: Isla) => !enNucleo(I.x, I.z) && !enAnillo(I.x, I.z) && !enConfin(I.x, I.z), { desde: A, hasta: B } = ZONA_VIEJA;
const inventario = () => new Inventario(registro, { emitir() {} } as never);

describe('el borde del mundo', () => {
  it('tiene islas grandes de todos los biomas, enteras y sin entrar en el centro', () => {
    for (const { s, islas, mundo } of hechos) {
      const lejanas = islas.filter(afuera);
      expect(lejanas.length, `semilla ${s}`).toBeGreaterThan(30);
      expect(lejanas.filter((i) => i.tipo === 'grande').length, `semilla ${s}`).toBeGreaterThan(6);
      expect(new Set(lejanas.map((i) => i.bioma!.id)).size).toBe(registro.biomas.length);
      for (const I of lejanas) {
        const R = I.r * 1.2;
        expect(I.x - R > A && I.x + R < B && I.z - R > A && I.z + R < B).toBe(true);
        expect(I.x + R < 0 || I.x - R > NUCLEO || I.z + R < 0 || I.z - R > NUCLEO).toBe(true);
        expect(mundo.cima(I.x, I.z)).toBeGreaterThan(5);
      }
    }
  });
  it('no cambia nada del centro', () => {
    const solo = crearRegistro(paquetes);
    solo.etapas.splice(0, solo.etapas.length, ...solo.etapas.filter((e) => e.borde !== 'solo' && e.id !== 'estructuras' && e.id !== 'mar'));
    for (const { s, mundo, datos } of hechos) {
      // Las estructuras y el Gran Faro pueden usar aire del centro; sus pruebas controlan que no pisen nada.
      const m = generar(solo, s).mundo, propias = new Set((datos.estructuras as { antes: [number, number][] }[]).flatMap((e) => e.antes.map(([i]) => i)));
      for (const [i] of (datos.granfaro as { sitios: { obra: [number, number][] }[] }).sitios[0]!.obra) propias.add(i);
      for (const c of datos.ciudades as { antes: [number, number][] }[]) for (const [i] of c.antes) propias.add(i);
      let distintas = 0;
      for (let y = 0; y < ALTO; y++) for (let z = 0; z < NUCLEO; z++) for (let x = 0; x < NUCLEO; x++) if (m.get(x, y, z) !== mundo.get(x, y, z) && !propias.has(m.indice(x, y, z))) distintas++;
      expect(distintas, `semilla ${s}`).toBe(0);
    }
  });
  it('suma cofres, cuevas y corrientes, sin mover los de antes', () => {
    for (const { datos, mundo } of hechos) {
      for (const lista of [(datos.ruinas as { cofre: Vec3 }[]).map((r) => r.cofre), (datos.cuevas as { cofre: Vec3 }[]).map((c) => c.cofre)]) {
        const lejos = lista.map(([x, , z]) => !enNucleo(x, z));
        expect(lejos.filter(Boolean).length).toBeGreaterThan(8);
        expect(lejos.lastIndexOf(false)).toBeLessThan(lejos.indexOf(true));
        for (const c of lista) expect(mundo.get(...c)).not.toBe(0);
      }
      expect((datos.corrientes as Corriente[]).some((c) => !enNucleo(c.x, c.z))).toBe(true);
      expect(datos.faros).toHaveLength(5);
    }
  });
});

describe('el anillo de afuera', () => {
  // Se miran una casa y otro archipiélago.
  const lejano = { s: 3, l: 2, ...generarLejos(registro, 3, 2) }, todos = [...hechos.map((h) => ({ l: 0, ...h })), lejano];
  it('no cambia nada de lo que ya estaba: las partidas viejas encajan', () => {
    const solo = crearRegistro(paquetes);
    solo.confines.splice(0);
    solo.etapas.splice(0, solo.etapas.length, ...solo.etapas.map((e) => ({ ...e, anillo: undefined, ...(e.id === 'sin-diamantes' ? { borde: 'solo' as const } : {}) })).filter((e) => e.id !== 'islas-del-anillo' && e.id !== 'tierras-del-anillo' && e.id !== 'mar'));
    for (const { s, l, mundo, islas, datos } of [todos[0]!, lejano]) {
      const antes = l ? generarLejos(solo, s, l) : generar(solo, s);
      // El Mar Colgante puede usar aire de la zona vieja, y sólo aire.
      const mar = (datos.mar as { sitios: { centro: Vec3; radio: number }[] } | undefined)?.sitios[0], enMar = (x: number, z: number) => !!mar && Math.hypot(x - mar.centro[0], z - mar.centro[2]) < mar.radio + 6;
      let distintas = 0;
      for (let y = 0; y < ALTO; y++) for (let z = A; z < B; z++) for (let x = A; x < B; x++) { const v = antes.mundo.get(x, y, z), h = mundo.get(x, y, z); if (v !== h && (v || !enMar(x, z))) distintas++; }
      expect(distintas, `semilla ${s}`).toBe(0);
      expect(islas.slice(0, antes.islas.length)).toEqual(antes.islas);
      // Lo nuevo va siempre al final de cada lista.
      for (const k of ['ruinas', 'cuevas', 'vecindad', 'liquidos', 'corrientes']) { const v = antes.datos[k] as unknown[]; expect((datos[k] as unknown[]).slice(0, v.length), k).toEqual(v); expect((datos[k] as unknown[]).length, k).toBeGreaterThan(v.length); }
    }
  }, 120_000);
  it('tiene tierras grandes con montañas, islas y pueblos, enteros y sin tocar lo de adentro', () => {
    for (const { s, islas, mundo, datos } of todos) {
      const suyas = islas.filter((I) => enAnillo(I.x, I.z)), de = (t: string) => suyas.filter((I) => I.tipo === t);
      expect(de('vasta')).toHaveLength(TIERRAS);
      expect(de('grande').length, `semilla ${s}`).toBeGreaterThan(7);
      expect(de('islote').length, `semilla ${s}`).toBeGreaterThan(30);
      for (const I of suyas) {
        const R = I.r * 1.2;
        expect(I.x - R > ZONA_ANILLO.desde && I.x + R < ZONA_ANILLO.hasta && I.z - R > ZONA_ANILLO.desde && I.z + R < ZONA_ANILLO.hasta, `${I.tipo} ${I.x},${I.z}`).toBe(true);
        expect(I.x + R < A || I.x - R > B || I.z + R < A || I.z - R > B, `${I.tipo} ${I.x},${I.z}`).toBe(true);
        expect(mundo.cima(I.x, I.z)).toBeGreaterThan(5);
      }
      const pueblos = datos.vecindad as { nombre: string; centro: Vec3 }[];
      expect(pueblos.filter((p) => enAnillo(p.centro[0], p.centro[2])).length, `semilla ${s}`).toBeGreaterThanOrEqual(3);
      expect(new Set(pueblos.map((p) => p.nombre)).size).toBe(pueblos.length);
    }
  });
});

describe('las celdas', () => {
  const m = new Mundo(registro);
  it('van y vuelven, también con coordenadas negativas', () => {
    for (const p of [[DESDE, 0, DESDE], [HASTA - 1, ALTO - 1, HASTA - 1], [-1, 20, 80], [80, 30, 80], [200, 5, -40]] as Vec3[]) {
      expect(m.posicion(m.indice(...p))).toEqual(p);
      expect(celda(m, codigo(m, m.indice(...p)))).toBe(m.indice(...p));
    }
    for (let k = 0; k < TROZOS * TROZOS; k += 7) { const [x, z] = esquina(k); expect(trozoEn(x, z)).toBe(k); expect(trozoEn(x + TROZO - 1, z + TROZO - 1)).toBe(k); }
  });
  it('del centro se guardan como cuando el mundo era chico', () => {
    for (const [x, y, z] of [[0, 0, 0], [80, 31, 80], [159, 63, 159]] as Vec3[]) expect(codigo(m, m.indice(x, y, z))).toBe(x + 160 * (z + 160 * y));
    expect(celda(m, 160 * 160 * 64 + 5)).toBe(-1);
  });
  it('una partida guarda lo construido en los dos lados y pasa por un archivo', () => {
    const a = generar(registro, 7).mundo, tabla = registro.num('base:tabla'), puestos: Vec3[] = [[CENTRO, 50, CENTRO], [-60, 40, 200], [250, 12, -90], [-190, 40, 340], [-310, 30, 470]];
    a.indexar();
    for (const p of puestos) a.cambiar(...p, tabla);
    const p = { version: 1, semilla: 7, ...empacar(registro, a, inventario()), jugador: { pos: [1, 2, 3], yaw: 0, pitch: 0, nacer: [1, 2, 3] }, hora: 0.2, sistemas: {} } as Partida;
    const b = generar(registro, 7).mundo;
    desempacar(registro, b, inventario(), deArchivo(aArchivo(p)));
    for (const q of puestos) expect(b.get(...q)).toBe(tabla);
    expect(b.cambios.size).toBe(puestos.length);
  });
});

it('El Hondo pasa por encima de las islas que encuentra', () => {
  for (const { islas } of hechos) {
    let antes = ronda(islas, 0).pos, sube = 0;
    for (let t = 0; t < 210; t += 0.25) {
      const { pos } = ronda(islas, t);
      for (const i of islas) if (Math.hypot(i.x - pos[0], i.z - pos[2]) < i.r * 1.2 + 10) expect(pos[1]).toBeGreaterThan(i.y + 20);
      expect(Math.abs(pos[1] - antes[1])).toBeLessThan(2);
      sube = Math.max(sube, pos[1]); antes = pos;
    }
    expect(sube).toBeGreaterThan(40);
  }
});
