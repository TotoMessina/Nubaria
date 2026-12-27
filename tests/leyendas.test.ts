import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import { desempacar, empacar } from '../src/motor/guardado';
import { Inventario } from '../src/motor/inventario';
import { ALTO, DESDE, enNucleo, HASTA } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { seSale } from '../src/paquetes/cofres/ruinas';
import { actual, avanzar, completa, disponibles, estadoNuevo, lista, mercaderia, surtido } from '../src/paquetes/leyendas/historia';
import { HISTORIAS, RAREZAS } from '../src/paquetes/leyendas/historias';
import { instalar, pendiente, pisado, quitar, type Sitio } from '../src/paquetes/leyendas/trazado';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { PRECIOS } from '../src/paquetes/pueblo/economia';

const registro = crearRegistro(paquetes), sin = crearRegistro(paquetes);
sin.etapas.splice(0, sin.etapas.length, ...sin.etapas.filter((e) => e.id !== 'leyendas'));
// Las estructuras van después y buscan el aire que quedó: tienen sus pruebas.
for (const r of [registro, sin]) r.etapas.splice(0, r.etapas.length, ...r.etapas.filter((e) => e.id !== 'estructuras'));
const hechos = [1, 2, 7, 8].map((s) => { const x = generar(registro, s), viejo = generar(sin, s); x.mundo.indexar(); return { s, ...x, viejo, sitios: x.datos.leyendas as Sitio[] }; });
const inv = () => new Inventario(registro, { emitir() {} } as never);
const cerca = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

describe('los lugares con historia en el mundo', () => {
  it('están los tres, afuera del centro y lejos entre sí y de los pueblos', () => {
    for (const { s, sitios, datos } of hechos) {
      expect(sitios.map((x) => x.id).sort(), `semilla ${s}`).toEqual(['jardin', 'mercado', 'villa']);
      const pueblos = (datos.vecindad as { centro: Vec3 }[]).map((p) => p.centro);
      for (const x of sitios) {
        expect(enNucleo(x.centro[0], x.centro[2])).toBe(false);
        for (const p of [...pueblos, ...sitios.filter((o) => o !== x).map((o) => o.centro)]) expect(cerca(p, x.centro), `semilla ${s}, ${x.id}`).toBeGreaterThan(26);
      }
    }
  });
  it('no cambian nada más que su lugar, ni tocan agua, cofres o cuevas', () => {
    for (const { s, mundo, viejo, sitios, datos } of hechos) {
      const fuera: string[] = [], agua: string[] = [];
      for (let y = 0; y < ALTO; y++) for (let z = DESDE; z < HASTA; z++) for (let x = DESDE; x < HASTA; x++) {
        if (viejo.mundo.get(x, y, z) === mundo.get(x, y, z)) continue;
        if (!sitios.some((p) => cerca(p.centro, [x, y, z]) <= p.radio + 7)) fuera.push(`${x},${y},${z}`);
        if (viejo.mundo.liquido(x, y, z)) agua.push(`${x},${y},${z}`);
      }
      expect([fuera, agua], `semilla ${s}`).toEqual([[], []]);
      for (const { ruta } of datos.cuevas as { ruta: Vec3[] }[]) expect(alcanzar(mundo, ruta[0]!, 80).lugares.length, `semilla ${s}`).toBeGreaterThan(40);
      for (const { cofre } of datos.ruinas as { cofre: Vec3 }[]) if (!enNucleo(cofre[0], cofre[2])) expect(seSale(mundo, [...cofre]), `semilla ${s}, ${cofre}`).toBe(true);
    }
  });
  it('cada capítulo agrega algo, y al final se puede andar por todos lados', () => {
    for (const { s, mundo: m, sitios } of hechos) for (const x of sitios) {
      const h = HISTORIAS.find((o) => o.id === x.id)!, donde = `semilla ${s}, ${x.id}`;
      expect(x.capitulos, donde).toHaveLength(h.capitulos.length);
      h.capitulos.forEach((_, k) => {
        const l = pendiente(m, x, k);
        expect(l.length, `${donde}, capítulo ${k}`).toBeGreaterThan(20);
        for (const [i, b] of l) m.cambiar(...m.posicion(i), b);
        expect(pendiente(m, x, k)).toEqual([]);
      });
      const [a, b, c] = x.quien, { lugares } = alcanzar(m, [Math.floor(a), b, Math.floor(c)], 5000);
      expect(lugares.length, donde).toBeGreaterThan(30);
      const llega = (p: Vec3, r = 1.6) => lugares.some((q) => Math.abs(q[1] - p[1]) < 2 && Math.hypot(q[0] + 0.5 - p[0], q[2] + 0.5 - p[2]) < r);
      for (const g of x.gente) { expect(llega(g.pos), `${donde}, ${g.pos}`).toBe(true); if (g.cama) expect(llega([g.cama[0] + 0.5, g.cama[1], g.cama[2] + 0.5]), `${donde}, cama ${g.cama}`).toBe(true); }
      // A la flor azul se sube por sus hojas.
      if (x.id === 'jardin') expect(Math.max(...lugares.map((q) => q[1])), donde).toBeGreaterThanOrEqual(x.centro[1] + 13);
    }
  });
});

