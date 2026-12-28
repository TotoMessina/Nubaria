import { beforeAll, describe, expect, it } from 'vitest';
import { dondeNacer } from '../src/motor/arranque';
import { generar } from '../src/motor/generador';
import { celda, codigo } from '../src/motor/guardado';
import { ALTO, ANCHO, DESDE, HASTA, type Mundo, TAPIZ } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import type { Maravilla } from '../src/paquetes/confines/maravillas';
import { type Cual, DOMINIOS, dominiosDe } from '../src/paquetes/cosido/dominios';
import { type Cosido, HILO } from '../src/paquetes/cosido/tejido';
import { Tela } from '../src/paquetes/cosido/tela';
import { buscar as buscarClaro } from '../src/paquetes/costurera/claro';
import { nuevo as final, pleitoDe, retazoDe, SENORES } from '../src/paquetes/costurera/reglas';
import { buscar as buscarCampo } from '../src/paquetes/fronteras/campo';
import { alcanzar, celdaDe } from '../src/paquetes/pueblo/caminos';
import { armar } from '../src/paquetes/senores/encargos';
import { nuevo, RIVALIDADES, rivalDe } from '../src/paquetes/senores/reglas';
import type { Trazado } from '../src/paquetes/senores/trazado';

/** El Mundo Cosido de trece dominios, el de las partidas nuevas. El de nueve lo revisan las otras pruebas. */
const r = crearRegistro(paquetes), TODOS = DOMINIOS.map((d) => d.id), CON_FARO = DOMINIOS.filter((d) => d.faro).map((d) => d.id).sort();
let m: Mundo, datos: Record<string, unknown>, c: Cosido, a: Set<number>, ciudades: Ciudad[], sedes: Trazado['sedes'];
const en = (p: Readonly<Vec3>) => c.dominioEn(p[0], p[2])?.id;
/** Se llega a pie hasta ahí, o a un par de pasos. */
const llega = ([x, y, z]: Readonly<Vec3>, R = 6): boolean => { for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (m.dentro(x + dx, y + dy, z + dz) && a.has(m.indice(Math.floor(x) + dx, Math.floor(y) + dy, Math.floor(z) + dz))) return true; return false; };
beforeAll(() => {
  ({ mundo: m, datos } = generar(r, 2024, 'tapiz'));
  m.indexar();
  c = datos.cosido as Cosido; ciudades = datos.ciudades as Ciudad[]; sedes = (datos.senores as Trazado).sedes;
  a = new Set(alcanzar(m, celdaDe(m, dondeNacer(m, r))!, 5e6).lugares.map(([x, y, z]) => m.indice(x, y, z)));
}, 270_000);

describe('la tela de trece', () => {
  it('los cuatro nuevos se suman al final, y en los mundos de nueve no están', () => {
    expect(dominiosDe('cosido').map((d) => d.id)).toEqual(TODOS.slice(0, 9)); expect(dominiosDe('tapiz')).toHaveLength(13);
    const l = DOMINIOS.map((d) => d.en.join()); expect(new Set(l).size).toBe(13);
    for (const q of ['2,1', '1,2', '2,2']) expect(l).not.toContain(q);
  });
  it('cada medio es de su dominio, y por adentro de La Costura no pasa ninguna costura', () => {
    for (const s of [1, 77, 2024]) {
      const t = new Tela(s, 'tapiz');
      for (const d of DOMINIOS) if (d.id !== 'costura') { const p = t.en(...t.medio(d)); expect(p.dominio.id).toBe(d.id); expect(p.borde).toBeGreaterThan(60); }
      for (let z = -100; z <= 260; z += 9) for (let x = -100; x <= 260; x += 9) expect(t.en(x, z).dominio.id).toBe('costura');
      for (const [x, z] of [[80, -60], [80, 220], [-60, 80], [220, 80]] as const) expect(t.en(x, z).borde).toBeGreaterThan(20);
    }
  });
});

