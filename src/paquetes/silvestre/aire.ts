import * as THREE from 'three';
import { comunes } from '../../render/materiales';
import type { Aire } from './sectores';

/** Cuántas motas hay como mucho, y el tamaño del lugar donde están: sigue a quien juega. */
const MOTAS = 260, CAJA = [34, 15, 34] as const;
const CABEZA = 'precision highp float;\n';
/** Lo que flota en el aire de cada lugar. Se mueve solo en la placa: por cuadro no se recalcula nada. */
export class Flota {
  readonly objeto: THREE.Points;
  private u = { uSeg: comunes.uSeg, uOjo: { value: new THREE.Vector3() }, uCorre: { value: new THREE.Vector3() }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uMece: { value: 0 }, uTam: { value: 0 }, uAlfa: { value: 0 }, uTitila: { value: 0 }, uPetalo: { value: 0 }, uLuz: { value: 1 }, uPx: { value: 1 } };
  private actual: Aire | null = null;
  private fuerza = 0;
  constructor() {
    const pos = new Float32Array(MOTAS * 3), g = new THREE.BufferGeometry();
    for (let i = 0; i < MOTAS; i++) CAJA.forEach((l, e) => { pos[i * 3 + e] = Math.random() * l; });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.objeto = new THREE.Points(g, new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `${CABEZA}in vec3 position;uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uOjo,uCorre,uA,uB;uniform float uSeg,uMece,uTam,uAlfa,uTitila,uPx;out vec4 k;out float g;
        const vec3 L=vec3(${CAJA.map((v) => v.toFixed(1)).join()});
        void main(){float r=fract(position.x*7.31+position.z*3.17),q=fract(position.y*5.77+position.x*1.93);
        vec3 p=position+uCorre*uSeg*(.6+.8*r);p.x+=sin(uSeg*(.5+r)+q*6.28)*uMece;p.z+=cos(uSeg*(.4+q)+r*6.28)*uMece;p.y+=sin(uSeg*(.7+q)+r*9.)*uMece*.35;
        vec3 d=mod(p-uOjo+L*.5,L)-L*.5,b=abs(d)/(L*.5);
        // Se borran al llegar a la orilla, así no se las ve saltar de un lado al otro, y pegadas a la cara tampoco van.
        float a=uAlfa*(1.-smoothstep(.75,1.,max(b.x,max(b.y,b.z))))*smoothstep(.6,1.8,length(d))*mix(1.,pow(.5+.5*sin(uSeg*(1.+2.*q)+r*40.),2.),uTitila);
        g=uSeg*(1.+2.*r)*(q>.5?1.:-1.)+r*6.28;k=vec4(mix(uA,uB,r),a);gl_Position=projectionMatrix*viewMatrix*vec4(uOjo+d,1.);gl_PointSize=a<.01?0.:clamp(uTam*(.7+.7*q)*uPx/gl_Position.w,1.5,40.);}`,
      fragmentShader: `${CABEZA}in vec4 k;in float g;out vec4 o;uniform float uLuz,uPetalo;
        void main(){vec2 p=gl_PointCoord-.5;float r=length(p),a=smoothstep(.5,.28,r);
        if(uPetalo>.5){float c=cos(g),s=sin(g);p=mat2(c,-s,s,c)*p;p.y/=.25+.3*abs(sin(g*.7));r=length(p)+p.x*.25;a=smoothstep(.5,.42,r);}
        if(a<.02)discard;o=vec4(k.rgb*uLuz,k.a*a);}`,
    }));
    this.objeto.frustumCulled = false; this.objeto.visible = false;
  }
  /** Para cambiar de un lugar a otro, primero se apagan unas y después se prenden las otras. */
  actualizar(dt: number, ojo: THREE.Vector3, aire: Aire | null, luz: number, alto: number): void {
    const { u } = this;
    if (aire !== this.actual) { this.fuerza = Math.max(0, this.fuerza - dt * 1.2); if (!this.fuerza) { this.actual = aire; if (aire) this.poner(aire); } } else this.fuerza = Math.min(1, this.fuerza + dt * 0.7);
    const a = this.actual;
    this.objeto.visible = !!a && this.fuerza > 0;
    if (!a) return;
    u.uOjo.value.copy(ojo); u.uAlfa.value = a.alfa * this.fuerza; u.uLuz.value = a.brilla ? 1.5 : luz; u.uPx.value = alto * 0.8;
  }
  private poner(a: Aire): void {
    const { u } = this;
    u.uCorre.value.set(a.corre, a.sube, a.corre * 0.35); u.uA.value.set(a.colores[0]); u.uB.value.set(a.colores[1]);
    u.uMece.value = a.mece; u.uTam.value = a.tam; u.uTitila.value = a.titila ?? 0; u.uPetalo.value = a.petalo ? 1 : 0;
    this.objeto.geometry.setDrawRange(0, Math.round(MOTAS * a.cuantas));
  }
}
