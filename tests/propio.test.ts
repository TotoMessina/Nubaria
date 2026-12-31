import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import type { Juego } from '../src/motor/juego';
import { medir } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { amanecerPropio, cabe, cede, COLORES, FIESTA, fundar, leerPropio, llegan, podar, presentar, rangoDe, REINOS, renta, RENTA } from '../src/paquetes/conquista/propio';
import { amanecer, conquistaDe, genteDe, type Guardado, HARTO, leer, LLENA, nuevo, objetivos, parDe, registrar, resolver, type Suceso, tieneDe, vasallosDe } from '../src/paquetes/conquista/reglas';
import { rumor } from '../src/paquetes/conquista/rumores';
import { armar, CAPITAL, zona } from '../src/paquetes/conquista/tablero';
import { COLOR, contar } from '../src/paquetes/conquista/textos';
import { dominiosDe, type Reino } from '../src/paquetes/cosido/dominios';
import { Tela } from '../src/paquetes/cosido/tela';
import { oficioDe, tropaDe } from '../src/paquetes/fronteras/tropas';
import { reinos } from '../src/paquetes/mapa/reinos';
import { aDe, charlas, colorDe, conDe, enFrase, nombreDe, PROPIO, type SenoresVivos } from '../src/paquetes/senores/reglas';

const T = armar(dominiosDe('tapiz'), (d) => d.en, 4), libre = { azar: Math.random, tregua: () => false };
/** Un tablero con el reino de quien juega en esas comarcas. */
const con = (...l: string[]): Guardado => { const g = nuevo(T); g.empezada = true; g.propio = fundar(1, 2, 'selva'); for (const id of l) g.zonas[id] = { de: 'propio', gente: 5 }; presentar(g.propio); return g; };
const sano = (g: Guardado): void => {
  for (const z of T.zonas) { const q = g.zonas[z.id]!; expect(q.gente).toBeGreaterThanOrEqual(1); expect(q.gente).toBeLessThanOrEqual(LLENA); expect(g.vasallos[q.de]).toBeUndefined(); }
  for (const d of T.reinos) { const v = g.vasallos[d]; expect(g.zonas[zona(d, CAPITAL)]!.de).toBe(v ? v.de : d); }
  for (const id of Object.keys(g.propio!.obras)) expect(g.zonas[id]!.de).toBe('propio');
};
afterAll(() => presentar(null));

