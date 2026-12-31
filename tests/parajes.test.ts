import { Mesh, Object3D } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { Jugador } from '../src/motor/jugador';
import type { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Cosido } from '../src/paquetes/cosido/tejido';
import { INFO } from '../src/paquetes/parajes';
import * as D from '../src/paquetes/parajes/dibujo';
import { Antena, Cabezas, cadaCuanto, Cristales, DIARIA, Faroles, Forja, type Guardado, leer, nuevo, PAGA, pista, QUE, type Que, Ronda, Rueda, Te, TODOS } from '../src/paquetes/parajes/reglas';
import { parejo, RADIO } from '../src/paquetes/parajes/sitios';
import { conocer } from '../src/paquetes/silvestre/entorno';
import { sembrar, suelo } from '../src/paquetes/silvestre/siembra';
import { trozoEn } from '../src/motor/mundo';

const r = crearRegistro(paquetes), suelos = conocer(r), sis = r.sistemas.find((s) => s.id === 'parajes')!;
let mundo: Mundo, datos: Record<string, unknown>;
beforeAll(() => { ({ mundo, datos } = generar(r, 7, 'tapiz') as unknown as { mundo: Mundo; datos: Record<string, unknown> }); }, 60_000);

/** Una partida de mentira, con lo que tocan los lugares. */
function partida(g?: Partial<Guardado>) {
  const avisos: string[] = [], charlas: Dialogo[] = [], bolsa = new Map<number, number>(), jugador = new Jugador(), objetos = new Object3D();
  const j = {
    mundo, datos, semilla: 7, hora: 0.3, esNoche: false, estado: 'juego', dimension: null, registro: r, jugador, interactuables: new Set<Interactuable>(), golpeables: new Set<Golpeable>(),
    render: { objetos, luces: new Set(), pelar() {}, particulas: { estallar() {} } }, eventos: { emitir() {}, on() {} }, inventario: { sumar: (n: number, k: number) => { bolsa.set(n, (bolsa.get(n) ?? 0) + k); }, casillas: [{ num: r.bloques.findIndex((b) => !!b?.herramienta?.usos), k: 1, gasto: 5 }], elegido: 0, aguanta: () => 60 },
    avisar: (t: string) => avisos.push(t), aconsejar: () => true, hablar: (d: Dialogo) => charlas.push(d), curar() {}, guardar() {}, esBloque: (p: Vec3, id: string) => mundo.get(...p) === r.num(id),
  } as unknown as Juego;
  if (g) sis.cargar!(j, { ...nuevo(), ...g });
  sis.iniciar!(j);
  const paso = (seg = 1 / 30): void => { for (let t = 0; t < seg; t += 1 / 30) sis.actualizar!(j, 1 / 30); };
  paso();
  const estado = sis.guardar!(j) as Guardado, p = {
    j, avisos, charlas, objetos, estado, paso, monedas: () => bolsa.get(r.num('base:moneda')) ?? 0,
    medio: (q: Que): Vec3 => { const [x, y, z] = estado.sitios[q]!; return [x + 0.5, y, z + 0.5]; },
    ir(q: Que, x: number, z: number, h = 0): void { const m = p.medio(q); jugador.pos = [m[0] + x, m[1] + h, m[2] + z]; },
    lejos(): void { jugador.pos = [5000, 40, 5000]; },
    /** Usa lo que tenga ese cartel. */
    usa(cartel: string | RegExp, n = 0): void { const l = [...j.interactuables].filter((i) => i.radio > 0 && (typeof cartel === 'string' ? i.rotulo === cartel : cartel.test(i.rotulo))); expect(l.length, String(cartel)).toBeGreaterThan(n); l[n]!.alUsar(j); },
    llegar(q: Que): void { jugador.enSuelo = true; p.ir(q, 0, 6); paso(0.6); expect(objetos.children.some((o) => o.name === `paraje-${q}`), q).toBe(true); },
  };
  return p;
}
type P = ReturnType<typeof partida>;
/** Cómo se resuelve cada uno, jugándolo. */
const RESUELVE: Record<Que, (p: P) => void> = {
  corona: (p) => { for (let a = 0; a < Rueda.VUELTAS * 6.3; a += 0.05) { p.ir('corona', D.NORIA[0] + Math.cos(a) * 2, D.NORIA[2] + Math.sin(a) * 2); p.paso(); } },
  voltaje: (p) => { for (let i = 0; i < Antena.SENALES; i++) { p.usa('Hacer girar la antena'); p.ir('voltaje', 0, 2.8); const luz = () => p.objetos.getObjectByName('paraje-voltaje')!; let antes = p.avisos.length; for (let k = 0; k < 900 && p.avisos.length === antes; k++) { p.paso(); const m = luz().children.find((o) => (o as Mesh).geometry === D.luzConsola().geometry) as Mesh, c = (m.material as unknown as { color: { r: number; g: number } }).color; if (c.g > c.r) { p.usa('Frenar la antena'); antes = p.avisos.length - 1; } } } },
  canon: (p) => { p.usa('Hablar con Rufo'); p.charlas.at(-1)!.opciones[0]!.accion!(); p.j.jugador.agachado = true; for (let d = 4; d < 23 && !p.monedas(); d += 1.5) for (let a = 0; a < 6.3 && !p.monedas(); a += 1.2 / d) { p.ir('canon', Math.cos(a) * d, Math.sin(a) * d); p.paso(1.2); } p.j.jugador.agachado = false; },
  selva: (p) => { const c = new Cabezas(7 + QUE.indexOf('selva') * 97), ini = [...c.giros]; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let d = 0; d < 4; d++) { const g = [ini[0]! + a + d, ini[1]! + a + b, ini[2]! + b + d]; if (g.every((x) => x % 4 === 0) && !p.monedas()) [a, b, d].forEach((n, i) => { for (let k = 0; k < n; k++) p.usa('Girar la cabeza', i); }); } },
  noche: (p) => { for (let i = 0; i < 4; i++) { p.usa('Encender el farol'); p.paso(1.5); } },
  escarcha: (p) => { for (let i = 0; i < 3; i++) p.usa('Juntar la leña'); p.usa('Encender el fuego'); },
  palmares: (p) => { p.usa('Leer el mensaje'); const [, z, ns, x, eo] = p.charlas.at(-1)!.parrafos[0]!.match(/(\d+) pasos al (norte|sur) y (\d+) pasos al (este|oeste)/)!; p.ir('palmares', eo === 'este' ? +x! : -x!, ns === 'sur' ? +z! : -z!); p.j.jugador.agachado = true; p.paso(1.5); p.j.jugador.agachado = false; },
  tinta: (p) => { for (const [x, z] of D.DIBUJOS[(7 + QUE.indexOf('tinta') * 97) % 3]!.puntos) { p.ir('tinta', x, z); p.paso(0.1); } },
  umbria: (p) => { const s = new Ronda(7 + QUE.indexOf('umbria') * 97); for (let k = 0; k < Ronda.PASOS; k++) { const a = (s.encendido * Math.PI) / 4; p.j.jugador.enSuelo = false; p.ir('umbria', Math.cos(a) * D.RONDA, Math.sin(a) * D.RONDA); p.paso(); p.j.jugador.enSuelo = true; p.paso(); s.caer(s.encendido); } },
  prisma: (p) => { const c = new Cristales(7 + QUE.indexOf('prisma') * 97); for (let n = 0; n < 5; n++) p.usa('Tocar el cristal', c.nota.indexOf(n)); },
  cerezo: (p) => { p.ir('cerezo', 0, 1); for (let i = 0; i < 3; i++) { p.usa('Servir el té'); p.paso(0.82 / (0.3 + i * 0.13)); p.usa('Enderezar la tetera'); } },
  brasa: (p) => { for (let k = 0; k < 40 && !p.monedas(); k++) { while (p.j && k < 1) { for (let i = 0; i < 3; i++) p.usa('Darle al fuelle'); break; } p.usa('Martillar'); if (!p.monedas()) p.usa('Darle al fuelle'); p.paso(1); } },
};

