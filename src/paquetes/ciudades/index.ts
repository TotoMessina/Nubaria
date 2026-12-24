import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe, type Poblado } from '../vecindad/trazado';
import type { Vecino } from '../vecindad/vecino';
import { ESCARCHA } from './escarcha';
import * as B from './escarcha/bloques';
import { bloques } from './escarcha/bloques';
import { campanada, Historia, nuevo, type Guardado as Relato } from './escarcha/historia';
import { fundar, instalar, pisada, quitar } from './trazado';
import type { Ciudad, Cultura } from './tipos';
import { Vida } from './vida';

export const CULTURAS: Record<string, Cultura> = { escarcha: ESCARCHA };
/** Metros a la plaza para que lo que se toca sea de esa ciudad. */
const DE_ACA = 40;
interface Guardado { /** Qué ciudades hay en esta partida: donde ya se había construido queda el pueblo de antes. */ hay: Record<string, boolean>; escarcha: Relato }

/** El pueblo pasa a ser la ciudad: mismas amistades y tratos, más camas y otro centro. */
export function crecer(t: Poblado, c: Ciudad, reja: number): void {
  // La reja se abre jugando, así que no se arregla como lo demás.
  Object.assign(t, { origen: t.origen ?? t.centro, centro: c.centro, camas: c.camas, puesto: c.puesto, muelle: c.muelle, antes: c.antes, obra: c.obra.filter(([, b]) => b !== reja) });
}

/** Los pueblos vecinos hechos ciudades: cada cultura con sus edificios, su gente y su historia. */
export default {
  id: 'ciudades',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = { hay: {}, escarcha: nuevo() }, cargado = false, vidas = new Map<string, Vida>(), ciudades: Ciudad[] = [], juego: Juego | null = null;
    const vecinoDe = (c: Ciudad): Vecino | undefined => pueblosVecinos.lista().find((v) => claveDe(v.t) === c.clave);
    const ciudadEn = (p: Vec3): Ciudad | undefined => ciudades.find((c) => Math.hypot(c.centro[0] - p[0], c.centro[2] - p[2]) < DE_ACA);
    const vidaDe = (t: Poblado): Vida | undefined => {
      const k = claveDe(t), c = ciudades.find((x) => x.clave === k);
      if (!c || !juego) return undefined;
      let v = vidas.get(k);
      if (!v) { const vecino = vecinoDe(c); if (!vecino) return undefined; vidas.set(k, (v = new Vida(juego, c, CULTURAS[c.cultura]!, ciudades.indexOf(c), (j, h) => historia.propio(vecino, vidas.get(k)!)(j, h)))); }
      return v;
    };
    const historia = new Historia(() => {
      const ciudad = ciudades.find((c) => c.clave === g.escarcha.capital), vecino = ciudad && vecinoDe(ciudad), vida = vecino && vidaDe(vecino.t);
      return ciudad && vecino && vida ? { ciudad, vecino, vida } : null;
    });
    pueblosVecinos.vida = vidaDe;

    const con = (f: (j: Juego, c: Ciudad, p: Vec3) => boolean) => (j: Juego, p: Vec3): boolean => { const c = ciudadEn(p); return c ? f(j, c, p) : false; };
    bloques(r, {
      [B.COPA]: con((j, c) => historia.fuego(j, c)), [B.RUNA]: con((j, c, p) => historia.piedra(j, c, p)), [B.LENTE]: con((j, c) => historia.lente(j, c)), [B.REJA]: con((j, c) => historia.reja(j, c)), [B.ATRIL]: (j) => historia.atril(j),
      [B.CAMPANA]: () => { campanada(); return true; },
    });
    r.nota({ id: 'ciudades', renglones: (j) => historia.renglon(j) });
    r.ficha(
      { id: 'ciudades:escarcha', capitulo: 'Pueblos', nombre: 'Ciudades de Escarcha', objeto: B.ESTANDARTE, detalle: 'Piedra, pizarra y un fuego en la plaza que no se apaga. De noche vigila la guardia; al caer el sol, todos van a la taberna.', pista: 'Tienen muralla, en las islas nevadas de afuera.' },
      { id: 'ciudades:brasa', capitulo: 'Pueblos', nombre: 'Brasa eterna', objeto: B.BRASA, detalle: 'Un pedazo del fuego de los faros. Alumbra lejos y calienta como un hogar.', pista: 'La dan en la ciudad del fuego, a quien llega hasta el final de su historia.' },
    );

    // Después de todo lo demás: se acomoda a lo que ya hay.
    r.etapa({ id: 'ciudades', orden: 160, anillo: 'tambien', borde: 'solo', generar: (ctx) => {
      ctx.datos.ciudades = ((ctx.datos.vecindad as Poblado[] | undefined) ?? []).flatMap((t): Ciudad[] => {
        const cultura = CULTURAS[t.bioma], c = cultura && cultura.usa.every((id) => r.existe(id)) ? fundar(ctx, t, cultura, ctx.azar) : null;
        return c ? [c] : [];
      });
    } });

    /** En una partida de antes, donde alguien construyó queda el pueblo que había. */
    const preparar = (j: Juego, m: Mundo): void => {
      const pueblos = (j.datos.vecindad as Poblado[] | undefined) ?? [], planta = (n: number) => r.def(n).id.startsWith('jardin:'), reja = r.num(B.REJA);
      ciudades = ((j.datos.ciudades as Ciudad[] | undefined) ?? []).filter((c) => {
        const t = pueblos.find((p) => claveDe(p) === c.clave);
        if (!t) return false;
        if (g.hay[c.clave] === undefined) {
          g.hay[c.clave] = j.partidaNueva || !pisada(m, c, planta);
          if (!j.partidaNueva) { if (g.hay[c.clave]) instalar(m, c); else quitar(m, c); j.jugador.liberar(m); }
        }
        if (g.hay[c.clave]) crecer(t, c, reja);
        return g.hay[c.clave];
      });
    };
    r.sistema({
      id: 'ciudades',
      guardar: () => g,
      cargar(_, d) { g = d as Guardado; cargado = true; },
      iniciar(j) {
        // Va antes que los pueblos, que ya se encuentran con la ciudad en su lugar.
        if (!cargado) g = { hay: {}, escarcha: nuevo() };
        cargado = false;
        juego = historia.juego = j;
        historia.g = g.escarcha;
        vidas = new Map();
        preparar(j, j.mundo);
        const nevadas = ciudades.filter((c) => c.cultura === 'escarcha' && c.lugares.atril && c.lugares.reja);
        if (!nevadas.some((c) => c.clave === g.escarcha.capital) && !g.escarcha.paso) g.escarcha.capital = nevadas.sort((a, b) => b.edificios.length - a.edificios.length)[0]?.clave ?? null;
        const c = ciudades.find((x) => x.clave === g.escarcha.capital);
        if (c && g.escarcha.paso >= 5) historia.abrir(j, c);
      },
    });
  },
} satisfies Paquete;
