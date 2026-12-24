import { BoxGeometry, type BufferGeometry } from 'three';
import { expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { brazo, MUNECA, palma, puno, tieneMango, vacia } from '../src/render/brazo';

const registro = crearRegistro(paquetes);

it('la mano y el brazo son livianos y la muñeca queda dentro de la mano', () => {
  const hechas: Record<string, BufferGeometry> = { vacia: vacia(), puno: puno(), palma: palma(), brazo: brazo() };
  for (const [id, g] of Object.entries(hechas)) {
    expect(g.getAttribute('position').count / 3, id).toBeLessThan(6000);
    expect(Array.from(g.getAttribute('position').array).every(Number.isFinite), id).toBe(true);
  }
  for (const id of ['vacia', 'puno', 'palma'] as const) {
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
