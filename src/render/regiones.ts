import * as THREE from 'three';
import { DESDE, esquina, type Mundo, TROZO, TROZOS } from '../motor/mundo';
import { BYTES, geometriaDe } from './mallador';

/** Trozos de lado de una región, y metros desde los que se dibuja en una sola pieza. */
const LADO = 4;
export const LEJOS = 72;
/** Cuánto más tiene que alejarse para volver a unirse, y desde qué cercanía los trozos se arman en el momento. Más lejos, hasta tantos por cuadro. */
const VUELVE = 12, YA = 40, SUELTOS = 6;
/** Mirando desde más arriba que esto, no se ve nunca lo que mira para abajo y está más abajo. */
export const HONDO = 24;
/** Bloques a la redonda que tienen que tener tierra encima para que algo esté enterrado: si no, se lo podría ver por la boca de una cueva o bajo un saliente. */
const ENCIMA = 16;
/** Qué cara mira para abajo. */
const ABAJO = 3;
/** Metros que hay que moverse para volver a elegir qué se dibuja. */
const PASO = 2;
const ANCHO = LADO * TROZO;

/** Un trozo ya calculado. Sólo tiene malla mientras se dibuja suelto. */
interface Trozo { datos: Uint8Array<ArrayBuffer>; fondo: Int8Array; esfera: THREE.Sphere; malla: THREE.Mesh | null }
interface Region { x: number; z: number; trozos: Map<number, Trozo>; junta: THREE.Mesh | null; /** `junta` tiene todo lo de ahora. Puede no haber nada para dibujar. */ alDia: boolean; /** Se está dibujando por trozos. */ cerca: boolean }

/** Celdas de lado hasta las que se juntan caras iguales. Más grandes, la niebla y la luz se notarían estiradas. */
const JUNTAS = 8, CARA = BYTES * 4;
/** Caras de un trozo que todavía se pueden juntar con otras, por lugar y lado. */
const libres = new Map<number, number>();
/** Hace de varias caras seguidas e iguales una sola. El dibujo de cada bloque sale de la posición, así que se ve lo mismo. Devuelve cuántos bytes quedan. */
export function compactar(d: Uint8Array): number {
  const menor = (i: number, e: number) => Math.min(d[i + e]!, d[i + BYTES * 2 + e]!), clave = (c: number, x: number, y: number, z: number) => ((c * 128 + x) * 128 + y) * 128 + z;
  /** Si toda la cara tiene la misma sombra y el mismo cielo. Las rampas y los medios bloques, no se tocan. */
  const pareja = (i: number) => { for (let v = i + BYTES; v < i + CARA; v += BYTES) for (let b = 3; b < BYTES; b++) if (d[v + b] !== d[i + b]) return false; return d[i + 3]! < 6; };
  const igual = (i: number, j: number) => { for (let b = 3; b < BYTES; b++) if (d[i + b] !== d[j + b]) return false; return true; };
  libres.clear();
  for (let i = 0; i < d.length; i += CARA) if (pareja(i)) libres.set(clave(d[i + 3]!, menor(i, 0), menor(i, 1), menor(i, 2)), i);
  let n = 0;
  const p = [0, 0, 0];
  for (let i = 0; i < d.length; i += CARA) {
    const c = d[i + 3]!, x = menor(i, 0), y = menor(i, 1), z = menor(i, 2);
    let ancho = 1, largo = 1, u = 0, v = 0;
    if (pareja(i)) {
      if (libres.get(clave(c, x, y, z)) !== i) continue;
      u = ((c >> 1) + 1) % 3; v = ((c >> 1) + 2) % 3;
      p[0] = x; p[1] = y; p[2] = z;
      const pu = p[u]!, pv = p[v]!, en = (a: number, b: number) => { p[u] = pu + a; p[v] = pv + b; return clave(c, p[0]!, p[1]!, p[2]!); }, sirve = (a: number, b: number) => { const j = libres.get(en(a, b)); return j !== undefined && igual(i, j); };
      const topeU = JUNTAS - (pu % JUNTAS), topeV = JUNTAS - (pv % JUNTAS);
      while (ancho < topeU && sirve(ancho, 0)) ancho++;
      fila: while (largo < topeV) { for (let a = 0; a < ancho; a++) if (!sirve(a, largo)) break fila; largo++; }
      for (let a = 0; a < ancho; a++) for (let b = 0; b < largo; b++) libres.delete(en(a, b));
      const mu = menor(i, u), mv = menor(i, v);
      // Las ya usadas quedan atrás de `n`, o no se vuelven a leer.
      for (let k = 0; k < CARA; k += BYTES) {
        const su = d[i + k + u]! > mu ? ancho - 1 : 0, sv = d[i + k + v]! > mv ? largo - 1 : 0;
        for (let b = 0; b < BYTES; b++) d[n + k + b] = d[i + k + b]! + (b === u ? su : b === v ? sv : 0);
      }
    } else d.copyWithin(n, i, i + CARA);
    n += CARA;
  }
  return n;
}

