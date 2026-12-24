import * as THREE from 'three';
import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Paquete } from '../../motor/tipos';
import { Mariposa } from './mariposa';

const POR_GRUPO = 2, ATRAE = 14, HUYE = 3, DUERME = 100;

interface Lumi { cuerpo: THREE.Group; mariposas: Mariposa[]; casa: THREE.Vector3; vel: THREE.Vector3; fase: number }

/**
 * Paquete de ejemplo: criaturas. Los lumis son mariposas: andan de a dos cerca de su isla,
 * son tímidas y se acercan a quien lleve una lámpara en la mano.
 * Borrá esta carpeta y el juego sigue andando igual, sin lumis.
 */
export default {
  id: 'lumis',
  requiere: ['base'],
  instalar(r) {
    let lumis: Lumi[] = [], seg = 0;
    const meta = new THREE.Vector3(), jugador = new THREE.Vector3();
    r.ficha({ id: 'mariposa', capitulo: 'Animales', nombre: 'Mariposa', detalle: 'Es tímida, pero se acerca a quien lleva una lámpara en la mano.', pista: 'Todas las islas tienen un par. Llevá una lámpara en la mano.', figura: () => new Mariposa(0).objeto, lejos: 9 });
    r.sistema({
      id: 'lumis',
      iniciar(j) {
        lumis = j.islas.map((_, i) => crear(j, i));
        j.render.objetos.add(...lumis.map((l) => l.cuerpo));
      },
      actualizar(j, dt) {
        seg += dt;
        jugador.set(...j.jugador.ojos);
        const conLampara = j.inventario.actual === j.registro.num('base:lampara') && j.inventario.cuenta(j.inventario.actual) > 0;
        for (const l of lumis) {
          const p = l.cuerpo.position, d = p.distanceTo(jugador);
          if (!(l.cuerpo.visible = d < DUERME)) continue;
          const t = seg * 0.25 + l.fase;
          meta.set(l.casa.x + Math.cos(t) * 5, l.casa.y + Math.sin(t * 2.3) * 1.2, l.casa.z + Math.sin(t * 0.8) * 5);
          if (d < HUYE) meta.copy(p).sub(jugador).normalize().multiplyScalar(6).add(p);
          else if (conLampara && d < ATRAE) meta.copy(jugador);
          meta.sub(p).clampLength(0, d < HUYE ? 4 : 1.8);
          l.vel.lerp(meta, 1 - Math.exp(-dt * 2));
          const x = p.x + l.vel.x * dt, y = p.y + l.vel.y * dt, z = p.z + l.vel.z * dt;
          if (choca(j.mundo, x, y - 0.5, z, 0.3, 0.9)) l.vel.set(0, 1.5, 0); else p.set(x, y, z);
          if (choca(j.mundo, p.x, p.y - 0.5, p.z, 0.3, 0.9)) p.y += dt * 3; // le construyeron encima
          for (const x of l.mariposas) x.volar(dt, l.vel);
        }
      },
    });
  },
} satisfies Paquete;

function crear(j: Juego, i: number): Lumi {
  const isla = j.islas[i]!, a = i * 2.4, x = isla.x + Math.cos(a) * isla.r * 0.5, z = isla.z + Math.sin(a) * isla.r * 0.5;
  const casa = new THREE.Vector3(x, Math.max(isla.y, j.mundo.cima(Math.floor(x), Math.floor(z))) + 4, z);
  const cuerpo = new THREE.Group(), mariposas = Array.from({ length: POR_GRUPO }, (_, k) => new Mariposa(i + k));
  cuerpo.add(...mariposas.map((m) => m.objeto));
  cuerpo.position.copy(casa);
  cuerpo.name = 'mariposa';
  return { cuerpo, mariposas, casa, vel: new THREE.Vector3(), fase: i * 1.7 };
}
