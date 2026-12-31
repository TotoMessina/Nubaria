import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../motor/azar';
import { ALTO, esquina, TROZO, type Mundo } from '../motor/mundo';
import type { Registro } from '../motor/registro';
import { comunes, EPOCA, LAMPARAS, retocar, RUIDO } from './materiales';

const VECINOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
const SECO = new THREE.Color('#8a6a2c'), OTONO = new THREE.Color('#a8622a');

/** Metros hasta el centro del trozo desde los que alcanza con la versión simple del pasto y de las ramas. */
const PASTO_SIMPLE = 26, HOJAS_SIMPLES = 44;
/** Qué parte de las ramas se dibuja lejos, y cuál echa sombra: la de los bloques de la copa ya tapa casi todo. */
const RAMAS_LEJOS = 0.8, RAMAS_SOMBRA = 0.4;

/** Ramas de hojas sobre las copas y pasto sobre el suelo, que se mueven con el viento. */
export class Vegetacion {
  private hoja = materialVerde('hojas', { map: dibujarHojas(), alphaTest: 0.4 }, 'float mece=.05;transformed*=1.-.3*uEpoca.w;', `
    // Lo que no se ve se saltea antes de hacer las cuentas del color.
    if(diffuseColor.a<.4)discard;
    diffuseColor.rgb=hojaEpoca(diffuseColor.rgb,vLugar);
    {float arriba=(vec4(normalize(vNormal),0.)*viewMatrix).y;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9)*(.75+.5*vn(vLugar*3.)),nevado(vLugar)*smoothstep(.1,.75,arriba+vn(vLugar*1.7)-.5));}`);
  private pasto = materialVerde('pasto', { vertexColors: true }, 'float mece=position.y*position.y*1.1;transformed*=1.-smoothstep(.7,1.,distance((instanceMatrix*vec4(0,0,0,1)).xyz,cameraPosition)/uPasto);transformed.y*=1.-.45*uEpoca.w;vPunta=position.y;vMata=fract(sin(dot(floor(instanceMatrix[3].xz*16.),vec2(12.9898,78.233)))*4375.5453);', `
    diffuseColor.rgb=pastoEpoca(diffuseColor.rgb,vLugar);
    // En primavera, algunas matas tienen flores en las puntas.
    if(vMata<.16){vec3 flor=vMata<.05?vec3(.85,.8,.72):vMata<.09?vec3(.85,.58,.06):vMata<.125?vec3(.72,.16,.3):vec3(.3,.2,.68);diffuseColor.rgb=mix(diffuseColor.rgb,flor,uEpoca.x*smoothstep(.27,.3,vPunta));}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),nevado(vLugar)*(.35+.6*smoothstep(.05,.25,vPunta)));`);
  private ramo = ramoDeHojas(3);
  private ramoSimple = ramoDeHojas(2);
  private mata = mataDePasto(false);
  private mataSimple = mataDePasto(true);
  /** `sembrado`: ya se armó su pasto. El de un trozo lejano espera a que uno se acerque, porque no se llega a dibujar. */
  private mallas = new Map<number, { esfera: THREE.Sphere; sembrado: boolean; hojas?: THREE.InstancedMesh; pasto?: THREE.InstancedMesh }>();
  /** Por número de bloque: 1 si le crece pasto encima, 2 si le salen ramas. */
  private verdes: Uint8Array;

  private echa = true;
  /** Desde dónde y con qué alcance se eligió lo que se ve. */
  private desde: [x: number, z: number, hojas: number, pasto: number] = [Infinity, 0, 0, 0];

  /** Todo se pone una vez en su lugar y no se mueve más. */
  private grupo = new THREE.Group();

  constructor(private registro: Registro, escena: THREE.Scene) {
    this.verdes = Uint8Array.from(registro.bloques, (b) => (b?.follaje ? (b.follaje === 'hierba' ? 1 : 2) : 0));
    this.grupo.updateMatrixWorld = () => {};
    escena.add(this.grupo);
  }

