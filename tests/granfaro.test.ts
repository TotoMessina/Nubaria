import { describe, expect, it } from 'vitest';
import { generar, generarLejos } from '../src/motor/generador';
import { ALTO } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { ETAPAS, Obra } from '../src/paquetes/granfaro/etapas';
import { etapa, ISLA, LUGAR_LUZ, LUGAR_MESA, LUZ, MESA } from '../src/paquetes/granfaro/plano';
import { entrada, type Lugares, mudar, pisado } from '../src/paquetes/granfaro/trazado';
import { alcanzar } from '../src/paquetes/pueblo/caminos';

const registro = crearRegistro(paquetes), sin = crearRegistro(paquetes);
sin.etapas.splice(0, sin.etapas.length, ...sin.etapas.filter((e) => e.id !== 'granfaro'));
const existe = (id: string) => registro.existe(id);
const hechos = [1, 7, 12345].map((s) => { const x = generar(registro, s), viejo = generar(sin, s).mundo; x.mundo.indexar(); return { s, mundo: x.mundo, viejo, sitios: (x.datos.granfaro as Lugares).sitios }; });
const cerca = (l: Vec3[], q: Vec3, r = 2) => l.some((a) => Math.abs(a[1] - q[1]) < 2 && Math.hypot(a[0] - q[0], a[2] - q[2]) < r);

describe('el Gran Faro en el mundo', () => {
  it('está en todos los mundos, con lugares de repuesto y sólo en el aire', () => {
    for (const { s, mundo, viejo, sitios } of hechos) {
      expect(sitios.length, `semilla ${s}`).toBeGreaterThan(1);
      let pisados = 0, nuevas = 0;
      for (let i = 0; i < mundo.celdas.length; i++) if (viejo.celdas[i] !== mundo.celdas[i]) { nuevas++; if (viejo.celdas[i]) pisados++; }
      expect(pisados, `semilla ${s}`).toBe(0);
      expect(nuevas).toBe(sitios[0]!.obra.length);
      const [x, y, z] = sitios[0]!.centro;
      expect(mundo.get(x + LUGAR_MESA[0], y + LUGAR_MESA[1], z + LUGAR_MESA[2])).toBe(registro.num(MESA));
    }
  });
  it('no está en otros archipiélagos', () => { expect(generarLejos(registro, 9, 3).datos.granfaro).toBeUndefined(); });
  it('se llega caminando por el puente, y de cada etapa se sube a la que sigue', () => {
    for (const { s, mundo: m, sitios } of hechos) {
      const { centro: [cx, cy, cz], orilla } = sitios[0]!, p = `semilla ${s}`, copia = m.celdas.slice();
      const llega = (q: Vec3) => cerca(alcanzar(m, entrada(sitios[0]!).map(Math.floor) as Vec3, 40000).lugares, [cx + q[0], cy + q[1], cz + q[2]]);
      if (orilla) expect(cerca(alcanzar(m, [orilla[0], orilla[1] + 1, orilla[2]], 40000).lugares, entrada(sitios[0]!)), `${p}, puente`).toBe(true);
      const hasta: Vec3[] = [[0, 10, 3], [3, 19, 0], [0, 28, 5], [3, 28, 0], [3, 28, 0], [2, 28, 0]];
      ETAPAS.forEach((e, n) => {
        for (const [x, y, z, id] of etapa(n, existe)) m.poner(cx + x, cy + y, cz + z, id ? registro.num(id) : 0);
        m.indexar();
        expect(llega([0, 1, 4]), `${p}, puerta en ${e.nombre}`).toBe(true);
        expect(llega(hasta[n]!), `${p}, ${e.nombre}`).toBe(true);
      });
      expect(m.get(cx + LUGAR_LUZ[0], cy + LUGAR_LUZ[1], cz + LUGAR_LUZ[2])).toBe(registro.num(LUZ));
      m.celdas.set(copia);
      m.indexar();
    }
  });
  it('en una partida de antes no cae sobre lo construido, y se muda sin dejar rastro', () => {
    const { mundo: m, viejo, sitios } = hechos[1]!, a = sitios[0]!, b = sitios[1]!, [x, y, z] = a.centro, L = registro.num('base:ladrillo');
    expect(pisado(m, a)).toBe(false);
    m.cambiar(x + 2, y + 6, z, L);
    expect([pisado(m, a), pisado(m, b)]).toEqual([true, false]);
    mudar(m, a, b);
    expect(m.cambios.size).toBe(1);
    expect(m.get(x + 2, y + 6, z)).toBe(L);
    const nuevas = new Map(b.obra);
    let mal = 0;
    for (let i = 0; i < m.celdas.length; i++) if (!m.cambios.has(i) && m.celdas[i] !== (nuevas.get(i) ?? viejo.celdas[i])) mal++;
    expect(mal).toBe(0);
  });
});

describe('las etapas', () => {
  it('piden cosas que existen y entran en el mundo', () => {
    ETAPAS.forEach((e, n) => {
      for (const id of Object.keys(e.pide)) expect(existe(id), id).toBe(true);
      const l = etapa(n, existe);
      expect(l.length, e.nombre).toBeGreaterThan(10);
      for (const [x, y, z, id] of l) { if (id) expect(existe(id), id).toBe(true); expect(Math.hypot(x, z)).toBeLessThan(ISLA); expect(25 + y).toBeLessThan(ALTO); }
    });
  });
  it('se entrega de a poco, sin pasarse, y se puede sacar', () => {
    const o = new Obra(existe);
    expect(o.poner('base:pizarra', 100)).toBe(48);
    expect(o.poner('base:pizarra', 1)).toBe(0);
    expect(o.poner('volcan:magma', 1)).toBe(0);
    expect(o.sacar('base:pizarra', 60)).toBe(48);
    expect(o.avanzar()).toBeNull();
  });
  it('se completan en orden y se recuerdan', () => {
    let o = new Obra(existe);
    for (const e of ETAPAS) {
      for (const [id, k] of Object.entries(e.pide)) o.poner(id, k);
      expect(o.lista).toBe(true);
      expect(o.avanzar()).toBe(e);
      o = new Obra(existe, JSON.parse(JSON.stringify(o.guardar())));
      expect(o.alza).toBe(true);
    }
    expect(o.terminada).toBe(true);
    expect(o.pedidos).toEqual([]);
    expect(o.lista).toBe(false);
  });
  it('lo que falta de otro paquete no se pide', () => {
    const o = new Obra((id) => !id.startsWith('maquinas:'));
    expect(o.pedidos.map((p) => p.id)).not.toContain('maquinas:lingote-hierro');
  });
});
