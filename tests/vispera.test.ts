import { afterEach, describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CULTURAS } from '../src/paquetes/ciudades';
import { DOMINIOS } from '../src/paquetes/cosido/dominios';
import { LLAVES, MESA, nuevo, Vispera } from '../src/paquetes/ciudades/vispera/historia';
import { CARTA, DESPUES, LLEGAN, NOMBRE, ORDEN, PARES, PIEZAS, RECLAMOS, type Tierra } from '../src/paquetes/ciudades/vispera/textos';
import { aguas } from '../src/paquetes/pesca/aguas';

const registro = crearRegistro(paquetes), LUGAR: Vec3 = [10, 20, 10];
const FINALES: Record<Tierra, [string, string]> = { escarcha: ['contar', 'guardar'], bosque: ['injerto', 'semilla'], hongos: ['abrir', 'contestar'], prisma: ['cartas', 'calcular'], volcan: ['fundir', 'grabar'], cerezos: ['encender', 'contar'] };
interface Charla { nombre: string; parrafos: string[]; opciones: { texto: string; accion?(): void }[] }

const PISO = new Mundo(registro);
for (let z = 2; z <= 18; z++) for (let x = 2; x <= 18; x++) PISO.poner(x, LUGAR[1] - 1, z, registro.num('base:tabla'));
PISO.poner(...LUGAR, registro.num(MESA));

