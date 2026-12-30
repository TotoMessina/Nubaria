import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { DibujoBarco } from '../barco/dibujo';
import { Andante } from '../criaturas/andante';
import { FiguraPoblador, type Visible } from '../pueblo/figura';
import { alguienNuevo } from '../pueblo/gente';
import { guirnalda, guitarra, manta, poste } from './modelos';
import { sitios } from './reglas';

export type Papel = 'compra' | 'vende' | 'toca';
const PAPELES: readonly { papel: Papel; nombre: string; semilla: number }[] = [{ papel: 'compra', nombre: 'Delfina, la compradora', semilla: 51234 }, { papel: 'vende', nombre: 'Ramiro, el buhonero', semilla: 90817 }, { papel: 'toca', nombre: 'Celeste, la guitarrera', semilla: 24693 }];
/** Segundos del viaje de los barcos, metros de donde vienen, y lo que tarda en bajar la gente. */
export const VIAJE = 14, LEJOS = 95, BAJA = 7;
const ALTO = 13, SE_VE = 80, POSTE = 2.3;
const suave = (k: number) => { const u = Math.max(0, Math.min(1, k)); return u * u * (3 - 2 * u); };

/** Los barcos y la gente de una feria. Se arma con lo que haya alrededor del mercado; no cambia ningún bloque. */
export class Visita {
  private grupo = new THREE.Group();
  private barcos: { d: DibujoBarco; ancla: Vec3; rumbo: number; pos: Vec3; vel: Vec3 }[] = [];
  readonly gente: { papel: Papel; piso: Vec3; v: Visible & { animo: Visible['animo'] }; figura: FiguraPoblador; charla: Interactuable }[] = [];
  private adornos = new THREE.Group();
  private luces = new THREE.MeshBasicMaterial({ vertexColors: true });
  private tela = materialModelo({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }, 0.4);
  /** Segundos desde que llegan, o los que faltan para irse del todo. */
  private t: number;
  private yendo = false;

