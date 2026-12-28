import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { CULTURAS } from '../src/paquetes/ciudades';
import { DOMINIOS } from '../src/paquetes/cosido/dominios';
import { ESTILOS, pideDe } from '../src/paquetes/estilos/catalogo';
import { posibles } from '../src/paquetes/estilos';
import { crearSuelo, deFrente, dibujar, HONDO, probar, type Pieza } from '../src/paquetes/estilos/obra';
import { celdaDe } from '../src/paquetes/pueblo/caminos';
import { reconocer } from '../src/paquetes/pueblo/casas';
import { aspecto, type Datos } from '../src/paquetes/pueblo/gente';
import { CAMA, leerReino, PUERTA, reinoNuevo } from '../src/paquetes/pueblo/reino';

const r = crearRegistro(paquetes), suelo = crearSuelo(r), PASTO = r.num(r.biomas[0]!.suelo.cima), AQUI: Vec3 = [80, 20, 80], todo = () => true;
/** Un campo de tierra, con el piso en la altura 20 salvo donde se diga. */
function campo(alto: (x: number, z: number) => number = () => 20): Mundo {
  const m = new Mundo(r);
  for (let z = 62; z <= 98; z++) for (let x = 62; x <= 98; x++) for (let y = 12; y <= alto(x, z); y++) m.poner(x, y, z, PASTO);
  m.indexar();
  return m;
}
function levantar(m: Mundo, l: readonly Pieza[], estilo: string, giro = 0): string | null {
  const v = probar(m, suelo, l, AQUI, giro, todo);
  if ('por' in v) return v.por;
  for (const p of v.cimientos) m.cambiar(...p, r.num(ESTILOS[estilo]!.cimiento));
  for (const [x, y, z, n] of l) m.cambiar(AQUI[0] + x, AQUI[1] + y, AQUI[2] + z, n);
  return null;
}
const camas = (l: readonly Pieza[]): Vec3[] => l.filter((p) => p[3] === r.num(CAMA)).map(([x, y, z]) => [AQUI[0] + x, AQUI[1] + y, AQUI[2] + z]);

