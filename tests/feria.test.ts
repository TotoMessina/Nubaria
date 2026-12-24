import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { chico, cohete, farolito, guirnalda, guitarra, halo, manta, molinete, poste } from '../src/paquetes/feria/modelos';
import { TONADAS } from '../src/paquetes/feria/musica';
import { abrir, agendaNueva, amanecer, BUSCAN, CADA, CIERRA, entran, paga, PRIMERA, RAREZAS, sitios, type Agenda } from '../src/paquetes/feria/reglas';
import { BAJA, VIAJE } from '../src/paquetes/feria/visita';
import { PRECIOS } from '../src/paquetes/pueblo/economia';
import { EN_BOTE, PRIMA as PRIMA_PUERTO } from '../src/paquetes/puerto/trato';

const registro = crearRegistro(paquetes), n = (id: string) => registro.num(id), existe = (id: string) => registro.existe(id), LUGAR: Vec3 = [30, 11, 30];
const azarDe = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const plano = (r = 14) => { const m = new Mundo(registro); for (let x = 30 - r; x <= 30 + r; x++) for (let z = 30 - r; z <= 30 + r; z++) m.poner(x, 10, z, n('base:musgo')); m.poner(...LUGAR, n('puerto:mercado')); m.indexar(); return m; };

describe('las reglas', () => {
  it('la primera llega a los pocos días y después cada tanto, sólo con mercado', () => {
    let a: Agenda = agendaNueva();
    const dias: number[] = [];
    for (let d = 1; d <= PRIMERA + CADA * 2; d++) { a = amanecer(a, LUGAR, existe, azarDe(d)); if (a.abierta) dias.push(d); }
    expect(dias).toEqual([PRIMERA, PRIMERA + CADA, PRIMERA + CADA * 2]);
    expect(amanecer({ falta: 1, abierta: null }, undefined, existe, azarDe(1))).toEqual({ falta: 1, abierta: null });
  });
  it('todo lo que nombra existe, no se repite y los cohetes están siempre', () => {
    for (const id of BUSCAN) expect([id, existe(id), !!PRECIOS[id]]).toEqual([id, true, true]);
    for (const x of RAREZAS) expect([x.da[0], existe(x.da[0])]).toEqual([x.da[0], true]);
    for (let s = 1; s < 60; s++) {
      const a = abrir(LUGAR, existe, azarDe(s * 7919));
      expect([new Set(a.compras.map((c) => c.id)).size, new Set(a.ventas.map((v) => v.id)).size, a.ventas[0]!.id]).toEqual([4, 5, 'feria:cohete']);
      for (const c of a.compras) expect(paga(c.id, 1)).toBeGreaterThanOrEqual(PRECIOS[c.id]![1]);
    }
  });
  it('comprar para revender no da ganancia, y no compran lo que venden', () => {
    for (const { da: [id, k], soles } of RAREZAS) {
      expect(BUSCAN).not.toContain(id);
      const p = PRECIOS[id];
      // El mejor precio de reventa: un encargo del puerto entregado en bote.
      if (p) expect((k / p[0]) * p[1] * PRIMA_PUERTO * (1 + EN_BOTE), id).toBeLessThan(soles);
    }
  });
  it('se vende de a lotes y hasta donde quieren', () => {
    const c = { id: 'molienda:harina', lotes: 3 }, [lote] = PRECIOS[c.id]!;
    expect([entran(c, lote - 1), entran(c, lote * 2 + 1), entran(c, lote * 50)]).toEqual([0, 2, 3]);
  });
  it('los feriantes quedan separados, a cielo abierto y a mano; sin lugar, no se paran', () => {
    const l = sitios(plano(), LUGAR, 3);
    expect(l.length).toBe(3);
    for (const [i, a] of l.entries()) {
      expect(Math.hypot(a[0] - 30, a[2] - 30)).toBeLessThanOrEqual(9);
      for (const b of l.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThanOrEqual(3);
    }
    const techado = plano();
    for (let x = 16; x <= 44; x++) for (let z = 16; z <= 44; z++) techado.poner(x, 14, z, n('base:tabla'));
    techado.indexar();
    expect(sitios(techado, LUGAR, 3)).toEqual([]);
  });
});

const jugar = (m: Mundo, lleva: Record<string, number> = {}) => {
  const avisos: string[] = [], dialogos: Dialogo[] = [], mochila = { ...lleva }, interactuables = new Set<Interactuable>(), arca = { soles: 100 }, chispas: number[] = [];
  const j = {
    mundo: m, registro, hora: 0.3, esNoche: false, datos: {}, render: { objetos: new THREE.Group(), particulas: { estallar: (_: Vec3, __: unknown, k: number) => chispas.push(k) } }, jugador: { pos: [30, 11, 34], ojos: [30, 12.6, 34] }, interactuables,
    eventos: { emitir() {} }, guardar() {}, avisar: (t: string) => avisos.push(t), hablar: (d: Dialogo) => dialogos.push(d),
    inventario: { cuentaDe: (id: string) => mochila[id] ?? 0, gastar: (num: number, k: number) => { const id = registro.def(num).id; if ((mochila[id] ?? 0) < k) return false; mochila[id]! -= k; return true; }, sumar: (num: number, k: number) => { const id = registro.def(num).id; mochila[id] = (mochila[id] ?? 0) + k; } },
  } as unknown as Juego;
  let hay = true;
  j.datos.puerto = { mercados: () => (hay ? [LUGAR] : []), arca: () => arca };
  const s = registro.sistemas.find((x) => x.id === 'feria')!, andar = (seg: number) => { for (let t = 0; t < seg; t += 0.05) s.actualizar!(j, 0.05); };
  return { j, s, avisos, dialogos, mochila, arca, chispas, andar, interactuables, sacarMercado: () => { hay = false; }, tocar: (t: RegExp) => dialogos.at(-1)!.opciones.find((o) => t.test(o.texto))!.accion!(), con: (t: RegExp) => [...interactuables].find((i) => t.test(i.nombre!))!.alUsar(j) };
};
const HARINA = 'molienda:harina', venta = { id: 'feria:cohete', cantidad: 5, soles: 8, vendida: false };
const enFeria = (lleva: Record<string, number> = {}) => { const x = jugar(plano(), lleva); x.s.cargar!(x.j, { falta: CADA, abierta: { lugar: LUGAR, baile: false, compras: [{ id: HARINA, lotes: 2 }, { id: 'no:existe', lotes: 1 }], ventas: [venta, { ...venta, id: 'noches:lucero', soles: 9999 }] } }); x.s.iniciar!(x.j); x.andar(0.1); return x; };

describe('en el juego', () => {
  it('avisa la víspera, llega de mañana, se va al anochecer y no deja nada', () => {
    const { j, s, avisos, andar, interactuables } = jugar(plano());
    s.cargar!(j, { falta: 1, abierta: null }); s.iniciar!(j);
    j.hora = 0.43; andar(0.05);
    expect(avisos.at(-1)).toMatch(/Mañana hay feria/);
    j.hora = 0.95; andar(0.05); j.hora = 0.01; andar(0.05);
    andar(VIAJE + BAJA + 1);
    expect(avisos.at(-1)).toMatch(/Hoy hay feria/);
    expect([interactuables.size, j.render.objetos.children.length]).toEqual([3, 1]);
    j.hora = CIERRA; andar(0.05);
    expect(avisos.at(-1)).toMatch(/levantan ancla/);
    andar(VIAJE + BAJA + 1);
    expect([interactuables.size, j.render.objetos.children.length, (s.guardar!(j) as Agenda).abierta]).toEqual([0, 0, null]);
  });
  it('vender y comprar mueve los soles una sola vez', () => {
    const [lote] = PRECIOS[HARINA]!, { mochila, arca, con, tocar, dialogos } = enFeria({ [HARINA]: lote * 5 });
    con(/compradora/);
    const viejo = dialogos.at(-1)!.opciones.find((o) => /^Vender/.test(o.texto))!;
    viejo.accion!(); viejo.accion!();
    expect([mochila[HARINA], arca.soles]).toEqual([lote * 3, 100 + paga(HARINA, 2)]);
    con(/buhonero/);
    expect(dialogos.at(-1)!.opciones.some((o) => /Estrella/.test(o.texto))).toBe(false);
    const compra = dialogos.at(-1)!.opciones.find((o) => /^Comprar 5/.test(o.texto))!;
    compra.accion!(); compra.accion!();
    expect([mochila['feria:cohete'], arca.soles]).toEqual([5, 92 + paga(HARINA, 2)]);
    con(/guitarrera/);
    tocar(/otra/);
  });
  it('si se saca el mercado se van, y otra partida empieza de cero', () => {
    const x = enFeria();
    x.sacarMercado(); x.andar(0.05);
    expect((x.s.guardar!(x.j) as Agenda).abierta).toBeNull();
    x.s.iniciar!(x.j);
    expect([x.s.guardar!(x.j), x.interactuables.size]).toEqual([agendaNueva(), 0]);
  });
  it('el cohete sube y estalla, pero no bajo techo', () => {
    const { j, andar, chispas } = enFeria(), usar = registro.def(n('feria:cohete')).enMano!;
    expect(usar(j, null as never)).toBe(true);
    andar(1.5);
    expect(chispas.filter((k) => k > 20).length).toBe(3);
    j.mundo.cambiar(30, 15, 34, n('base:tabla'));
    expect(usar(j, null as never)).toBe(false);
  });
});

it('modelos livianos y tonadas parejas', () => {
  const g = guirnalda([0, 2, 0], [4, 2, 1]);
  for (const x of [farolito('#ff0000'), halo('#ff0000'), molinete(), cohete(), guitarra(), manta(true), manta(false), poste(2), g.soga, g.luces, chico(molinete(), 0.6)]) {
    expect(Array.from(x.getAttribute('position').array).every(Number.isFinite)).toBe(true);
    expect(x.getAttribute('position').count).toBeLessThan(3500);
  }
  for (const t of TONADAS) expect([t.nombre, t.canto.length]).toEqual([t.nombre, t.bajo.length * 8]);
});
