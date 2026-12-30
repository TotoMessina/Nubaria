import { BoxGeometry, type BufferGeometry } from 'three';
import { expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { AGARRES, brazo, comoSeLleva, manoDe, MUNECA, rueda, tieneMango } from '../src/render/brazo';
import { Modelos } from '../src/render/modelos';
import { ida, libre, mezclar, RUEDA } from '../src/render/poses';

const registro = crearRegistro(paquetes);

it('la mano y el brazo son livianos y la muñeca queda dentro de la mano', () => {
  const hechas: Record<string, BufferGeometry> = { ...Object.fromEntries(AGARRES.map((a) => [a, manoDe(a)])), brazo: brazo(), rueda: rueda(RUEDA.radio) };
  for (const [id, g] of Object.entries(hechas)) {
    expect(g.getAttribute('position').count / 3, id).toBeLessThan(9000);
    expect(Array.from(g.getAttribute('position').array).every(Number.isFinite), id).toBe(true);
  }
  for (const id of AGARRES) {
    const g = hechas[id]!, [x, y, z] = MUNECA[id];
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(x > min.x && x < max.x && y > min.y && y < max.y && z > min.z && z < max.z, id).toBe(true);
  }
});

it('la mano se cierra en las herramientas con mango y no en lo demás', () => {
  const con = (id: string) => tieneMango(registro.def(registro.num(id)).herramienta!.modelo());
  for (const id of ['herramientas:cincel', 'herramientas:garra', 'escarcha:lanza', 'hongos:maza', 'prisma:resonador', 'pesca:cana', 'gancho:gancho']) expect(con(id), id).toBe(true);
  // Un libro, por ejemplo, se sostiene de abajo.
  expect(tieneMango(new BoxGeometry(0.25, 0.34, 0.06, 4, 8, 1))).toBe(false);
});

it('cada cosa se agarra a su manera', () => {
  const m = new Modelos(registro), como = (id: string) => comoSeLleva(m.de(registro.num(id)));
  for (const [id, agarre] of Object.entries({ 'liquidos:balde-agua': 'asa', 'muebles:farol-mesa': 'asa', 'altura:farol': 'asa', 'supervivencia:flecha': 'pinza', 'altura:pluma': 'pinza', 'pueblo:anillo': 'pinza', 'estructuras:antorcha': 'puno', 'cocina:pizza': 'palma', 'jardin:baya': 'palma' })) expect(como(id).agarre, id).toBe(agarre);
  expect(como('cocina:pizza').chato).toBe(true);
  // El punto de donde se agarra queda pegado a la cosa.
  for (let n = 1; n < 4000; n++) {
    let d; try { d = registro.def(n); } catch { continue; }
    if (!d || m.esCubo(n)) continue;
    const g = m.de(n), { en } = comoSeLleva(g);
    g.computeBoundingBox();
    en.forEach((v, e) => { expect(v, d.id).toBeGreaterThan(g.boundingBox!.min.getComponent(e) - 0.03); expect(v, d.id).toBeLessThan(g.boundingBox!.max.getComponent(e) + 0.03); });
  }
});

it('los gestos salen de la pose de siempre y vuelven a ella', () => {
  expect([ida(0), ida(0.5), ida(1)]).toEqual([0, 1, 0]);
  const a = libre('planea', 1, 0.5, 0, 0), b = libre('crin', 1, 0.5, 0, 0);
  expect(mezclar(a, b, 0)).toEqual(a);
  mezclar(a, b, 1).pos.forEach((v, i) => expect(v).toBeCloseTo(b.pos[i]!));
});

it('las dos manos quedan sobre el borde del timón, doble para donde doble', () => {
  for (const vira of [-1, -0.4, 0, 1]) for (const lado of [1, -1] as const) {
    const { pos } = libre('timon', lado, 0.5, 0, vira);
    expect(Math.hypot(...pos.map((v, i) => v - RUEDA.pos[i]!))).toBeCloseTo(RUEDA.radio);
  }
  const [d, i] = [1, -1].map((l) => libre('timon', l as 1 | -1, 0.5, 0, 0).pos);
  expect(d![0]).toBeCloseTo(-i![0]);
  // Doblando a la derecha, la mano izquierda sube.
  expect(libre('timon', -1, 0.5, 0, 1).pos[1]).toBeGreaterThan(i![1]);
});
