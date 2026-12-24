import * as THREE from 'three';
import { hash2 } from '../../motor/azar';
import type { Vec3 } from '../../motor/tipos';
import { rombo } from '../../render/piezas';
import { BRUMA } from '../pesca/aguas';
import { brillo, CAIDA, type Estrella } from './estrellas';

const FUGACES = 14, SALTAN = 10, CAPAS = 4;
const luz = (color: string, fuerza: number) => new THREE.Color(color).multiplyScalar(fuerza);
const brillante = (color: THREE.Color, extra: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, fog: false, transparent: true, depthWrite: false, ...extra });
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** Cola que nace en el origen y se afina hacia +y, transparente en la punta. */
function cola(radio: number, largo: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(radio * 0.1, radio, largo, 8, 6, true).translate(0, largo / 2, 0), p = g.getAttribute('position'), c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) c.set([1, 1, 1, (1 - p.getY(i) / largo) ** 1.6], i * 4);
  return g.setAttribute('color', new THREE.BufferAttribute(c, 4));
}

/** Una estrella: cae con su cola y después queda titilando en el piso, con un haz para ubicarla. */
class FiguraEstrella {
  readonly objeto = new THREE.Group();
  private nucleo: THREE.Mesh;
  private cola: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private haz: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  constructor(private e: Estrella) {
    const k = e.grande ? 1.8 : 1, color = e.grande ? '#9fd0ff' : '#ffe9b0';
    this.nucleo = new THREE.Mesh(rombo(), brillante(luz(color, 2.2)));
    this.nucleo.scale.setScalar(0.42 * k);
    this.cola = new THREE.Mesh(cola(0.3 * k, 16), brillante(luz(color, 1.6), { vertexColors: true, side: THREE.DoubleSide }));
    this.haz = new THREE.Mesh(cola(0.14 * k, e.grande ? 26 : 13), brillante(luz(color, 0.7), { vertexColors: true, side: THREE.DoubleSide }));
    this.objeto.add(this.nucleo, this.cola, this.haz);
    const d = new THREE.Vector3(...e.desde).sub(new THREE.Vector3(...e.pos)).normalize();
    this.cola.quaternion.setFromUnitVectors(ARRIBA, d);
    this.objeto.traverse((o) => { o.frustumCulled = false; });
  }
  actualizar(): void {
    const { e } = this, t = Math.min(1, e.seg / CAIDA), piso = t === 1, b = brillo(e), late = 1 + Math.sin(e.seg * 5) * 0.12;
    this.objeto.position.set(...(e.desde.map((v, i) => v + (e.pos[i]! - v) * t) as Vec3));
    if (piso) this.objeto.position.y += 0.45 + Math.sin(e.seg * 2) * 0.08;
    this.cola.visible = !piso;
    this.haz.visible = piso;
    this.haz.material.opacity = b * 0.55;
    this.nucleo.rotation.y = e.seg * 2;
    this.nucleo.scale.setScalar(0.42 * (e.grande ? 1.8 : 1) * (piso ? late * (0.35 + 0.65 * b) : 1.3));
  }
  liberar(): void { this.objeto.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}

/** Todo lo que se ve en las noches especiales. */
export class DibujoNoches {
  readonly objeto = new THREE.Group();
  private estrellas = new Map<Estrella, FiguraEstrella>();
  /** Fugaces de fondo: sólo adornan. */
  private fugaces = Array.from({ length: FUGACES }, () => new THREE.Mesh(cola(0.5, 26), brillante(luz('#dfe9ff', 1.2), { vertexColors: true, side: THREE.DoubleSide })));
  private mar = new THREE.Group();
  private uMar = { uSeg: { value: 0 }, uLuz: { value: 1 }, uOjo: { value: new THREE.Vector3() } };
  /** Luces que saltan de la bruma en la noche de pesca. */
  private peces = Array.from({ length: SALTAN }, (_, i) => new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 7).scale(0.45, 0.45, 1.5), brillante(luz(i % 3 ? '#6fe0cf' : '#c8b4ff', 1.5))));

  constructor() {
    const m = new THREE.ShaderMaterial({ uniforms: this.uMar, vertexShader: marV, fragmentShader: marF, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < CAPAS; i++) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), m);
      c.position.y = -i * 0.45;
      c.renderOrder = 20 + CAPAS - i;
      this.mar.add(c);
    }
    this.objeto.add(this.mar, ...this.fugaces, ...this.peces);
    this.objeto.traverse((o) => { o.frustumCulled = false; });
    this.ocultar();
  }
  private ocultar(): void { this.mar.visible = false; for (const o of [...this.fugaces, ...this.peces]) o.visible = false; }

  actualizar(q: { vivas: ReadonlySet<Estrella>; lluvia: boolean; marea: number; peces: boolean }, [ox, oy, oz]: Vec3, seg: number): void {
    for (const [e, f] of this.estrellas) if (!q.vivas.has(e)) { this.objeto.remove(f.objeto); f.liberar(); this.estrellas.delete(e); }
    for (const e of q.vivas) {
      let f = this.estrellas.get(e);
      if (!f) { this.estrellas.set(e, (f = new FiguraEstrella(e))); this.objeto.add(f.objeto); }
      f.actualizar();
    }
    this.fugaces.forEach((m, i) => {
      const t = seg * 0.32 + hash2(i, 1, 5) * 9, vez = Math.floor(t), k = (t - vez) * 3.2;
      m.visible = q.lluvia && k < 1;
      if (!m.visible) return;
      const a = hash2(i, vez, 1) * Math.PI * 2, r = 130 + hash2(i, vez, 2) * 60, b = a + 1.2 + hash2(i, vez, 3), d = new THREE.Vector3(Math.cos(b), 0.7, Math.sin(b)).normalize();
      m.position.set(ox + Math.cos(a) * r, oy + 45 + hash2(i, vez, 4) * 60, oz + Math.sin(a) * r).addScaledVector(d, -k * 60);
      m.quaternion.setFromUnitVectors(ARRIBA, d);
      m.material.opacity = Math.sin(k * Math.PI) * 0.8;
    });
    this.mar.visible = q.marea > BRUMA + 0.5;
    if (this.mar.visible) {
      this.mar.position.set(ox, q.marea, oz);
      this.uMar.uSeg.value = seg;
      this.uMar.uOjo.value.set(ox, oy, oz);
    }
    this.peces.forEach((m, i) => {
      const t = seg * 0.28 + hash2(i, 2, 7) * 9, vez = Math.floor(t), k = (t - vez) * 2.2;
      m.visible = q.peces && k < 1;
      if (!m.visible) return;
      const a = hash2(i, vez, 1) * Math.PI * 2, r = 22 + hash2(i, vez, 2) * 40, b = hash2(i, vez, 3) * Math.PI * 2;
      m.position.set(ox + Math.cos(a) * r + Math.sin(b) * k * 9, BRUMA + Math.sin(k * Math.PI) * 7, oz + Math.sin(a) * r + Math.cos(b) * k * 9);
      m.rotation.set(-Math.cos(k * Math.PI) * 1.1, b, 0, 'YXZ');
    });
  }
}

const marV = `varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const marF = `varying vec3 vP;uniform float uSeg;uniform vec3 uOjo;
float az(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*nz(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return v;}
void main(){
  vec2 p=vP.xz*.09+vec2(uSeg*.05,uSeg*.02)+vP.y*.13;float n=fbm(p+fbm(p*.7)*1.4),l=length(vP.xz-uOjo.xz);
  vec3 c=mix(vec3(.018,.022,.05),vec3(.11,.12,.2),smoothstep(.25,.8,n));
  // Casi transparente al lado de los ojos, para no cortar la vista de golpe al cruzarla.
  float a=(.45+.5*smoothstep(.2,.6,n))*smoothstep(260.,120.,l)*smoothstep(.1,1.6,length(vP-uOjo));
  gl_FragColor=vec4(c,a);
}`;