  constructor(private j: Juego, readonly lugar: Vec3, /** Ya estaban al abrir la partida. */ yaEstan: boolean, hablar: (p: Papel) => void) {
    const m = j.mundo, [x, y, z] = lugar, donde = sitios(m, lugar, PAPELES.length);
    this.t = yaEstan ? VIAJE + BAJA : 0;
    donde.forEach((p, i) => {
      const { papel, nombre, semilla } = PAPELES[i]!, piso: Vec3 = [p[0] + 0.5, p[1], p[2] + 0.5], cuerpo = new Andante([...piso], 0.26, 1.7);
      cuerpo.rumbo = Math.atan2(x + 0.5 - piso[0], z + 0.5 - piso[2]);
      const v = { datos: { ...alguienNuevo([], 9000 + i, piso, () => 0.5), nombre, semilla }, cuerpo, animo: 'quieto' as Visible['animo'], rapidez: 0 }, figura = new FiguraPoblador(v);
      const charla: Interactuable = { get radio() { return figura.objeto.visible ? 0.8 : 0; }, nombre, rotulo: `Hablar con ${nombre.split(',')[0]}`, centro: () => [cuerpo.pos[0], cuerpo.pos[1] + 0.95, cuerpo.pos[2]], alUsar: () => hablar(papel) };
      this.gente.push({ papel, piso, v, figura, charla });
      this.grupo.add(figura.objeto);
      j.interactuables.add(charla);
      if (papel === 'toca') { figura.gesto = 'guitarrea'; const g = new THREE.Mesh(guitarra(), this.tela); g.position.set(0.02, 1.04, 0.24); figura.objeto.add(g); }
      else {
        // La manta va adelante, si el piso sigue parejo.
        const dx = Math.sin(cuerpo.rumbo), dz = Math.cos(cuerpo.rumbo), a = Math.floor(piso[0] + dx * 1.1), c = Math.floor(piso[2] + dz * 1.1);
        if (m.solido(a, p[1] - 1, c) && !m.solido(a, p[1], c) && !m.canal(a, p[1] - 1, c)) { const g = new THREE.Mesh(manta(papel === 'vende'), this.tela); g.position.set(piso[0] + dx * 0.95, piso[1], piso[2] + dz * 0.95); g.rotation.y = cuerpo.rumbo; this.adornos.add(g); }
      }
    });
    // Del toldo del mercado salen las guirnaldas, cada una a un poste al lado de su feriante.
    for (const { piso, v } of this.gente) {
      const s = v.cuerpo.rumbo - Math.PI / 2, pie: Vec3 = [piso[0] + Math.sin(s) * 0.75, piso[1], piso[2] + Math.cos(s) * 0.75], { soga, luces } = guirnalda([x + 0.5, y + 1.95, z + 0.5], [pie[0], pie[1] + POSTE, pie[2]]), palo = new THREE.Mesh(poste(POSTE), this.tela);
      palo.position.set(...pie);
      this.adornos.add(new THREE.Mesh(soga, this.tela), new THREE.Mesh(luces, this.luces), palo);
    }
    this.grupo.add(this.adornos);
    for (const [k, [dx, dz]] of ([[9, 5], [-8, -7]] as const).entries()) {
      let techo = y;
      for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) if (m.dentro(x + dx + a, y, z + dz + c)) techo = Math.max(techo, m.cima(x + dx + a, z + dz + c));
      const d = new DibujoBarco();
      this.grupo.add(d.objeto);
      this.barcos.push({ d, ancla: [x + dx, techo + 5 + k * 1.5, z + dz], rumbo: Math.atan2(-dx, dz) + (k ? 0.5 : -0.5), pos: [0, -60, 0], vel: [0, 0, 0] });
    }
    j.render.objetos.add(this.grupo);
    this.ubicar(0);
  }
  get lista(): boolean { return !this.yendo && this.t >= VIAJE + BAJA; }
  get lejos(): number { const [x, , z] = this.j.jugador.pos; return Math.hypot(this.lugar[0] + 0.5 - x, this.lugar[2] + 0.5 - z); }
  /** Donde se paró quien toca. */
  get musico(): Vec3 | undefined { return this.gente.find((g) => g.papel === 'toca')?.piso; }
  despedir(): void { if (!this.yendo) { this.yendo = true; this.t = Math.min(this.t, VIAJE + BAJA); } }

  private ubicar(dt: number): void {
    const u = suave(this.t / VIAJE);
    this.barcos.forEach((b, i) => {
      const l = Math.hypot(b.ancla[0] - this.lugar[0], b.ancla[2] - this.lugar[2]), dx = (b.ancla[0] - this.lugar[0]) / l, dz = (b.ancla[2] - this.lugar[2]) / l, falta = 1 - u;
      const va: Vec3 = [b.ancla[0] + dx * LEJOS * falta, b.ancla[1] + falta * 16, b.ancla[2] + dz * LEJOS * falta];
      for (const e of [0, 1, 2] as const) { b.vel[e] = dt ? Math.max(-9, Math.min(9, (va[e] - b.pos[e]) / dt)) : 0; b.pos[e] = va[e]; }
      // Llega de frente, se pone de costado al anclar y se va de proa.
      const viaje = this.yendo ? Math.atan2(dx, -dz) : Math.atan2(-dx, dz), giro = Math.atan2(Math.sin(b.rumbo - viaje), Math.cos(b.rumbo - viaje)), r = viaje + giro * suave((u - 0.75) * 4), seno = Math.sin(r), coseno = -Math.cos(r);
      b.d.actualizar({ pos: b.pos, vel: b.vel, proa: [seno, coseno], rumbo: r, vira: i ? 0.1 : -0.1, posado: false, abordo: false }, dt, this.j.esNoche);
    });
  }
  /** Devuelve false cuando ya se fueron. */
  actualizar(dt: number, suena: boolean): boolean {
    const { j } = this;
    this.t += this.yendo ? -dt : dt;
    if (this.yendo && this.t <= 0) return false;
    this.ubicar(dt);
    const cerca = this.lejos < SE_VE, baja = Math.max(0, Math.min(1, (this.t - VIAJE) / BAJA));
    this.adornos.visible = cerca && baja >= 1;
    this.luces.color.set('#ffe2a0').multiplyScalar(j.esNoche ? 2.2 : 1.1);
    for (const g of this.gente) {
      const aire = baja < 1, { v } = g;
      v.animo = aire ? 'llega' : g.papel === 'toca' && suena ? 'trabaja' : 'quieto';
      v.cuerpo.pos[1] = g.piso[1] + ALTO * (1 - baja);
      if ((g.figura.objeto.visible = cerca && baja > 0)) g.figura.actualizar(v, g.papel === 'toca' ? [g.piso[0], -90, g.piso[2] + 60] : j.jugador.ojos, j.esNoche, dt);
    }
    return true;
  }
  sacar(): void {
    for (const g of this.gente) { this.j.interactuables.delete(g.charla); g.figura.liberar(); }
    for (const b of this.barcos) b.d.liberar();
    this.adornos.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.luces.dispose(); this.tela.dispose();
    this.j.render.objetos.remove(this.grupo);
  }
}