describe('el reino de quien juega', () => {
  it('tiene nombre, color y tropa como cualquier otro, y nada queda sin nombrar', () => {
    con(); expect(nombreDe('propio')).toBe(REINOS[1]); expect(colorDe('propio')).toBe(COLORES[2]!.color);
    for (const f of [enFrase, conDe, aDe]) expect(f('propio')).toContain(REINOS[1]);
    expect(tropaDe('propio')).toBe(tropaDe('selva')); expect(oficioDe('propio', 1)).toBe(oficioDe('selva', 1));
    expect(COLORES.some((c) => Object.entries(COLOR).some(([d, q]) => d !== 'propio' && q === c.color))).toBe(false);
    const l: Suceso[] = [{ que: 'funda', quien: 'propio', a: 'selva', zona: 'selva:1' }, { que: 'toma', quien: 'propio', a: 'tinta', zona: 'tinta:1' }, { que: 'aguanta', quien: 'tinta', a: 'propio', zona: 'selva:1' }, { que: 'domina', quien: 'propio', a: 'tinta', sueltos: [] }, { que: 'alza', quien: 'tinta', a: 'propio' }, { que: 'liga', quien: 'noche', con: 'brasa', a: 'propio' }];
    for (const s of l) { const g = con('selva:1'); expect(contar(s, T)).toContain(REINOS[1]); registrar(g, [s]); for (const z of T.zonas) expect(rumor(g, T, z.de, z.id, Math.random) ?? '').not.toMatch(/undefined|[{}]/); }
    expect([0, 1, 4, 9, 60].map(rangoDe)).toEqual(['Un pendón sin tierra', 'Pago', 'Señorío', 'Ducado', 'Imperio de retazos']);
  });
  it('cada mañana junta monedas hasta llenar la caja, y gente hasta un tope', () => {
    const g = con('selva:0', 'selva:1'); expect(renta(g, T)).toBe(2 * RENTA.comarca);
    g.propio!.obras['selva:1'] = 'mercado'; expect(renta(g, T)).toBe(2 * RENTA.comarca + RENTA.mercado);
    g.calor['selva:1'] = 2; expect(renta(g, T)).toBe(RENTA.comarca); delete g.calor['selva:1'];
    expect(llegan(g, true)).toBe(llegan(g, false) + 1); g.propio!.obras['selva:0'] = 'cuartel'; expect(llegan(g, false)).toBe(2);
    for (let i = 0; i < 40; i++) { amanecerPropio(g, T, true); sano(g); }
    expect(g.propio!.caja).toBe(cabe(g, T)); expect(genteDe(g, 'propio')).toBe(14);
    // Si después entra menos, lo juntado no se pierde.
    g.zonas['selva:1']!.de = 'selva'; podar(g); expect(g.propio!.obras).toEqual({ 'selva:0': 'cuartel' }); const antes = g.propio!.caja; amanecerPropio(g, T, false); expect(g.propio!.caja).toBe(antes);
  });
  it('nadie le saca una comarca sin una batalla, y la última no se la saca nadie', () => {
    const azar = crearAzar(3);
    for (let n = 0; n < 6; n++) {
      const g = con('selva:0', 'canon:1', 'tinta:2'), e = { ...libre, azar };
      for (let i = 0; i < 80; i++) { amanecer(g, T, e); amanecerPropio(g, T, false); expect(tieneDe(g, 'propio')).toHaveLength(3); sano(g); }
    }
    const g = con('selva:0'), va = () => T.reinos.some((d) => objetivos(g, T, d, libre).some((z) => g.zonas[z.id]!.de === 'propio'));
    expect(va()).toBe(false); g.zonas['selva:1'] = { de: 'propio', gente: 5 }; expect(va()).toBe(true);
  });
  it('tomar una capital hace un vasallo, y perder la comarca se lleva lo levantado', () => {
    const g = con('selva:0', 'selva:1', 'selva:2', 'selva:3'); g.propio!.obras['selva:1'] = 'torre';
    expect(objetivos(g, T, 'propio', libre).map((z) => z.id)).toContain('selva:4');
    expect(resolver(g, T, 'propio', 'selva:4', true)[0]).toMatchObject({ que: 'domina', quien: 'propio', a: 'selva' }); expect(vasallosDe(g, 'propio')).toEqual(['selva']); sano(g);
    expect(renta(g, T)).toBe(4 * RENTA.comarca + RENTA.capital + RENTA.vasallo);
    resolver(g, T, 'tinta', 'selva:1', true); podar(g); expect(g.propio!.obras).toEqual({}); sano(g);
    // Aunque mande en medio mapa, un vasallo no se harta de un día para otro.
    for (const z of T.zonas) if (!z.capital) g.zonas[z.id]!.de = 'propio';
    g.vasallos.selva!.animo = 0; for (let i = 0; i < 8; i++) amanecer(g, T, libre); expect(g.vasallos.selva!.animo).toBeLessThan(HARTO * 0.7);
  });
  it('se cede lo que sobra, nunca una capital ni la última', () => {
    const g = con(); for (const d of T.reinos) { const l = cede(g, T, d); expect(l.length).toBeGreaterThan(0); expect(l).not.toContain(zona(d, CAPITAL)); }
    for (const k of [0, 1, 2]) g.zonas[zona('selva', k)]!.de = 'tinta'; expect(cede(g, T, 'selva')).toEqual([]);
  });
  it('se guarda y vuelve; una partida de antes o rota no trae reino', () => {
    const g = con('selva:0', 'selva:1'); g.propio!.obras['selva:1'] = 'torre'; g.propio!.caja = 12; g.pactos[parDe('propio', 'tinta')] = 4; g.vasallos.brasa = { de: 'propio', animo: 20 }; for (let k = 0; k <= 4; k++) g.zonas[zona('brasa', k)]!.de = 'propio'; registrar(g, [{ que: 'funda', quien: 'propio', a: 'selva', zona: 'selva:0' }]);
    expect(leer(JSON.parse(JSON.stringify(g)), T)).toEqual(g);
    const { propio: _, ...viejo } = JSON.parse(JSON.stringify(g)) as Guardado, v = leer(viejo, T); expect(v.propio).toBeNull(); expect(tieneDe(v, 'propio')).toEqual([]); expect(v.vasallos.brasa).toBeUndefined(); expect(v.zonas['brasa:4']!.de).toBe('brasa');
    expect(leerPropio({ nombre: 99, color: -1, viste: 'x', caja: 'mucha', obras: { 'selva:0': 'toString', nada: 'torre' } }, T)).toEqual(fundar(0, 0, T.reinos[0]!)); expect(leerPropio('hola', T)).toBeNull();
  });
});

