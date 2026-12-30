import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { CULTURAS } from '../ciudades/index';
import type { Ciudad } from '../ciudades/tipos';
import { Andante } from '../criaturas/andante';
import { guirnalda, guitarra, manta, poste } from '../feria/modelos';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import { lugaresPara, type Clase } from './reglas';

export type Papel = 'compra' | 'comida' | 'cosas' | 'toca';
const PAPELES: Readonly<Record<Clase, readonly { papel: Papel; oficio: string }[]>> = {
  mercado: [{ papel: 'compra', oficio: 'Compra al paso' }, { papel: 'comida', oficio: 'Comidas y productos' }, { papel: 'cosas', oficio: 'Cosas usadas y de papel' }],
  fiesta: [{ papel: 'toca', oficio: 'Música' }],
};
/** Postes de los que cuelgan las guirnaldas en una fiesta, y su alto. */
const POSTES = 5, ALTO = 2.5, SE_VE = 60;
type Quien = Visible & { animo: Visible['animo'] };
export interface Puestero { papel: Papel; oficio: string; nombre: string; piso: Vec3; v: Quien; figura: FiguraPoblador; charla: Interactuable }

/** Lo que se arma en la plaza un día de mercado o de fiesta. No cambia ningún bloque. */
export class Montaje {
  readonly gente: Puestero[] = [];
  private grupo = new THREE.Group();
  private luces = new THREE.MeshBasicMaterial({ vertexColors: true });
  private tela = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.4);

  constructor(private j: Juego, readonly ciudad: Ciudad, readonly clase: Clase, semilla: number, hablar: (p: Puestero) => void) {
    const cultura = CULTURAS[ciudad.cultura]!, papeles = PAPELES[clase], [cx, , cz] = ciudad.centro, postes: Vec3[] = [];
    const lugares = lugaresPara(j.mundo, ciudad.centro, ciudad.puertas, papeles.length + (clase === 'fiesta' ? POSTES : 0));
    lugares.forEach((p, i) => {
      const de = papeles[i], piso: Vec3 = [p[0] + 0.5, p[1], p[2] + 0.5];
      if (!de) { postes.push(piso); return; }
      const n = semilla + i * 7, ella = n % 2 === 0, lista = cultura.nombres[ella ? 'ella' : 'el'], nombre = lista[(n * 5 + 3) % lista.length]!, cuerpo = new Andante([...piso], 0.26, 1.7), dx = cx + 0.5 - piso[0], dz = cz + 0.5 - piso[2];
      cuerpo.rumbo = Math.atan2(dx, dz);
      const v: Quien = { datos: { ...alguienNuevo([], 41000 + n, piso, () => 0.5), nombre, semilla: n * 977 }, cuerpo, animo: 'quieto', rapidez: 0 };
      const figura = new FiguraPoblador(v, cultura.aspecto({ id: 'mercader', oficio: de.oficio, dice: [], ...(ella ? { ella: true } : {}) }, n * 977));
      const x: Puestero = { ...de, nombre, piso, v, figura, charla: { radio: 0.8, nombre, rotulo: de.papel === 'toca' ? `Hablar con ${nombre}` : `${de.oficio}: ver el puesto`, centro: () => [piso[0], piso[1] + 0.95, piso[2]], alUsar: () => hablar(x) } };
      this.gente.push(x);
      this.grupo.add(figura.objeto);
      j.interactuables.add(x.charla);
      if (de.papel === 'toca') { figura.gesto = 'guitarrea'; const g = new THREE.Mesh(guitarra(), this.tela); g.position.set(0.02, 1.04, 0.24); figura.objeto.add(g); }
      else {
        const l = Math.hypot(dx, dz) || 1, m = j.mundo, a = Math.floor(piso[0] + (dx / l) * 1.1), c = Math.floor(piso[2] + (dz / l) * 1.1);
        if (m.solido(a, p[1] - 1, c) && !m.solido(a, p[1], c) && !m.liquido(a, p[1], c)) { const g = new THREE.Mesh(manta(de.papel !== 'compra'), this.tela); g.position.set(piso[0] + (dx / l) * 0.95, piso[1], piso[2] + (dz / l) * 0.95); g.rotation.y = cuerpo.rumbo; this.grupo.add(g); }
        const s = cuerpo.rumbo - Math.PI / 2;
        postes.push([piso[0] + Math.sin(s) * 0.85, piso[1], piso[2] + Math.cos(s) * 0.85]);
      }
    });
    // Las guirnaldas dan la vuelta a la plaza, de poste en poste.
    postes.sort((a, b) => Math.atan2(a[2] - cz, a[0] - cx) - Math.atan2(b[2] - cz, b[0] - cx));
    postes.forEach((p, i) => {
      const palo = new THREE.Mesh(poste(ALTO), this.tela), q = postes[(i + 1) % postes.length]!;
      palo.position.set(...p);
      this.grupo.add(palo);
      if (postes.length < 2 || (postes.length === 2 && i)) return;
      const { soga, luces } = guirnalda([p[0], p[1] + ALTO, p[2]], [q[0], q[1] + ALTO, q[2]]);
      this.grupo.add(new THREE.Mesh(soga, this.tela), new THREE.Mesh(luces, this.luces));
    });
    j.render.objetos.add(this.grupo);
  }
  get musico(): Vec3 | undefined { return this.gente.find((g) => g.papel === 'toca')?.piso; }
  actualizar(dt: number): void {
    const { j } = this, [x, , z] = j.jugador.pos, cerca = Math.hypot(this.ciudad.centro[0] - x, this.ciudad.centro[2] - z) < SE_VE;
    if (!(this.grupo.visible = cerca)) return;
    this.luces.color.set('#ffe2a0').multiplyScalar(j.esNoche ? 2.2 : 1.1);
    for (const g of this.gente) {
      g.v.animo = g.papel === 'toca' ? 'trabaja' : 'quieto';
      // Quien toca mira a la plaza; los demás, a quien se acerca.
      g.figura.actualizar(g.v, g.papel === 'toca' ? [g.piso[0], -90, g.piso[2]] : j.jugador.ojos, j.esNoche, dt);
    }
  }
  sacar(): void {
    for (const g of this.gente) { this.j.interactuables.delete(g.charla); this.grupo.remove(g.figura.objeto); g.figura.liberar(); }
    this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.luces.dispose(); this.tela.dispose();
    this.j.render.objetos.remove(this.grupo);
  }
}
