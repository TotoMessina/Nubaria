import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { FiguraCaballo } from './caballo';
import * as M from './modelos';
import { blason, type Nivel } from './reglas';
import type { Blanco, Combate, Justa, Tiro, VistaEspada, VistaJusta, VistaTiro } from './torneo';

/** Cosas dibujadas que se sacan todas juntas. */
abstract class Escena {
  private readonly material = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }, 0.3);
  private readonly mallas: THREE.Mesh[] = [];
  constructor(protected j: Juego) {}
  protected malla(g: THREE.BufferGeometry): THREE.Mesh { const m = new THREE.Mesh(g, this.material); this.mallas.push(m); this.j.render.objetos.add(m); return m; }
  protected polvo(p: Readonly<Vec3>, a: Color, b: Color, n: number): void { this.j.render.particulas.estallar([...p], { arriba: a, lado: b }, n); }
  liberar(): void { for (const m of this.mallas) { this.j.render.objetos.remove(m); m.geometry.dispose(); } this.mallas.length = 0; this.material.dispose(); }
}
const nota = (tono: number, hasta: number, dura = 0.15, demora = 0) => sonar({ tono, hasta, dura, onda: 'triangle', volumen: 0.1, demora });

export class EscenaTiro extends Escena implements VistaTiro {
  private readonly diana = this.malla(M.diana());
  private readonly globo: THREE.Mesh;
  private b: Blanco | null = null;
  constructor(j: Juego, colores: number) { super(j); const { a, b } = blason(colores); this.globo = this.malla(M.globo(a, b)); this.diana.visible = this.globo.visible = false; }
  pone(b: Blanco): void { this.b = b; this.diana.visible = this.globo.visible = true; this.diana.scale.setScalar(b.radio); this.globo.scale.setScalar(b.radio * 0.8); nota(520, 620); }
  saca(acerto: boolean): void {
    if (this.b) this.polvo([this.diana.position.x, this.diana.position.y, this.diana.position.z], acerto ? '#ffd36b' : '#cfc7ba', acerto ? '#c8453a' : '#a8a096', acerto ? 26 : 8);
    if (acerto) { nota(784, 1047); nota(1175, 1175, 0.2, 0.1); } else nota(240, 180);
    this.b = null; this.diana.visible = this.globo.visible = false;
  }
  actualizar(t: Tiro): void {
    if (!t.blanco) return;
    const [x, y, z] = t.blanco.pos, [ox, oy, oz] = this.j.jugador.ojos;
    this.diana.position.set(x, y, z);
    this.diana.lookAt(ox, oy, oz);
    this.globo.position.set(x, y + t.blanco.radio * 3.1, z);
  }
}

export class EscenaEspada extends Escena implements VistaEspada {
  private readonly espada = this.malla(M.espadaDeMadera());
  private readonly escudo: THREE.Mesh;
  private alza = 0;
  constructor(j: Juego, n: Nivel) { super(j); this.escudo = this.malla(M.escudoDeTorneo(n + 1)); this.escudo.scale.setScalar(0.85); }
  avisa(p: Vec3): void { this.polvo(p, '#ffd36b', '#ff9a4a', 10); nota(420, 760, 0.25); }
  toque(p: Vec3, aQuien: 'vos' | 'rival', parado: boolean): void {
    this.polvo(p, parado ? '#c9a877' : aQuien === 'vos' ? '#ff8a7a' : '#a6e0a0', '#8a6440', 14);
    if (parado) nota(190, 120, 0.18); else nota(aQuien === 'vos' ? 330 : 880, aQuien === 'vos' ? 240 : 1100);
  }
  actualizar(c: Combate, dt: number): void {
    const [x, y, z] = c.cuerpo.pos, a = c.cuerpo.rumbo, f = [Math.sin(a), Math.cos(a)] as const, meta = c.pose === 'avisa' ? 1 : c.pose === 'abierto' ? -1 : 0;
    this.alza += (meta - this.alza) * (1 - Math.exp(-dt * (meta < 0 ? 26 : 12)));
    const k = this.alza, cerca = 0.3 - Math.min(0, k) * 0.35;
    // Mira hacia +z: su derecha es −x.
    this.espada.position.set(x + f[0] * cerca - f[1] * 0.32, y + 0.8 + Math.max(0, k) * 0.6, z + f[1] * cerca + f[0] * 0.32);
    this.espada.rotation.set(0, a, 0, 'YXZ');
    this.espada.rotation.x = 0.7 - Math.max(0, k) * 1.2 - Math.min(0, k) * 1.1;
    this.escudo.position.set(x + f[0] * 0.38 + f[1] * 0.28, y + 1, z + f[1] * 0.38 - f[0] * 0.28);
    this.escudo.rotation.y = a;
  }
}

