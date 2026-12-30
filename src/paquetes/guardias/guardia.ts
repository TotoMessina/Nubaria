import type * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Reaccion, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad, Cultura, Rol } from '../ciudades/tipos';
import { Andador } from '../propiedades/escena';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };

/** Uno de la guardia, o quien venga con otra ropa: camina por donde le digan, vestido como en su ciudad. */
export class Guardia {
  readonly a: Andador;
  /** Mientras está quieto, baila. */
  baila = false;
  private readonly visible: Quien;
  private readonly figura: FiguraPoblador;
  private mano: THREE.Object3D | null = null;
  /** `suya`: su gente y su ropa, si no es de una ciudad. */
  constructor(private j: Juego, c: Pick<Ciudad, 'cultura'>, readonly semilla: number, pos: Vec3, viste?: Rol, suya?: Pick<Cultura, 'roles' | 'aspecto'>) {
    const cultura = suya ?? CULTURAS[c.cultura]!, roles = cultura.roles.filter((r) => r.vela), rol = viste ?? roles[semilla % roles.length] ?? cultura.roles[0]!;
    this.a = new Andador([...pos]);
    this.visible = { datos: { ...alguienNuevo([], semilla % 997, pos, () => 0), semilla }, cuerpo: { pos: this.a.pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0 };
    this.figura = new FiguraPoblador(this.visible, cultura.aspecto(rol, semilla));
    j.render.objetos.add(this.figura.objeto);
  }
  /** Deja el farol: tiene las manos para otra cosa. */
  soltarFarol(): void { this.visible.libre = true; }
  /** Sentado a esa altura, por ejemplo en una montura. Con null se para. */
  sentar(alto: number | null): void { this.visible.animo = alto === null ? 'quieto' : 'sentado'; this.visible.asiento = alto ?? undefined; }
  animar(a: Visible['animo']): void { this.visible.animo = a; }
  /** Le da algo para la mano. Se puede compartir entre varios: no se suelta con la figura. */
  empunar(o: THREE.Object3D): void { this.mano = o; this.figura.empunar(o); }
  get pos(): Vec3 { return this.a.pos; }
  get rumbo(): number { return this.a.rumbo; }
  mirar(p: Readonly<Vec3>): void { this.a.rumbo = Math.atan2(p[0] - this.pos[0], p[2] - this.pos[2]); }
  reaccionar(r: Reaccion): void { this.figura.reaccionar(r); }
  /** `atento`: gira la cabeza hacia quien juega cuando está cerca. */
  actualizar(dt: number, rapidez: number, atento: boolean): void {
    this.a.avanzar(dt, rapidez);
    const v = this.visible;
    v.cuerpo.pos = this.a.pos; v.cuerpo.rumbo = this.a.rumbo; v.rapidez = this.a.rapidez;
    this.figura.actualizar(v, atento ? this.j.jugador.ojos : [1e4, 0, 1e4], this.j.esNoche, dt, this.baila);
  }
  liberar(): void { this.mano?.removeFromParent(); this.j.render.objetos.remove(this.figura.objeto); this.figura.liberar(); }
}
