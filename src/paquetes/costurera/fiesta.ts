import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Mundo, Luz } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { bola, pieza, torno, unir, vuelta } from '../../render/piezas';
import { musica, type Presente } from '../corte/escena';
import { guirnalda, PAPEL, poste } from '../feria/modelos';
import { Orquesta } from '../feria/musica';
import { alcanzar } from '../pueblo/caminos';
import type { Claro } from './claro';

/** Alto de los postes, segundos que sube un cohete, y metros. */
const ALTO = 2.7, SUBE = 1.1, ALTURA = 17;
/** Cada cuánto sale un cohete solo, de noche; y cuántos salen con el brindis. */
const ENTRE = [7, 13] as const, SALVA = 9;
const FUEGO: readonly Color[] = ['#ffd36b', '#ff7d8f', '#8fd6cb', '#b7a6f2', '#ffb27a'];
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = (p: Readonly<Vec3>): Vec3 => [p[0] + 0.5, p[1], p[2] + 0.5];

/** Un mantel en el pasto con una torta, tazas y fruta. */
const mantel = (color: Color): THREE.BufferGeometry => unir(
  pieza(new THREE.BoxGeometry(1.7, 0.02, 1.3), color, [0, 0.012, 0]), ...[-0.58, 0.58].map((z) => pieza(new THREE.BoxGeometry(1.7, 0.024, 0.07), '#efe6d0', [0, 0.013, z])),
  pieza(torno([[0, 0], [0.3, 0], [0.31, 0.02], [0, 0.03]], 18), '#e9dcc0', [0, 0.03, 0]), pieza(torno([[0, 0], [0.23, 0], [0.24, 0.12], [0.2, 0.17], [0, 0.18]], 18), '#b9774a', [0, 0.05, 0]), pieza(torno([[0, 0], [0.21, 0], [0.18, 0.05], [0, 0.06]], 18), '#f4e3d2', [0, 0.21, 0]),
  ...vuelta(6, (c, s) => pieza(bola(0.032, 7), '#c23f38', [c * 0.13, 0.28, s * 0.13])),
  ...([[-0.6, 0.3], [0.6, -0.3], [0.55, 0.35]] as const).map(([x, z]) => pieza(torno([[0.04, 0], [0.075, 0.05], [0.08, 0.11], [0.065, 0.11], [0.05, 0.04]], 12), '#8fb3c4', [x, 0.02, z])),
  pieza(torno([[0, 0], [0.12, 0], [0.19, 0.08], [0.17, 0.08], [0, 0.03]], 14), '#a5764a', [-0.55, 0.02, -0.25]), ...([[-0.6, -0.25, '#d8503f'], [-0.5, -0.29, '#f0b93c'], [-0.53, -0.19, '#7fae4f']] as const).map(([x, z, c]) => pieza(bola(0.06, 8), c, [x, 0.12, z])),
);

/** Lugares del claro separados entre sí y de quienes ya están, los más holgados primero. */
export function sueltos(m: Mundo, { centro, puestos, suya }: Claro, n: number): Vec3[] {
  const ronda = Math.max(...puestos.map((p) => plano(p, centro))), estan: Vec3[] = [...puestos, suya], salen: Vec3[] = [];
  const l = alcanzar(m, centro, 900, undefined, (x, y, z) => Math.hypot(x - centro[0], z - centro[2]) > ronda + 1 || m.cerca(x, y - 1, z)).lugares.filter((p) => plano(p, centro) >= 2.6 && Math.abs(p[1] - centro[1]) <= 3 && !m.liquido(...p) && m.techo[m.columna(p[0], p[2])]! < p[1]);
  while (salen.length < n) {
    let mejor: Vec3 | null = null, d = 1.6;
    for (const p of l) { const e = Math.min(...estan.map((q) => plano(p, q))); if (e > d) { d = e; mejor = p; } }
    if (!mejor) break;
    salen.push(mejor); estan.push(mejor);
  }
  return salen;
}