describe('partidas de antes', () => {
  it('donde había algo construido no aparece nada y queda todo como estaba', () => {
    const viejo = generar(sin, 7).mundo, nuevo = generar(registro, 7), villa = (nuevo.datos.leyendas as Sitio[]).find((x) => x.id === 'villa')!, jardin = (nuevo.datos.leyendas as Sitio[]).find((x) => x.id === 'jardin')!, [x, , z] = villa.centro;
    viejo.indexar();
    const y = viejo.cima(x, z) + 1, L = registro.num('base:ladrillo');
    for (let k = 0; k < 3; k++) viejo.cambiar(x, y + k, z, L);
    // Y en el jardín sólo pasó a juntar un poco.
    const [a, , c] = jardin.centro, d = viejo.cima(a, c);
    viejo.cambiar(a, d, c, 0);
    desempacar(registro, nuevo.mundo, inv(), JSON.parse(JSON.stringify(empacar(registro, viejo, inv()))));
    nuevo.mundo.indexar();
    expect([pisado(nuevo.mundo, villa, () => true), pisado(nuevo.mundo, villa, () => false), pisado(nuevo.mundo, jardin, () => true)]).toEqual([true, false, false]);
    quitar(nuevo.mundo, villa);
    instalar(nuevo.mundo, jardin);
    for (const [i] of villa.antes) expect(nuevo.mundo.celdas[i]).toBe(viejo.celdas[i]);
    for (let k = 0; k < 3; k++) expect(nuevo.mundo.get(x, y + k, z)).toBe(L);
    for (const [i, b] of jardin.obra) expect(nuevo.mundo.celdas[i]).toBe(b);
  });
});

describe('las historias', () => {
  it('todo lo que piden, dan y venden existe', () => {
    for (const h of HISTORIAS) for (const c of h.capitulos) for (const id of [...Object.keys(c.pide), ...Object.keys(c.premio)]) expect(registro.existe(id), `${h.id}: ${id}`).toBe(true);
    for (const [id, k, d] of RAREZAS) { expect(registro.existe(id), id).toBe(true); expect(k > 0 && d > 0).toBe(true); }
    for (const h of disponibles(() => false)) for (const c of h.capitulos) expect(c.pide).toEqual({});
  });
  it('se avanza de a un capítulo, con las cosas y sin una obra a medias', () => {
    const h = HISTORIAS[0]!, e = estadoNuevo();
    expect(lista(h, e, {})).toBe(false);
    for (let k = 0; k < h.capitulos.length; k++) {
      const pide = actual(h, e)!.pide;
      expect(lista(h, e, pide)).toBe(true);
      avanzar(e);
      expect(lista(h, e, { ...actual(h, e)?.pide })).toBe(false);
      e.obra = null;
    }
    expect([completa(h, e), actual(h, e)]).toEqual([true, undefined]);
  });
  it('comprar en el mercado para revender en un pueblo no da ganancia', () => {
    const vale = (id: string, k: number) => { const p = PRECIOS[id]; return p ? (k / p[0]) * p[1] : 0; };
    for (const [id, k, d] of RAREZAS) expect(vale(id, k), id).toBeLessThan(d);
  });
  it('el mercado cambia cada día, no repite y crece con cada balsa', () => {
    const existe = () => true, dias = Array.from({ length: 12 }, (_, d) => mercaderia(5, d, surtido(2), existe).map(([id]) => id));
    for (const l of dias) expect(new Set(l).size).toBe(6);
    expect(new Set(dias.map((l) => l.join())).size).toBeGreaterThan(9);
    expect(mercaderia(5, 3, 6, existe)).toEqual(mercaderia(5, 3, 6, existe));
    expect(mercaderia(5, 3, 2, existe)).toEqual(mercaderia(5, 3, 6, existe).slice(0, 2));
  });
});
