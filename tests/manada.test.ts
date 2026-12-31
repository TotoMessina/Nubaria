import { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import * as F from '../src/paquetes/manada/figuras';
import { VIVEN } from '../src/paquetes/manada/index';
import { Buho, Cangrejo, Caracol, Ciervito, Garabato, Gato, Grulla, Lagarto, Mono, Nube, Oveja, type Pareja, Pastor, Rebano, Robot, Salamandra, Tortuga, Zorro } from '../src/paquetes/manada/logicas';
import type { Campo, Suceso, Visita, Vivo } from '../src/paquetes/manada/vivo';
import { seUne } from '../src/render/lejos';
import { SECTORES } from '../src/paquetes/silvestre/sectores';

const r = crearRegistro(paquetes), m = new Mundo(r), piedra = r.num('base:pizarra');
for (let x = 0; x < 120; x++) for (let z = 0; z < 120; z++) { m.poner(x, 10, z, piedra); m.cima(x, z); }
const campo: Campo = { mundo: m, piso: (x, z) => (m.solido(x, 10, z) ? 11 : null) }, casa: Vec3 = [60.5, 11, 60.5];
const quien = (d: number, o: Partial<Visita> = {}): Visita => ({ pos: [60.5 + d, 11, 60.5], mirada: [0, 0, 1], vel: [0, 0, 0], rapidez: 0, agachado: false, enSuelo: true, ...o });
const correr = { rapidez: 8 }, caminar = { rapidez: 3 };
/** Deja pasar ese tiempo y junta lo que fue pasando. */
const vivir = (l: Vivo, v: Visita, seg: number, noche = false): Suceso[] => { const s: Suceso[] = []; for (let t = 0; t < seg; t += 1 / 60) { const q = l.actualizar(campo, v, noche, 1 / 60); if (q) s.push(q); } return s; };
const lejos = (l: Vivo, v: Visita) => Math.hypot(l.cuerpo.pos[0] - v.pos[0], l.cuerpo.pos[2] - v.pos[2]);

describe('quién vive dónde', () => {
  it('cada uno de los doce dominios tiene los suyos', () => { for (const b of Object.keys(SECTORES)) if (b !== 'sabana') expect(VIVEN[b]?.length, b).toBeGreaterThan(0); });
  it('todos se arman, y sus figuras no se rompen ni se hunden', () => {
    for (const [bioma, l] of Object.entries(VIVEN)) for (const nace of l) for (const { nombre, l: a, f } of nace([...casa], () => [...casa], campo)) {
      for (const [v, noche] of [[quien(30), false], [quien(5), false], [quien(2, correr), false], [quien(30), true]] as const) for (let t = 0; t < 40; t++) { a.actualizar(campo, v, noche, 1 / 30); f.actualizar(a, 1 / 30); }
      expect(a.cuerpo.pos.every(Number.isFinite), `${bioma}: ${nombre}`).toBe(true);
      expect(a.cuerpo.pos[1], `${bioma}: ${nombre}`).toBeGreaterThan(9);
      f.objeto.traverse((o) => { expect(o.matrix.elements.every(Number.isFinite)).toBe(true); expect([o.position.x, o.rotation.x, o.scale.x].every(Number.isFinite), nombre).toBe(true); });
    }
    expect(new F.FiguraGato().objeto.name).toBe('gato-negro');
  });
  it('de lejos cada uno se dibuja de una sola vez, salvo lo que tiene luz propia', () => {
    for (const [nombre, hacer] of Object.entries(F)) {
      if (nombre === 'FiguraNube') continue;
      const sueltas: Mesh[] = []; new hacer(0).objeto.traverse((o) => { if (o instanceof Mesh && !seUne(o)) sueltas.push(o); });
      expect(sueltas.length, nombre).toBeLessThanOrEqual(nombre === 'FiguraCaracol' || nombre === 'FiguraRobot' ? 1 : 0);
    }
  });
});
describe('cada uno reacciona a su manera', () => {
  it('las ovejas se amontonan, y el perro queda entre ellas y quien viene; tranquilo, saluda', () => {
    const b = new Rebano(), l = [0, 1, 2, 3].map((i) => new Oveja([57 + i * 2.2, 11, 57 + (i % 2) * 6], casa, b, i)), p = new Pastor([62, 11, 66], casa, b), todos = (v: Visita, seg: number) => { const s: Suceso[] = []; for (let t = 0; t < seg; t += 1 / 60) for (const a of [...l, p]) { const q = a.actualizar(campo, v, false, 1 / 60); if (q) s.push(q); } return s; };
    const ancho = () => { const c = b.medio; return Math.max(...l.map((o) => Math.hypot(o.cuerpo.pos[0] - c[0], o.cuerpo.pos[2] - c[2]))); }, antes = ancho();
    expect(todos(quien(7, correr), 3)).toEqual(expect.arrayContaining(['bala', 'ladra']));
    expect(ancho()).toBeLessThan(antes);
    expect(p.cuerpo.pos[0]).toBeGreaterThan(b.medio[0]);
    expect(p.manso).toBe(false);
    expect(todos(quien(7), 6)).toContain('contento');
    expect(p.manso).toBe(true);
  });
  it('el robot escanea y sigue; si le corren encima, se cierra y después abre', () => {
    const l = new Robot([...casa], casa);
    expect(vivir(l, quien(5), 2.5)).toContain('escanea'); expect(l.animo).toBe('sigue');
    expect(vivir(l, quien(3, correr), 1)).toContain('cierra'); expect(l.nivel).toBe(1);
    expect(vivir(l, quien(3), 4)).toContain('abre');
  });
  it('el lagarto se queda duro y después dispara', () => {
    const l = new Lagarto([...casa], casa);
    vivir(l, quien(5, caminar), 1); expect(l.animo).toBe('duro');
    const v = quien(2, caminar); expect(vivir(l, v, 0.9)).toContain('asusta'); expect(lejos(l, v)).toBeGreaterThan(5);
  });
  it('el mono copia: se agacha y salta', () => {
    const l = new Mono([...casa], casa);
    vivir(l, quien(4, { agachado: true }), 1); expect(l.nivel).toBe(1);
    vivir(l, quien(4), 0.5); expect(vivir(l, quien(4, { enSuelo: false, vel: [0, 6, 0] }), 0.6)).toContain('imita');
  });
  it('el gato avanza sólo si no lo miran', () => {
    const l = new Gato([...casa], casa), ve = quien(8, { mirada: [-1, 0, 0] }), no = quien(8, { mirada: [1, 0, 0] });
    vivir(l, ve, 2); const quieto = lejos(l, ve); expect(l.animo).toBe('sentado'); vivir(l, ve, 1); expect(lejos(l, ve)).toBeCloseTo(quieto, 1);
    vivir(l, no, 2); expect(lejos(l, no)).toBeLessThan(quieto - 2);
  });
  it('el búho sigue con la cabeza sin mover el cuerpo, y se muda si lo apuran', () => {
    const otra: Vec3 = [70.5, 11, 60.5], l = new Buho([...casa], casa, [casa, otra]), rumbo = l.cuerpo.rumbo;
    vivir(l, quien(8), 1); expect(l.cuerpo.rumbo).toBe(rumbo); expect(Math.abs(l.mira)).toBeGreaterThan(0);
    expect(vivir(l, quien(1.5), 6)).toContain('vuela'); expect(l.cuerpo.pos[0]).toBeCloseTo(otra[0], 1);
  });
  it('el zorro se zambulle y asoma en otro lado', () => { const l = new Zorro([...casa], casa), v = quien(3), s = vivir(l, v, 3.2); expect(s).toEqual(expect.arrayContaining(['zambulle', 'asoma'])); expect(lejos(l, v)).toBeGreaterThan(4.5); });
  it('el cangrejo levanta las pinzas, y si insisten se entierra hasta que se van', () => {
    const l = new Cangrejo([...casa], casa); vivir(l, quien(5), 0.5); expect(l.animo).toBe('pinzas');
    const cerca = () => quien(l.cuerpo.pos[0] - 60.5 + 0.8); expect(vivir(l, cerca(), 2)).toContain('entierra'); expect(l.hunde).toBeGreaterThan(0.2);
    vivir(l, quien(30), 5); expect(l.hunde).toBe(0);
  });
  it('la tortuga se guarda, y sale si uno se agacha y espera', () => { const l = new Tortuga([...casa], casa); expect(vivir(l, quien(2, caminar), 1)).toContain('guarda'); expect(l.nivel).toBe(1); vivir(l, quien(2, { agachado: true }), 7); expect(l.nivel).toBeLessThan(0.1); });
  it('el perro dibujado se pone de canto, y con calma vuelve a mostrarse', () => {
    const l = new Garabato([...casa], casa), v = quien(5, caminar), canto = () => Math.abs(Math.sin(l.cuerpo.rumbo - Math.atan2(v.pos[0] - l.cuerpo.pos[0], v.pos[2] - l.cuerpo.pos[2])));
    expect(vivir(l, v, 1)).toContain('canto'); expect(canto()).toBeLessThan(0.05);
    expect(vivir(l, quien(5), 4)).toContain('contento'); expect(canto()).toBeGreaterThan(0.9);
  });
  it('el caracol se enciende al acercarse y no huye', () => { const l = new Caracol([...casa], casa), v = quien(3, correr); expect(vivir(l, v, 2)).toContain('brilla'); expect(l.nivel).toBeGreaterThan(0.9); expect(lejos(l, v)).toBeLessThan(3.6); });
  it('las mariposas rodean al que se queda quieto y se desparraman si corre', () => { const l = new Nube([...casa], casa), v = quien(6); expect(vivir(l, v, 4)).toContain('rodea'); expect(lejos(l, v)).toBeLessThan(0.5); expect(vivir(l, { ...v, ...correr }, 1)).toContain('asusta'); expect(l.radio).toBeGreaterThan(4); });
  it('el ciervito saluda, y si le devuelven la reverencia se acerca', () => { const l = new Ciervito([...casa], casa); expect(vivir(l, quien(5), 3)).toEqual(['saluda']); expect(l.manso).toBe(false); expect(vivir(l, quien(5, { agachado: true }), 6)).toContain('saluda'); expect(l.manso).toBe(true); expect(lejos(l, quien(5))).toBeLessThan(2.2); });
  it('las grullas levantan vuelo juntas y bajan en otro lado', () => {
    const par: Pareja = { vuela: false, t: 0, de: casa, a: casa }, l = [0, 1].map((i) => new Grulla([60.5 + i, 11, 60.5], casa, par, i)); let alto = [0, 0];
    for (let t = 0; t < 10; t += 1 / 60) { const v = t < 0.5 ? quien(3) : quien(40); l.forEach((g, i) => { g.actualizar(campo, v, false, 1 / 60); alto[i] = Math.max(alto[i]!, g.cuerpo.pos[1]); }); }
    expect(Math.min(...alto)).toBeGreaterThan(17); expect(par.vuela).toBe(false); for (const g of l) expect(g.cuerpo.pos[1]).toBeLessThan(12.5);
  });
  it('la salamandra se prende, y si uno se queda quieto se apaga', () => { const l = new Salamandra([...casa], casa); expect(vivir(l, quien(4, caminar), 1.5)).toContain('arde'); expect(l.nivel).toBe(1); vivir(l, quien(4), 6); expect(l.manso).toBe(true); expect(l.nivel).toBeLessThan(0.2); });
  it('de noche duermen, y uno que pasa agachado no los despierta', () => { const l = new Ciervito([...casa], casa); vivir(l, quien(20), 1, true); expect(l.duerme).toBe(true); vivir(l, quien(2, { agachado: true }), 1, true); expect(l.duerme).toBe(true); vivir(l, quien(2, caminar), 0.2, true); expect(l.duerme).toBe(false); });
});