  vaciar(): void { this.pelado = null; for (const k of [...this.mallas.keys()]) this.sacar(k); }
  /** Dónde no crece pasto aunque haya tierra, porque hay algo apoyado encima. */
  private pelado: ((x: number, z: number) => boolean) | null = null;
  pelar(f: (x: number, z: number) => boolean): void {
    this.pelado = f;
    for (const v of this.mallas.values()) { if (v.pasto) { this.grupo.remove(v.pasto); v.pasto.dispose(); delete v.pasto; } v.sembrado = false; }
    this.desde[0] = Infinity;
  }
  sacar(k: number): void {
    const v = this.mallas.get(k);
    for (const x of [v?.hojas, v?.pasto]) if (x) { this.grupo.remove(x); x.dispose(); }
    this.mallas.delete(k);
  }

  rehacer(m: Mundo, k: number, esfera: THREE.Sphere): void {
    this.sacar(k);
    this.mallas.set(k, { esfera, sembrado: false, hojas: this.brotar(m, k, esfera) });
    this.desde[0] = Infinity;
  }

  /** Las celdas de un trozo que tienen ramas, o pasto. */
  private buscar(m: Mundo, k: number, cual: number, ver: (x: number, y: number, z: number, num: number) => void): void {
    const [x0, z0] = esquina(k), { verdes } = this;
    for (let y = 0; y < ALTO; y++) for (let z = z0; z < z0 + TROZO; z++) for (let x = x0, celda = m.indice(x0, y, z); x < x0 + TROZO; x++, celda += ALTO) {
      const num = m.celdas[celda]!;
      if (verdes[num] === cual) ver(x, y, z, num);
    }
  }
  private armar(lista: number[][], esfera: THREE.Sphere, g: THREE.BufferGeometry, mat: THREE.Material, poner: (o: THREE.Object3D, c: THREE.Color, x: number, y: number, z: number, i: number) => void): THREE.InstancedMesh | undefined {
    if (!lista.length) return undefined;
    const malla = new THREE.InstancedMesh(g, mat, lista.length), o = new THREE.Object3D(), c = new THREE.Color();
    lista.forEach(([x, y, z, i, num], n) => {
      c.set(this.registro.def(num!).arriba);
      poner(o, c, x!, y!, z!, i!);
      o.updateMatrix();
      malla.setMatrixAt(n, o.matrix);
      malla.setColorAt(n, c);
    });
    malla.boundingSphere = esfera;
    malla.receiveShadow = true;
    this.grupo.add(malla);
    return malla;
  }

  private brotar(m: Mundo, k: number, esfera: THREE.Sphere): THREE.InstancedMesh | undefined {
    const hojas: number[][] = [];
    // Una rama por cada cara al aire, corrida hacia afuera: así se pierde la forma de cubo.
    this.buscar(m, k, 2, (x, y, z, num) => VECINOS.forEach(([a, b, c], i) => { if (!m.solido(x + a, y + b, z + c)) hojas.push([x, y, z, i, num]); }));
    // Mezcladas, así con las primeras alcanza para que la copa se vea pareja.
    const orden = new Map(hojas.map((h) => [h, hash2(h[0]!, h[2]!, h[1]! * 7 + h[3]!)]));
    hojas.sort((a, b) => orden.get(a)! - orden.get(b)!);
    const h = this.armar(hojas, esfera, this.ramo, this.hoja, (o, c, x, y, z, i) => {
      const a = hash2(x, z, y + i * 64), b = hash2(z, x, y + 99 + i * 64), [dx, dy, dz] = VECINOS[i]!;
      o.position.set(x + 0.5 + dx * 0.42 + (a - 0.5) * 0.4, y + 0.5 + dy * 0.34 + (b - 0.5) * 0.35, z + 0.5 + dz * 0.42 + (hash2(x, z, y + 7 + i) - 0.5) * 0.4);
      o.rotation.set((b - 0.5) * 0.7 + dy * 0.9, a * 6.28, 0);
      o.scale.setScalar(0.7 + b * 0.4);
      // El tono cambia de un árbol a otro, y un poco de una rama a otra.
      c.lerp(OTONO, Math.max(0, hash2(x >> 3, z >> 3, 5) - 0.55) * 1.5).multiplyScalar(0.8 + a * 0.45);
    });
    if (h) {
      h.castShadow = this.echa;
      const total = h.count;
      h.userData.total = total;
      h.onBeforeShadow = () => { h.userData.van = h.count; h.count = Math.ceil(total * RAMAS_SOMBRA); };
      h.onAfterShadow = () => { h.count = h.userData.van as number; };
    }
    return h;
  }