describe('estilos', () => {
  it('hay uno por ciudad, con todo lo que nombra', () => {
    expect(Object.keys(ESTILOS).sort()).toEqual(Object.keys(CULTURAS).filter((c) => !DOMINIOS.some((d) => d.ciudad === c)).sort());
    for (const e of Object.values(ESTILOS)) { for (const id of pideDe(e)) expect(r.existe(id), id).toBe(true); expect(e.encargos.length).toBeGreaterThanOrEqual(3); expect(new Set(e.encargos.map((x) => x.nombre)).size).toBe(e.encargos.length); }
  });
  for (const [k, e] of Object.entries(ESTILOS)) it(`${k}: todo lo que se encarga es una casa de verdad`, () => {
    for (const x of e.encargos) for (const giro of [0, 1, 2, 3]) for (const semilla of [1, 77]) {
      const m = campo(), l = dibujar(r, k, x, giro, semilla), que = `${x.nombre} ${giro} ${semilla}`;
      expect(levantar(m, l, k, giro), que).toBeNull();
      const c = camas(l);
      // Sólo la taberna del norte es un salón, sin camas.
      expect(c.length > 0, que).toBe(!(k === 'escarcha' && x.plano.id === 'taberna'));
      if (!c.length) continue;
      const casa = reconocer(m, c[0]!, r.num(CAMA), r.num(PUERTA));
      expect([casa.falta, casa.camas.length, casa.puertas.map(String)], que).toEqual([null, c.length, [[80, 21, 80].join()]]);
      // Se entra caminando, sin saltar.
      const [fx, fz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][giro]!, afuera: Vec3 = [80 + fx!, 21, 80 + fz!];
      expect([m.solido(80 + fx!, 20, 80 + fz!), m.solido(...afuera), m.solido(80 + fx!, 22, 80 + fz!)], que).toEqual([true, false, false]);
      expect(celdaDe(m, [80.5 + fx!, 21, 80.5 + fz!]), que).toBeTruthy();
      // Los muebles van al final: ninguno queda en el aire mientras se construye.
      const primero = l.findIndex((p) => p[3] && !r.solidos[p[3]]);
      expect(l.slice(primero).every((p) => !r.solidos[p[3]] && p[3]), que).toBe(true);
    }
  }, 120000);
  it('el estandarte ofrece los seis cuando ya está todo cargado', () => {
    // Al instalarse todavía faltan paquetes: se tiene que preguntar al entrar.
    const sistema = r.sistemas.find((s) => s.id === 'estilos')!, p: Record<string, unknown> = { revestir() {}, estilo: null };
    sistema.iniciar!({ datos: { pueblo: p } } as never);
    const dichos: { opciones: { texto: string; accion?(): void }[] }[] = [], j = { hablar: (d: never) => dichos.push(d) } as never;
    const sabidos = r.sistemas.find((s) => s.id === 'estilos-sabidos')!;
    sabidos.cargar!({} as never, { sabe: Object.keys(ESTILOS), dados: [] });
    (p.estilo as { opciones(j: never, p: object): { accion(): void }[] }).opciones(j, { nombre: 'A' })[0]!.accion();
    expect(posibles(r)).toHaveLength(6);
    expect(dichos[0]!.opciones).toHaveLength(7);
  });
  it('el plano sale siempre igual para la misma semilla', () => {
    for (const [k, e] of Object.entries(ESTILOS)) expect(dibujar(r, k, e.encargos[0]!, 1, 5)).toEqual(dibujar(r, k, e.encargos[0]!, 1, 5));
  });
  it('no pisa lo que puso quien juega, pero sí pasto, plantas y tierra', () => {
    const x = ESTILOS.escarcha!.encargos[0]!, l = dibujar(r, 'escarcha', x, 0, 1), [dx, dy, dz] = l.find((p) => p[1] === 2 && p[3])!, donde: Vec3 = [80 + dx, 20 + dy, 80 + dz];
    const m = campo();
    m.cambiar(...donde, r.num('base:ladrillo'));
    expect(levantar(m, l, 'escarcha')).toContain('pusiste vos');
    expect(m.get(...donde)).toBe(r.num('base:ladrillo'));
    // También la tierra, si la puso a propósito.
    m.cambiar(...donde, PASTO);
    expect(levantar(m, l, 'escarcha')).toContain('pusiste vos');
    // Y lo que no es sólido: una alfombra, un cultivo.
    for (const id of ['muebles:alfombra', 'jardin:trigo']) if (r.existe(id)) { const c = campo(); c.cambiar(donde[0], 21, donde[2], r.num(id)); expect(levantar(c, l, 'escarcha'), id).toContain('pusiste vos'); expect(c.get(donde[0], 21, donde[2])).toBe(r.num(id)); }
    // Un tronco que ya estaba: se avisa, no se corta.
    const n = campo(); n.poner(...donde, r.num('base:tronco'));
    expect(levantar(n, l, 'escarcha')).toContain('Hay algo en el medio');
    const q = campo(); q.poner(...donde, PASTO);
    expect(levantar(q, l, 'escarcha')).toBeNull();
  });
  it('rellena los desniveles y no construye en el aire', () => {
    const x = ESTILOS.bosque!.encargos[1]!, l = dibujar(r, 'bosque', x, 0, 1);
    const m = campo((_, z) => (z < 78 ? 18 : 20));
    expect(levantar(m, l, 'bosque')).toBeNull();
    for (const [dx, dy, dz, n] of l) if (!dy && n) expect(m.solido(80 + dx, 19, 80 + dz) && m.solido(80 + dx, 18, 80 + dz)).toBe(true);
    expect(levantar(campo((_, z) => (z < 78 ? 20 - HONDO - 2 : 20)), l, 'bosque')).toContain('en el aire');
    expect(levantar(campo((_, z) => (z < 80 ? 26 : 20)), l, 'bosque')).toContain('demasiada tierra');
    expect(probar(campo(), suelo, l, AQUI, 0, (p) => p[2] > 77)).toEqual({ por: expect.stringContaining('afuera del pueblo') });
  });
  it('no deja una puerta a la que nadie pueda llegar', () => {
    const l = dibujar(r, 'escarcha', ESTILOS.escarcha!.encargos[0]!, 0, 1);
    // Adelante, el escalón está en z = 81.
    for (const [alto, va] of [[19, true], [18, false], [21, true], [22, false]] as const) { const v = levantar(campo((_, z) => (z > 81 || (z === 81 && _ !== 80) ? alto : 20)), l, 'escarcha'); if (va) expect(v, String(alto)).toBeNull(); else expect(v, String(alto)).toContain('llegar a la puerta'); }
  });
  it('el frente queda de cara a quien mira', () => {
    expect([[80, 90], [90, 80], [80, 70], [70, 80]].map(([x, z]) => deFrente(AQUI, [x!, 21, z!]))).toEqual([0, 1, 2, 3]);
  });
  it('el estilo se guarda con el pueblo, y las partidas de antes siguen sin ninguno', () => {
    const p = { id: 1, nombre: 'A', estandarte: AQUI, gente: [], nivel: 0, deposito: {}, mercado: null, hambre: false }, vuelve = (x: object) => leerReino(r, JSON.parse(JSON.stringify({ ...reinoNuevo(), pueblos: [x] })));
    expect(vuelve({ ...p, estilo: 'prisma' }).pueblos[0]!.estilo).toBe('prisma');
    expect(vuelve(p).pueblos[0]!.estilo).toBeUndefined();
  });
  it('hay ropa para grandes y para chicos en las seis', () => {
    const d = { id: 3, nombre: 'Alma', semilla: 41 } as Datos;
    expect(aspecto(d).piel).toBeTruthy();
    for (const c of Object.values(CULTURAS)) { expect(c.roles.some((x) => x.nino)).toBe(true); expect(c.roles.filter((x) => !x.nino && x.id !== 'custodia' && !x.vela).length).toBeGreaterThan(3); }
  });
});
