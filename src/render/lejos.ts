import * as THREE from 'three';
import { materialModelo, materialPersona } from './materiales';

/** Desde cuántos metros una figura se dibuja como una sola pieza, y cuánto más cerca vuelve a la completa. */
const LEJOS = 26, VUELVE = 23 / 26;
/** La gente y los animales chicos se simplifican antes: a tantas veces su radio, pero nunca más cerca que `CERCA`. */
const VECES = 10, CERCA = 10;
/** Entre mucha gente, los más cercanos van completos y los demás se simplifican desde `APRETADOS` metros. Quien ya va completo tiene unos metros a favor, para que no cambien a cada rato. */
const COMPLETOS = 8, APRETADOS = 7.5, VENTAJA = 1.5;
/** Hasta dónde echan sombra las figuras de una sola pieza, y desde dónde la sombra de una completa sale de su versión sencilla: un punto de sombra es más grueso que la diferencia. */
const SOMBRA = 34, SOMBRA_SIMPLE = 5;
/** Metros entre un punto y otro de la figura simplificada: desde lejos es más o menos un punto de la pantalla. */
const PASO = 0.04;
/** Menos puntos de pantalla que esto, contando cuánto la borra la niebla, no se llega a distinguir. */
const MINIMO = 0.9;
/** Con menos piezas que éstas no vale la pena unirlas. */
const PIEZAS = 3;
/** Más grande que esto no es una figura: es un grupo con varias adentro. */
const GRANDE = 9;
/** Cada cuántos segundos se mira si cambiaron las figuras. */
const REPASO = 0.25;
/** Desde dónde se simplifica una figura de ese radio. */
export const desdeDonde = (radio: number): number => Math.min(LEJOS, Math.max(CERCA, radio * VECES));
/** La figura sencilla va con las piernas derechas: con la rodilla más doblada que al caminar (sentada, agachada), se queda completa hasta `LEJOS`. */
const doblada = (partes: Parte[]): boolean => partes.some((o) => !!o.userData.rodilla && (o.morphTargetInfluences?.[0] ?? 0) > 0.65);
const NADA = new THREE.Matrix4().makeScale(0, 0, 0);

/** Si algo de ese radio se nota a esa distancia. `porMetro`: puntos de pantalla que ocupa un metro a un metro. */
export const seDistingue = (radio: number, lejos: number, porMetro: number, niebla: number): boolean =>
  lejos <= radio * 2 || (radio * 2 * porMetro) / lejos * Math.exp(-((lejos / niebla) ** 1.7)) > MINIMO;

type Parte = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
/** Si se puede unir con otras: opaca, sin dibujo encima, sin luz propia y de forma fija. Una cara con `gestos` y una pierna que `dobla` también: de lejos van serias y derechas. */
export function seUne(o: THREE.Mesh): o is Parte {
  const m = o.material, p = o.geometry.getAttribute('position');
  return m instanceof THREE.MeshStandardMaterial && !m.transparent && !m.map && !m.alphaTest && m.fog && !m.wireframe
    && Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * m.emissiveIntensity <= 0.06
    && o.frustumCulled && !(o instanceof THREE.InstancedMesh) && !(o instanceof THREE.SkinnedMesh)
    && !!p && !!o.geometry.getAttribute('normal') && (p as THREE.BufferAttribute).version === 0 && (!o.geometry.morphAttributes.position || !!o.userData.gestos || !!o.userData.dobla);
}

/** Hacia cuál de los seis lados mira más. */
const lado = (a: number, b: number, c: number): number => { const x = Math.abs(a), y = Math.abs(b), z = Math.abs(c); return x > y && x > z ? (a > 0 ? 0 : 1) : y > z ? (b > 0 ? 2 : 3) : c > 0 ? 4 : 5; };

/** Si alguna pieza dice de qué material es cada punto (ver materias.ts): entonces la figura sencilla también lo dice. */
const deMateria = (partes: Parte[]): boolean => partes.some((o) => !!o.geometry.getAttribute('materia'));