describe('dónde están', () => {
  it('hay uno por dominio, sobre su propio suelo, parejo y lejos de las ciudades', () => {
    const { estado } = partida(), t = datos.cosido as Cosido, ciudades = datos.ciudades as { centro: Vec3 }[];
    for (const q of QUE) {
      const p = estado.sitios[q]!, d = t.tela.dominios.find((x) => x.id === q)!;
      expect(p, q).toBeTruthy();
      expect(t.dominioEn(p[0], p[2])?.id).toBe(q);
      expect(parejo(mundo, suelos, d.bioma, p[0], p[2]), q).toBeGreaterThan(0.85);
      for (const c of ciudades) expect(Math.hypot(c.centro[0] - p[0], c.centro[2] - p[2]), q).toBeGreaterThan(46);
    }
    expect(partida().estado.sitios).toEqual(estado.sitios);
  });
  it('si alguien construye ahí, el lugar se muda y lo construido queda', () => {
    const [x, y, z] = partida().estado.sitios.corona!, pared = r.num('base:ladrillo'), sitios = { ...partida().estado.sitios };
    mundo.poner(x + 2, y, z, pared);
    const otra = partida({ sitios }).estado.sitios.corona!;
    expect(Math.hypot(otra[0] - x, otra[2] - z)).toBeGreaterThan(3);
    expect(mundo.get(x + 2, y, z)).toBe(pared);
    mundo.poner(x + 2, y, z, 0);
  });
  it('adentro del ruedo no crece nada', () => {
    partida();
    const l = datos.claros as [number, number, number][], [x, , z] = partida().estado.sitios.selva!, claro = (a: number, b: number) => l.some(([p, q, k]) => Math.hypot(p - a, q - b) < k);
    const adentro = (c?: typeof claro) => { let n = 0; for (const a of [-6, 0, 6]) for (const b of [-6, 0, 6]) for (const v of sembrar(mundo, suelos, trozoEn(x + a, z + b), 7, () => true, c).values()) for (let i = 0; i < v.length; i += 5) if (Math.hypot(v[i]! - x - 0.5, v[i + 2]! - z - 0.5) < RADIO - 0.8) n++; return n; };
    expect(adentro()).toBeGreaterThan(0);
    expect(adentro(claro)).toBe(0);
  });
});

