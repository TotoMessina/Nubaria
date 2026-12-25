import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Corriente } from '../src/motor/liquidos';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { Vida } from '../src/paquetes/ciudades/vida';
import { CEREZOS } from '../src/paquetes/ciudades/cerezos';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';
import type { Vecino } from '../src/paquetes/vecindad/vecino';
import { generarLejos } from '../src/motor/generador';
import { BIOMBO, BORRADA, CINTAS, FRIO, NOMBRES, PRENDIDO } from '../src/paquetes/ciudades/cerezos/bloques';
import { BOCA, CANAL, PUESTOS, recorrido, SALIDA, TIMONES } from '../src/paquetes/ciudades/cerezos/aguas';
import { Historia as Nombre } from '../src/paquetes/ciudades/cerezos/historia';

const registro = crearRegistro(paquetes), num = (id: string) => registro.num(id);
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'].map(num);
const alLado = (l: Vec3[], [x, y, z]: Vec3, r = 1) => l.some((p) => Math.abs(p[1] - y) <= 1 && Math.abs(p[0] - x) + Math.abs(p[2] - z) === r);

describe('las ciudades de los cerezos', () => {
  // El valle de los cerezos empieza en los archipiélagos vecinos.
  const lejano = generarLejos(registro, 2, 1), M = lejano.mundo, jardines = (lejano.datos.ciudades as Ciudad[]).filter((c) => c.cultura === 'cerezos'), c = jardines[0]!;
  const andar = (c: Ciudad) => alcanzar(M, c.centro, 30000, undefined, (x, y, z) => ESTORBAN.includes(M.get(x, y, z))).lugares;
  M.indexar();
  it('hay una, en una isla donde no había pueblo, y su gente figura entre los vecinos', () => {
    expect(jardines.length).toBeGreaterThan(0);
    for (const c of jardines) {
      expect(c.edificios.map((e) => e.plano)).toEqual(expect.arrayContaining(['nombres', 'taberna']));
      expect([c.lugares.piedra!.length, c.lugares.timon!.length]).toEqual([4, 5]);
      expect(c.camas.length).toBeGreaterThanOrEqual(8);
      expect((lejano.datos.vecindad as Poblado[]).filter((t) => claveDe(t) === c.clave && t.bioma === 'cerezos')).toHaveLength(1);
    }
  });
  it('se llega caminando a todos lados y arriba de la casa, menos detrás del biombo', () => {
    for (const c of jardines) {
      const l = andar(c), { borrada, timon, ...resto } = c.lugares;
      for (const [k, q] of [...[...c.camas, c.puesto, c.muelle].map((p) => ['', p] as const), ...Object.entries(resto).flatMap(([k, v]) => v.map((p) => [k, p] as const))]) expect(alLado(l, q) || l.some((p) => String(p) === String(q)), `${k} ${q}`).toBe(true);
      expect(timon!.every((q) => l.some((p) => Math.hypot(p[0] - q[0], p[1] + 1.6 - q[1], p[2] - q[2]) < 4))).toBe(true);
      expect(alLado(l, borrada![0]!)).toBe(false);
    }
  });
  it('el agua de los canales ya está quieta', () => {
    for (const c of jardines) {
      const agua = [...new Set([...c.antes, ...c.obra].map(([i]) => i))].filter((i) => M.liquido(...M.posicion(i))), antes = M.celdas.slice();
      expect(agua.length).toBe(CANAL.length);
      const corriente = new Corriente(M, registro.liquidos, num, (x, y, z, b) => M.poner(x, y, z, b));
      for (const i of agua) corriente.avisar(...M.posicion(i));
      corriente.asentar();
      const cambio = [...antes.keys()].filter((i) => antes[i] !== M.celdas[i]);
      M.celdas.set(antes); M.indexar();
      expect(cambio.map((i) => M.posicion(i).join())).toEqual([]);
    }
  });
  it('su gente vive ahí', () => {
    for (const c of jardines) {
      const vida = new Vida({ registro, mundo: M, semilla: 2 } as unknown as Juego, c, CEREZOS, 0, () => ({}));
      for (const rol of ['custodia', 'escriba']) expect(vida.quien(rol), rol).toBeTruthy();
      expect(new Set(vida.gente.map((h) => h.nombre)).size).toBe(vida.gente.length);
      for (const h of vida.gente) expect(M.solido(...(h.p.cuerpo.pos.map(Math.floor) as Vec3)), h.rol.id).toBe(false);
    }
  });
  it('un solo arreglo de los timones lleva el farol a la casa, y siempre va por el agua', () => {
    const agua = new Set(CANAL.map(String)), llegan: number[][] = [], fines = new Set<string>();
    for (let k = 0; k < 2 ** TIMONES.length; k++) {
      const l = TIMONES.map((_, i) => (k >> i) & 1), { puntos, fin } = recorrido(l);
      fines.add(fin);
      if (fin === 'casa') { llegan.push(l); expect(puntos.at(-1)).toEqual(BOCA); }
      expect(puntos[0]).toEqual(SALIDA);
      for (let i = 1; i < puntos.length; i++) {
        const [a, b] = [puntos[i - 1]!, puntos[i]!], n = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
        for (let q = 0; q <= n; q++) expect(agua.has(`${a[0] + Math.round((b[0] - a[0]) * q / n)},${a[1] + Math.round((b[1] - a[1]) * q / n)}`)).toBe(true);
      }
    }
    // Los timones por donde no pasa el agua dan lo mismo; los que importan son éstos.
    expect(fines).toEqual(new Set(['casa', 'encalla', 'apaga']));
    expect(new Set(llegan.map((l) => recorrido(l).puntos.join(' '))).size).toBe(1);
    expect(llegan.length).toBe(1);
    expect(recorrido(PUESTOS).fin).not.toBe('casa');
  });
  for (const [final, texto] of [['encender', 'Encender su farol'], ['contar', 'Contar lo que pasó']] as const) it(`la historia del nombre termina con: ${texto}`, () => {
    const bolsa: Record<string, number> = {}, copia = M.celdas.slice();
    let dialogo: { opciones: { texto: string; accion?(): void }[] } | null = null;
    const j = {
      registro, mundo: M, semilla: 2, avisar() {}, guardar() {}, hablar(d: typeof dialogo) { dialogo = d; }, eventos: { emitir() {} }, esBloque: ([x, y, z]: Vec3, id: string) => M.get(x, y, z) === num(id),
      inventario: { sumar: (n: number, k: number) => { const { id } = registro.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    } as unknown as Juego;
    const vida = { ciudad: c, fiesta: 0, quien: (id: string) => ({ nombre: id }) } as unknown as Vida, vecino = { t: { nombre: 'Los Faroles' }, querer() {} } as unknown as Vecino, h = new Nombre(() => ({ ciudad: c, vecino, vida }));
    h.g.capital = c.clave;
    const hablar = (rol: string) => h.propio(vecino, vida)(j, { rol: { id: rol }, nombre: rol, cara: 1 } as never).opciones![0]!.accion!(), elegir = (x: string) => { const o = dialogo!.opciones.find((q) => q.texto === x); expect(o, x).toBeTruthy(); o!.accion?.(); };
    const timones = c.lugares.timon!, tapado = () => j.esBloque(c.lugares.biombo![0]!, BIOMBO), navegar = () => { h.soltar(j, c); h.llegar(j, c); }, girar = (l: number[]) => l.forEach((k, i) => { if (h.g.timones[i] !== k) h.timon(j, c, timones[i]!); }), BIEN = [0, 0, 1, 0, 1];
    // Aunque llegue antes de tiempo, la cuña no deja que se abra.
    girar(BIEN); navegar();
    expect([h.g.paso, tapado()]).toEqual([0, true]);
    girar([...PUESTOS]);
    hablar('custodia'); elegir('Yo las leo');
    for (const p of c.lugares.piedra!) { h.piedra(j, c, p); h.piedra(j, c, p); }
    expect(h.g.paso).toBe(2);
    hablar('escriba'); elegir('Voy al embarcadero');
    navegar();
    expect([h.g.paso, tapado()]).toEqual([3, true]);
    girar(BIEN);
    h.soltar(j, c);
    // Mientras navega, los timones no se mueven.
    h.timon(j, c, timones[0]!);
    expect(h.g.timones).toEqual(BIEN);
    h.llegar(j, c);
    expect([h.g.paso, tapado()]).toEqual([4, false]);
    expect(alLado(andar(c), c.lugares.borrada![0]!)).toBe(true);
    expect(j.esBloque(c.lugares.borrada![0]!, BORRADA)).toBe(true);
    h.tablilla(j, c);
    const frios = () => c.obra.filter(([i, b]) => b === num(FRIO) && M.celdas[i] === b).length, habia = frios();
    expect(habia).toBeGreaterThan(1);
    hablar('custodia'); elegir(texto);
    expect([h.g.paso, h.g.final, h.renglon().length]).toEqual([6, final, 0]);
    expect(bolsa[PRENDIDO]).toBeGreaterThan(0);
    expect([bolsa[CINTAS] ?? 0, bolsa[NOMBRES] ?? 0]).toEqual(final === 'encender' ? [4, 0] : [0, 2]);
    expect(frios()).toBe(final === 'encender' ? 0 : habia);
    M.celdas.set(copia); M.cambios.clear(); M.indexar();
  });
});
