import * as THREE from 'three';
import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Reaccion, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { Andante } from '../criaturas/andante';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo, aspecto } from '../pueblo/gente';
import { NADIE_FORMA, type Forma, type Pulso } from './formas';
import { nadie, PIEL } from './trajes';

/** Lo que se dibuja: una forma armada por partes, o Nadie, que es un traje. */
interface Figura { readonly objeto: THREE.Object3D; negar(): void; actualizar(c: Cuerpo, dt: number, gesto: boolean, flojo: boolean): void; liberar(): void }

/** Una forma con sus partes. No sabe de peleas: sólo de cómo está el cuerpo. */
export class FiguraForma implements Figura {
  readonly objeto = new THREE.Group();
  private material = materialModelo({ vertexColors: true, side: THREE.DoubleSide }, 0.5);
  private luz = new THREE.MeshBasicMaterial({ vertexColors: true });
  private partes: { o: THREE.Mesh; mueve: NonNullable<ReturnType<Forma['partes']>[number]['mueve']> | undefined }[];
  private p: Pulso;
  private niega = 0;
  constructor(private f: Forma, semilla = 0) {
    this.p = { t: semilla % 7, paso: 0, anda: 0, gesto: 0, flojo: 0 };
    this.partes = f.partes().map((q) => { const o = new THREE.Mesh(q.g, q.luz ? this.luz : this.material); o.position.set(...q.en); o.castShadow = !q.luz; o.receiveShadow = !q.luz; this.objeto.add(o); return { o, mueve: q.mueve }; });
    this.mover();
  }
  private mover(): void { for (const { o, mueve } of this.partes) mueve?.(o, this.p); }
  negar(): void { this.niega = 0.9; }
  /** `va`, en m/s. */
  pulsar(dt: number, va: number, gesto: boolean, flojo: boolean): void {
    const { p, f } = this, hasta = (v: number, a: number, k: number): number => v + (a - v) * (1 - Math.exp(-dt * k));
    p.t += dt;
    // Cuanto más grande, más largo el paso.
    p.paso += (dt * va * 3.4) / Math.sqrt(f.mide);
    p.anda = hasta(p.anda, Math.min(1, va / 3), 8); p.gesto = hasta(p.gesto, Number(gesto), 9); p.flojo = hasta(p.flojo, Number(flojo), 5);
    this.niega = Math.max(0, this.niega - dt);
    this.mover();
  }
  actualizar(c: Cuerpo, dt: number, gesto: boolean, flojo: boolean): void {
    const { a } = c, o = this.objeto, [x, y, z] = a.pos, flota = this.f.flota ?? 0;
    this.pulsar(dt, a.enSuelo || flota ? Math.hypot(a.vel[0], a.vel[2]) : 0, gesto, flojo);
    const alto = y + flota * (1 - this.p.flojo * 0.75) + (flota ? Math.sin(this.p.t * 1.8) * 0.1 : 0);
    o.position.set(x, Math.abs(alto - o.position.y) > 1.5 ? alto : o.position.y + (alto - o.position.y) * Math.min(1, dt * 12), z);
    const giro = Math.atan2(Math.sin(a.rumbo - this.rumbo), Math.cos(a.rumbo - this.rumbo));
    this.rumbo += giro * (1 - Math.exp(-dt * 9));
    o.rotation.y = this.rumbo + Math.sin(this.niega * 22) * this.niega * 0.35;
  }
  private rumbo = 0;
  liberar(): void { for (const { o } of this.partes) o.geometry.dispose(); this.material.dispose(); this.luz.dispose(); }
}

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
/** El traje que no eligió nadie: una persona sin persona adentro, estirada. */
class FiguraNadie implements Figura {
  private readonly v: Quien;
  private readonly f: FiguraPoblador;
  constructor(pos: Vec3) {
    const datos = { ...alguienNuevo([], 31, pos, () => 0), semilla: 413 };
    this.v = { datos, cuerpo: { pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0, libre: true };
    this.f = new FiguraPoblador(this.v, { ...aspecto(datos), piel: PIEL, cara: null, pinta: nadie, porte: 'percha' });
    this.f.gesto = 'acecha';
    this.f.objeto.scale.set(...NADIE_FORMA.estira);
  }
  get objeto(): THREE.Object3D { return this.f.objeto; }
  negar(): void { this.f.reaccionar('niega'); }
  actualizar({ a }: Cuerpo, dt: number, gesto: boolean): void {
    const { v } = this;
    v.cuerpo.rumbo = a.rumbo; v.rapidez = a.enSuelo ? Math.min(5, Math.hypot(a.vel[0], a.vel[2])) : 0; v.animo = gesto ? 'trabaja' : 'quieto';
    this.f.actualizar(v, [1e4, 0, 1e4], false, dt);
  }
  liberar(): void { this.f.liberar(); }
}

/** Quien pelea: camina con física, no por caminos. */
export class Cuerpo {
  readonly a: Andante;
  private readonly figura: Figura;
  /** `forma` null es Nadie. */
  constructor(private j: Juego, pos: Vec3, forma: Forma | null) {
    const f = this.f = forma ?? NADIE_FORMA, entra = !choca(j.mundo, pos[0], pos[1] + 0.01, pos[2], f.medio, f.alto);
    // Si nace en un lugar apretado, ocupa menos: peor sería que la física lo subiera a un techo.
    this.a = new Andante([...pos], entra ? f.medio : Math.min(f.medio, 0.33), entra ? f.alto : Math.min(f.alto, 1.8));
    this.figura = forma ? new FiguraForma(forma, pos[0] + pos[2]) : new FiguraNadie(this.a.pos);
    this.figura.objeto.position.set(...pos);
    j.render.objetos.add(this.figura.objeto);
  }
  private readonly f: Pick<Forma, 'medio' | 'alto' | 'radio' | 'centro' | 'flota'>;
  get pos(): Vec3 { return this.a.pos; }
  get centro(): Vec3 { const [x, y, z] = this.a.pos; return [x, y + this.f.centro + (this.f.flota ?? 0), z]; }
  get radio(): number { return this.f.radio; }
  /** Metros que hay que sumar a un golpe de cerca, porque el cuerpo es más grande que una persona. */
  get largo(): number { return Math.max(0, this.f.radio - 0.7); }
  /** Desde dónde tira: ni pegado al piso ni por arriba de todo. */
  get mano(): Vec3 { const [x, y, z] = this.centro; return [x, Math.max(y, this.a.pos[1] + 1), z]; }
  /** Cuánto lugar pide alrededor, en metros. */
  get bulto(): number { return this.f.radio * 0.85; }
  /** Lo corre un poco, si no hay una pared. */
  correr(x: number, z: number): void {
    const { pos: p, medio, alto } = this.a;
    if (!choca(this.j.mundo, p[0] + x, p[1] + 0.02, p[2], medio, alto)) p[0] += x;
    if (!choca(this.j.mundo, p[0], p[1] + 0.02, p[2] + z, medio, alto)) p[2] += z;
  }
  get seVe(): boolean { return this.figura.objeto.visible; }
  mudar(p: Readonly<Vec3>): void { this.a.pos.splice(0, 3, ...p); this.a.vel = [0, 0, 0]; }
  ver(si: boolean): void { this.figura.objeto.visible = si; }
  reaccionar(r: Reaccion): void { if (r === 'niega') this.figura.negar(); }
  /** `gesto`: avisa que ataca. `flojo`: sin aire. */
  dibujar(dt: number, gesto = false, flojo = false): void { this.figura.actualizar(this, dt, gesto, flojo); }
  liberar(): void { this.j.render.objetos.remove(this.figura.objeto); this.figura.liberar(); }
}