  private sembrar(m: Mundo, k: number, esfera: THREE.Sphere): THREE.InstancedMesh | undefined {
    const pasto: number[][] = [];
    this.buscar(m, k, 1, (x, y, z, num) => { if (!m.solido(x, y + 1, z)) for (let i = 0; i < 3; i++) if (!this.pelado?.(x + hash2(x, z, i + 11), z + hash2(x, z, i + 23))) pasto.push([x, y, z, i, num]); });
    return this.armar(pasto, esfera, this.mata, this.pasto, (o, c, x, y, z, i) => {
      const a = hash2(x, z, i + 11), b = hash2(x, z, i + 23), s = hash2(x, z, i + 41);
      o.position.set(x + a, y + 0.98, z + b);
      o.rotation.set(0, s * 6.28, 0);
      o.scale.set(0.8 + s * 0.5, 0.45 + hash2(x >> 2, z >> 2, 3) * 0.5 + s * 0.35, 0.8 + s * 0.5);
      c.lerp(SECO, Math.max(0, a * b * 1.6 - 0.25)).multiplyScalar(1 + s * 0.5);
    });
  }

  /** Si las ramas echan sombra. */
  sombra(si: boolean): void {
    this.echa = si;
    for (const { hojas } of this.mallas.values()) if (hojas) hojas.castShadow = si;
  }

  /** Lejos, el pasto no se dibuja; las hojas, hasta `hojasHasta`. */
  recortar(m: Mundo, x: number, z: number, hojasHasta: number): void {
    const pastoHasta = comunes.uPasto.value, [a, b, h, p] = this.desde;
    if (h === hojasHasta && p === pastoHasta && Math.hypot(a - x, b - z) < 1) return;
    this.desde = [x, z, hojasHasta, pastoHasta];
    for (const [k, v] of this.mallas) {
      const { esfera, hojas } = v, d = Math.hypot(esfera.center.x - x, esfera.center.z - z);
      if (!v.sembrado && d < pastoHasta + 12) { v.sembrado = true; v.pasto = this.sembrar(m, k, esfera); }
      if (v.pasto) { v.pasto.visible = d < pastoHasta + 12; v.pasto.geometry = d < PASTO_SIMPLE ? this.mata : this.mataSimple; }
      if (hojas) {
        const lejos = d > HOJAS_SIMPLES, total = hojas.userData.total as number;
        hojas.visible = d - esfera.radius < hojasHasta;
        hojas.geometry = lejos ? this.ramoSimple : this.ramo;
        hojas.count = lejos ? Math.ceil(total * RAMAS_LEJOS) : total;
      }
    }
  }
}

