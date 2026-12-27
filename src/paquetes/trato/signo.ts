import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';

const DURA = 2.2, ALTO = 1.25;
const guardados = new Map<string, THREE.CanvasTexture>();
/** El signo en un globito, como lo que alguien piensa. */
function textura(signo: string): THREE.CanvasTexture {
  let t = guardados.get(signo);
  if (t) return t;
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = c.height = 128;
  x.fillStyle = '#fff6e4'; x.strokeStyle = '#2e1d12'; x.lineWidth = 6;
  x.beginPath(); x.arc(64, 54, 46, 0.62 * Math.PI, 2.38 * Math.PI); x.lineTo(64, 122); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = signo === '♥' ? '#e8485c' : '#4a7fb5';
  x.font = '56px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(signo, 64, 58);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  guardados.set(signo, t);
  return t;
}
/** Sube un poco sobre la cabeza de alguien y se va. */
export class Signo {
  readonly objeto: THREE.Sprite;
  private seg = 0;
  constructor(signo: string, private de: () => Vec3) { this.objeto = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(signo), transparent: true, depthWrite: false, fog: false, toneMapped: false })); this.actualizar(0); }
  /** Devuelve false cuando ya se fue. */
  actualizar(dt: number): boolean {
    this.seg += dt;
    const [x, y, z] = this.de(), t = this.seg / DURA, k = Math.min(1, this.seg * 6), s = 0.42 * k * (1 + 0.25 * Math.sin(Math.min(1, this.seg * 4) * Math.PI));
    this.objeto.position.set(x, y + ALTO + t * 0.18, z);
    this.objeto.scale.set(s, s, 1);
    this.objeto.material.opacity = Math.min(1, (1 - t) * 4);
    return t < 1;
  }
  liberar(): void { this.objeto.material.dispose(); }
}
