import * as THREE from 'three';
import { ALTO_CAUCE } from '../motor/canales';
import { altoDe, empuje, type DefLiquido } from '../motor/liquidos';
import { esquina, TROZO, trozoEn, type Mundo } from '../motor/mundo';
import type { Vec3 } from '../motor/tipos';
import { comunes, LAMPARAS, retocar, RUIDO } from './materiales';

const CARAS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const;

/** Agua: deja ver el fondo de frente y refleja el cielo de costado. Lo que corre lleva espuma. */
function materialLiquido(def: DefLiquido): THREE.MeshStandardMaterial {
  const brasa = !!def.brillo, clave = brasa ? 'brasa' : 'agua';
  return retocar(new THREE.MeshStandardMaterial({ color: def.color, transparent: !brasa, opacity: def.opacidad, roughness: brasa ? 0.9 : 0.09, side: THREE.DoubleSide, forceSinglePass: true }), clave, comunes, [
    ['common', '@\nattribute vec4 aCorre;varying vec4 vCorre;varying vec3 vLugar,vCara;'],
    ['begin_vertex', '@\nvCorre=aCorre;vLugar=(modelMatrix*vec4(position,1.)).xyz;vCara=normal;'],
  ], [
    ['common', `@\nvarying vec4 vCorre;varying vec3 vLugar,vCara;uniform mat3 normalMatrix;uniform vec3 uHor,uCen;uniform float uSeg;${RUIDO}${LAMPARAS}
      // Dos capas que se alternan mientras se deslizan: así la corriente no se estira.
      float capa(vec3 p,vec3 v,float e){float a=fract(uSeg*.5),b=fract(uSeg*.5+.5);return mix(vn((p-v*a*1.6)*e),vn((p-v*b*1.6)*e+17.),abs(a*2.-1.));}
      float onda(vec3 p,vec3 v){vec3 d=vec3(uSeg*.25,uSeg*.18,-uSeg*.2);return capa(p,v,2.6)*.5+vn(p*3.7+d)*.3+vn(p*8.3-d*1.7)*.2;}`],
    ['map_fragment', `
      vec3 corre=vCorre.xyz,Nw=normalize(vCara);if(!gl_FrontFacing)Nw=-Nw;float fuerza=length(corre);
      // Al caer, el dibujo se alarga hacia abajo.
      vec3 p=corre.y<-.5?vLugar*vec3(2.2,.45,2.2):vLugar;
      float o=onda(p,corre);vec2 e=vec2(.09,0);
      vec3 g=vec3(onda(p+e.xyy,corre),onda(p+e.yxy,corre),onda(p+e.yyx,corre))-o;g-=Nw*dot(g,Nw);
      Nw=normalize(Nw-g*(${brasa ? '1.4' : '.55'}+.9*fuerza));
      vec3 V=normalize(cameraPosition-vLugar);float roce=.03+.97*pow(1.-abs(dot(Nw,V)),5.);
      ${brasa ? `float veta=smoothstep(.36,.66,vn(p*1.3+corre*-uSeg*.35+vec3(uSeg*.05))*.6+o*.4);diffuseColor.rgb=mix(vec3(.05,.02,.015),diffuseColor.rgb,veta);`
        : `float espuma=smoothstep(.56,.8,o+(corre.y<-.5?.1:-.03))*fuerza*(corre.y<-.5?1.:.55);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,.95),espuma*.75);
      diffuseColor.a=mix(max(diffuseColor.a,roce),.92,espuma*.8);
      // Las cascadas se deshacen antes de llegar a la bruma.
      diffuseColor.a*=smoothstep(.5,11.,vLugar.y);`}`],
    ['normal_fragment_maps', 'normal=normalize(normalMatrix*Nw);'],
    ['emissivemap_fragment', brasa ? 'totalEmissiveRadiance+=diffuseColor.rgb*veta*2.6;' : '@'],
    ['aomap_fragment', `
      float cielo=mix(.3,1.,vCorre.w)*(1.-.9*uEncierro);reflectedLight.indirectDiffuse*=cielo;
      reflectedLight.directDiffuse*=mix(.25,1.,vCorre.w);reflectedLight.directSpecular*=vCorre.w;
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*lamparas(vLugar,Nw);
      ${brasa ? '' : `{vec3 R=reflect(-V,Nw);reflectedLight.indirectSpecular+=mix(uHor,uCen,clamp(R.y*1.4,0.,1.))*roce*cielo*step(-.1,R.y)/max(diffuseColor.a,.2);}`}`],
  ]);
}

interface Datos { pos: number[]; normal: number[]; corre: number[]; indices: number[] }