/** Une varias piezas en una, juntando los puntos que están casi pegados. Cada punto recuerda de qué pieza es, así se sigue moviendo con ella. */
export function simplificar(partes: Parte[], paso = PASO): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], de: number[] = [], cuantos: number[] = [], idx: number[] = [], mat: number[] = [], conMateria = deMateria(partes), tam = new THREE.Vector3();
  partes.forEach((o, parte) => {
    const g = o.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'), t = g.getAttribute('materia'), usa = o.material.vertexColors && c, base = o.material.color;
    o.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), tam);
    const k = Math.max(Math.abs(tam.x), Math.abs(tam.y), Math.abs(tam.z)) / paso, celdas = new Map<string, number>(), lugar = new Int32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), d = n.getZ(i);
      // El anverso y el reverso de algo fino no se juntan: se anularían las caras.
      const clave = `${Math.round(x * k)},${Math.round(y * k)},${Math.round(z * k)},${lado(a, b, d)}`;
      let v = celdas.get(clave);
      if (v === undefined) { celdas.set(clave, (v = cuantos.length)); cuantos.push(0); pos.push(0, 0, 0); nor.push(0, 0, 0); col.push(0, 0, 0); de.push(parte); }
      cuantos[v]!++;
      pos[v * 3]! += x; pos[v * 3 + 1]! += y; pos[v * 3 + 2]! += z;
      nor[v * 3]! += a; nor[v * 3 + 1]! += b; nor[v * 3 + 2]! += d;
      col[v * 3]! += base.r * (usa ? c.getX(i) : 1); col[v * 3 + 1]! += base.g * (usa ? c.getY(i) : 1); col[v * 3 + 2]! += base.b * (usa ? c.getZ(i) : 1);
      // La materia es la del primer punto: mezclar metal con tela no da ninguna de las dos. Lo que no la trae, como los ojos, conserva al menos su brillo.
      if (conMateria && cuantos[v] === 1) { if (t) mat.push(t.getX(i), t.getY(i), t.getZ(i), t.getW(i)); else mat.push(0, 1 - o.material.roughness, 0, 0); }
      lugar[i] = v;
    }
    const total = g.index ? g.index.count : p.count, en = (i: number) => lugar[g.index ? g.index.getX(i) : i]!, alReves = o.matrixWorld.determinant() < 0;
    // Dos caras con las mismas tres puntas son la misma.
    const hechas = new Set<string>();
    for (let i = 0; i + 2 < total; i += 3) {
      const a = en(i), b = en(i + 1), d = en(i + 2);
      if (a === b || b === d || a === d) continue;
      const clave = [a, b, d].sort((x, y) => x - y).join();
      if (hechas.has(clave)) continue;
      hechas.add(clave);
      // Una pieza espejada tiene las caras al revés.
      if (alReves) idx.push(a, d, b); else idx.push(a, b, d);
    }
  });
  cuantos.forEach((n, v) => {
    const l = Math.hypot(nor[v * 3]!, nor[v * 3 + 1]!, nor[v * 3 + 2]!) || 1;
    for (let e = 0; e < 3; e++) { pos[v * 3 + e]! /= n; col[v * 3 + e]! /= n; nor[v * 3 + e]! /= l; }
  });
  const hueso = new Uint16Array(cuantos.length * 4), peso = new Uint8Array(cuantos.length * 4);
  de.forEach((parte, v) => { hueso[v * 4] = parte; peso[v * 4] = 255; });
  const junta = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(col, 3)).setAttribute('skinIndex', new THREE.BufferAttribute(hueso, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4, true)).setIndex(idx);
  if (conMateria) junta.setAttribute('materia', new THREE.BufferAttribute(new Uint8Array(mat.map((x) => Math.round(x * 255))), 4, true));
  return junta;
}

interface Figura {
  raiz: THREE.Object3D;
  todas: THREE.Mesh[];
  partes: Parte[];
  /** Todo lo que la define: si cambia, hay que unirla de nuevo. */
  firma: string;
  /** Radio alrededor del origen de `raiz`. */
  radio: number;
  /** Lo mismo, pero sólo del cuerpo: sin la frazada ni la sombrilla que lleva guardadas. */
  talla: number;
  lejos: boolean;
  /** Si es gente o un animal, que traen su material punto por punto. */
  viva: boolean;
  /** Hay mucha gente, y no es de los más cercanos. */
  sobra: boolean;
  unida: { clave: string; malla: THREE.SkinnedMesh; huesos: { matrixWorld: THREE.Matrix4 }[] } | null;
}

