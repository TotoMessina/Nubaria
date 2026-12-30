import type { Juego } from '../../motor/juego';
import type { EpocaViva } from '../estaciones';
import { famaDe, NIVELES as FAMAS } from '../fama/reglas';
import { heroeDe, NIVELES as HEROES } from '../heroe/reglas';
import { nadieDe } from '../nadie/reglas';
import type { PropiedadesVivas } from '../propiedades/catalogo';
import type { Puente } from '../pueblo/puente';
import { DISCIPLINAS, NIVELES as CASTILLOS, RANGOS, reinoDe } from '../reino/reglas';
import { relatosDe } from '../relatos/reglas';
import { senoresDe } from '../senores/reglas';
import { trabajosDe } from '../trabajos/encargos';
import { tratoDe } from '../trato/index';
import { type Final, SENORES } from './reglas';
import { CUENTA } from './textos';

/** Lo que se hizo en la partida, en números y nombres. */
export interface Vida {
  dia: number;
  final: Final | null;
  historias: number; quedan: number;
  faros: readonly [prendidos: number, hay: number];
  nadie: { destino: 'cosido' | 'afuera'; nombre: string | null } | null;
  /** Dominios que abren la puerta, y con cuántos hay alianza. */
  abiertos: number; alianzas: number;
  conocidos: number; amigos: number;
  trabajos: Readonly<Record<string, number>>;
  golpes: number;
  /** Cosas que pasan una vez, o que se sabe que pasaron. */
  hitos: readonly Hito[];
  heroe: { nivel: number; publica: boolean } | null;
  casas: number; negocios: number;
  pueblos: readonly string[]; vecinos: number;
  pareja: string | null; hijos: readonly string[];
  rango: number; castillo: number;
  fama: { nivel: number; puntos: number } | null;
}
export type Hito = 'dragon' | 'dragon:mio' | 'asedio' | 'banquete' | 'caravana' | 'torneo' | 'mago-circulo' | 'sexta-llama';
const HITOS: Readonly<Record<Hito, string>> = {
  dragon: 'Venciste al dragón de la cumbre', 'dragon:mio': 'Criaste un dragón, y te hace caso casi siempre', asedio: 'Defendiste tu castillo de la hueste del Barón Cardo', banquete: 'Diste un banquete del que todavía se habla',
  caravana: 'Llevaste una caravana a destino', torneo: 'Ganaste en los torneos de la Corona', 'mago-circulo': 'Entraste al círculo de los magos', 'sexta-llama': 'Encendiste la sexta llama',
};
export interface Renglon { cuanto?: string; que: string }
export interface Hoja { titulo: string; renglones: readonly Renglon[] }

/** Mira todo lo que comparten los demás paquetes. Lo que falta, cuenta como no hecho. */
export function vidaDe(j: Juego, final: Final | null): Vida {
  const s = senoresDe(j), rel = relatosDe(j), nadie = nadieDe(j), fama = famaDe(j), heroe = heroeDe(j), trato = tratoDe(j), reino = reinoDe(j), mias = (j.datos.propiedades as PropiedadesVivas | undefined)?.mias() ?? [];
  const suyos = (j.datos.pueblo as Puente | undefined)?.reino, gente = suyos?.pueblos.flatMap((p) => p.gente) ?? [], hay = s ? SENORES.filter((d) => s.sitio(d)) : [];
  return {
    dia: (j.datos.estacion as EpocaViva | undefined)?.dia ?? 0, final,
    historias: rel?.hechas().length ?? 0, quedan: rel?.quedan() ?? 0, faros: s?.pasos() ?? [0, 0],
    nadie: nadie?.destino ? { destino: nadie.destino, nombre: nadie.nombre } : null,
    abiertos: hay.filter((d) => s!.nivel(d) >= 1).length, alianzas: hay.filter((d) => s!.nivel(d) >= 3).length,
    conocidos: trato?.conocidos() ?? 0, amigos: trato?.amigos(3) ?? 0,
    trabajos: trabajosDe(j)?.hechos ?? {}, golpes: (j.datos.golpe as { hechos: number } | undefined)?.hechos ?? 0,
    hitos: (Object.keys(HITOS) as Hito[]).filter((h) => (h === 'torneo' ? DISCIPLINAS.some((d) => fama?.hizo(`torneo:${d}`)) : fama?.hizo(h))),
    heroe: heroe && heroe.renombre > 0 ? { nivel: heroe.nivel, publica: heroe.publica } : null,
    casas: mias.filter((p) => p.clase === 'casa').length, negocios: mias.filter((p) => p.clase === 'negocio').length,
    pueblos: suyos?.pueblos.filter((p) => p.gente.length).map((p) => p.nombre) ?? [], vecinos: gente.length,
    pareja: gente.find((d) => d.id === suyos?.vida.pareja)?.nombre ?? null, hijos: gente.filter((d) => d.hijo).map((d) => d.nombre),
    rango: reino?.rango ?? 0, castillo: reino?.nivel ?? 0,
    fama: fama ? { nivel: fama.nivel, puntos: Math.floor(fama.puntos) } : null,
  };
}