/** Las caras que se ven de un líquido, sólo con las celdas de esa lista y los canales de la otra. */
export function mallarLiquido(m: Mundo, celdas: readonly number[], cauces: readonly number[] = []): Datos {
  const d: Datos = { pos: [], normal: [], corre: [], indices: [] };
  const cara = (puntos: Vec3[], n: Vec3, corre: Vec3, luz: number) => {
    const k = d.pos.length / 3;
    for (const p of puntos) { d.pos.push(...p); d.normal.push(...n); d.corre.push(...corre, luz); }
    d.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (const i of cauces) {
    // Las esquinas tapan lo que sobra, así que alcanza con una cara que llegue hasta los lados abiertos.
    const [x, y, z] = m.posicion(i), { lados, corre } = m.cauces.get(i)!, h = y + ALTO_CAUCE, borde = (k: number) => (lados & (1 << k) ? 0 : 0.1);
    const x0 = x + borde(1), x1 = x + 1 - borde(0), z0 = z + borde(3), z1 = z + 1 - borde(2);
    cara([[x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]], [0, 1, 0], [corre[0] * 0.8, 0, corre[2] * 0.8], y >= m.techo[m.columna(x, z)]! ? 1 : 0);
  }
  for (const i of celdas) {
    const [x, y, z] = m.posicion(i), l = m.liquido(x, y, z)!, mismo = (a: number, b: number, c: number) => m.liquido(a, b, c)?.def === l.def;
    // Lo de adentro no se ve: un mar tiene miles de celdas así.
    if (mismo(x, y + 1, z) && mismo(x, y - 1, z) && CARAS.every(([a, , c]) => mismo(x + a, y, z + c))) continue;
    const v = empuje(m, x, y, z), luz = (a: number, c: number) => (!m.dentro(a, 0, c) || y >= m.techo[m.columna(a, c)]! ? 1 : 0), lleno = mismo(x, y + 1, z) || altoDe(m, x, y, z) === 1;
    /** El alto de cada esquina es el promedio de las celdas que la comparten: así no quedan escalones. */
    const alto = (ex: number, ez: number) => {
      if (lleno) return 1;
      let suma = 0, n = 0;
      for (const a of [x + ex - 1, x + ex]) for (const c of [z + ez - 1, z + ez]) {
        if (mismo(a, y, c)) { const h = altoDe(m, a, y, c); if (h === 1) return 1; suma += h; n++; } else if (!m.get(a, y, c)) n++;
      }
      return Math.max(0.04, suma / n);
    };
    const h = [[alto(0, 0), alto(0, 1)], [alto(1, 0), alto(1, 1)]] as const;
    if (!lleno) {
      const nx = (h[0][0] + h[0][1] - h[1][0] - h[1][1]) / 2, nz = (h[0][0] + h[1][0] - h[0][1] - h[1][1]) / 2, largo = Math.hypot(nx, 1, nz);
      cara([[x, y + h[0][0], z], [x, y + h[0][1], z + 1], [x + 1, y + h[1][1], z + 1], [x + 1, y + h[1][0], z]], [nx / largo, 1 / largo, nz / largo], v, luz(x, z));
    }
    if (y > 0 && !mismo(x, y - 1, z) && !m.cubo(x, y - 1, z)) cara([[x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]], [0, -1, 0], v, 0);
    for (const [dx, , dz] of CARAS) {
      if (mismo(x + dx, y, z + dz) || m.cubo(x + dx, y, z + dz)) continue;
      const a: [number, number] = dx ? [dx > 0 ? 1 : 0, dx > 0 ? 1 : 0] : [dz > 0 ? 0 : 1, dz > 0 ? 1 : 0], b: [number, number] = dx ? [a[0], 1 - a[1]] : [1 - a[0], a[1]];
      // Apenas adentro de su celda, para que no se mezcle con la cara de un vidrio o una escalera.
      const en = ([ex, ez]: [number, number], arriba: number): Vec3 => [x + ex - dx * 0.002, y + arriba, z + ez - dz * 0.002];
      cara([en(a, 0), en(b, 0), en(b, h[b[0] as 0 | 1][b[1] as 0 | 1]), en(a, h[a[0] as 0 | 1][a[1] as 0 | 1])], [dx, 0, dz], l.clase === 'cae' || !m.solido(x, y - 1, z) ? [0, -1, 0] : v, luz(x + dx, z + dz));
    }
  }
  return d;
}

/** Trozos por lado que se dibujan juntos: cada pedazo aparte le cuesta a la placa aunque sea un charco. */
const JUNTOS = 3;
const region = (k: number): number => { const [x, z] = esquina(k), [x0, z0] = esquina(0); return Math.floor((x - x0) / (TROZO * JUNTOS)) + 1000 * Math.floor((z - z0) / (TROZO * JUNTOS)); };

/** Dibuja los líquidos por trozos, aparte del terreno: así correr no obliga a rehacer los cubos. */
export class DibujoLiquidos {
  readonly objeto = new THREE.Group();
  /** Las caras de cada trozo, y las mallas y el centro de cada región. */
  private datos = new Map<number, Map<DefLiquido, Datos>>();
  private mallas = new Map<number, { l: THREE.Mesh[]; x: number; z: number }>();
  private materiales = new Map<DefLiquido, THREE.Material>();

  // Cada malla ya tiene los puntos en su lugar.
  constructor() { this.objeto.updateMatrixWorld = () => {}; }

  vaciar(): void { for (const k of [...this.mallas.keys()]) this.sacar(k); this.datos.clear(); }
  private sacar(k: number): void {
    for (const x of this.mallas.get(k)?.l ?? []) { this.objeto.remove(x); x.geometry.dispose(); }
    this.mallas.delete(k);
  }

  actualizar(m: Mundo, ojo: Vec3, hasta: number): void {
    const { liquidosSucios: sucios } = m;
    if (sucios.size) {
      const porTrozo = new Map<number, Map<DefLiquido, [celdas: number[], cauces: number[]]>>();
      for (const lista of [m.liquidos, m.cauces]) for (const i of lista.keys()) {
        const [x, y, z] = m.posicion(i), k = trozoEn(x, z);
        if (!sucios.has(k)) continue;
        const def = (m.liquido(x, y, z) ?? m.cauces.get(i)!).def, t = porTrozo.get(k) ?? new Map<DefLiquido, [number[], number[]]>();
        porTrozo.set(k, t);
        if (!t.has(def)) t.set(def, [[], []]);
        t.get(def)![lista === m.cauces ? 1 : 0].push(i);
      }
      const cambian = new Set<number>();
      for (const k of sucios) {
        const t = porTrozo.get(k);
        if (t) this.datos.set(k, new Map([...t].map(([def, [celdas, cauces]]) => [def, mallarLiquido(m, celdas, cauces)]))); else if (!this.datos.delete(k)) continue;
        cambian.add(region(k));
      }
      const junta = new Map<number, Map<DefLiquido, Datos[]>>();
      if (cambian.size) for (const [k, t] of this.datos) {
        const r = region(k);
        if (!cambian.has(r)) continue;
        const j = junta.get(r) ?? new Map<DefLiquido, Datos[]>();
        junta.set(r, j);
        for (const [def, d] of t) if (d.indices.length) { const l = j.get(def); if (l) l.push(d); else j.set(def, [d]); }
      }
      const lado = TROZO * JUNTOS, [x0, z0] = esquina(0);
      for (const r of cambian) {
        this.sacar(r);
        const j = junta.get(r);
        if (j?.size) this.mallas.set(r, { l: [...j].map(([def, l]) => this.malla(def, l)), x: x0 + ((r % 1000) + 0.5) * lado, z: z0 + (Math.floor(r / 1000) + 0.5) * lado });
      }
      sucios.clear();
    }
    for (const { l, x, z } of this.mallas.values()) {
      const cerca = Math.hypot(x - ojo[0], z - ojo[2]) < hasta + TROZO * JUNTOS * 0.75;
      for (const malla of l) malla.visible = cerca;
    }
  }
  private malla(def: DefLiquido, partes: Datos[]): THREE.Mesh {
    const unir = (que: 'pos' | 'normal' | 'corre') => { const a = new Float32Array(partes.reduce((n, d) => n + d[que].length, 0)); let en = 0; for (const d of partes) { a.set(d[que], en); en += d[que].length; } return a; };
    const indices: number[] = [], g = new THREE.BufferGeometry();
    let antes = 0;
    for (const d of partes) { for (const i of d.indices) indices.push(i + antes); antes += d.pos.length / 3; }
    g.setIndex(indices);
    g.setAttribute('position', new THREE.BufferAttribute(unir('pos'), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(unir('normal'), 3));
    g.setAttribute('aCorre', new THREE.BufferAttribute(unir('corre'), 4));
    let mat = this.materiales.get(def);
    if (!mat) this.materiales.set(def, (mat = materialLiquido(def)));
    const x = new THREE.Mesh(g, mat);
    x.receiveShadow = true;
    this.objeto.add(x);
    return x;
  }
}
