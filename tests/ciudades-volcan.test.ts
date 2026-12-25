import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Corriente } from '../src/motor/liquidos';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { Vida } from '../src/paquetes/ciudades/vida';
import { VOLCAN } from '../src/paquetes/ciudades/volcan';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';
import type { Vecino } from '../src/paquetes/vecindad/vecino';
import { generarLejos } from '../src/motor/generador';
import { FRIO, MOLDE, PEBETERO, PUERTA as HIERRO, REJILLA } from '../src/paquetes/ciudades/volcan/bloques';
import { Historia as Llaves } from '../src/paquetes/ciudades/volcan/historia';
import { giran, RUEDAS } from '../src/paquetes/ciudades/volcan/tren';

const registro = crearRegistro(paquetes), num = (id: string) => registro.num(id);
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'].map(num);
const alLado = (l: Vec3[], [x, y, z]: Vec3, r = 1) => l.some((p) => Math.abs(p[1] - y) <= 1 && Math.abs(p[0] - x) + Math.abs(p[2] - z) === r);

describe('las ciudades del volcán', () => {
  // Las tierras de volcanes empiezan a dos archipiélagos de casa.
  const lejano = generarLejos(registro, 2, 2), M = lejano.mundo, fraguas = (lejano.datos.ciudades as Ciudad[]).filter((c) => c.cultura === 'volcan'), c = fraguas[0]!;
  const andar = (c: Ciudad) => alcanzar(M, c.centro, 30000, undefined, (x, y, z) => ESTORBAN.includes(M.get(x, y, z))).lugares;
  M.indexar();
  it('hay una, en una isla donde no había pueblo, y su gente figura entre los vecinos', () => {
    expect(fraguas.length).toBeGreaterThan(0);
    for (const c of fraguas) {
      expect(c.edificios.map((e) => e.plano)).toEqual(expect.arrayContaining(['fragua', 'taberna']));
      expect([c.lugares.maquina!.length, c.lugares.tren!.length]).toEqual([4, 6]);
      expect(c.camas.length).toBeGreaterThanOrEqual(8);
      expect((lejano.datos.vecindad as Poblado[]).filter((t) => claveDe(t) === c.clave && t.bioma === 'volcan')).toHaveLength(1);
    }
  });
  it('se llega caminando a todos lados y hasta el cráter, menos detrás de la puerta de hierro', () => {
    for (const c of fraguas) {
      const l = andar(c), { molde, tren, ...resto } = c.lugares;
      for (const [k, q] of [...[...c.camas, c.puesto, c.muelle].map((p) => ['', p] as const), ...Object.entries(resto).flatMap(([k, v]) => v.map((p) => [k, p] as const))]) expect(alLado(l, q) || l.some((p) => String(p) === String(q)), `${k} ${q}`).toBe(true);
      expect(tren!.every((q) => l.some((p) => Math.hypot(p[0] - q[0], p[1] + 1.6 - q[1], p[2] - q[2]) < 4))).toBe(true);
      expect(alLado(l, molde![0]!)).toBe(false);
    }
  });
  it('la lava ya está quieta y no se la pisa caminando', () => {
    for (const c of fraguas) {
      const lava = [...new Set([...c.antes, ...c.obra].map(([i]) => i))].filter((i) => M.liquido(...M.posicion(i))), antes = M.celdas.slice();
      expect(lava.length).toBeGreaterThan(50);
      for (const [x, y, z] of andar(c)) expect(M.liquido(x, y, z) || M.liquido(x, y - 1, z), `${x},${y},${z}`).toBeFalsy();
      const corriente = new Corriente(M, registro.liquidos, num, (x, y, z, b) => M.poner(x, y, z, b));
      for (const i of lava) corriente.avisar(...M.posicion(i));
      corriente.asentar();
      const cambio = [...antes.keys()].filter((i) => antes[i] !== M.celdas[i]);
      M.celdas.set(antes); M.indexar();
      expect(cambio.map((i) => M.posicion(i).join())).toEqual([]);
    }
  });
  it('su gente vive ahí', () => {
    for (const c of fraguas) {
      const vida = new Vida({ registro, mundo: M, semilla: 2 } as unknown as Juego, c, VOLCAN, 0, () => ({}));
      for (const rol of ['custodia', 'archivera']) expect(vida.quien(rol), rol).toBeTruthy();
      expect(new Set(vida.gente.map((h) => h.nombre)).size).toBe(vida.gente.length);
      for (const h of vida.gente) expect(M.solido(...(h.p.cuerpo.pos.map(Math.floor) as Vec3)), h.rol.id).toBe(false);
    }
  });
  it('hay una sola manera de armar el tren de engranajes', () => {
    const n = RUEDAS.length, bien: number[][] = [];
    for (let k = 0; k < n ** 4; k++) { const l = [0, 1, 2, 3].map((i) => Math.floor(k / n ** i) % n); if (giran(l) === 6) bien.push(l); }
    expect(bien).toEqual([[2, 1, 0, 0]]);
  });
  for (const [final, texto] of [['fundir', 'Fundir el molde'], ['grabar', 'Grabar para qué sirve']] as const) it(`la historia de las llaves termina con: ${texto}`, () => {
    const bolsa: Record<string, number> = {}, copia = M.celdas.slice(), avisos: string[] = [];
    let dialogo: { opciones: { texto: string; accion?(): void }[] } | null = null;
    const j = {
      registro, mundo: M, semilla: 2, avisar(t: string) { avisos.push(t); }, guardar() {}, hablar(d: typeof dialogo) { dialogo = d; }, eventos: { emitir() {} }, esBloque: ([x, y, z]: Vec3, id: string) => M.get(x, y, z) === num(id),
      inventario: { sumar: (n: number, k: number) => { const { id } = registro.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    } as unknown as Juego;
    const vida = { ciudad: c, fiesta: 0, quien: (id: string) => ({ nombre: id }) } as unknown as Vida, vecino = { t: { nombre: 'La Fragua' }, querer() {} } as unknown as Vecino, h = new Llaves(() => ({ ciudad: c, vecino, vida }));
    h.g.capital = c.clave;
    const hablar = (rol: string) => h.propio(vecino, vida)(j, { rol: { id: rol }, nombre: rol, cara: 1 } as never).opciones![0]!.accion!(), elegir = (x: string) => { const o = dialogo!.opciones.find((q) => q.texto === x); expect(o, x).toBeTruthy(); o!.accion?.(); };
    const ejes = c.lugares.tren!, puerta = c.lugares['puerta-moldes']![0]!, cerrada = () => j.esBloque(puerta, HIERRO), poner = (i: number, talla: number) => { for (let k = 0; k < 3 && h.g.ruedas[i - 1] !== talla; k++) h.eje(j, c, ejes[i]!); };
    // Aunque se armen antes, con la primera rueda frenada no pasa nada.
    poner(1, 2);
    expect([h.g.paso, cerrada()]).toEqual([0, true]);
    poner(1, 0);
    hablar('custodia'); elegir('Yo las leo');
    for (const p of c.lugares.maquina!) { h.maquina(j, c, p); h.maquina(j, c, p); }
    expect(h.g.paso).toBe(2);
    hablar('archivera'); elegir('Voy a hacerlos girar');
    expect([h.g.paso, giran(h.g.ruedas)]).toEqual([3, 1]);
    // La primera y la última no se sacan; las del medio van sumando fuerza de a una.
    h.eje(j, c, ejes[0]!); h.eje(j, c, ejes[5]!);
    [2, 1, 0, 0].forEach((talla, k) => { expect(cerrada()).toBe(true); poner(k + 1, talla); expect(giran(h.g.ruedas)).toBeGreaterThanOrEqual(k + 2); });
    expect([h.g.paso, cerrada()]).toEqual([4, false]);
    expect(alLado(andar(c), c.lugares.molde![0]!)).toBe(true);
    expect(j.esBloque(c.lugares.molde![0]!, MOLDE)).toBe(true);
    h.molde(j, c);
    const frios = () => c.obra.filter(([i, b]) => b === num(FRIO) && M.celdas[i] === b).length, habia = frios();
    expect(habia).toBeGreaterThan(1);
    hablar('custodia'); elegir(texto);
    expect([h.g.paso, h.g.final, h.renglon().length]).toEqual([6, final, 0]);
    expect(bolsa[PEBETERO]).toBeGreaterThan(0);
    expect(bolsa[REJILLA] ?? 0).toBe(final === 'grabar' ? 8 : 0);
    expect(frios()).toBe(final === 'fundir' ? 0 : habia);
    M.celdas.set(copia); M.cambios.clear(); M.indexar();
  });
});