/** Una partida de mentira: piso liso, cinco faros y una mesa. */
function partida(cual = 0) {
  const bolsa: Record<string, number> = {}, avisos: string[] = [], faros = [0, 1, 2, 3, 4].map((i): Vec3 => [i, 5, 0]), prendidos = new Set<string>(), escena = new Set<unknown>(), interactuables = new Set<{ alUsar(j: Juego): void }>();
  let charla: Charla | null = null;
  const crudo = {
    registro, hora: 0.2, esNoche: false, distancia: 0, estado: 'juego', datos: { faros }, interactuables, jugador: { ojos: [10, 21, 13] },
    mundo: PISO,
    render: { objetos: { add: (o: { removeFromParent(): void }) => { escena.add(o); o.removeFromParent = () => { escena.delete(o); }; } } },
    esBloque: (p: Vec3, id: string) => (id === MESA ? p.join() === LUGAR.join() : id === 'faros:encendido' && prendidos.has(p.join())),
    avisar: (t: string) => { avisos.push(t); }, guardar() {}, hablar: (d: Charla) => { charla = d; }, eventos: { emitir() {} },
    inventario: { sumar: (n: number, k: number) => { const { id } = registro.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
  };
  const j = crudo as unknown as Juego, v = new Vispera(CULTURAS);
  v.iniciar(j);
  const elegir = (texto: string) => { const o = charla!.opciones.find((q) => q.texto === texto); expect(o, `${texto} en ${charla!.opciones.map((q) => q.texto)}`).toBeTruthy(); o!.accion?.(); };
  const juntar = (n: number = ORDEN.length) => ORDEN.slice(0, n).forEach((t, i) => v.sumar(j, t, { final: FINALES[t][cual]!, nombre: `Enviada ${t}`, cara: 100 + i * 37 }));
  const amanecer = () => { crudo.hora = 0.95; v.actualizar(j, 0.02); crudo.hora = 0.05; v.actualizar(j, 0.02); };
  const ordenar = (l: readonly Tierra[]) => { v.tocar(j, LUGAR); for (const t of l) elegir(PIEZAS[t].que); };
  return { j, v, crudo, bolsa, avisos, faros, prendidos, escena, interactuables, elegir, juntar, amanecer, ordenar, get charla() { return charla!; } };
}
/** Hasta que las seis están sentadas. */
function sentadas(cual = 0) { const p = partida(cual); p.juntar(); p.ordenar(ORDEN); p.v.tocar(p.j, LUGAR); p.elegir('Mandar las seis invitaciones'); p.amanecer(); return p; }

describe('la víspera', () => {
  afterEach(() => { aguas.trato = null; });
  it('hay un pedazo, una llegada y un después para cada ciudad y cada final', () => {
    expect([...ORDEN].sort()).toEqual(Object.keys(CULTURAS).filter((c) => !DOMINIOS.some((d) => d.ciudad === c)).sort());
    expect(PARES.flat().sort()).toEqual([...ORDEN].sort());
    expect(NOMBRE).toBe('SERENA');
    expect(CARTA.join(' ')).toContain('Serena');
    for (const t of ORDEN) { expect(Object.keys(LLEGAN[t]).sort()).toEqual([...FINALES[t]].sort()); expect(DESPUES[t]).toHaveLength(3); expect(PIEZAS[t].texto).toContain('faro chiquito'); expect(CULTURAS[t]!.roles.some((r) => r.id === 'custodia')).toBe(true); }
    for (const r of RECLAMOS) expect(r.pruebas.map((q) => q.da).sort()).toEqual([0, 1, 2]);
  });
  it('la primera ciudad da la mesa, y no se cuenta dos veces', () => {
    const p = partida();
    expect(p.v.renglon(p.j)).toEqual([]);
    p.juntar(1); p.juntar(1);
    expect(p.bolsa[MESA]).toBe(1);
    expect(p.v.renglon(p.j)[0]!.detalle).toContain('1/6');
    p.juntar(5);
    expect(p.v.g.paso).toBe(0);
    p.juntar();
    expect([p.v.g.paso, p.bolsa[MESA]]).toEqual([1, 1]);
  });
  it('sólo el orden de los hechos arma el nombre, aunque dos letras sean iguales', () => {
    const p = partida();
    p.juntar();
    p.ordenar([...ORDEN].reverse());
    expect([p.v.g.paso, p.charla.nombre]).toEqual([1, 'A N E R E S']);
    p.ordenar(ORDEN);
    expect([p.v.g.paso, p.charla.nombre]).toEqual([2, 'S E R E N A']);
    expect(p.v.sabeElNombre).toBe(true);
  });
  it('la mesa tiene que estar en casa, y las seis llegan al otro día', () => {
    const p = partida();
    p.juntar(); p.ordenar(ORDEN);
    p.crudo.distancia = 1; p.v.tocar(p.j, LUGAR);
    expect(p.avisos.at(-1)).toContain('tu archipiélago');
    p.crudo.distancia = 0; p.v.tocar(p.j, LUGAR); p.elegir('Mandar las seis invitaciones');
    p.v.actualizar(p.j, 0.02);
    expect(p.interactuables.size).toBe(0);
    p.amanecer();
    expect([p.interactuables.size, p.escena.size]).toEqual([6, 6]);
    const sitios = [...p.escena].map((o) => { const { x, y, z } = (o as { position: { x: number; y: number; z: number } }).position; return [x, y, z].join(); });
    expect(new Set(sitios).size).toBe(6);
    for (const s of sitios) { const [x, y, z] = s.split(',').map(Number); expect([y, PISO.solido(Math.floor(x!), y!, Math.floor(z!))]).toEqual([LUGAR[1], false]); }
    // Lejos de casa no están; al volver, sí, y no se repiten.
    p.crudo.distancia = 1; p.v.actualizar(p.j, 0.02);
    expect([p.interactuables.size, p.escena.size]).toEqual([0, 0]);
    p.crudo.distancia = 0; p.v.actualizar(p.j, 0.02); p.v.actualizar(p.j, 0.02);
    expect(p.interactuables.size).toBe(6);
  });
  it('a quién se le da la razón cambia quién manda cosas, y se puede volver a hablar', () => {
    const p = sentadas();
    [0, 1, 2].forEach((da, i) => { p.v.mediar(p.j, i); p.elegir(RECLAMOS[i]!.pruebas.find((q) => q.da === da)!.texto); });
    expect([p.v.g.paso, p.v.g.pactos]).toEqual([4, [1, 2, 3]]);
    expect([...p.v.aliadas].sort()).toEqual(['bosque', 'escarcha', 'hongos', 'volcan']);
    p.v.tocar(p.j, LUGAR);
    p.elegir('Volver a juntar a Enviada escarcha y Enviada cerezos'); p.elegir(RECLAMOS[0]!.pruebas.find((q) => q.da === 2)!.texto);
    expect(p.v.aliadas).toContain('cerezos');
  });
  for (const [cual, final, texto] of [[0, 'dormir', 'Que vuelva a dormir'], [1, 'visita', 'Que venga de visita']] as const) it(`de la primera charla al final: ${texto}`, () => {
    const p = sentadas(cual);
    // Se empieza hablando con cualquiera de las dos.
    PARES.forEach(([a, b], i) => { p.v.charlar(p.j, i % 2 ? a : b); p.elegir('Que hable cada una'); p.elegir(RECLAMOS[i]!.pruebas.find((q) => q.da === 2)!.texto); });
    expect([p.v.g.paso, p.v.aliadas.length]).toEqual([4, 6]);
    p.crudo.esNoche = true; p.v.tocar(p.j, LUGAR);
    expect(p.charla.parrafos[0]).toContain('Faltan 5 faros');
    p.faros.forEach((f) => p.prendidos.add(f.join()));
    p.crudo.esNoche = false; p.v.tocar(p.j, LUGAR);
    expect(p.charla.parrafos[0]).toContain('oscurezca');
    p.crudo.esNoche = true; p.v.tocar(p.j, LUGAR); p.elegir(texto);
    expect([p.v.g.paso, p.v.g.final, aguas.trato, p.bolsa[LLAVES]]).toEqual([5, final, final, 1]);
    expect(p.v.renglon(p.j)).toEqual([]);
    // Los faroles y las invitadas se quedan esa noche; a la mañana ya no están.
    p.v.actualizar(p.j, 0.02);
    expect(p.escena.size).toBe(7);
    p.crudo.esNoche = false; p.v.actualizar(p.j, 0.02); p.v.actualizar(p.j, 0.02);
    expect([p.escena.size, p.interactuables.size]).toEqual([0, 0]);
    // Un barco por día.
    const antes = p.bolsa['cerezos:tabla'] ?? 0;
    p.v.tocar(p.j, LUGAR);
    expect(p.bolsa['cerezos:tabla'] ?? 0).toBe(antes);
    p.amanecer(); p.v.tocar(p.j, LUGAR); p.v.tocar(p.j, LUGAR);
    expect(p.bolsa['cerezos:tabla']).toBe(antes + 5);
    // Lo guardado alcanza para seguir igual.
    const q = partida(); q.v.g = { ...nuevo(), ...(JSON.parse(JSON.stringify(p.v.g)) as object) }; aguas.trato = null; q.v.iniciar(q.j);
    expect([aguas.trato, q.v.aliadas.length]).toEqual([final, 6]);
  });
  it('cada ciudad comenta cómo le fue, sin tapar lo que tenga para pedir', () => {
    const p = sentadas();
    p.v.g.pactos = [1, 3, 3]; p.v.g.paso = 4;
    const h = { rol: { id: 'custodia' } } as never, oye = (t: Tierra) => new Set(Array.from({ length: 60 }, () => p.v.comenta(t, h, { dice: 'x' }).dice));
    expect([oye('escarcha').has(DESPUES.escarcha[1]), oye('cerezos').has(DESPUES.cerezos[2]), oye('prisma').has(DESPUES.prisma[0])]).toEqual([true, true, true]);
    const pide = { dice: 'x', opciones: [{ texto: 'y' }] };
    for (let i = 0; i < 20; i++) expect(p.v.comenta('prisma', h, pide)).toBe(pide);
  });
});
