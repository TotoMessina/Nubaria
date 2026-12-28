import type { Juego } from '../../motor/juego';
import type { Color, Reaccion, Vec3 } from '../../motor/tipos';
import { Andante } from '../criaturas/andante';
import type { Ropa } from '../habitantes/persona';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo, aspecto } from '../pueblo/gente';

type Quien = { -readonly [k in keyof Visible]: Visible[k] } & { cuerpo: { pos: Vec3; rumbo: number } };
/** Alguien con traje que pelea: camina con física, no por caminos. */
export class Cuerpo {
  readonly a: Andante;
  private readonly v: Quien;
  private readonly figura: FiguraPoblador;
  constructor(private j: Juego, pos: Vec3, semilla: number, pinta: () => Ropa, piel: Color, escala = 1) {
    this.a = new Andante([...pos], 0.3 * escala, 1.75 * escala);
    const datos = { ...alguienNuevo([], semilla % 97, pos, () => 0), semilla };
    this.v = { datos, cuerpo: { pos: this.a.pos, rumbo: 0 } as Quien['cuerpo'], animo: 'quieto', rapidez: 0, libre: true };
    this.figura = new FiguraPoblador(this.v, { ...aspecto(datos), piel, pinta });
    this.figura.objeto.scale.setScalar(escala);
    j.render.objetos.add(this.figura.objeto);
  }
  get pos(): Vec3 { return this.a.pos; }
  get centro(): Vec3 { const [x, y, z] = this.a.pos; return [x, y + this.a.alto * 0.55, z]; }
  mudar(p: Readonly<Vec3>): void { this.a.pos.splice(0, 3, ...p); this.a.vel = [0, 0, 0]; }
  ver(si: boolean): void { this.figura.objeto.visible = si; }
  reaccionar(r: Reaccion): void { this.figura.reaccionar(r); }
  /** `gesto`: levanta los brazos, para avisar. */
  dibujar(dt: number, gesto = false): void {
    const { v, a } = this;
    v.cuerpo.rumbo = a.rumbo; v.rapidez = a.enSuelo ? Math.min(5, Math.hypot(a.vel[0], a.vel[2])) : 0; v.animo = gesto ? 'trabaja' : 'quieto';
    this.figura.actualizar(v, [1e4, 0, 1e4], this.j.esNoche, dt);
  }
  liberar(): void { this.j.render.objetos.remove(this.figura.objeto); this.figura.liberar(); }
}