describe('el Mundo Cosido de trece dominios', () => {
  it('mide 1152, y cada celda cambiada se guarda con un código propio', () => {
    expect([ANCHO, HASTA - DESDE, m.celdas.length]).toEqual([TAPIZ, TAPIZ, TAPIZ * TAPIZ * ALTO]);
    const vistos = new Set<number>(), puntas = [DESDE, DESDE + 1, -1, 0, 159, 160, 511, 512, HASTA - 1];
    for (const x of puntas) for (const z of puntas) for (const y of [0, 1, ALTO - 1]) { const i = m.indice(x, y, z), k = codigo(m, i); vistos.add(k); expect(celda(m, k)).toBe(i); }
    expect(vistos.size).toBe(puntas.length ** 2 * 3);
  });
  it('desde la casa se llega caminando a todo', () => {
    const por = new Map<string, number>();
    for (const i of a) { const d = en(m.posicion(i)); if (d) por.set(d, (por.get(d) ?? 0) + 1); }
    for (const d of TODOS) expect(por.get(d) ?? 0, d).toBeGreaterThan(30_000);
    for (const f of datos.faros as Vec3[]) expect(llega(f), `faro ${f}`).toBe(true);
    for (const [id, p] of Object.entries(datos.habitantes as Record<string, Vec3>)) expect(llega(p, 2), id).toBe(true);
    for (const p of datos.vecindad as { nombre: string; centro: Vec3 }[]) expect(llega(p.centro, 8), p.nombre).toBe(true);
    for (const q of ciudades) expect(llega(q.centro, 8), q.cultura).toBe(true);
    for (const [d, p] of Object.entries(sedes)) expect(llega(p, 1), d).toBe(true);
  });
  it('cada ciudad está en su dominio, y los faros en los cinco de siempre', () => {
    const van = Object.fromEntries(ciudades.map((q) => [q.cultura, en(q.centro)]));
    expect(van).toMatchObject({ bosque: 'costura', escarcha: 'escarcha', hongos: 'umbria', prisma: 'prisma', cerezos: 'cerezo', volcan: 'brasa' });
    for (const d of DOMINIOS) if (d.ciudad) expect(van[d.ciudad], d.id).toBe(d.id);
    expect((datos.faros as Vec3[]).map(en).sort()).toEqual(CON_FARO);
    expect((datos.senores as Trazado).pasos.map((p) => p.dominio).sort()).toEqual(CON_FARO);
  });
  it('quien no tiene ciudad propia tiene sede en su dominio', () => {
    expect(Object.keys(sedes).sort()).toEqual(DOMINIOS.filter((d) => !d.ciudad).map((d) => d.id).sort());
    for (const [d, p] of Object.entries(sedes)) { expect(en(p), d).toBe(d); expect(celdaDe(m, [p[0] + 0.5, p[1], p[2] + 0.5])?.join(), d).toBe(p.join()); }
  });
  it('las maravillas no ocupan el lugar de una ciudad', () => {
    const l = datos.maravillas as Maravilla[]; expect(l.map((x) => x.id)).toContain('arco');
    for (const x of l) for (const q of ciudades) expect(Math.hypot(x.centro[0] - q.centro[0], x.centro[2] - q.centro[2]), `${x.id} y ${q.cultura}`).toBeGreaterThan(x.radio + 18);
  });
});

describe('los señores, las batallas y el final', () => {
  it('cada señor tiene algo para pedir, y su pendón va a la frontera del rival', () => {
    const l = datos.puntadas as { x: number; y: number; z: number }[];
    for (const d of TODOS) { const clases = new Set<string>(); for (let i = 0; i < 40; i++) { const g = nuevo(); g.puntos[d] = 20; const e = armar(g, d, m, c, l, () => true, (id) => r.existe(id), Math.random)!; clases.add(e.clase); if (e.clase === 'pendon') { expect(e.a).toBe(rivalDe(d)); expect(m.get(e.punto![0], e.punto![1] - 1, e.punto![2])).toBe(r.num(HILO)); } } expect(clases.size, d).toBe(d === 'costura' ? 2 : 3); }
  });
  it('los doce rivales tienen dónde pelear en su orilla', () => {
    for (const d of SENORES) { const q = buscarCampo(m, c, datos.puntadas as never, d, (x, z) => ciudades.some((k) => Math.hypot(k.centro[0] - x, k.centro[2] - z) < 58), Math.random); expect(q, d).toBeTruthy(); expect(en(q!.sitio.centro), d).toBe(d); }
  }, 120_000);
  it('en la ronda del final entran los doce, y se camina entre ellos', () => {
    const pueblos = datos.vecindad as { centro: Vec3 }[], q = buscarClaro(m, c, sedes.costura!, (x, z) => ciudades.some((k) => Math.hypot(k.centro[0] - x, k.centro[2] - z) < 52) || pueblos.some((k) => Math.hypot(k.centro[0] - x, k.centro[2] - z) < 34), 12)!;
    expect(q.puestos).toHaveLength(12); expect(en(q.centro)).toBe('costura');
    for (const [i, p] of q.puestos.entries()) { expect(llega(p, 1)).toBe(true); for (const o of q.puestos.slice(i + 1)) expect(Math.hypot(p[0] - o[0], p[2] - o[2])).toBeGreaterThan(2.4); }
  });
  it('los retazos y los pleitos dan la vuelta por todos', () => {
    const de = new Set<Cual>(), entre = new Set<string>();
    for (let dias = 0; dias < 12; dias++) { const g = { ...final(), dias }; de.add(retazoDe(g, TODOS)); entre.add(pleitoDe(g, TODOS).entre); }
    expect([de.size, entre.size]).toEqual([12, RIVALIDADES.length]);
  });
});
