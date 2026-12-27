import * as THREE from 'three';
import type { Registro } from '../motor/registro';
import { comunes, materialModelo } from './materiales';
import type { Modelos } from './modelos';

const ICONO = 96;

/** Una foto de cada objeto, para los menús. Se saca una sola vez. */
export class Iconos {
  private iconos = new Map<number, string>();
  private fotos = new Map<string, string>();
  private modelado = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private estudio: { escena: THREE.Scene; camara: THREE.OrthographicCamera; malla: THREE.Mesh; destino: THREE.WebGLRenderTarget } | null = null;

  constructor(private registro: Registro, private modelos: Modelos, private terreno: THREE.Material) {}

  /** Foto de una figura entera, por ejemplo un animal que mira hacia +z. */
  figura(gl: THREE.WebGLRenderer, id: string, hacer: () => THREE.Object3D): string {
    const ya = this.fotos.get(id);
    if (ya) return ya;
    const { escena, malla } = this.preparar(), base = new THREE.Group(), objeto = hacer();
    objeto.position.set(0, 0, 0);
    base.add(objeto);
    const caja = new THREE.Box3().setFromObject(objeto), t = caja.getSize(new THREE.Vector3()), { center, radius } = caja.getBoundingSphere(new THREE.Sphere()), k = 1.25 / radius;
    // Los chatos, como los que vuelan con las alas abiertas, se miran más desde arriba.
    base.rotation.set(t.y < Math.max(t.x, t.z) * 0.45 ? 0.8 : 0.22, 0.85, 0);
    base.scale.setScalar(k);
    base.position.copy(center).multiplyScalar(-k).applyEuler(base.rotation);
    malla.visible = false;
    escena.add(base);
    const url = this.revelar(gl);
    escena.remove(base);
    malla.visible = true;
    this.fotos.set(id, url);
    return url;
  }

  /** Una figura que mira hacia +z y se apoya en y = 0, entera. A diferencia de las otras fotos, no se guarda. */
  retrato(gl: THREE.WebGLRenderer, objeto: THREE.Object3D, giro: number, ancho: number, alto: number, cara = false): HTMLCanvasElement {
    const { escena, malla } = this.preparar(), base = new THREE.Group(), destino = new THREE.WebGLRenderTarget(ancho, alto, { type: THREE.FloatType, samples: 4 });
    // Mide casi dos metros con sombrero.
    const medio = cara ? 0.27 : 1.02, mira = cara ? 0.6 : 0, camara = new THREE.OrthographicCamera((-medio * ancho) / alto, (medio * ancho) / alto, medio, -medio, 0.1, 20);
    camara.position.set(0, mira + (cara ? 0.1 : 0.35), 8);
    camara.lookAt(0, mira, 0);
    objeto.position.set(0, -0.94, 0);
    base.rotation.y = giro;
    base.add(objeto);
    malla.visible = false;
    escena.add(base);
    const c = this.tomar(gl, camara, destino);
    escena.remove(base);
    malla.visible = true;
    destino.dispose();
    return c;
  }

  private preparar() {
    if (!this.estudio) {
      const escena = new THREE.Scene(), sol = new THREE.DirectionalLight('#fff2df', 4.2), malla = new THREE.Mesh();
      sol.position.set(1.2, 2, 2);
      malla.frustumCulled = false;
      escena.add(sol, new THREE.HemisphereLight('#dfeaf5', '#8a7c6c', 2.6), malla);
      this.estudio = { escena, malla, camara: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20), destino: new THREE.WebGLRenderTarget(ICONO, ICONO, { type: THREE.FloatType, samples: 4 }) };
      this.estudio.camara.position.z = 8;
    }
    return this.estudio;
  }

  de(gl: THREE.WebGLRenderer, num: number): string {
    const ya = this.iconos.get(num);
    if (ya) return ya;
    const { malla } = this.preparar(), g = this.modelos.de(num), cubo = this.modelos.esCubo(num), largo = !!this.registro.def(num).herramienta;
    if (!cubo) g.computeBoundingSphere();
    const centro = cubo ? new THREE.Vector3(0.5, 0.5, 0.5) : g.boundingSphere!.center, radio = cubo ? 0.87 : g.boundingSphere!.radius;
    malla.geometry = g;
    malla.material = cubo ? this.terreno : this.modelado;
    const giro = largo ? new THREE.Euler(0.25, 0.5, -0.72) : new THREE.Euler(0.55, cubo ? -0.78 : 0.4, 0), k = (cubo ? 1 : 1.02) / radio;
    malla.scale.setScalar(k);
    malla.setRotationFromEuler(giro);
    malla.position.copy(centro.clone()).multiplyScalar(-k).applyEuler(giro);
    const url = this.revelar(gl);
    this.iconos.set(num, url);
    return url;
  }

  private revelar(gl: THREE.WebGLRenderer): string {
    const { camara, destino } = this.preparar(), foto = this.tomar(gl, camara, destino), lienzo = document.createElement('canvas'), c = lienzo.getContext('2d')!;
    lienzo.width = lienzo.height = ICONO;
    // Un filo oscuro y una sombra abajo: así se despega del fondo de la casilla. Se achica un poco para que entren.
    const m = 3, lado = ICONO - m * 2, filo = 'rgba(24,14,8,.55)';
    for (const [x, y] of [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]] as const) { c.shadowColor = filo; c.shadowBlur = 1; c.shadowOffsetX = x; c.shadowOffsetY = y; c.drawImage(foto, m, m - 1, lado, lado); }
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 4; c.shadowOffsetX = 0; c.shadowOffsetY = 3;
    c.globalCompositeOperation = 'destination-over'; c.drawImage(foto, m, m - 1, lado, lado);
    c.globalCompositeOperation = 'source-over'; c.shadowColor = 'transparent'; c.filter = 'saturate(1.14) contrast(1.07)'; c.drawImage(foto, m, m - 1, lado, lado);
    return lienzo.toDataURL();
  }

  private tomar(gl: THREE.WebGLRenderer, camara: THREE.Camera, destino: THREE.WebGLRenderTarget): HTMLCanvasElement {
    const { escena } = this.preparar(), { width: w, height: h } = destino;
    // La foto no depende de la hora ni de las lámparas que haya cerca.
    const { uHor, uCen, uLuces, uEncierro } = comunes, antes = [uHor.value.clone(), uCen.value.clone(), uLuces.value, uEncierro.value] as const;
    uHor.value.set(0.6, 0.66, 0.72); uCen.value.set(0.3, 0.38, 0.5); uLuces.value = uEncierro.value = 0;
    gl.setRenderTarget(destino);
    gl.render(escena, camara);
    const datos = new Float32Array(w * h * 4);
    gl.readRenderTargetPixels(destino, 0, 0, w, h, datos);
    gl.setRenderTarget(null);
    uHor.value.copy(antes[0]); uCen.value.copy(antes[1]); uLuces.value = antes[2]; uEncierro.value = antes[3];
    const lienzo = document.createElement('canvas'), c = lienzo.getContext('2d')!, img = new ImageData(w, h);
    lienzo.width = w; lienzo.height = h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const de = ((h - 1 - y) * w + x) * 4, a = (y * w + x) * 4, alfa = datos[de + 3]!;
      for (let e = 0; e < 3; e++) { const v = Math.max(0, alfa ? datos[de + e]! / alfa : 0); img.data[a + e] = 255 * ((v * (1 + v * 0.12)) / (1 + v * 0.62)) ** (1 / 2.2) * 1.08; }
      img.data[a + 3] = 255 * alfa;
    }
    c.putImageData(img, 0, 0);
    return lienzo;
  }
}
