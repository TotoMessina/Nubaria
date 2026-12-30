import * as THREE from 'three';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { en, esfera, miembro, paño, par, piel } from '../../render/animales';
import { brasa, entreTonos, ojazo, type Ojo } from '../../render/manto';
import { materialModelo } from '../../render/materiales';
import { unir } from '../../render/piezas';
import type { Fosa } from './plano';

export const VIDA = 60;
const TRAMOS = 16, PASO = 0.62;
/** Segundos que avisa antes de atacar, lo que dura la embestida y lo que descansa, y metros por segundo. */
const AVISA = 1.1, EMBISTE = 1.15, DESCANSA = 2.2, RONDA = 2.6, ATAQUE = 11, LUGAR = 4;
type Modo = 'ronda' | 'avisa' | 'embiste' | 'descansa';
export type Suceso = 'avisa' | 'muerde' | null;

/** ¿Está en la parte del mar que ella cuida? */
export const enFosa = ({ centro: [cx, cy, cz], radio }: Fosa, [x, y, z]: Readonly<Vec3>): boolean => Math.hypot(x - cx, z - cz) < radio * 1.1 && y < cy + 13 && y > cy - 4;

/** Cómo se mueve y pelea. No sabe nada de dibujo, así se puede probar. */
export class Anguila {
  readonly cuerpo: Vec3[];
  modo: Modo = 'ronda';
  vida = VIDA;
  enojada = false;
  private seg = 0;
  private resta = 1;
  private vel: Vec3 = [0, 0, 0];
  private rumbo: Vec3 = [1, 0, 0];
  private mordio = false;
  constructor(private m: Pick<Mundo, 'solido' | 'liquido'>, private sitio: Fosa) {
    const { centro: [x, y, z] } = sitio;
    this.cuerpo = Array.from({ length: TRAMOS }, (_, i): Vec3 => [x + sitio.radio * 0.5, y + 10, z - i * PASO]);
  }
  get cabeza(): Vec3 { return this.cuerpo[0]!; }
  private pasa([x, y, z]: Vec3): boolean {
    const { centro: [cx, cy, cz], radio } = this.sitio;
    return Math.hypot(x - cx, z - cz) < radio * 0.95 && y < cy + 13.5 && [[0.5, 0, 0], [-0.5, 0, 0], [0, 0.5, 0], [0, -0.5, 0], [0, 0, 0.5], [0, 0, -0.5]].every(([a, b, c]) => { const q = [Math.floor(x + a!), Math.floor(y + b!), Math.floor(z + c!)] as const; return !this.m.solido(...q) && !!this.m.liquido(...q); });
  }
  /** `presa` es el pecho de quien juega, o null si no está en la fosa. */
  actualizar(dt: number, presa: Vec3 | null): Suceso {
    this.seg += dt; this.resta -= dt;
    this.enojada = !!presa;
    const c = this.cabeza, { centro: [cx, cy, cz], radio } = this.sitio;
    let quiere: Vec3, suceso: Suceso = null;
    if (!presa && this.modo !== 'ronda') this.modo = 'ronda';
    if (presa && this.modo === 'ronda' && this.resta <= 0) { this.modo = 'avisa'; this.resta = AVISA; suceso = 'avisa'; }
    else if (this.modo === 'avisa' && this.resta <= 0) {
      const d = presa!.map((v, i) => v - c[i]!) as Vec3, l = Math.hypot(...d) || 1;
      this.rumbo = d.map((v) => v / l) as Vec3;
      this.modo = 'embiste'; this.resta = EMBISTE; this.mordio = false;
    } else if (this.modo === 'embiste' && this.resta <= 0) { this.modo = 'descansa'; this.resta = DESCANSA * (this.vida < VIDA / 2 ? 0.6 : 1); }
    else if (this.modo === 'descansa' && this.resta <= 0) { this.modo = 'ronda'; this.resta = 0.4; }
    if (this.modo === 'embiste') quiere = this.rumbo.map((v) => v * ATAQUE) as Vec3;
    else {
      // Da vueltas por arriba del barco; cuando va a atacar casi se queda quieta, apuntando.
      const a = Math.atan2(c[2] - cz, c[0] - cx) + 0.5, r = radio * 0.5, meta: Vec3 = [cx + Math.cos(a) * r, (presa && this.modo !== 'descansa' ? Math.max(cy + 4, Math.min(cy + 11, presa[1] + 1)) : cy + 9) + Math.sin(this.seg * 0.7) * 1.4, cz + Math.sin(a) * r];
      const d = (this.modo === 'avisa' ? presa! : meta).map((v, i) => v - c[i]!) as Vec3, l = Math.hypot(...d) || 1, v = this.modo === 'avisa' ? 0.7 : RONDA;
      quiere = d.map((k) => (k / l) * v) as Vec3;
      // Entre un ataque y otro se aparta, para que se la pueda ver venir.
      const e = presa ? (c.map((q, i) => q - presa[i]!) as Vec3) : null, lejos = e ? Math.hypot(...e) || 1 : 99;
      if (lejos < LUGAR) quiere = quiere.map((q, i) => q * 0.5 + (e![i]! / lejos) * RONDA * 1.4) as Vec3;
    }
    const k = 1 - Math.exp(-dt * (this.modo === 'embiste' ? 9 : 2.4));
    this.vel = this.vel.map((v, i) => v + (quiere[i]! - v) * k) as Vec3;
    for (const e of [0, 1, 2] as const) {
      const p: Vec3 = [...c];
      p[e] += this.vel[e] * dt;
      if (this.pasa(p) || !this.pasa(c)) c[e] = p[e];
      else { if (this.modo === 'embiste' && e !== 1) { this.modo = 'descansa'; this.resta = DESCANSA * 1.3; } this.vel[e] *= -0.4; if (e !== 1 && c[1] < cy + 11) this.vel[1] += dt * 14; }
    }
    // El resto del cuerpo sigue a la cabeza, con una onda.
    for (let i = 1; i < TRAMOS; i++) {
      const a = this.cuerpo[i - 1]!, b = this.cuerpo[i]!, d = b.map((v, n) => v - a[n]!) as Vec3, l = Math.hypot(...d) || 1;
      this.cuerpo[i] = a.map((v, n) => v + (d[n]! / l) * PASO) as Vec3;
      this.cuerpo[i]![1] += Math.sin(this.seg * 3 - i * 0.7) * 0.012;
    }
    if (this.modo === 'embiste' && presa && !this.mordio && Math.hypot(...presa.map((v, i) => v - c[i]!)) < 1.35) { this.mordio = true; suceso = 'muerde'; }
    return suceso;
  }
  /** Devuelve true si con ese golpe se terminó. */
  golpear(dano: number): boolean { this.vida = Math.max(0, this.vida - dano); return !this.vida; }
  get direccion(): Vec3 { return this.modo === 'avisa' || Math.hypot(...this.vel) < 0.05 ? this.rumbo : this.vel; }
}

