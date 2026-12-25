import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import { desempacar, empacar } from '../src/motor/guardado';
import { Inventario } from '../src/motor/inventario';
import { ALTO, DESDE, enNucleo, HASTA } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { seSale } from '../src/paquetes/cofres/ruinas';
import { haciaDonde } from '../src/paquetes/vecindad';
import { GENTES } from '../src/paquetes/vecindad/gentes';
import { amanecer, bolsaDe, CAMBIO, comprar, corazonesDe, daDe, ENCARGO, estadoNuevo, mandar, quiereDe, querer, rinde, SALUDO, valor } from '../src/paquetes/vecindad/trato';
import { BAJADA, CAMA, instalar, MUELLE, pisado, PUERTA, PUESTO, quitar, RADIO, reparar, type Poblado } from '../src/paquetes/vecindad/trazado';

// Lo que se genere después de los pueblos se acomoda a ellos, y acá molestaría para comparar.
const registro = crearRegistro(paquetes);
registro.etapas.splice(0, registro.etapas.length, ...registro.etapas.filter((e) => e.orden <= 98));
const hechos = [1, 2, 7].map((s) => { const x = generar(registro, s); x.mundo.indexar(); return { s, ...x, pueblos: x.datos.vecindad as Poblado[] }; });

describe('los pueblos vecinos en el mundo', () => {
  it('hay varios, afuera del centro y con su nombre', () => {
    for (const { s, pueblos } of hechos) {
      expect(pueblos.length, `semilla ${s}`).toBeGreaterThanOrEqual(3);
      expect(new Set(pueblos.map((p) => p.nombre)).size).toBe(pueblos.length);
      for (const { centro: [x, , z] } of pueblos) expect(enNucleo(x, z)).toBe(false);
    }
  });
  it('se llega caminando a cada cama, al puesto y al muelle', () => {
    for (const { s, mundo: m, pueblos } of hechos) for (const p of pueblos) {
      const muebles = [CAMA, PUESTO, MUELLE].map((id) => registro.num(id)), [x, y, z] = p.centro;
      const { lugares } = alcanzar(m, [x + 1, y, z + 1], 6000, undefined, (a, b, c) => muebles.includes(m.get(a, b, c)));
      for (const [q, id] of [...p.camas.map((c) => [c, CAMA] as const), [p.puesto, PUESTO], [p.muelle, MUELLE]] as [Vec3, string][]) {
        expect(m.get(...q)).toBe(registro.num(id));
        expect(lugares.some((l) => l[1] === q[1] && Math.abs(l[0] - q[0]) + Math.abs(l[2] - q[2]) === 1), `semilla ${s}, ${p.nombre}, ${id}`).toBe(true);
      }
      expect(m.cima(p.muelle[0], p.muelle[2])).toBeLessThan(p.muelle[1]);
      expect(p.camas).toHaveLength(4);
      expect(p.obra.filter(([, b]) => b === registro.num(PUERTA))).toHaveLength(3);
    }
  });
  it('se puede seguir saliendo de cada cueva y de cada ruina del borde', () => {
    for (const { s, mundo: m, datos } of hechos) {
      for (const { ruta } of datos.cuevas as { ruta: Vec3[] }[]) expect(alcanzar(m, ruta[0]!, 80).lugares.length, `semilla ${s}, cueva en ${ruta[0]!}`).toBeGreaterThan(40);
      for (const { cofre } of datos.ruinas as { cofre: Vec3 }[]) if (!enNucleo(cofre[0], cofre[2])) expect(seSale(m, [...cofre]), `semilla ${s}, ruina en ${cofre}`).toBe(true);
    }
  });
  it('no cambia nada más que su lugar: ni cofres ni cuevas', () => {
    const sin = crearRegistro(paquetes);
    sin.etapas.splice(0, sin.etapas.length, ...sin.etapas.filter((e) => e.orden < 98));
    for (const { s, mundo, pueblos, datos } of hechos) {
      const x = generar(sin, s), fuera: string[] = [];
      for (let y = 0; y < ALTO; y++) for (let z = DESDE; z < HASTA; z++) for (let a = DESDE; a < HASTA; a++)
        if (x.mundo.get(a, y, z) !== mundo.get(a, y, z) && !pueblos.some((p) => Math.hypot(p.centro[0] - a, p.centro[2] - z) <= RADIO + BAJADA + 6)) fuera.push(`${a},${y},${z}`);
      expect(fuera, `semilla ${s}`).toEqual([]);
      expect(datos.ruinas).toEqual(x.datos.ruinas);
      expect(datos.cuevas).toEqual(x.datos.cuevas);
      for (const { cofre } of [...(datos.ruinas as { cofre: Vec3 }[]), ...(datos.cuevas as { cofre: Vec3 }[])]) expect(mundo.get(...cofre)).toBe(x.mundo.get(...cofre));
    }
  });
  it('en una partida de antes no pisa lo construido, y al quitarlo queda el terreno de siempre', () => {
    const inv = () => new Inventario(registro, { emitir() {} } as never), sin = crearRegistro(paquetes);
    sin.etapas.splice(0, sin.etapas.length, ...sin.etapas.filter((e) => e.orden < 98));
    const viejo = generar(sin, 1).mundo, nuevo = generar(registro, 1), [p, q] = nuevo.datos.vecindad as Poblado[], [x, y, z] = p!.centro;
    viejo.indexar();
    for (let k = 0; k < 5; k++) viejo.cambiar(x + 4, y + k, z, registro.num('base:ladrillo'));
    desempacar(registro, nuevo.mundo, inv(), JSON.parse(JSON.stringify(empacar(registro, viejo, inv()))));
    nuevo.mundo.indexar();
    const planta = (n: number) => registro.def(n).id.startsWith('jardin:');
    expect([pisado(nuevo.mundo, p!, planta), pisado(nuevo.mundo, q!, planta)]).toEqual([true, false]);
    // Haber picado unas piedras no alcanza para que el pueblo no aparezca, y sus casas quedan enteras.
    const m = nuevo.mundo, [a, b, c] = q!.centro;
    for (let k = -9; k <= 9; k++) m.cambiar(a + k, b + 1, c - 3, 0);
    m.cambiar(...q!.camas[0]!, registro.num('jardin:baya-1'));
    expect(pisado(m, q!, planta)).toBe(false);
    instalar(m, q!);
    for (const [i, num] of q!.obra) expect(m.celdas[i]).toBe(num);
    quitar(nuevo.mundo, p!);
    let mal = 0;
    for (let b = 0; b < ALTO; b++) for (let c = z - 24; c <= z + 24; c++) for (let a = x - 24; a <= x + 24; a++) if (viejo.get(a, b, c) !== nuevo.mundo.get(a, b, c)) mal++;
    expect(mal).toBe(0);
  });
  it('lo roto se arregla solo', () => {
    const { mundo, datos } = generar(registro, 2), p = (datos.vecindad as Poblado[])[0]!;
    mundo.indexar();
    mundo.cambiar(...p.camas[0]!, 0);
    expect(reparar(mundo, p)).toBe(1);
    expect(mundo.get(...p.camas[0]!)).toBe(registro.num(CAMA));
    expect(mundo.cambios.size).toBe(0);
  });
});

