import * as THREE from 'three';
import { forma } from '../../render/manto';
import { materialPersona } from '../../render/materiales';
import { MOLDES, type Parte } from './cuerpos';
import type { Extra } from './criadero';
import type { Clase, Monstruo } from './monstruo';

type G = THREE.BufferGeometry;
/** Las formas se arman una vez y las comparten todos los iguales. */
const hechas = new Set<string>(), luces = new Map<string, THREE.Material>(), VACIA = new THREE.BufferGeometry();
const armar = (cual: string, p: Parte): G => { hechas.add(`${cual}-${p}`); return forma(`monstruo-${cual}-${p}`, MOLDES[cual]!.partes[p]); };
const luz = (cual: string): THREE.Material => { let m = luces.get(cual); if (!m) luces.set(cual, (m = new THREE.MeshBasicMaterial({ color: MOLDES[cual]!.brilla, fog: false }))); return m; };
const acercar = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
const NORMAL = new THREE.Color('#ffffff'), HELADO = new THREE.Color('#9fd0f0'), HERIDO = new THREE.Color('#ff7a66');

/** El cuerpo de un monstruo. Mira hacia +z. */
export class FiguraMonstruo {
  readonly objeto = new THREE.Group();
  private material = materialPersona();
  private tronco = new THREE.Group();
  private cabeza = new THREE.Group();
  private brazos: THREE.Mesh[];
  private piernas: THREE.Mesh[];
  private seg = Math.random() * 9;
  private golpe = 0;
  private escala: number;

  private normal = NORMAL;
  /** Las partes que todavía no se armaron. */
  private faltan: [Parte, THREE.Mesh][] = [];

  /** `deApoco`: arma una parte por cuadro y recién entonces se muestra. Sale de la tierra despacio, así que no se nota, y evita el tirón de armarlo entero de golpe. */
  constructor(readonly clase: Clase, { id, escala = 1, tono }: Partial<Extra> = {}, deApoco = false) {
    this.escala = escala;
    // Los que tienen cuerpo propio ya traen sus colores; los demás se tiñen a medias, para que no se pierda el dibujo.
    const cual = id && MOLDES[id] ? id : clase, p = MOLDES[cual]!;
    if (tono && cual === clase) this.normal = new THREE.Color('#ffffff').lerp(new THREE.Color(tono), 0.6);
    const malla = (q: Parte, m: THREE.Material = this.material) => { const x = new THREE.Mesh<G, THREE.Material>(VACIA, m); this.faltan.push([q, x]); x.castShadow = m === this.material; x.receiveShadow = x.castShadow; return x; };
    this.objeto.name = id ?? clase;
    this.cabeza.position.y = p.cuello;
    this.cabeza.add(malla('cabeza'), malla('ojos', luz(cual)));
    this.brazos = [malla('brazo'), malla('otroBrazo')];
    this.brazos.forEach((b, i) => b.position.set((i ? 1 : -1) * p.hombro[0], p.hombro[1], 0));
    this.piernas = [malla('pierna'), malla('otraPierna')];
    this.piernas.forEach((b, i) => b.position.set((i ? 1 : -1) * p.cadera[0], p.cadera[1], 0));
    this.tronco.add(malla('tronco'), this.cabeza, ...this.brazos);
    this.objeto.add(this.tronco, ...this.piernas);
    this.material.color.copy(this.normal);
    this.objeto.scale.setScalar(escala);
    this.cual = cual;
    this.pose(0, 0, 'ronda', 1);
    if (deApoco) this.objeto.visible = false; else while (!this.lista());
  }
  private cual: string;
  /** Pone las partes ya hechas y a lo sumo una nueva. Dice si está entero. */
  private lista(): boolean {
    let nueva = false;
    this.faltan = this.faltan.filter(([q, x]) => { const ya = hechas.has(`${this.cual}-${q}`); if (!ya && nueva) return true; nueva ||= !ya; x.geometry = armar(this.cual, q); return false; });
    return !this.faltan.length;
  }
  actualizar(a: Monstruo, dt: number): void {
    const o = this.objeto, [x, y, z] = a.cuerpo.pos, v = Math.hypot(a.cuerpo.vel[0], a.cuerpo.vel[2]);
    o.position.x = x; o.position.z = z;
    o.position.y = Math.abs(y - o.position.y) > 1.5 ? y : acercar(o.position.y, y, dt * 14);
    o.rotation.y += (((a.cuerpo.rumbo - o.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 9);
    // Sale de la tierra y vuelve a hundirse.
    o.scale.setScalar((0.35 + 0.65 * a.presencia) * this.escala);
    o.visible = this.lista() && a.presencia > 0.02;
    this.material.color.copy(a.helado > 0 ? HELADO : a.dolor < 0.18 ? HERIDO : this.normal);
    if (a.helado > 0) return;
    this.seg += dt * (1.2 + v * (this.clase === 'golem' ? 2.2 : 3.2));
    this.golpe = a.animo === 'descansa' ? Math.min(1, this.golpe + dt * 7) : 0;
    this.pose(Math.min(1, v / 1.4), this.golpe, a.animo, dt * 9);
  }
  private pose(anda: number, golpe: number, animo: Monstruo['animo'], k: number): void {
    const s = Math.sin(this.seg), avisa = animo === 'avisa', caza = animo !== 'ronda', [b, c] = this.brazos as [THREE.Mesh, THREE.Mesh];
    this.piernas.forEach((g, i) => { g.rotation.x = acercar(g.rotation.x, (i ? s : -s) * 0.62 * anda, k); });
    let izq = s * 0.5 * anda, der = -s * 0.5 * anda, inclina = 0.04, abre = 0.06;
    if (this.clase === 'errante') { inclina = 0.16 + Math.abs(s) * 0.05; if (caza) { izq = -1.35 + s * 0.08; der = -1.25 - s * 0.08; } if (avisa) { izq = der = -2.3; inclina = -0.12; } else if (golpe) { izq = der = -0.7; inclina = 0.4; } }
    // Apunta con el arco adelante y tira la cuerda hacia atrás con la otra mano.
    else if (this.clase === 'esqueleto') { if (caza) { der = -1.5; izq = avisa ? -1.35 : -0.6; } }
    else { abre = 0.12; if (avisa) { izq = der = -2.7; inclina = -0.2; } else if (golpe) { izq = der = -0.45; inclina = 0.45; } }
    const r = avisa ? k * 0.8 : golpe ? k * 2.5 : k;
    b.rotation.x = acercar(b.rotation.x, izq, r); c.rotation.x = acercar(c.rotation.x, der, r);
    b.rotation.z = -abre; c.rotation.z = abre;
    if (this.clase === 'esqueleto') b.rotation.y = acercar(b.rotation.y, avisa ? 0.5 : 0, r);
    this.tronco.rotation.x = acercar(this.tronco.rotation.x, inclina, r);
    this.tronco.rotation.z = s * 0.045 * anda;
    // Se dobla en la cadera, no en los pies: si no, el cuerpo se despega de las piernas.
    const alto = MOLDES[this.cual]!.cadera[1];
    this.tronco.position.set(0, -alto, 0).applyEuler(this.tronco.rotation).y += alto;
    this.cabeza.rotation.z = this.clase === 'errante' && this.cual !== 'faraon' ? 0.2 + Math.sin(this.seg * 0.5) * 0.08 : 0;
    this.cabeza.rotation.y = caza ? 0 : Math.sin(this.seg * 0.35) * 0.4;
  }
  liberar(): void { this.material.dispose(); }
}