function materialVerde(clave: string, p: THREE.MeshStandardMaterialParameters, mece: string, pinta: string): THREE.MeshStandardMaterial {
  return retocar(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75, ...p }), clave, comunes, [
    ['common', '@\nuniform float uSeg,uViento,uPasto;uniform vec4 uEpoca;varying vec3 vLugar;varying float vPunta,vMata;'],
    ['begin_vertex', `@
      {${mece}vec3 l=(instanceMatrix*vec4(position,1.)).xyz;float o=sin(uSeg*1.6+l.x*.55+l.z*.4)+.5*sin(uSeg*3.7+l.x*1.7-l.z*1.3+l.y);
      transformed.x+=o*mece*uViento;transformed.z+=o*.6*mece*uViento;vLugar=l;}`],
  ], [
    ['common', `@\nvarying vec3 vLugar;varying float vPunta,vMata;uniform vec3 uSol,uSolCol;${RUIDO}${EPOCA}${LAMPARAS}`],
    ['color_fragment', `@${pinta}`],
    ['normal_fragment_maps', 'normal=normalize(vNormal);'],
    ['aomap_fragment', `@
      // A contraluz, las hojas dejan pasar el sol.
      {float c=pow(max(dot(normalize(vViewPosition),-normalize((viewMatrix*vec4(uSol,0.)).xyz)),0.),4.);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uSolCol*c*.55+lamparas(vLugar,vec3(0,1,0)));}`],
  ]);
}

/** Láminas cruzadas. De lejos alcanza con dos, apenas más grandes. */
function ramoDeHojas(laminas: 2 | 3): THREE.BufferGeometry {
  const lado = laminas === 3 ? 1.75 : 1.95;
  const g = mergeGeometries(Array.from({ length: laminas }, (_, i) => new THREE.PlaneGeometry(lado, lado).rotateX((i - (laminas - 1) / 2) * 0.45).rotateY((i / laminas) * Math.PI)));
  // La luz las toma como una copa redonda y no como láminas.
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).setY(p.getY(i) + 0.55).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** Una mata de ocho hojas. La simple tiene la mitad, más anchas y de un solo triángulo. */
function mataDePasto(simple: boolean): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  for (let i = 0; i < 8; i += simple ? 2 : 1) {
    const a = i * 2.4, r = 0.03 + (i % 4) * 0.055, alto = 0.26 + ((i * 7) % 5) * 0.05, w = simple ? 0.021 : 0.013, cx = Math.cos(a), cz = Math.sin(a), abre = 0.05 + (i % 3) * 0.05;
    const p = (t: number, s: number): number[] => [cx * (r + abre * t * t) - cz * w * s * (1 - t * 0.5), alto * t, cz * (r + abre * t * t) + cx * w * s * (1 - t * 0.5)];
    const punta = p(1, 0), b = [p(0, -1), p(0, 1), p(0.55, -1), p(0.55, 1)] as const;
    const caras: readonly (readonly [number[], number])[] = simple ? [[b[0], 0], [b[1], 0], [punta, 1]] : [[b[0], 0], [b[1], 0], [b[2], 0.55], [b[2], 0.55], [b[1], 0], [b[3], 0.55], [b[2], 0.55], [b[3], 0.55], [punta, 1]];
    for (const [v, t] of caras) {
      pos.push(...v); nor.push(cx * 0.25, 1, cz * 0.25); col.push(0.4 + t * 0.85, 0.4 + t * 0.85, 0.36 + t * 0.6);
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
}

/** Hojas sueltas con nervadura, en grises: el color lo pone cada bloque. */
function dibujarHojas(): THREE.Texture {
  const lienzo = document.createElement('canvas'), n = 512;
  lienzo.width = lienzo.height = n;
  const c = lienzo.getContext('2d')!;
  for (let i = 0; i < 210; i++) {
    const a = i * 2.39996, r = Math.sqrt(hash2(i, 1, 1)) * n * 0.44, l = 24 + hash2(i, 2, 1) * 20, tono = Math.round(95 + (i / 210) * 90 + hash2(i, 3, 1) * 65);
    c.save();
    c.translate(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r);
    c.rotate(hash2(i, 4, 1) * 6.28);
    c.fillStyle = `rgb(${tono},${tono},${Math.round(tono * 0.9)})`;
    c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * 0.1, -l * 0.62, l, 0); c.quadraticCurveTo(-l * 0.1, l * 0.62, -l, 0); c.fill();
    c.strokeStyle = `rgba(0,0,0,.28)`; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-l, 0); c.lineTo(l * 0.9, 0); c.stroke();
    c.restore();
  }
  const t = new THREE.CanvasTexture(lienzo);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