describe('el trato', () => {
  const gentes = Object.values(GENTES);
  it('todo lo que se nombra existe y tiene precio, y nadie pide lo que le sobra', () => {
    for (const g of gentes) {
      for (const id of [...g.da, ...g.quiere]) { expect(registro.existe(id), id).toBe(true); expect(PRECIOS[id], id).toBeDefined(); }
      expect(registro.existe(g.arte)).toBe(true);
      expect(g.da.filter((id) => g.quiere.includes(id))).toEqual([]);
      expect([daDe(registro, g).length, quiereDe(registro, g).length]).toEqual([g.da.length, g.quiere.length]);
    }
    expect(Object.keys(GENTES).filter((id) => !GENTES[id]!.aparte).sort()).toEqual(registro.biomas.map((b) => b.id).sort());
  });
  it('los trueques rinden más con la amistad, pero nunca tanto como para revender', () => {
    for (const g of gentes) for (let c = 0; c <= 5; c++) for (let s = 0; s < 40; s++) {
      const e = { ...estadoNuevo(), amistad: c * 20 };
      amanecer(registro, g, e, crearAzar(s));
      expect(e.trueques).toHaveLength(c >= 1 ? 4 : 3);
      for (const t of e.trueques) {
        expect(valor(t.da) / valor(t.pide)).toBeLessThanOrEqual(rinde(c) + 1e-9);
        for (const k of [...Object.values(t.pide), ...Object.values(t.da)]) expect(Number.isInteger(k) && k > 0).toBe(true);
      }
    }
    expect(rinde(5)).toBeLessThan(1.5);
  });
  it('con saludar, cambiar y ayudar se llega a la amistad en pocos días', () => {
    const e = estadoNuevo();
    let dias = 0;
    while (corazonesDe(e) < 3) { querer(e, SALUDO); querer(e, CAMBIO * 2); if (dias % 3 === 0) querer(e, ENCARGO); dias++; }
    expect(dias).toBeGreaterThan(2);
    expect(dias).toBeLessThan(6);
    querer(e, -999);
    expect(e.amistad).toBe(0);
  });
  it('un encargo aceptado no vence, y uno sin aceptar cambia a los días', () => {
    const g = gentes[0]!, e = estadoNuevo(), azar = crearAzar(3);
    amanecer(registro, g, e, azar);
    const uno = e.encargo!;
    uno.tomado = true;
    for (let k = 0; k < 10; k++) amanecer(registro, g, e, azar);
    expect(e.encargo).toBe(uno);
    uno.tomado = false;
    for (let k = 0; k < 3; k++) amanecer(registro, g, e, azar);
    expect(e.encargo).not.toBe(uno);
  });
  it('compran la carga hasta donde les alcanza, y no lo que ellos mandan', () => {
    const g = GENTES.escarcha!, e = { ...estadoNuevo(), amistad: 60, bolsa: bolsaDe(3), deposito: { 'jardin:baya': 60, 'escarcha:hielo': 6 } as Record<string, number> };
    const paga = comprar(registro, g, e);
    expect(paga).toBeGreaterThan(30);
    expect(paga).toBeLessThanOrEqual(bolsaDe(3));
    expect(e.bolsa).toBe(bolsaDe(3) - paga);
    expect(e.deposito['jardin:baya']).toBeGreaterThan(0);
    expect(e.deposito['escarcha:hielo']).toBe(6);
    expect(comprar(registro, g, { ...e, bolsa: 0 })).toBe(0);
  });
  it('lo que mandan no se junta sin fin', () => {
    const g = GENTES.bosque!, e = { ...estadoNuevo(), amistad: 60 };
    for (let d = 0; d < 30; d++) mandar(registro, g, e, d);
    expect(Object.values(e.deposito).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(9);
  });
  it('dice bien para dónde queda', () => {
    expect([[0, 0, -9], [9, 0, 0], [0, 0, 9], [-9, 0, 0], [-9, 0, -9]].map((p) => haciaDonde([0, 0, 0], p as Vec3))).toEqual(['norte', 'este', 'sur', 'oeste', 'noroeste']);
  });
});