describe('en una partida', () => {
  const r = crearRegistro(paquetes); let p: ReturnType<typeof partida>;
  const partida = (oro = 500) => {
    medir('tapiz');
    let d: Dialogo | null = null, plata = oro; const dicho: string[] = [], movio: [Reino, number][] = [], s = r.sistemas.find((q) => q.id === 'conquista')!, tela = new Tela(7, 'tapiz'), e = { nivel: 2 }, salio: Reino[] = [];
    const senores = { nivel: (q: Reino) => (q === 'propio' ? 3 : e.nivel), puntos: () => 60, tregua: () => false, conoce: () => true, mover: (q: Reino, n: number) => { movio.push([q, n]); }, sitio: () => null } as unknown as SenoresVivos;
    const j = { registro: r, datos: { puntadas: [], cosido: { tela }, senoresVivos: senores, costurera: { eleccion: null }, fronteras: { pelea: false, campo: null, salir: (q: Reino) => { salio.push(q); } } } as Record<string, unknown>, dimension: null, hora: 0.1, interactuables: new Set(), creativo: false, eventos: { emitir() {} }, jugador: { pos: [80, 30, 80] as Vec3 }, mundo: null as unknown, render: { objetos: { add() {}, remove() {} } }, inventario: { cuentaDe: () => plata, sumar: (_: number, n: number) => { plata += n; }, gastar: (_: number, n: number) => (plata >= n ? ((plata -= n), true) : false) }, hablar: (x: Dialogo) => { d = x; }, avisar: (x: string) => { dicho.push(x); }, guardar() {} };
    const juego = j as unknown as Juego; s.iniciar!(juego); s.actualizar!(juego, 2);
    const elegir = (t: string): boolean => { const o = d!.opciones.find((x) => x.texto.startsWith(t)); if (!o || o.apagada) return false; o.accion?.(); return true; };
    return { j, juego, s, e, dicho, movio, salio, elegir, gobernar: (id: string) => conquistaDe(juego)!.gobernar(id), plata: () => plata, g: () => s.guardar!(juego) as Guardado, d: () => d!, amanece() { j.hora = 0.9; s.actualizar!(juego, 0.05); j.hora = 0.05; s.actualizar!(juego, 0.05); }, abrir: (q: Reino) => [...charlas].flatMap((f) => f(juego, q as never, 'Alguien', () => {})).find((x) => x.texto === 'La guerra de los reinos')!.accion!() };
  };
  beforeAll(() => { p = partida(); });
  it('un señor de confianza cede una comarca, se cobra una vez y se elige nombre y color', () => {
    p.e.nivel = 1; p.abrir('selva'); expect(p.elegir('Pedirles tierra')).toBe(true); expect(p.elegir('Pedir ')).toBe(false);
    p.e.nivel = 2; p.abrir('selva'); p.elegir('Pedirles tierra'); const viejo = p.d().opciones[1]!; expect(p.elegir('Pedir ')).toBe(true); viejo.accion!(); expect(p.plata()).toBe(380);
    expect(p.elegir('Nueva Puntada')).toBe(true); expect(p.elegir('Chocolate')).toBe(true);
    expect(p.d().parrafos[0]).toContain('Nueva Puntada'); expect(PROPIO).toMatchObject({ nombre: 'Nueva Puntada', color: '#6b3f22', viste: 'selva' });
    expect(tieneDe(p.g(), 'propio')).toHaveLength(1); expect(p.g().pactos[parDe('selva', 'propio')]).toBe(10);
    p.abrir('selva'); expect(p.elegir('Pedirles tierra')).toBe(false); expect(p.elegir('Firmar la paz')).toBe(false); p.abrir('noche'); expect(p.elegir('Firmar la paz')).toBe(true); expect(p.plata()).toBe(360);
    const v = reinos.leer!(p.juego)!; expect(v.filas[0]).toMatchObject({ nombre: 'Nueva Puntada', color: '#6b3f22', cuenta: '1' }); expect(v.comarcas.filter((c) => c.color === '#6b3f22')).toHaveLength(1);
  });
  it('desde el pendón se levanta, se junta gente, se vacía la caja y se sale a conquistar', () => {
    const [id] = tieneDe(p.g(), 'propio') as [string]; p.gobernar(id);
    expect(p.elegir('Vaciar')).toBe(false); expect(p.elegir('Levantar algo')).toBe(true); expect(p.elegir('Puesto de feria')).toBe(true); expect(p.plata()).toBe(280); expect(p.g().propio!.obras).toEqual({ [id]: 'mercado' });
    expect(p.elegir('Juntar gente')).toBe(true); expect(p.g().zonas[id]!.gente).toBe(9); expect(p.elegir('Juntar gente')).toBe(true); expect(p.g().zonas[id]!.gente).toBe(LLENA); expect(p.elegir('Juntar gente')).toBe(false); expect(p.plata()).toBe(230);
    expect(p.elegir('Salir a conquistar')).toBe(true); expect(p.salio).toEqual(['propio']);
    p.amanece(); p.gobernar(id); expect(p.g().propio!.caja).toBe(6); expect(p.elegir('Vaciar')).toBe(true); expect(p.plata()).toBe(236); expect(p.elegir('Vaciar')).toBe(false);
    for (const t of ['Tu gente', 'Volver', 'Nombre y color', 'Villa Dedal', 'Oro']) expect(p.elegir(t), t).toBe(true); expect(PROPIO.nombre).toBe('Villa Dedal');
    p.gobernar('noche:1'); expect(p.d().oficio).toContain(T.de.get(id)!.nombre);
  });
  it('a un vasallo harto se lo ve venir, y una fiesta por día lo calma', () => {
    const g = p.g(); for (let k = 0; k <= 4; k++) g.zonas[zona('brasa', k)] = { de: 'propio', gente: 3 }; g.vasallos.brasa = { de: 'propio', animo: HARTO * 0.7 - 1 };
    const n = p.dicho.length; p.amanece(); expect(p.dicho).toHaveLength(n + 1); expect(p.dicho.at(-1)).toContain('planchando');
    const antes = p.g().vasallos.brasa!.animo, oro = p.plata(); p.gobernar('brasa:4'); expect(p.elegir('Quienes te responden')).toBe(true); expect(p.elegir('Una fiesta')).toBe(true); expect(p.g().vasallos.brasa!.animo).toBe(antes - FIESTA.calma); expect(p.plata()).toBe(oro - FIESTA.cuesta); expect(p.elegir('Una fiesta')).toBe(false);
    p.gobernar('brasa:4'); expect(p.elegir('Devolver')).toBe(false);
  });
  it('se puede devolver todo y volver a empezar por la mitad', () => {
    const g = p.g(); delete g.vasallos.brasa; for (let k = 0; k <= 4; k++) g.zonas[zona('brasa', k)]!.de = 'brasa';
    const [id] = tieneDe(g, 'propio') as [string]; p.gobernar(id); expect(p.elegir('Devolver')).toBe(true); expect(p.elegir('Devolverla')).toBe(true); expect(tieneDe(p.g(), 'propio')).toEqual([]); expect(p.movio.at(-1)).toEqual(['selva', 10]); expect(p.g().propio!.obras).toEqual({});
    const oro = p.plata(); p.abrir('tinta'); expect(p.elegir('Pedirles tierra')).toBe(true); expect(p.elegir('Pedir ')).toBe(true); expect(p.plata()).toBe(oro - 60); expect(p.d().parrafos[0]).toContain('Villa Dedal');
  });
  it('cuando todos le responden se festeja una sola vez', () => {
    const g = p.g(); for (const z of T.zonas) g.zonas[z.id] = { de: 'propio', gente: 3 }; for (const d of T.reinos) g.vasallos[d] = { de: 'propio', animo: 0 };
    const oro = p.plata(); p.amanece(); expect(p.plata()).toBe(oro + 300); expect(p.dicho.at(-1)).toContain('torta'); p.amanece(); expect(p.plata()).toBe(oro + 300);
    expect(conquistaDe(p.juego)!.frente()).toBeNull(); expect(conquistaDe(p.juego)!.amenaza()).toBeNull(); expect(reinos.leer!(p.juego)!.filas).toHaveLength(13);
  });
  it('con los reinos en paz, lo tuyo sigue dando', () => {
    const q = partida(); q.abrir('selva'); q.elegir('Pedirles tierra'); q.elegir('Pedir '); q.elegir('Villa'); q.elegir('Oro'); (q.j.datos.costurera as { eleccion: string }).eleccion = 'gobernar';
    q.amanece(); q.amanece(); expect(q.g().propio!.caja).toBe(4); expect(q.dicho).toEqual([]); q.gobernar(tieneDe(q.g(), 'propio')[0]!); expect(q.elegir('Salir')).toBe(false); expect(q.elegir('Vaciar')).toBe(true);
  });
});