/** Para cada columna de un trozo, hasta qué altura está enterrado: todas las de alrededor están tapadas más arriba. */
export function enterrado(m: Mundo, k: number): Int8Array {
  const [x0, z0] = esquina(k), L = TROZO + 2 * ENCIMA, filas = new Int8Array(TROZO * L), r = new Int8Array(TROZO * TROZO);
  const techo = new Int8Array(L);
  for (let b = 0; b < L; b++) {
    const z = z0 - ENCIMA + b;
    for (let a = 0; a < L; a++) { const x = x0 - ENCIMA + a; techo[a] = m.dentro(x, 0, z) ? m.cielo[m.columna(x, z)]! : -1; }
    for (let a = 0; a < TROZO; a++) { let n = 127; for (let i = a; i <= a + 2 * ENCIMA; i++) if (techo[i]! < n) n = techo[i]!; filas[a + TROZO * b] = n; }
  }
  for (let a = 0; a < TROZO; a++) for (let b = 0; b < TROZO; b++) { let n = 127; for (let i = b; i <= b + 2 * ENCIMA; i++) { const v = filas[a + TROZO * i]!; if (v < n) n = v; } r[a + TROZO * b] = n; }
  return r;
}

/** Lo que se junta de cada trozo: sus caras, la altura hasta la que está enterrada cada columna, y su esquina. */
export interface Parte { datos: Uint8Array; fondo: Int8Array; esquina: readonly [x: number, z: number] }
/** Junta varios trozos en uno, sin lo que de lejos no se ve. */
export function unir(partes: readonly Parte[]): THREE.BufferGeometry | null {
  const x0 = Math.min(...partes.map((p) => p.esquina[0])), z0 = Math.min(...partes.map((p) => p.esquina[1]));
  const datos = new Uint8Array(partes.reduce((n, p) => n + p.datos.length, 0));
  let n = 0;
  for (const { datos: d, fondo, esquina: [x, z] } of partes) {
    const dx = x - x0, dz = z - z0, empieza = n;
    for (let i = 0; i < d.length; i += CARA) {
      const y = Math.max(d[i + 1]!, d[i + 9]!, d[i + 17]!, d[i + 25]!);
      if (y <= HONDO) {
        if ((d[i + 3]! & 15) === ABAJO) continue;
        const a = Math.min(d[i]!, d[i + 16]!, TROZO - 1), b = Math.min(d[i + 2]!, d[i + 18]!, TROZO - 1);
        if (y <= fondo[a + TROZO * b]!) continue;
      }
      for (let b = 0; b < CARA; b++) datos[n + b] = d[i + b]!;
      n += CARA;
    }
    n = empieza + compactar(datos.subarray(empieza, n));
    for (let v = empieza; v < n; v += BYTES) { datos[v]! += dx; datos[v + 2]! += dz; }
  }
  return n ? geometriaDe(datos.slice(0, n), [x0, z0]) : null;
}

/** El terreno ya armado. Lo cercano se dibuja por trozos y lo lejano por regiones: son muchas menos llamadas y la mitad de las caras. */
export class Regiones {
  readonly objeto = new THREE.Group();
  private regiones = new Map<number, Region>();
  private desde = new THREE.Vector3(Infinity, 0, 0);
  private hasta = 0;
  private juntas = false;
  /** Algo cambió, o quedó algo para el cuadro que viene. */
  private pendiente = true;

  constructor(private material: THREE.Material) {
    // Todo está en su lugar desde que se arma.
    this.objeto.updateMatrixWorld = () => {};
  }

  private de(k: number): Region {
    const [x, z] = esquina(k), a = Math.floor((x - DESDE) / ANCHO), b = Math.floor((z - DESDE) / ANCHO), id = a + TROZOS * b;
    let r = this.regiones.get(id);
    if (!r) this.regiones.set(id, (r = { x: DESDE + a * ANCHO, z: DESDE + b * ANCHO, trozos: new Map(), junta: null, alDia: false, cerca: false }));
    return r;
  }
  /** Metros en el suelo hasta la región de un trozo. */
  static lejos(k: number, x: number, z: number): number { const [a, b] = esquina(k); return hasta(DESDE + Math.floor((a - DESDE) / ANCHO) * ANCHO, DESDE + Math.floor((b - DESDE) / ANCHO) * ANCHO, x, z); }

