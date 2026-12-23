import * as THREE from 'three';
import { bajarF, revelarF, subirF } from './shaders';
import { completa } from './texturas';

const NIVELES = 6;
const lienzo = (samples = 0, conFondo = false) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples, depthBuffer: conFondo });

/** Recibe la escena con toda su gama de luz y la convierte en la imagen final. */
export class Acabado {
  escena = lienzo(4, true);
  private niveles = Array.from({ length: NIVELES }, () => lienzo());
  private u = { uImg: { value: null as THREE.Texture | null }, uPaso: { value: new THREE.Vector2() }, uPrimero: { value: 0 } };
  private f = {
    uImg: { value: null as THREE.Texture | null }, uBrillo: { value: null as THREE.Texture | null }, uBajo: { value: null as THREE.Texture | null },
    uRayos: { value: new THREE.Vector3() }, uExpo: { value: 1 }, uTiempo: { value: 0 },
  };
  private bajar = completa(bajarF, this.u);
  private subir = completa(subirF, this.u, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  private revelar = completa(revelarF, this.f);

  medir(w: number, h: number, muestras: number): void {
    if (this.escena.samples !== muestras) {
      this.escena.dispose();
      this.escena = lienzo(muestras, true);
    }
    this.escena.setSize(w, h);
    this.niveles.forEach((n, i) => n.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
  }

  /** `sol`: posición en pantalla (0 a 1) y fuerza de los rayos. */
  dibujar(gl: THREE.WebGLRenderer, exposicion: number, sol: THREE.Vector3): void {
    const { u, f, niveles } = this, pase = (p: { dibujar(gl: THREE.WebGLRenderer): void }, de: THREE.WebGLRenderTarget, a: THREE.WebGLRenderTarget) => {
      u.uImg.value = de.texture; u.uPaso.value.set(1 / de.width, 1 / de.height);
      gl.setRenderTarget(a); p.dibujar(gl);
    };
    const limpia = gl.autoClear;
    gl.autoClear = false;
    niveles.forEach((n, i) => { u.uPrimero.value = i ? 0 : 1; pase(this.bajar, i ? niveles[i - 1]! : this.escena, n); });
    // Los rayos salen de una copia chica, antes de sumarle el resplandor.
    for (let i = NIVELES - 1; i > 1; i--) pase(this.subir, niveles[i]!, niveles[i - 1]!);
    f.uImg.value = this.escena.texture; f.uBrillo.value = niveles[1]!.texture; f.uBajo.value = niveles[0]!.texture;
    f.uExpo.value = exposicion; f.uRayos.value.copy(sol); f.uTiempo.value = (f.uTiempo.value + 0.137) % 1;
    gl.setRenderTarget(null);
    this.revelar.dibujar(gl);
    gl.autoClear = limpia;
  }
}
