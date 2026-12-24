import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { materialModelo } from '../../render/materiales';
import { giroDe, type Tipo } from './clases';
import { moviles } from './modelos';
import type { Puesta, Taller } from './taller';

/** Metros hasta los que se ven moverse. */
const LEJOS = 55;
type Movil = keyof typeof moviles;
const esMovil = (t: Tipo): t is Movil & Tipo => t in moviles;
/** Alto del punto rojo de las que tienen señal; el horno muestra el fuego en la boca. */
const PUNTO: Partial<Record<Tipo, number>> = { cable: 0.07, boton: 0.17, pisador: 0.09, luz: 0.56, paso: 0.56, llenado: 0.56, inversor: 0.3, embrague: 0.94 };

/** Las partes que giran o suben y bajan. Las iguales van en una sola llamada. */
export class DibujoMaquinas {
  readonly objeto = new THREE.Group();
  private mallas = new Map<string, THREE.InstancedMesh>();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private m = new THREE.Matrix4();
  private parte = new THREE.Matrix4();

  actualizar(j: Juego, t: Taller): void {
    const [x, y, z] = j.jugador.ojos, grupos = new Map<string, Puesta[]>(), hasta = Math.min(LEJOS, j.visibilidad);
    const sumar = (k: string, p: Puesta) => { const l = grupos.get(k); if (l) l.push(p); else grupos.set(k, [p]); };
    for (const p of t.piezas.values()) {
      if (Math.hypot(p.pos[0] - x, p.pos[1] - y, p.pos[2] - z) > hasta) continue;
      if (esMovil(p.tipo)) sumar(p.tipo, p);
      if (PUNTO[p.tipo] !== undefined && p.activa) sumar('senal', p);
      if (p.tipo === 'horno' && p.ritmo) sumar('fuego', p);
    }
    for (const [k, malla] of this.mallas) if (!grupos.has(k)) malla.count = 0;
    for (const [k, lista] of grupos) {
      const malla = this.malla(k, lista.length);
      lista.forEach((p, i) => malla.setMatrixAt(i, this.lugar(k, p)));
      malla.count = lista.length;
      malla.instanceMatrix.needsUpdate = true;
    }
  }

  private lugar(k: string, p: Puesta): THREE.Matrix4 {
    const { m, parte } = this, [x, y, z] = p.pos, f = p.fase;
    if (k === 'senal') return m.makeTranslation(x + 0.5, y + PUNTO[p.tipo]!, z + 0.5);
    m.makeRotationY(p.tipo === 'eje' ? (p.rumbo === 1 ? Math.PI / 2 : 0) : p.tipo === 'engranaje' ? 0 : giroDe(p.rumbo)).setPosition(x + 0.5, y, z + 0.5);
    const mover = (a: number, b: number, c: number) => m.multiply(parte.makeTranslation(a, b, c));
    switch (k) {
      case 'fuego': return mover(0, 0.3 + Math.sin(f * 9) * 0.015, 0.49).multiply(parte.makeScale(3.4, 2.2 + Math.sin(f * 13) * 0.3, 0.6));
      case 'cinta': return mover(0, 0, ((f * 1.7) % 0.25));
      case 'elevador': return mover(0, (f * 1.5) % 0.5, 0);
      case 'prensa': return mover(0, 0.6 - 0.17 * Math.max(0, Math.sin(f * 4)), 0);
      case 'taladro': return mover(0, -0.02 + Math.sin(f * 5) * 0.03, 0).multiply(parte.makeRotationY(f * 9));
      case 'sierra': return mover(0, 0.62, 0).multiply(parte.makeRotationY(Math.PI / 2)).multiply(parte.makeRotationZ(-f * 14));
      case 'cosechadora': return mover(0, 0.34, 0.42).multiply(parte.makeRotationX(f * 5));
      case 'molino': return mover(0, 0.5, 0.66).multiply(parte.makeRotationZ(f * 1.4));
      default:
        mover(0, 0.5, 0);
        if (p.tipo === 'eje' && p.rumbo === 2) m.multiply(parte.makeRotationX(Math.PI / 2));
        return m.multiply(parte.makeRotationZ(f * (k === 'rueda' ? 1.4 : 2.4)));
    }
  }

  private malla(k: string, hacen: number): THREE.InstancedMesh {
    const vieja = this.mallas.get(k);
    if (vieja && vieja.instanceMatrix.count >= hacen) return vieja;
    const luz = k === 'senal' || k === 'fuego';
    const geo = vieja?.geometry ?? (luz ? new THREE.BoxGeometry(0.12, 0.06, 0.12) : moviles[k as Movil]());
    const nueva = new THREE.InstancedMesh(geo, luz ? new THREE.MeshBasicMaterial({ color: k === 'fuego' ? '#ff9a3c' : '#ff4a30' }) : this.material, Math.max(16, hacen * 2));
    nueva.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    nueva.frustumCulled = false;
    nueva.castShadow = nueva.receiveShadow = !luz;
    if (vieja) { this.objeto.remove(vieja); vieja.dispose(); }
    this.objeto.add(nueva);
    this.mallas.set(k, nueva);
    return nueva;
  }
}