const LOMO = '#2c5a54', PANZA = '#d3d6a2', CRESTA = 4;
/** Un tubo que se rehace en cada cuadro siguiendo los tramos, y una cabeza con la boca que se abre. */
export class FiguraAnguila {
  readonly objeto = new THREE.Group();
  private cabeza = new THREE.Group();
  private quijada: THREE.Mesh;
  private piel: THREE.Mesh;
  private lados = 16;
  private mat = materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.35);
  private ojos: THREE.MeshBasicMaterial;
  private golpeada = 0;
  constructor() {
    this.objeto.name = 'mar:anguila';
    const { lados } = this, n = TRAMOS * 3, g = new THREE.BufferGeometry(), idx: number[] = [], col: number[] = [], t = new THREE.Color();
    for (let i = 0; i < n; i++) for (let l = 0; l < lados; l++) {
      // Lomo oscuro que se aclara hacia la panza, la cresta clara, y una fila de lunares a cada lado.
      const sen = Math.sin((l / lados) * Math.PI * 2), lunar = i % 4 < 1 && Math.abs(sen - 0.38) < 0.05 && i > 3;
      t.set(l === CRESTA && i > 4 ? '#8fd0b4' : lunar ? '#d8e08a' : entreTonos(LOMO, PANZA, (-sen + 0.12) / 0.5));
      col.push(t.r, t.g, t.b);
      if (i < n - 1) { const p = i * lados + l, q = i * lados + ((l + 1) % lados); idx.push(p, q, p + lados, q, q + lados, p + lados); }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * lados * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    this.piel = new THREE.Mesh(g, this.mat);
    this.piel.frustumCulled = false;
    const diente = (x: number, y: number, z: number, k: number) => piel(en(new THREE.ConeGeometry(0.026, 0.15, 7), [x, y, z], [1, k, 1]), '#f4ecd2', 0), ojo: Ojo = { pos: [0.255, 0.23, 0.3], dir: [0.8, 0.32, 0.5], r: 0.1, iris: '#ffe27a', pupila: 0.42, lados: 18 }, cuero = (_x: number, y: number) => (y < -0.14 ? '#a04a52' : entreTonos(LOMO, '#4f8272', (0.1 - y) / 0.3));
    const arriba = new THREE.Mesh(unir(
      piel(miembro([[0, 0, -0.45, 0.3], [0, 0.02, -0.3, 0.42], [0, 0.1, 0, 0.43], [0, 0.1, 0.42, 0.31], [0, 0.05, 0.72, 0.19], [0, 0.03, 0.82, 0.08]], 18, 24), cuero, 0.05),
      ...[0.3, 0.45, 0.6, 0.72].flatMap((z) => par(diente(0.24 - (z - 0.3) * 0.3, -0.12, z, -1))),
      ...par(unir(...ojazo(ojo), piel(miembro([[0.13, 0.36, 0.42, 0.02], [0.25, 0.35, 0.38, 0.055], [0.33, 0.33, 0.26, 0.05], [0.34, 0.29, 0.14, 0.015]], 9, 12), LOMO, 0.04), piel(en(esfera(0.022, 8), [0.07, 0.16, 0.8]), '#14231f', 0))),
      // Cresta con espinas.
      piel(paño(16, 4, (u, v) => [Math.sin(u * 9) * 0.012, 0.42 + v * (0.3 + 0.05 * Math.cos(u * 38)) * Math.sin(Math.PI * (0.2 + u * 0.7)) - Math.max(0, 0.25 - u) * 0.15, 0.12 - u * 0.62 - v * 0.16]), (_x, y) => entreTonos('#3f7466', '#9fdcc0', (y - 0.42) / 0.28), 0.05),
    ), this.mat);
    this.quijada = new THREE.Mesh(unir(piel(miembro([[0, -0.08, -0.34, 0.24], [0, -0.12, -0.15, 0.31], [0, -0.14, 0.05, 0.31], [0, -0.12, 0.42, 0.22], [0, -0.08, 0.66, 0.13], [0, -0.07, 0.74, 0.05]], 16, 20), (_x, y) => (y > -0.01 ? '#c25a62' : PANZA), 0.05), ...[0.34, 0.5, 0.63].flatMap((z) => par(diente(0.19 - (z - 0.34) * 0.3, 0.05, z, 1)))), this.mat);
    this.ojos = new THREE.MeshBasicMaterial({ color: '#ffe27a', side: THREE.DoubleSide });
    this.cabeza.add(arriba, this.quijada, new THREE.Mesh(unir(...par(brasa(ojo))), this.ojos));
    this.objeto.add(this.piel, this.cabeza);
  }
  mirar(rumbo: number): void { this.cabeza.rotation.set(0, rumbo, 0); }
  sacudir(): void { this.golpeada = 0.25; }
  actualizar(l: Anguila, dt: number): void {
    const { lados } = this, n = TRAMOS * 3, p = this.piel.geometry.getAttribute('position') as THREE.BufferAttribute, [ox, oy, oz] = l.cabeza;
    // El grupo va en la cabeza, para que el mapa y el cuaderno sepan dónde está.
    this.objeto.position.set(ox, oy, oz);
    const curva = new THREE.CatmullRomCurve3(l.cuerpo.map(([x, y, z]) => new THREE.Vector3(x - ox, y - oy, z - oz))), lado = new THREE.Vector3(), sube = new THREE.Vector3(), eje = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), c = curva.getPoint(u), t = curva.getTangent(u), r = 0.42 * (1 - u) ** 0.55 + 0.015;
      lado.crossVectors(eje, t).normalize(); sube.crossVectors(t, lado);
      for (let k = 0; k < lados; k++) { const a = (k / lados) * Math.PI * 2, x = Math.cos(a) * r * 0.8, y = Math.sin(a) * r * (u > 0.4 ? 1.25 : 1) + (k === CRESTA ? 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.5 * (0.85 + 0.15 * (i % 2)) : 0); p.setXYZ(i * lados + k, c.x + lado.x * x + sube.x * y, c.y + lado.y * x + sube.y * y, c.z + lado.z * x + sube.z * y); }
    }
    p.needsUpdate = true;
    this.piel.geometry.computeVertexNormals();
    const [dx, dy, dz] = l.direccion, h = Math.hypot(dx, dz);
    this.cabeza.rotation.set(-Math.atan2(dy, h), Math.atan2(dx, dz), 0, 'YXZ');
    this.golpeada -= dt;
    this.cabeza.position.x = this.golpeada > 0 ? Math.sin(this.golpeada * 70) * 0.08 : 0;
    const abre = l.modo === 'avisa' ? 0.75 : l.modo === 'embiste' ? 0.5 : 0.12;
    this.quijada.rotation.x += (abre - this.quijada.rotation.x) * Math.min(1, dt * 8);
    this.ojos.color.set(this.golpeada > 0 ? '#ffffff' : l.modo === 'avisa' || l.modo === 'embiste' ? '#ff5a3c' : '#ffe27a');
  }
  liberar(): void { this.objeto.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }); this.mat.dispose(); this.ojos.dispose(); }
}
/** Para el cuaderno: enroscada, mirando de costado. */
export function retrato(): THREE.Group {
  const f = new FiguraAnguila(), l = new Anguila({ solido: () => false, liquido: () => undefined }, { centro: [0, 0, 0], radio: 1 });
  l.cuerpo.forEach((_, i) => { l.cuerpo[i] = [Math.sin(i * 0.55) * 1.1, -Math.cos(i * 0.3) * 0.5, -i * 0.42]; });
  f.actualizar(l, 0.1);
  f.mirar(-0.75);
  f.objeto.position.set(0, 0, 0);
  return f.objeto;
}
