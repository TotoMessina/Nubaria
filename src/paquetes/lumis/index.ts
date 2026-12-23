import * as THREE from 'three';
import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Paquete } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';

const CANTIDAD = 16, ATRAE = 14, HUYE = 3;

interface Lumi { cuerpo: THREE.Group; hilos: THREE.Mesh[]; casa: THREE.Vector3; vel: THREE.Vector3; fase: number }

/**
 * Paquete de ejemplo: criaturas. Los lumis flotan cerca de su isla, son tímidos
 * y se acercan a quien lleve una lámpara en la mano.
 * Borrá esta carpeta y el juego sigue andando igual, sin lumis.
 */
export default {
  id: 'lumis',
  requiere: ['base'],
  instalar(r) {
    let lumis: Lumi[] = [], seg = 0;
    const meta = new THREE.Vector3(), jugador = new THREE.Vector3();
    r.sistema({
      id: 'lumis',
      iniciar(j) {
        lumis = Array.from({ length: j.islas.length ? CANTIDAD : 0 }, (_, i) => crear(j, i));
        j.render.objetos.add(...lumis.map((l) => l.cuerpo));
      },
      actualizar(j, dt) {
        seg += dt;
        jugador.set(...j.jugador.ojos);
        const conLampara = j.inventario.actual === j.registro.num('base:lampara') && j.inventario.cuenta(j.inventario.actual) > 0;
        for (const l of lumis) {
          const p = l.cuerpo.position, d = p.distanceTo(jugador), t = seg * 0.25 + l.fase;
          meta.set(l.casa.x + Math.cos(t) * 5, l.casa.y + Math.sin(t * 2.3) * 1.2, l.casa.z + Math.sin(t * 0.8) * 5);
          if (d < HUYE) meta.copy(p).sub(jugador).normalize().multiplyScalar(6).add(p);
          else if (conLampara && d < ATRAE) meta.copy(jugador);
          meta.sub(p).clampLength(0, d < HUYE ? 4 : 1.8);
          l.vel.lerp(meta, 1 - Math.exp(-dt * 2));
          const x = p.x + l.vel.x * dt, y = p.y + l.vel.y * dt, z = p.z + l.vel.z * dt;
          if (choca(j.mundo, x, y - 0.5, z, 0.3, 0.9)) l.vel.set(0, 1.5, 0); else p.set(x, y, z);
          if (choca(j.mundo, p.x, p.y - 0.5, p.z, 0.3, 0.9)) p.y += dt * 3; // le construyeron encima
          const pulso = Math.sin(seg * 3 + l.fase);
          l.cuerpo.scale.set(1 + pulso * 0.08, 1 - pulso * 0.1, 1 + pulso * 0.08);
          l.hilos.forEach((h, i) => { h.rotation.x = Math.sin(seg * 2 + i + l.fase) * 0.3; });
        }
      },
    });
  },
} satisfies Paquete;

function crear(j: Juego, i: number): Lumi {
  const isla = j.islas[i % j.islas.length]!, a = i * 2.4, x = isla.x + Math.cos(a) * isla.r * 0.5, z = isla.z + Math.sin(a) * isla.r * 0.5;
  const casa = new THREE.Vector3(x, Math.max(isla.y, j.mundo.cima(Math.floor(x), Math.floor(z))) + 4, z);
  const tono = i % 2 ? '#d8a9bd' : '#a9cfc6', cuerpo = new THREE.Group();
  const campana = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), materialModelo({ color: tono, emissive: tono, emissiveIntensity: 0.5, transparent: true, opacity: 0.72, roughness: 0.3, side: THREE.DoubleSide }));
  const hilos = [0, 1, 2, 3].map((k) => {
    const g = new THREE.BoxGeometry(0.05, 0.5, 0.05).translate(0, -0.25, 0);
    const h = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff3e2' }));
    h.position.set(Math.cos(k * 1.57) * 0.2, 0, Math.sin(k * 1.57) * 0.2);
    return h;
  });
  cuerpo.add(campana, ...hilos);
  cuerpo.position.copy(casa);
  return { cuerpo, hilos, casa, vel: new THREE.Vector3(), fase: i * 1.7 };
}