describe('cada uno se puede hacer', () => {
  for (const q of QUE) it(INFO[q].nombre, () => {
    const p = partida(), cuantos = p.objetos.children.length;
    p.llegar(q);
    expect(p.estado.hechos).not.toContain(q);
    RESUELVE[q](p);
    expect(p.estado.hechos, p.avisos.join(' | ')).toContain(q);
    expect(p.monedas()).toBe(PAGA);
    p.paso(3);
    // No paga dos veces el mismo día, ni al volver.
    p.lejos(); p.paso(1);
    expect(p.objetos.children.length, 'queda limpio al irse').toBe(cuantos);
    expect(p.j.interactuables.size + p.j.golpeables.size + p.j.render.luces.size).toBe(0);
    p.llegar(q); p.paso(1);
    expect(p.monedas()).toBe(PAGA);
  }, 30_000);
  it('al otro día se puede de nuevo por menos, y el último de los doce paga aparte', () => {
    const p = partida({ hechos: QUE.filter((q) => q !== 'prisma') });
    p.llegar('prisma'); RESUELVE.prisma(p);
    expect(p.monedas()).toBe(PAGA + TODOS);
    p.lejos(); p.j.hora = 0.95; p.paso(1); p.j.hora = 0.05; p.paso(1);
    expect(p.estado).toMatchObject({ dia: 1, hoy: [] });
    p.llegar('escarcha'); RESUELVE.escarcha(p);
    expect(p.monedas()).toBe(PAGA + TODOS + DIARIA);
  });
  it('lo que queda después: el carruaje lleva, el herrero arregla y la radio cuenta', () => {
    const p = partida({ hechos: ['noche', 'voltaje', 'brasa'], hoy: ['brasa'] });
    p.j.jugador.nacer = [...p.medio('tinta')]; p.llegar('noche'); p.usa('Hablar con Wenceslao');
    const casa = p.charlas.at(-1)!.opciones.find((o) => o.texto === 'A casa')!; casa.accion!();
    expect(Math.hypot(p.j.jugador.pos[0] - p.medio('tinta')[0], p.j.jugador.pos[2] - p.medio('tinta')[2])).toBeLessThan(6);
    p.paso(1); p.llegar('brasa'); p.usa('Hablar con Yesca'); p.charlas.at(-1)!.opciones[0]!.accion!();
    expect(p.j.inventario.casillas[0]!.gasto).toBe(0);
    p.lejos(); p.paso(1); p.llegar('voltaje'); p.usa('Escuchar la radio');
    expect(p.charlas.at(-1)!.parrafos[1]).toMatch(/queda al (norte|sur|este|oeste|noreste|noroeste|sureste|suroeste), a unos \d+ metros/);
  });
  it('no se atraviesa lo que es de verdad, y nadie queda encerrado', () => {
    const p = partida(); p.llegar('corona'); p.ir('corona', -2.1, -2.2); p.paso(0.1);
    const m = p.medio('corona'); expect(Math.hypot(p.j.jugador.pos[0] - m[0] + 2.2, p.j.jugador.pos[2] - m[2] + 2.2)).toBeGreaterThan(2.3);
  });
});