const juntar = (l: readonly string[]) => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
const TRABAJOS: Readonly<Record<string, readonly [uno: string, varios: string]>> = { reparto: ['paquete entregado', 'paquetes entregados'], caza: ['cacería cumplida', 'cacerías cumplidas'], viaje: ['pasajero llevado', 'viajes con pasajeros'], magia: ['encargo de magia', 'encargos de magia'] };
/** Las hojas del libro, sólo con lo que se hizo: ninguna línea marca lo que falta. */
export function hojas(v: Vida): Hoja[] {
  const n = (cuanto: number, uno: string, varios: string): Renglon[] => (cuanto > 0 ? [{ cuanto: `${cuanto}`, que: cuanto === 1 ? uno : varios }] : []), si = (va: unknown, que: string): Renglon[] => (va ? [{ que }] : []);
  const FINAL: Readonly<Record<Final, string>> = { descoser: 'Descosiste el mundo, y nadie se fue', dejar: 'Dejaste el mundo como estaba, que también es elegir', gobernar: 'Tomaste el hilo, y ahora te preguntan todo' };
  const todos = v.faros[1] > 0 && v.faros[0] >= v.faros[1];
  return [
    { titulo: 'El mundo', renglones: [
      ...n(v.dia, 'día en Nubaria', 'días en Nubaria'),
      ...n(v.historias, 'historia terminada', v.quedan ? 'historias terminadas' : 'historias terminadas: todas las que había'),
      ...n(v.faros[0], 'faro encendido', todos ? 'faros encendidos: no queda ninguno a oscuras' : 'faros encendidos'),
      ...si(v.nadie?.destino === 'cosido', `Encontraste a Nadie, y le cosiste un lugar${v.nadie?.nombre ? `. Ahora se llama ${v.nadie.nombre}` : ''}`), ...si(v.nadie?.destino === 'afuera', 'Encontraste a Nadie, y cerraste la costura con cuidado'),
      ...(v.final ? [{ que: FINAL[v.final] }] : []),
    ] },
    { titulo: 'La gente', renglones: [
      ...n(v.abiertos, 'dominio que te abre la puerta', 'dominios que te abren la puerta'), ...n(v.alianzas, 'alianza jurada', 'alianzas juradas'),
      ...n(v.conocidos, 'persona conocida', 'personas conocidas'), ...n(v.amigos, 'amistad de verdad', 'amistades de verdad'),
      ...si(v.pareja, `Compartís la vida con ${v.pareja}`), ...si(v.hijos.length, `Vieron crecer a ${juntar(v.hijos)}`),
    ] },
    { titulo: 'Tus andanzas', renglones: [
      ...Object.entries(TRABAJOS).flatMap(([o, [uno, varios]]) => n(v.trabajos[o] ?? 0, uno, varios)),
      ...n(v.golpes, 'gran golpe, y nadie vio nada', 'grandes golpes, y nadie vio nada'),
      ...v.hitos.map((h) => ({ que: HITOS[h] })),
      ...(v.heroe ? [{ que: `Con el traje puesto sos «${HEROES[v.heroe.nivel]!.nombre}»${v.heroe.publica ? '' : ', y casi nadie sabe quién hay abajo'}` }] : []),
    ] },
    { titulo: 'Lo tuyo', renglones: [
      ...n(v.casas, 'casa a tu nombre', 'casas a tu nombre'), ...n(v.negocios, 'negocio propio', 'negocios propios'),
      ...(v.pueblos.length ? [{ cuanto: `${v.vecinos}`, que: `${v.vecinos === 1 ? 'vecino' : 'vecinos'} en ${juntar(v.pueblos)}` }] : []),
      ...si(v.castillo > 0, `Levantaste tu ${CASTILLOS[v.castillo]?.nombre.toLowerCase()}`), ...si(v.rango > 0, `La Corona te nombró ${RANGOS[v.rango]?.nombre.toLowerCase()}`),
      ...(v.fama?.nivel ? [{ que: `Para la gente sos «${FAMAS[v.fama.nivel]!.nombre}», con ${v.fama.puntos} puntos de fama` }] : []),
    ] },
  ].filter((h) => h.renglones.length);
}
/** Cómo se llama el final, para la tapa. */
export const tapaDe = (v: Vida): string => (v.final ? CUENTA[v.final].nombre : 'Sin final todavía');
