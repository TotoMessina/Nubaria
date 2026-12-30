import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { FOV } from '../../render/render';
import { BRUMINA, COMETA, FAROLITO, LUNA, MANTA, type Captura } from './captura';
import type { Linea } from './linea';
import { cometa, luna } from './especiales';
import { alerta, brumina, bulto, corcho, farolito, manta } from './modelos';

const PUNTOS = 24, ONDAS = 3;
/** El hilo contrasta con la bruma, que es clara de día y oscura de noche. */
const DE_DIA = new THREE.Color('#3b3350'), DE_NOCHE = new THREE.Color('#fff3e2'), TENSA = new THREE.Color('#ff3b24');

/** La línea, el corcho, las ondas en la bruma y lo que viene enganchado. Todo sin niebla: si no, allá abajo no se vería. */
export class DibujoPesca {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, fog: false, emissive: '#ffffff', emissiveIntensity: 0.12 });
  private hilo = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUNTOS * 3), 3)), new THREE.LineBasicMaterial({ fog: false }));
  private corcho = new THREE.Mesh(corcho(), this.material);
  private alerta = new THREE.Mesh(alerta(), new THREE.MeshBasicMaterial({ color: '#ffc65c', fog: false }));
  private ondas = Array.from({ length: ONDAS }, () => new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })));
  private piezas = new Map<string, THREE.Mesh>();
  private seg = 0;
  /** Se agranda con cada roce y se apaga sola. */
  private agita = 0;

  constructor() {
    for (const [id, g] of [[BRUMINA, brumina()], [FAROLITO, farolito()], [MANTA, manta()], [COMETA, cometa()], [LUNA, luna()], ['', bulto()]] as const) this.piezas.set(id, new THREE.Mesh(g, this.material));
    this.objeto.add(this.hilo, this.corcho, this.alerta, ...this.ondas, ...this.piezas.values());
    this.objeto.traverse((o) => { o.frustumCulled = false; });
    this.objeto.visible = false;
  }
  agitar(k: number): void { this.agita = Math.max(this.agita, k); }

  actualizar(l: Linea, trae: Captura | null, camara: THREE.PerspectiveCamera, noche: boolean, dt: number, punta: Vec3 | null = null): void {
    this.objeto.visible = l.estado !== 'libre';
    if (l.estado === 'libre') return;
    this.seg += dt;
    this.agita = Math.max(0, this.agita - dt * 1.6);
    const pica = l.estado === 'pica', lucha = l.estado === 'lucha', posado = pica || l.estado === 'flota', s = this.seg;
    const fin = new THREE.Vector3(...l.punta), lejos = fin.distanceTo(camara.position);
    // Se agranda con la distancia: abajo de todo se tiene que ver.
    const tam = Math.max(0.3, lejos / 4.5);
    if (posado) fin.y += pica ? -0.1 * tam + Math.sin(s * 24) * 0.05 * tam : Math.sin(s * 2) * 0.04 * tam - this.agita * Math.abs(Math.sin(s * 13)) * 0.12 * tam;
    if (lucha) { const k = (l.tira ? 0.5 : 0.12) * Math.min(1, lejos / 8); fin.x += Math.sin(s * (l.tira ? 17 : 4)) * k; fin.z += Math.cos(s * (l.tira ? 14 : 3)) * k; }

    this.corcho.visible = !lucha;
    this.corcho.position.copy(fin);
    this.corcho.scale.setScalar(tam);
    this.corcho.rotation.set(Math.sin(s * 1.7) * 0.2, 0, Math.cos(s * 1.3) * 0.2 + (pica ? Math.sin(s * 20) * 0.5 : 0));
    this.alerta.visible = pica || (lucha && l.tira);
    this.alerta.position.copy(fin).y += tam * 0.42 + Math.abs(Math.sin(s * 9)) * tam * 0.08;
    this.alerta.scale.setScalar(tam * 1.1);
    (this.alerta.material as THREE.MeshBasicMaterial).color.set(lucha ? '#e02410' : '#ff8a00');
    this.ondas.forEach((o, i) => {
      const t = (s * (pica ? 1.4 : 0.45) + i / ONDAS) % 1;
      o.visible = posado;
      o.position.set(l.punta[0], l.punta[1], l.punta[2]);
      o.scale.setScalar(tam * (0.12 + t * (pica ? 0.75 : 0.35 + this.agita * 0.3)));
      (o.material as THREE.MeshBasicMaterial).opacity = (1 - t) * (pica ? 0.9 : 0.3 + this.agita * 0.5) * (noche ? 0.4 : 1);
    });
    const figura = lucha && trae ? this.piezas.get(trae.id) ?? this.piezas.get('')! : null;
    for (const p of this.piezas.values()) p.visible = p === figura;
    if (figura) {
      figura.position.copy(fin);
      // Colgado de la boca y coleteando.
      figura.scale.setScalar(Math.max(1.4, tam * 1.15) * Math.min(1, 0.35 + lejos / 7));
      figura.rotation.set(Math.sin(s * (l.tira ? 26 : 9)) * (l.tira ? 0.8 : 0.3), Math.atan2(camara.position.x - fin.x, camara.position.z - fin.z), -Math.PI / 2 + 0.5);
    }

    // Sale de la punta de la caña: la que va pegada a la cámara o, de afuera, la que lleva en la mano.
    const abre = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)), x = Math.min(0.5, 0.4 * camara.aspect);
    const cana = new THREE.Vector3((x + PUNTA[0]) * 0.2 * (abre / ABRE), PUNTA[1] * 0.2 * (abre / ABRE), PUNTA[2] * 0.2).applyQuaternion(camara.quaternion).add(camara.position);
    if (punta) cana.set(...punta);
    const comba = (lucha ? (1 - l.tension) * 0.02 : 0.035) * lejos, p = this.hilo.geometry.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < PUNTOS; i++) {
      const t = i / (PUNTOS - 1);
      v.lerpVectors(cana, fin, t);
      p.setXYZ(i, v.x, v.y - Math.sin(Math.PI * t) * t * comba, v.z);
    }
    p.needsUpdate = true;
    (this.hilo.material as THREE.LineBasicMaterial).color.lerpColors(noche ? DE_NOCHE : DE_DIA, TENSA, l.tension);
  }
}
/** Dónde queda la punta de la caña respecto de la cámara, con la pose "estocada" de render/mano.ts, y la apertura para la que vale. */
const PUNTA: Vec3 = [-0.08, -0.15, -1.18], ABRE = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