/** Dónde lleva la lanza quien monta: a la derecha y abajo de los ojos. */
const MANO = { derecha: 0.34, abajo: 0.36, adelante: 0.35 } as const;
export class EscenaJusta extends Escena implements VistaJusta {
  private readonly caballos: readonly [FiguraCaballo, FiguraCaballo];
  private readonly mia: THREE.Mesh;
  private readonly suya: THREE.Mesh;
  private readonly escudo: THREE.Mesh;
  private rotas = [0, 0];
  private readonly colores: readonly [number, number];
  constructor(j: Juego, justa: Pick<Justa, 'liza' | 'nivel'>, colores: number) {
    super(j);
    const suyo = (colores + 1 + justa.nivel) % 5, { pos: [x, y, z], rumbo } = justa.liza;
    this.colores = [colores, suyo];
    const p = this.malla(M.pasarela(colores));
    p.position.set(x + 0.5, y, z + 0.5); p.rotation.y = rumbo;
    const { a, b } = blason(colores), largo = M.LARGO / 2 - 2;
    for (const s of [-1, 1]) for (const l of [-1, 1]) { const g = this.malla(M.globo(a, b)); g.scale.setScalar(2.2); const [u, v] = [s * largo, l * 5.4]; g.position.set(x + 0.5 + Math.sin(rumbo) * u + Math.cos(rumbo) * v, y + 5, z + 0.5 + Math.cos(rumbo) * u - Math.sin(rumbo) * v); }
    this.caballos = [new FiguraCaballo(0, colores), new FiguraCaballo(justa.nivel + 1, suyo)];
    for (const c of this.caballos) j.render.objetos.add(c.objeto);
    this.mia = this.malla(M.lanzaDeTorneo(colores));
    this.suya = this.malla(M.lanzaDeTorneo(suyo));
    this.escudo = this.malla(M.escudoDeTorneo(suyo));
  }
  private entera(cual: 0 | 1, rota: boolean): void { const m = cual ? this.suya : this.mia; m.geometry.dispose(); m.geometry = M.lanzaDeTorneo(this.colores[cual]!, rota); this.rotas[cual] = Number(rota); }
  sale(n: number): void { if (n) for (const k of [0, 1] as const) if (this.rotas[k]) this.entera(k, false); nota(392, 392, 0.2); nota(523, 523, 0.2, 0.16); nota(784, 784, 0.5, 0.32); }
  choca(donde: Vec3, mio: 0 | 1 | 2, suyo: 0 | 1 | 2, cubierto: boolean): void {
    const [x, y, z] = this.j.jugador.ojos, d = this.j.jugador.mirada;
    if (mio) { this.polvo(donde, '#e9d3a4', blason(this.colores[1]).a, mio * 18); nota(150, 70, 0.3); }
    if (suyo) { this.polvo([x + d[0], y - 0.4, z + d[2]], '#e9d3a4', cubierto ? '#c9a877' : '#ff8a7a', suyo * 14); nota(120, 60, 0.3, 0.05); }
    if (mio === 2) this.entera(0, true);
    if (suyo === 2) this.entera(1, true);
  }
  actualizar(t: Justa, dt: number): void {
    const { mio, suyo } = t, quienes = [mio, suyo], u = this.j.jugador;
    this.caballos.forEach((c, i) => c.mover(quienes[i]!.pos, quienes[i]!.rumbo, t.fase === 'gira' ? 2 : t.v, dt));
    const d = u.mirada, [x, y, z] = u.ojos, cs = Math.cos(u.yaw), sn = Math.sin(u.yaw), vibra = t.v * 0.0018 * Math.sin(performance.now() / 45);
    this.mia.position.set(x + cs * MANO.derecha + d[0] * MANO.adelante, y - MANO.abajo + vibra, z + sn * MANO.derecha + d[2] * MANO.adelante);
    // La punta va a donde se mira.
    this.mia.lookAt(this.mia.position.x * 2 - (x + d[0] * 9), this.mia.position.y * 2 - (y + d[1] * 9), this.mia.position.z * 2 - (z + d[2] * 9));
    const f = [Math.sin(suyo.rumbo), Math.cos(suyo.rumbo)] as const, o = t.objetivo, baja = t.fase === 'carga' && t.falta < CARRERA_BAJA && t.falta > -4 ? 1 : 0;
    this.escudo.position.set(...o);
    this.escudo.rotation.y = suyo.rumbo;
    this.suya.position.set(suyo.pos[0] + f[0] * 0.2 - f[1] * 0.38, suyo.pos[1] + 1.75, suyo.pos[2] + f[1] * 0.2 + f[0] * 0.38);
    this.suya.rotation.set(0, suyo.rumbo + Math.PI, 0, 'YXZ');
    this.inclina += ((baja ? 0 : 1.1) - this.inclina) * (1 - Math.exp(-dt * 5));
    this.suya.rotation.x = this.inclina;
    this.suya.rotation.y += baja * 0.12;
  }
  private inclina = 1.1;
  override liberar(): void { for (const c of this.caballos) { this.j.render.objetos.remove(c.objeto); c.liberar(); } super.liberar(); }
}
/** Metros entre los dos cuando el rival baja la lanza. */
const CARRERA_BAJA = 26;
