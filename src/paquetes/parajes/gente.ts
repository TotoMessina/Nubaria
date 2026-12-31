import type * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Color, Vec3 } from '../../motor/tipos';
import type { IdPorte } from '../habitantes/portes';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import { type Traje, vestida } from '../senores/ropa';

type Quien = { -readonly [k in keyof Visible]: Visible[k] };
export type Nombre = 'nemesio' | 'rufo' | 'mecha' | 'wenceslao' | 'nieves' | 'sachiko' | 'yesca';
/** Quien atiende cada lugar: cómo se llama, qué es, qué hace mientras espera y qué se pone. */
export const GENTE: Readonly<Record<Nombre, { nombre: string; oficio: string; color: Color; gesto: IdPorte; traje: Traje }>> = {
  nemesio: { nombre: 'Nemesio', oficio: 'molinero', color: '#c9a86a', gesto: 'amasa', traje: { ropa: '#efe6d2', otra: '#efe6d2', bajo: '#6a5a48', filo: '#b8413a', cabeza: 'panuelo', piel: '#ecc8ac', pelo: '#c9c2b4', barba: 0.09, delantal: '#d8c39c' } },
  rufo: { nombre: 'Rufo', oficio: 'buscador de oro', color: '#c97f3a', gesto: 'otea', traje: { ropa: '#b0492e', otra: '#8a6a44', bajo: '#46566a', filo: '#e2cfa4', cabeza: 'galera', piel: '#b9835c', pelo: '#a8703a', barba: 0.16 } },
  mecha: { nombre: 'Mecha', oficio: 'buscadora de oro', color: '#c97f3a', gesto: 'muele', traje: { ropa: '#5f7f8f', otra: '#e2cfa4', bajo: '#6a4a34', filo: '#d8a24a', cabeza: 'trenzas', piel: '#8f5f40', pelo: '#2c1e17', delantal: '#8a6a44' } },
  wenceslao: { nombre: 'Wenceslao', oficio: 'cochero', color: '#8a6fc0', gesto: 'vigila', traje: { ropa: '#33294a', otra: '#33294a', bajo: '#1d1626', filo: '#c9a04a', cabeza: 'galera', piel: '#dcd6e4', pelo: '#8a8594', capa: '#241c36', cuello: true } },
  nieves: { nombre: 'Abuela Nieves', oficio: 'cuida el refugio', color: '#5f93b8', gesto: 'revuelve', traje: { ropa: '#8a3f4a', otra: '#d8cbb8', bajo: '#4a3a2e', filo: '#efe6da', cabeza: 'panuelo', piel: '#e0b494', pelo: '#e4e0da', falda: true, pieles: '#e6e2da', delantal: '#d8cbb8' } },
  sachiko: { nombre: 'Sachiko', oficio: 'sirve el té', color: '#d8829a', gesto: 'ofrece', traje: { ropa: '#7fa58f', otra: '#7fa58f', bajo: '#3a4a44', filo: '#f0c4cf', cabeza: 'rodete', piel: '#ecc8ac', pelo: '#2c2430', falda: true } },
  yesca: { nombre: 'Yesca', oficio: 'herrero de la lava', color: '#d9642f', gesto: 'martilla', traje: { ropa: '#5a3a30', otra: '#3a3234', bajo: '#2e2a2c', filo: '#e8923a', cabeza: 'panuelo', piel: '#6d4732', pelo: '#1f1714', barba: 0.12, delantal: '#7a4a2c' } },
};

/** Alguien que espera en su lugar, haciendo lo suyo, y deja todo para atender a quien se acerca. */
export class Anfitrion {
  readonly objeto: THREE.Object3D;
  private readonly visible: Quien;
  private readonly figura: FiguraPoblador;
  constructor(private j: Juego, quien: Nombre, readonly pos: Vec3, rumbo: number) {
    const { traje, color, gesto } = GENTE[quien], gente = vestida(`paraje-${quien}`, traje, color), semilla = 700 + Object.keys(GENTE).indexOf(quien);
    this.visible = { datos: { ...alguienNuevo([], semilla, pos, () => 0), semilla }, cuerpo: { pos, rumbo } as Quien['cuerpo'], animo: 'trabaja', rapidez: 0, libre: true };
    this.figura = new FiguraPoblador(this.visible, gente.aspecto(gente.roles[0]!, semilla));
    this.figura.gesto = gesto;
    this.objeto = this.figura.objeto;
    j.render.objetos.add(this.objeto);
  }
  empunar(o: THREE.Object3D): void { this.figura.empunar(o); }
  festejar(): void { this.figura.reaccionar('baila'); }
  actualizar(dt: number): void { this.figura.actualizar(this.visible, this.j.jugador.ojos, this.j.esNoche, dt); }
  liberar(): void { this.j.render.objetos.remove(this.objeto); this.figura.liberar(); }
}