  /** Cambia un trozo. Sin caras, lo saca. */
  poner(k: number, datos: Uint8Array<ArrayBuffer>, esfera: THREE.Sphere, fondo: Int8Array): void {
    const r = this.de(k), viejo = r.trozos.get(k);
    if (viejo) { this.soltar(viejo); r.trozos.delete(k); }
    if (datos.length) r.trozos.set(k, { datos, fondo, esfera, malla: null });
    // La vieja se sigue viendo hasta que esté la nueva.
    r.alDia = false;
    this.pendiente = true;
  }
  private soltar(t: Trozo): void { if (t.malla) { this.objeto.remove(t.malla); t.malla.geometry.dispose(); t.malla = null; } }
  vaciar(): void {
    for (const r of this.regiones.values()) { for (const t of r.trozos.values()) t.malla?.geometry.dispose(); r.junta?.geometry.dispose(); }
    this.regiones.clear();
    this.objeto.clear();
    this.pendiente = true;
  }

  /**
   * Elige qué se dibuja desde `ojo`. `juntas`: si lo lejano puede ir unido. `faltan`: los trozos que todavía no se calcularon, para no unir una
   * región incompleta. `conTiempo`: si en este cuadro se puede unir una.
   */
  actualizar(ojo: THREE.Vector3, hastaDonde: number, juntas: boolean, faltan: ReadonlySet<number>, conTiempo: boolean): void {
    if (!this.pendiente && hastaDonde === this.hasta && juntas === this.juntas && this.desde.distanceTo(ojo) < PASO) return;
    this.desde.copy(ojo); this.hasta = hastaDonde; this.juntas = juntas;
    this.pendiente = false;
    let unidas = conTiempo ? 1 : 0, sueltos = SUELTOS;
    for (const r of this.regiones.values()) {
      const d = hasta(r.x, r.z, ojo.x, ojo.z);
      if (d >= hastaDonde) { if (r.junta) r.junta.visible = false; for (const t of r.trozos.values()) this.soltar(t); r.cerca = false; continue; }
      if (juntas && d > (r.cerca ? LEJOS + VUELVE : LEJOS)) {
        if (!r.alDia) { if (this.completa(r, faltan) && unidas-- > 0) this.juntar(r); else this.pendiente = true; }
        // Mientras tanto queda lo que se estaba viendo.
        if (!r.alDia) { if (r.junta) r.junta.visible = !r.cerca; continue; }
        if (r.junta) r.junta.visible = true;
        for (const t of r.trozos.values()) this.soltar(t);
        r.cerca = false;
        continue;
      }
      let falta = false;
      for (const [, t] of r.trozos) if (!t.malla) { if (d > YA && sueltos-- <= 0) { falta = true; break; } this.armar(t); }
      if (falta) this.pendiente = true;
      // Lo unido se saca recién cuando están todos los trozos.
      const lista = !falta || !r.junta;
      if (r.junta) r.junta.visible = !lista;
      for (const t of r.trozos.values()) if (t.malla) t.malla.visible = lista;
      r.cerca = lista;
    }
  }
  private armar(t: Trozo): void {
    const k = t.datos, g = geometriaDe(k, [t.esfera.center.x - TROZO / 2, t.esfera.center.z - TROZO / 2]), m = (t.malla = new THREE.Mesh(g, this.material));
    g.boundingSphere = t.esfera;
    m.castShadow = m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    this.objeto.add(m);
  }
  private completa(r: Region, faltan: ReadonlySet<number>): boolean {
    if (!faltan.size) return true;
    const a = (r.x - DESDE) / TROZO, b = (r.z - DESDE) / TROZO;
    for (let i = 0; i < LADO; i++) for (let j = 0; j < LADO; j++) if (a + i < TROZOS && b + j < TROZOS && faltan.has(a + i + TROZOS * (b + j))) return false;
    return true;
  }
  private juntar(r: Region): void {
    if (r.junta) { this.objeto.remove(r.junta); r.junta.geometry.dispose(); r.junta = null; }
    r.alDia = true;
    const g = r.trozos.size ? unir([...r.trozos].map(([k, { datos, fondo }]) => ({ datos, fondo, esquina: esquina(k) }))) : null;
    if (!g) return;
    const caja = new THREE.Box3();
    for (const { esfera: { center: c, radius } } of r.trozos.values()) { caja.expandByPoint(new THREE.Vector3(c.x - TROZO / 2, c.y - radius, c.z - TROZO / 2)); caja.expandByPoint(new THREE.Vector3(c.x + TROZO / 2, c.y + radius, c.z + TROZO / 2)); }
    g.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
    const m = (r.junta = new THREE.Mesh(g, this.material));
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    this.objeto.add(m);
  }
}
/** Metros en el suelo desde un punto hasta la región de esa esquina: 0 adentro. */
function hasta(x0: number, z0: number, x: number, z: number): number { return Math.hypot(Math.max(x0 - x, 0, x - x0 - ANCHO), Math.max(z0 - z, 0, z - z0 - ANCHO)); }
