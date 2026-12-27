import * as THREE from 'three';
import type { Vec3 } from '../../motor/tipos';

const ANCHO = 0.86, ALTO = 0.6;
const tabla = new THREE.BoxGeometry(ANCHO, ALTO, 0.06), cara = new THREE.PlaneGeometry(ANCHO - 0.08, ALTO - 0.08), disco = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 18).rotateX(Math.PI / 2);
const madera = new THREE.MeshLambertMaterial({ color: '#6d4a2e' }), oro = new THREE.MeshBasicMaterial({ color: '#f0c65a' });

/** Un cartel de madera contra la pared. Con monedas en la caja, una da vueltas arriba. */
export class Cartel {
  readonly objeto = new THREE.Group();
  private readonly lienzo = document.createElement('canvas');
  private readonly textura = new THREE.CanvasTexture(this.lienzo);
  private readonly pintura = new THREE.MeshLambertMaterial({ map: this.textura });
  private readonly moneda = new THREE.Mesh(disco, oro);
  private dice = '';

  constructor([x, y, z]: Vec3, [fx, fz]: readonly [number, number]) {
    this.lienzo.width = 256; this.lienzo.height = 172;
    this.textura.colorSpace = THREE.SRGBColorSpace;
    const frente = new THREE.Mesh(cara, this.pintura);
    frente.position.z = 0.032;
    this.moneda.position.set(0, 0.52, 0.1);
    this.objeto.add(new THREE.Mesh(tabla, madera), frente, this.moneda);
    this.objeto.position.set(x + 0.5 - fx * 0.45, y + 0.45, z + 0.5 - fz * 0.45);
    this.objeto.rotation.y = Math.atan2(fx, fz);
  }
  escribir(arriba: string, abajo: string, fondo: string): void {
    if (this.dice === arriba + abajo + fondo) return;
    this.dice = arriba + abajo + fondo;
    const c = this.lienzo.getContext('2d')!, { width: w, height: h } = this.lienzo;
    c.fillStyle = fondo; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#fff3d6'; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18);
    c.fillStyle = '#fff3d6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 44px "Trebuchet MS", sans-serif'; c.fillText(arriba, w / 2, h * 0.34, w - 36);
    c.font = 'bold 40px "Trebuchet MS", sans-serif'; c.fillText(abajo, w / 2, h * 0.68, w - 36);
    this.textura.needsUpdate = true;
  }
  actualizar(dt: number, hay: boolean): void { this.moneda.visible = hay; this.moneda.rotation.y += dt * 2.5; }
  liberar(): void { this.objeto.removeFromParent(); this.textura.dispose(); this.pintura.dispose(); }
}