/** Dibuja las figuras lejanas (gente, animales, carros) con una sola llamada cada una, y saltea lo que no se distingue. No toca `visible`: eso es de cada paquete. */
export class Lejos {
  readonly objeto = new THREE.Group();
  private figuras = new Map<THREE.Object3D, Figura>();
  private espera = 0;
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }, 0.35);
  private persona = materialPersona();
  /** Las formas ya simplificadas: todas las gallinas del mismo color usan la misma. */
  private hechas = new Map<string, { forma: THREE.BufferGeometry; usos: number }>();
  private centro = new THREE.Vector3();
  /** Las que se ven completas pero echan la sombra de la sencilla. */
  private prestan: Figura[] = [];

  constructor(private objetos: THREE.Object3D) {
    // Lo escondido no se ve ni echa sombra: tampoco hace falta ubicarlo.
    objetos.updateMatrixWorld = (fuerza?: boolean) => { for (const o of objetos.children) if (o.visible) o.updateMatrixWorld(fuerza); };
  }

  vaciar(): void { for (const f of this.figuras.values()) this.soltar(f); this.figuras.clear(); this.espera = 0; }
  private soltar(f: Figura): void {
    if (f.unida) { this.objeto.remove(f.unida.malla); this.devolver(f.unida.clave); f.unida.malla.skeleton.dispose(); f.unida = null; }
    for (const m of f.todas) m.layers.enable(0);
  }

  private devolver(clave: string): void {
    const h = this.hechas.get(clave);
    if (h && !--h.usos) { h.forma.dispose(); this.hechas.delete(clave); }
  }

  /** `porMetro`: puntos de pantalla que ocupa un metro a un metro. `ojo`: desde dónde se mira. */
  actualizar(dt: number, ojo: THREE.Vector3, porMetro: number, niebla: number): void {
    if ((this.espera -= dt) <= 0) { this.espera = REPASO; this.repasar(ojo, porMetro, niebla); }
    let unir = 1;
    this.prestan.length = 0;
    for (const f of this.figuras.values()) {
      const seVe = this.alaVista(f.raiz), d = this.donde(f).distanceTo(ojo);
      if (seVe) {
        const antes = f.viva && !doblada(f.partes);
        f.lejos = d - (antes ? f.talla : f.radio) > (antes ? (f.sobra ? Math.min(APRETADOS, desdeDonde(f.talla)) : desdeDonde(f.talla)) : LEJOS) * (f.lejos ? VUELVE : 1);
      }
      // Unir una figura lleva unos milisegundos: una sola por cuadro.
      const presta = seVe && !f.lejos && f.viva && d > SOMBRA_SIMPLE && d < SOMBRA && !doblada(f.partes);
      if (seVe && (f.lejos || presta) && !f.unida && f.partes.length >= PIEZAS && unir-- > 0) this.unirla(f);
      if (!f.unida) continue;
      if (presta) this.prestan.push(f);
      const { malla, huesos } = f.unida, va = seVe && f.lejos;
      malla.visible = va && seDistingue(f.radio, d, porMetro, niebla);
      for (const p of f.partes) if (va) p.layers.disable(0); else p.layers.enable(0);
      if (!malla.visible && !presta) continue;
      malla.castShadow = d < SOMBRA;
      malla.boundingSphere!.center.copy(this.centro);
      f.partes.forEach((p, i) => { huesos[i]!.matrixWorld = this.alaVista(p, f.raiz) ? p.matrixWorld : NADA; });
    }
  }

  /** Rehace las sombras con `dibujar`, cambiando por un momento las figuras completas por las sencillas. A esta altura ya se eligió qué se ve, así que en la imagen no cambia nada. */
  conSombras(dibujar: () => void): void {
    const quietas: THREE.Mesh[] = [];
    for (const { unida, partes } of this.prestan) {
      if (!unida) continue;
      unida.malla.visible = true;
      for (const p of partes) if (p.castShadow) { p.castShadow = false; quietas.push(p); }
    }
    dibujar();
    for (const p of quietas) p.castShadow = true;
    for (const { unida } of this.prestan) if (unida) unida.malla.visible = false;
  }

  private donde(f: Figura): THREE.Vector3 { return f.raiz.parent === this.objetos ? this.centro.copy(f.raiz.position) : this.centro.setFromMatrixPosition(f.raiz.matrixWorld); }
  private alaVista(o: THREE.Object3D, hasta: THREE.Object3D = this.objetos): boolean {
    for (let x: THREE.Object3D | null = o; x; x = x.parent) { if (x === hasta) return true; if (!x.visible) return false; }
    return false;
  }

  private unirla(f: Figura): void {
    const huesos = f.partes.map((p) => ({ matrixWorld: p.matrixWorld })), paso = f.viva ? (PASO * desdeDonde(f.talla)) / LEJOS : PASO, clave = f.partes.map((p) => {
      const m = p.matrixWorld;
      return `${p.geometry.id},${p.material.color.getHex()},${m.getMaxScaleOnAxis().toFixed(2)},${m.determinant() < 0 ? 1 : 0},${p.material.vertexColors ? 1 : 0}`;
    }).join(';') + `|${paso.toFixed(3)}`;
    let h = this.hechas.get(clave);
    if (!h) this.hechas.set(clave, (h = { forma: simplificar(f.partes, paso), usos: 0 }));
    h.usos++;
    const malla = new THREE.SkinnedMesh(h.forma, f.viva ? this.persona : this.material);
    // Los puntos de cada pieza están en su propio lugar: alcanza con la matriz de la pieza.
    malla.bindMode = THREE.DetachedBindMode;
    malla.bind(new THREE.Skeleton(huesos as unknown as THREE.Bone[], huesos.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    malla.boundingSphere = new THREE.Sphere(new THREE.Vector3(), f.radio + 1);
    malla.receiveShadow = true;
    this.objeto.add(malla);
    f.unida = { clave, malla, huesos };
  }

  /** Busca figuras nuevas, suelta las que ya no están y rehace las que cambiaron. */
  private repasar(ojo: THREE.Vector3, porMetro: number, niebla: number): void {
    const hay = new Set<THREE.Object3D>();
    for (const o of this.objetos.children) if (o.visible) this.mirar(o, hay); else for (const r of this.figuras.keys()) if (this.dentro(r, o)) hay.add(r);
    for (const [r, f] of this.figuras) if (!hay.has(r)) { this.soltar(f); this.figuras.delete(r); }
    this.contar(ojo);
    // De lo que no se une, lo muy chico para la distancia tampoco se dibuja.
    for (const f of this.figuras.values()) {
      const unidas = new Set<THREE.Mesh>(f.unida ? f.partes : []);
      for (const m of f.todas) {
        if (unidas.has(m) || !m.frustumCulled || m instanceof THREE.InstancedMesh) continue;
        const d = this.centro.setFromMatrixPosition(m.matrixWorld).distanceTo(ojo), con = [m.material].flat().every((x) => (x as { fog?: boolean }).fog);
        const chica = con && !seDistingue(m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis(), d, porMetro, niebla);
        if (chica) m.layers.disable(0); else m.layers.enable(0);
      }
    }
  }
  /** Elige quiénes van completos cuando hay mucha gente cerca. */
  private contar(ojo: THREE.Vector3): void {
    const l: { f: Figura; d: number }[] = [];
    for (const f of this.figuras.values()) {
      if (!f.viva || !this.alaVista(f.raiz)) { f.sobra = false; continue; }
      const d = this.donde(f).distanceTo(ojo) - (f.sobra ? 0 : VENTAJA);
      if (d < LEJOS) l.push({ f, d }); else f.sobra = false;
    }
    l.sort((a, b) => a.d - b.d).forEach(({ f }, i) => { f.sobra = i >= COMPLETOS; });
  }
  private dentro(o: THREE.Object3D, de: THREE.Object3D): boolean { for (let x: THREE.Object3D | null = o; x; x = x.parent) if (x === de) return true; return false; }

  private mirar(raiz: THREE.Object3D, hay: Set<THREE.Object3D>): void {
    const todas: THREE.Mesh[] = [], p = new THREE.Vector3(), centro = new THREE.Vector3();
    raiz.updateWorldMatrix(true, true);
    centro.setFromMatrixPosition(raiz.matrixWorld);
    let radio = 0, talla = 0, firma = '';
    raiz.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const s = o.geometry.boundingSphere!, m = o.material as THREE.MeshStandardMaterial;
      const llega = p.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(centro) + s.radius * o.matrixWorld.getMaxScaleOnAxis();
      radio = Math.max(radio, llega);
      if (o.geometry.getAttribute('materia') && this.alaVista(o, raiz)) talla = Math.max(talla, llega);
      firma += `${o.id}:${o.geometry.id}:${m.id}:${m.color?.getHex() ?? ''}:${m.transparent ? 1 : 0};`;
      todas.push(o);
    });
    if (!todas.length) return;
    // Un grupo con varias figuras adentro se mira de a una.
    if (radio > GRANDE && !(raiz instanceof THREE.Mesh) && raiz.children.length > 1) { for (const o of raiz.children) if (o.visible) this.mirar(o, hay); return; }
    hay.add(raiz);
    const vieja = this.figuras.get(raiz);
    if (vieja?.firma === firma) { vieja.radio = Math.max(vieja.radio, radio); vieja.talla = Math.max(vieja.talla, talla); return; }
    if (vieja) this.soltar(vieja);
    const partes = todas.filter(seUne);
    this.figuras.set(raiz, { raiz, todas, partes, viva: deMateria(partes), firma, radio, talla, lejos: vieja?.lejos ?? false, sobra: vieja?.sobra ?? false, unida: null });
  }
}