describe('las reglas', () => {
  it('siempre se pueden resolver, con cualquier semilla', () => {
    for (let s = 0; s < 60; s++) {
      expect(new Cabezas(s).listas).toBe(false);
      const c = new Cristales(s); for (let n = 0; n < 5; n++) expect(c.tocar(c.nota.indexOf(n))).toBe('bien'); expect(c.listos).toBe(true);
      const h = new Ronda(s); for (let n = 0; n < Ronda.PASOS; n++) { const e = h.encendido; expect(h.caer(e)).toBe('bien'); expect(h.caer(e)).toBe('nada'); if (!h.lista) expect(h.encendido).not.toBe(e); } expect(h.lista).toBe(true);
      const a = new Antena(s); for (let n = 0; n < Antena.SENALES; n++) { a.tocar(); let k = 0; while (a.senal < 0.8 && k++ < 2000) a.actualizar(1 / 60); expect(a.tocar()).toBe(true); } expect(a.lista).toBe(true);
    }
  });
  it('equivocarse no rompe nada: se sigue desde donde corresponde', () => {
    const t = new Te(); t.tocar(); t.pasar(1); expect(t.tocar()).toBe('poco'); t.tocar(); t.pasar(1.5); expect(t.tocar()).toBe('bien'); t.tocar(); expect(t.pasar(9)).toBe(true); expect(t.van).toBe(1);
    const f = new Forja(); expect(f.martillar()).toBe('frio'); for (let i = 0; i < 6; i++) f.soplar(); expect(f.martillar()).toBe('pasado'); expect(f.golpes).toBe(0);
    const l = new Faroles(); l.prender(0); expect(l.pasar(Faroles.DURA + 0.1)).toEqual([0]); expect(l.listos).toBe(false);
    const w = new Rueda(); w.pasar(0.1, 0); w.pasar(0.1, 3); expect(w.giro).toBe(0);
    expect(cadaCuanto(2)).toBeLessThan(cadaCuanto(10)); expect(cadaCuanto(40)).toBe(Infinity);
    expect(pista(3, (dx, dz) => dx > 0 && dz < 0)!.texto).toMatch(/^\d+ pasos al norte y \d+ pasos al este$/); expect(pista(3, () => false)).toBeNull();
  });
  it('una partida rota o de antes se lee igual', () => {
    expect(leer(undefined)).toEqual(nuevo());
    expect(leer({ sitios: { corona: [1, NaN, 2], selva: [1, 2, 3], otro: [1, 2, 3] }, hechos: ['selva', 'nada'], hoy: 4, dia: -3, carta: 'x' })).toEqual({ ...nuevo(), sitios: { selva: [1, 2, 3] }, hechos: ['selva'] });
  });
});

describe('cómo se ven', () => {
  it('son livianos, están enteros y llevan su nombre en el cuaderno', () => {
    for (const f of r.fichas.filter((x) => x.id.startsWith('paraje-'))) {
      const o = f.figura!(); let caras = 0, mallas = 0;
      o.traverse((m) => { if (!(m instanceof Mesh)) return; mallas++; const a = m.geometry.getAttribute('position'); caras += (m.geometry.index?.count ?? a.count) / 3; expect([...a.array as Float32Array].every(Number.isFinite), f.id).toBe(true); });
      expect(o.name).toBe(f.id); expect(caras, f.id).toBeLessThan(16_000); expect(mallas, f.id).toBeLessThan(20); expect(f.detalle.length).toBeGreaterThan(10);
    }
  });
  it('se para sobre el piso del lugar', () => { const { estado } = partida(); for (const q of QUE) { const [x, y, z] = estado.sitios[q]!; expect(suelo(mundo, suelos, x, z)!.y + 1).toBe(y); } });
});
