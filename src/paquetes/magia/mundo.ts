import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Persona, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { guardiasDe, libre } from '../guardias/reglas';
import { ciudadesDe } from '../propiedades/catalogo';
import { tratoDe } from '../trato';
import type { Cual } from './reglas';

type Quien = Interactuable & { persona: Persona };
/** Metros a los que la gente mira un hechizo, y a los que un monstruo explica cualquier chispa. */
const MIRAN = 9, PELIGRO = 14, CIUDAD = 60;
/** Segundos entre un comentario y otro, y entre un susto y otro. */
const COMENTAN = 25, SUSTO = 3;
/** Lo que suma a la amistad de cada persona ver magia, una vez por día, y lo que resta un susto. */
const GUSTA = 1, MOLESTA = -4;

/** Lo que dice la gente al ver cada hechizo. Los que no están, no llaman la atención. */
export const DICEN: Partial<Record<Cual | 'nino', readonly string[]>> = {
  luz: ['¡Qué lindo! ¿Me acompañás hasta casa con eso?', 'Con una así ahorro un montón en velas.'],
  atraer: ['¿También trae las llaves que perdí el martes?', '¡Vino todo solo! Yo tengo que agacharme.'],
  brisa: ['¡Avisá, que casi me vuela el sombrero!', '¿Viste ese salto? ¿Vos lo viste?'],
  brote: ['¡Creció! Lo miré todo el mes y nada, y ahora…', '¿Harías lo mismo con mis tomates?'],
  escudo: ['Brillás como una vidriera.', '¿Eso también para la lluvia?'],
  paso: ['¿Eh? ¿Dónde…? ¡Ah, ahí!', 'Parpadeé y ya no estabas.'],
  puente: ['¡Un puente de la nada! El municipio tarda tres años.', 'Lindo puente. Pasá vos primero.'],
  cura: ['Cayeron pétalos. ¡Y no hay ningún árbol!', 'Qué rico olor. ¿Eso fuiste vos?'],
  farol: ['Seguilo, seguilo, que se va.', 'Mi abuela contaba de faroles así.'],
  nino: ['¡Otra! ¡Otra! ¡Otra!', '¡Cuando sea grande quiero una varita!', '¿Podés convertir a mi hermano en rana?'],
};
export const RETAN: readonly string[] = ['¡Eh! ¡Con eso no se juega!', '¡Cuidado, que acá vive gente!', '¡Casi me quemás la ceja! ¡La buena!'];
export const GRACIAS: readonly string[] = ['¡Le diste! Uf. Gracias, en serio.', '¡Uno menos! Ya puedo salir a la calle.'];
const una = <T>(l: readonly T[], azar: () => number): T => l[Math.floor(azar() * l.length)]!;
const metros = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** La gente que mira: se asombra, agradece o se enoja. */
export class Publico {
  /** Quienes ya vieron magia hoy. */
  vieron = new Set<string>();
  private habla = 0;
  private susto = 0;
  constructor(private azar: () => number = Math.random) {}
  private cerca(j: Juego, p: Readonly<Vec3>, radio: number): Quien[] {
    return [...j.interactuables].filter((q): q is Quien => !!q.persona && !q.persona.ocupado && metros(q.centro(), p) < radio).sort((a, b) => metros(a.centro(), p) - metros(b.centro(), p));
  }
  hayPeligro(j: Juego): boolean { return [...j.golpeables].some((g) => g.hostil && metros(g.centro(), j.jugador.pos) < PELIGRO); }
  private decir(j: Juego, q: Quien, dice: string): void { if (this.habla > 0) return; this.habla = COMENTAN; j.avisar(`${q.nombre ?? 'Alguien'}: «${dice}»`, 4000); }
  /** Se lanzó algo que vale la pena mirar. */
  mirar(j: Juego, id: Cual): void {
    const frases = DICEN[id];
    if (!frases) return;
    const pies = j.jugador.pos, van = this.cerca(j, [pies[0], pies[1] + 1, pies[2]], MIRAN).filter((q) => { const [x, y, z] = q.centro(); return libre(j.mundo, pies, [x, y - 1, z]); }).slice(0, 4), t = tratoDe(j);
    for (const q of van) {
      q.persona.atender?.();
      q.persona.reaccionar?.(q.persona.nino ? 'baila' : this.azar() < 0.5 ? 'rie' : 'asiente');
      if (this.vieron.has(q.persona.id)) continue;
      this.vieron.add(q.persona.id);
      t?.sumar(q, GUSTA);
      t?.expresar(q, '✨', 'encanta');
    }
    if (van[0]) this.decir(j, van[0], una(van[0].persona.nino ? DICEN.nino! : frases, this.azar));
  }
  /** Algo peligroso pasó cerca de alguien. Devuelve true si le molestó. */
  asustar(j: Juego, p: Readonly<Vec3>, radio: number): boolean {
    const q = this.cerca(j, p, radio)[0];
    if (!q || this.susto > 0 || this.hayPeligro(j)) return false;
    this.susto = SUSTO;
    bandosDe(j)?.hecho('susto');
    q.persona.atender?.();
    q.persona.reaccionar?.('enoja');
    const t = tratoDe(j);
    t?.sumar(q, MOLESTA);
    t?.expresar(q, '💢', 'mal');
    sonar({ tono: 520, hasta: 760, dura: 0.18, onda: 'triangle', volumen: 0.08 });
    const c = ciudadesDe(j).find((x) => Math.hypot(x.centro[0] - p[0], x.centro[2] - p[2]) < CIUDAD), suya = q.persona.id.startsWith('ciudad:');
    if (c && suya && guardiasDe(j)?.susto(c.clave, 'Asustaste a la gente con la varita, y llamaron a la guardia.')) return true;
    j.avisar(`${q.nombre ?? 'Alguien'}: «${una(RETAN, this.azar)}»`, 3500);
    return true;
  }
  /** Se le dio a un monstruo delante de la gente. */
  agradecer(j: Juego, p: Readonly<Vec3>): void { const q = this.cerca(j, p, MIRAN)[0]; if (!q || this.habla > 0) return; q.persona.reaccionar?.('asiente'); this.decir(j, q, una(GRACIAS, this.azar)); }
  /** Alguien ganó un duelo a la vista de todos. */
  festejar(j: Juego): void { for (const q of this.cerca(j, j.jugador.pos, 14).slice(0, 6)) { q.persona.atender?.(); q.persona.reaccionar?.('baila'); } }
  pasar(dt: number): void { this.habla -= dt; this.susto -= dt; }
}
