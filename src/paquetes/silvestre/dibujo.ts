import * as THREE from 'three';
import { comunes, LAMPARAS, retocar, RUIDO } from '../../render/materiales';
import { armar, type Cosa } from './formas';

/** Se mece con el viento, se achica antes de desaparecer y puede tener luz propia. */
function material(hasta: number): THREE.MeshStandardMaterial {
  return retocar(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78 }), 'silvestre', { ...comunes, uHasta: { value: hasta } }, [
    ['common', '@\nattribute vec2 vivo;uniform float uSeg,uViento,uHasta;varying vec3 vLugar;varying float vBrilla;'],
    ['begin_vertex', `@
      {transformed*=1.-smoothstep(.82,1.,distance(instanceMatrix[3].xyz,cameraPosition)/uHasta);
      vec3 l=(instanceMatrix*vec4(transformed,1.)).xyz;float o=sin(uSeg*1.6+l.x*.55+l.z*.4)+.5*sin(uSeg*3.7+l.x*1.7-l.z*1.3+l.y);
      transformed.x+=o*vivo.x*uViento;transformed.z+=o*.6*vivo.x*uViento;vLugar=l;vBrilla=vivo.y*(.88+.12*sin(uSeg*2.3+l.x*3.+l.z*5.));}`],
  ], [
    ['common', `@\nvarying vec3 vLugar;varying float vBrilla;${RUIDO}${LAMPARAS}`],
    ['color_fragment', '@\ndiffuseColor.rgb*=.8+.4*vn(vLugar*17.);'],
    ['emissivemap_fragment', '@\ntotalEmissiveRadiance+=diffuseColor.rgb*vBrilla;diffuseColor.rgb*=1.-.5*min(1.,vBrilla);'],
    ['aomap_fragment', '@\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*lamparas(vLugar,normalize((vec4(normal,0.)*viewMatrix).xyz));'],
  ]);
}
const materiales = new Map<number, THREE.MeshStandardMaterial>(), geometrias = new Map<Cosa, THREE.BufferGeometry>();
const de = (hasta: number) => { let m = materiales.get(hasta); if (!m) materiales.set(hasta, (m = material(hasta))); return m; };
const forma = (c: Cosa) => { let g = geometrias.get(c); if (!g) geometrias.set(c, (g = armar(c))); return g; };

/** Todas las iguales, en una sola llamada. */
export class Tanda {
  malla: THREE.InstancedMesh;
  n = 0;
  constructor(private grupo: THREE.Object3D, private cosa: Cosa, private hasta: number, private sombra: boolean, private cabe = 48) { this.malla = this.nueva(); }
  private nueva(): THREE.InstancedMesh {
    const m = new THREE.InstancedMesh(forma(this.cosa), de(this.hasta), this.cabe);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false;
    // Las chicas no echan sombra: no se nota y costaría dibujarlas dos veces.
    if (!this.sombra) { m.onBeforeShadow = () => { m.count = 0; }; m.onAfterShadow = () => { m.count = this.n; }; }
    this.grupo.add(m);
    return m;
  }
  sumar(matrices: Float32Array): void {
    const hacen = this.n * 16 + matrices.length;
    if (hacen > this.cabe * 16) { const vieja = this.malla; this.cabe = Math.ceil(hacen / 16) * 2; this.malla = this.nueva(); (this.malla.instanceMatrix.array as Float32Array).set((vieja.instanceMatrix.array as Float32Array).subarray(0, this.n * 16)); this.grupo.remove(vieja); vieja.dispose(); }
    (this.malla.instanceMatrix.array as Float32Array).set(matrices, this.n * 16);
    this.n += matrices.length / 16;
  }
  mostrar(): void { const { malla: m, n } = this; m.count = n; m.visible = n > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = n > 0; }
  liberar(): void { this.grupo.remove(this.malla); this.malla.dispose(); }
}
const o = new THREE.Object3D();
/** De lugar, giro y tamaño a matrices. */
export function matrices(l: readonly number[]): Float32Array {
  const m = new Float32Array((l.length / 5) * 16);
  for (let i = 0; i < l.length; i += 5) { o.position.set(l[i]!, l[i + 1]!, l[i + 2]!); o.rotation.set(0, l[i + 3]!, 0); o.scale.setScalar(l[i + 4]!); o.updateMatrix(); o.matrix.toArray(m, (i / 5) * 16); }
  return m;
}