/** Los adornos, la música y los fuegos de la fiesta. No cambia ningún bloque. */
export class Fiesta {
  /** Quiénes ya contaron lo suyo. */
  readonly oidos = new Set<string>();
  brindado = false;
  readonly orquesta = new Orquesta();
  private readonly toca: Presente | null;
  private readonly grupo = new THREE.Group();
  private readonly tela = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.4);
  private readonly brillo = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly luces: Luz[] = [];
  private cohetes: { x: number; y: number; z: number; t: number }[] = [];
  private falta = 4;

  /** `lugares`: donde van la música y los manteles, si entran. `ojo`: de ahí cuelgan las guirnaldas. */
  constructor(private j: Juego, private claro: Claro, lugares: readonly Vec3[], ojo: Readonly<Vec3>, hablarMusica: () => void) {
    const [cx, cy, cz] = medio(claro.centro), ronda = Math.max(...claro.puestos.map((p) => plano(p, claro.centro))) + 1.6, m = j.mundo, sogas: THREE.BufferGeometry[] = [], focos: THREE.BufferGeometry[] = [], postes: Vec3[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26, x = Math.floor(cx + Math.cos(a) * ronda), z = Math.floor(cz + Math.sin(a) * ronda), y = m.cima(x, z) + 1;
      // Donde el terreno se escapa, ese poste no va.
      if (y > 0 && Math.abs(y - cy) <= 4 && !m.liquido(x, y - 1, z)) postes.push([x + 0.5, y, z + 0.5]);
    }
    const tender = (a: Vec3, b: Vec3): void => { const { soga, luces } = guirnalda(a, b); sogas.push(soga); focos.push(luces); };
    postes.forEach((p, i) => {
      const arriba: Vec3 = [p[0], p[1] + ALTO, p[2]], q = postes[(i + 1) % postes.length]!;
      sogas.push(poste(ALTO).translate(...p));
      if (postes.length > 2 && plano(p, q) < ronda * 1.4) tender(arriba, [q[0], q[1] + ALTO, q[2]]);
      // Y una que sube desde cada poste hasta media aguja.
      const k = 0.5; tender(arriba, [cx + (ojo[0] - cx) * k, cy + (ojo[1] - cy) * k, cz + (ojo[2] - cz) * k]);
      if (i % 2 === 0) this.luces.push({ pos: [p[0], p[1] + ALTO - 0.4, p[2]], color: [1, 0.8, 0.5], radio: 9 });
    });
    const [musico, ...manteles] = lugares;
    manteles.forEach((p, i) => sogas.push(mantel(i % 2 ? PAPEL.azul : PAPEL.rojo).rotateY(i * 1.1 + 0.4).translate(p[0] + 0.5, p[1], p[2] + 0.5)));
    if (sogas.length) this.grupo.add(new THREE.Mesh(unir(...sogas), this.tela));
    if (focos.length) this.grupo.add(new THREE.Mesh(unir(...focos), this.brillo));
    j.render.objetos.add(this.grupo);
    for (const l of this.luces) j.render.luces.add(l);
    this.toca = musico ? musica(j, musico, hablarMusica) : null;
    if (this.toca) this.toca.a.rumbo = Math.atan2(cx - this.toca.pos[0], cz - this.toca.pos[2]);
  }
  get centro(): Vec3 { return medio(this.claro.centro); }
  /** Salen varios seguidos. */
  salva(): void { for (let i = 0; i < SALVA; i++) this.lanzar(-i * 0.65); }
  private lanzar(t = 0): void {
    const [x, y, z] = this.centro, a = Math.random() * Math.PI * 2, d = 7 + Math.random() * 6;
    this.cohetes.push({ x: x + Math.cos(a) * d, y, z: z + Math.sin(a) * d, t });
  }
  actualizar(dt: number): void {
    const { j } = this, donde = this.toca?.pos ?? this.centro;
    this.toca?.actualizar(dt);
    this.orquesta.actualizar(dt, plano(donde, j.jugador.pos));
    this.brillo.color.set('#ffe2a0').multiplyScalar(j.esNoche ? 2.2 : 1.1);
    if (j.esNoche && (this.falta -= dt) <= 0) { this.falta = ENTRE[0] + Math.random() * (ENTRE[1] - ENTRE[0]); this.lanzar(); }
    for (const c of this.cohetes) {
      const antes = c.t, alto = (t: number) => c.y + ALTURA * Math.min(1, t / SUBE) ** 0.8;
      c.t += dt;
      if (c.t < 0) continue;
      if (antes < 0) sonar({ tono: 500, hasta: 1500, dura: 0.7, onda: 'sine', volumen: 0.02 });
      if (c.t < SUBE) { if (Math.floor(antes * 14) !== Math.floor(c.t * 14)) j.render.particulas.estallar([c.x, alto(c.t), c.z], { arriba: '#ffd36b', lado: '#ffb27a' }, 2); continue; }
      const color = () => FUEGO[Math.floor(Math.random() * FUEGO.length)]!, uno = color(), otro = color();
      for (let i = 0; i < 3; i++) j.render.particulas.estallar([c.x + (Math.random() - 0.5) * 3, alto(SUBE) + (Math.random() - 0.5) * 2, c.z + (Math.random() - 0.5) * 3], { arriba: uno, lado: otro }, 34);
      sonar({ tono: 170, hasta: 60, dura: 0.45, onda: 'triangle', volumen: 0.1 });
    }
    this.cohetes = this.cohetes.filter((c) => c.t < SUBE);
  }
  liberar(): void {
    this.toca?.liberar();
    this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.tela.dispose(); this.brillo.dispose();
    this.j.render.objetos.remove(this.grupo);
    for (const l of this.luces) this.j.render.luces.delete(l);
  }
}
