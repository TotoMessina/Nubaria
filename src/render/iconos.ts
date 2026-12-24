import * as THREE from 'three';
import type { Registro } from '../motor/registro';
import { comunes, materialModelo } from './materiales';
import type { Modelos } from './modelos';

const ICONO = 96;

/** Una foto de cada objeto, para los menús. Se saca una sola vez. */
export class Iconos {
  private iconos = new Map<number, string>();
  private modelado = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private estudio: { escena: THREE.Scene; camara: THREE.OrthographicCamera; malla: THREE.Mesh; destino: THREE.WebGLRenderTarget } | null = null;

  constructor(private registro: Registro, private modelos: Modelos, private terreno: THREE.Material) {}

  de(gl: THREE.WebGLRenderer, num: number): string {
    const ya = this.iconos.get(num);
    if (ya) return ya;
    if (!this.estudio) {
      const escena = new THREE.Scene(), sol = new THREE.DirectionalLight('#fff2df', 4.2), malla = new THREE.Mesh();
      sol.position.set(1.2, 2, 2);
      malla.frustumCulled = false;
      escena.add(sol, new THREE.HemisphereLight('#dfeaf5', '#8a7c6c', 2.6), malla);
      this.estudio = { escena, malla, camara: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20), destino: new THREE.WebGLRenderTarget(ICONO, ICONO, { type: THREE.FloatType, samples: 4 }) };
      this.estudio.camara.position.z = 8;
    }
    const { escena, camara, malla, destino } = this.estudio, g = this.modelos.de(num), cubo = this.modelos.esCubo(num), largo = !!this.registro.def(num).herramienta;
    if (!cubo) g.computeBoundingSphere();
    const centro = cubo ? new THREE.Vector3(0.5, 0.5, 0.5) : g.boundingSphere!.center, radio = cubo ? 0.87 : g.boundingSphere!.radius;
    malla.geometry = g;
    malla.material = cubo ? this.terreno : this.modelado;
    const giro = largo ? new THREE.Euler(0.25, 0.5, -0.72) : new THREE.Euler(0.55, cubo ? -0.78 : 0.4, 0), k = (cubo ? 1 : 1.02) / radio;
    malla.scale.setScalar(k);
    malla.setRotationFromEuler(giro);
    malla.position.copy(centro.clone()).multiplyScalar(-k).applyEuler(giro);
    // La foto no depende de la hora ni de las lámparas que haya cerca.
    const { uHor, uCen, uLuces, uEncierro } = comunes, antes = [uHor.value.clone(), uCen.value.clone(), uLuces.value, uEncierro.value] as const;
    uHor.value.set(0.6, 0.66, 0.72); uCen.value.set(0.3, 0.38, 0.5); uLuces.value = uEncierro.value = 0;
    gl.setRenderTarget(destino);
    gl.render(escena, camara);
    const datos = new Float32Array(ICONO * ICONO * 4);
    gl.readRenderTargetPixels(destino, 0, 0, ICONO, ICONO, datos);
    gl.setRenderTarget(null);
    uHor.value.copy(antes[0]); uCen.value.copy(antes[1]); uLuces.value = antes[2]; uEncierro.value = antes[3];
    const lienzo = document.createElement('canvas'), c = lienzo.getContext('2d')!, img = new ImageData(ICONO, ICONO);
    lienzo.width = lienzo.height = ICONO;
    for (let y = 0; y < ICONO; y++) for (let x = 0; x < ICONO; x++) {
      const de = ((ICONO - 1 - y) * ICONO + x) * 4, a = (y * ICONO + x) * 4, alfa = datos[de + 3]!;
      for (let e = 0; e < 3; e++) { const v = Math.max(0, alfa ? datos[de + e]! / alfa : 0); img.data[a + e] = 255 * ((v * (1 + v * 0.12)) / (1 + v * 0.62)) ** (1 / 2.2) * 1.08; }
      img.data[a + 3] = 255 * alfa;
    }
    c.putImageData(img, 0, 0);
    const url = lienzo.toDataURL();
    this.iconos.set(num, url);
    return url;
  }
}
