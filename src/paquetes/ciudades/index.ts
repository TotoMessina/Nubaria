import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe, type Poblado } from '../vecindad/trazado';
import type { Vecino } from '../vecindad/vecino';
import { BOSQUE } from './bosque';
import * as V from './bosque/bloques';
import * as Arbol from './bosque/historia';
import { ESCARCHA } from './escarcha';
import * as B from './escarcha/bloques';
import { bloques } from './escarcha/bloques';
import { campanada, Historia, nuevo, type Guardado as Relato } from './escarcha/historia';
import { HONGOS } from './hongos';
import * as H from './hongos/bloques';
import * as Hondo from './hongos/historia';
import { PRISMA } from './prisma';
import * as P from './prisma/bloques';
import * as Aviso from './prisma/historia';
import { instalar, pisada, quitar } from './trazado';
import type { Ciudad, Cultura } from './tipos';
import { type Habitante, Vida, type Propio } from './vida';
import { CEREZOS } from './cerezos';
import * as Z from './cerezos/bloques';
import * as Nombre from './cerezos/historia';
import { CORONA } from './corona';
import { MAREA } from './marea';
import { MEDIANOCHE } from './medianoche';
import { PLIEGO } from './pliego';
import { RAIZ } from './raiz';
import { VAPOR } from './vapor';
import { VOLTAJE } from './voltaje';
import { VOLCAN } from './volcan';
import * as F from './volcan/bloques';
import * as Llaves from './volcan/historia';
import { chico, llaves as dibujoLlaves, luzLlaves, luzMesa, mesa } from './vispera/dibujo';
import { LLAVES, MESA, nuevo as sinPedazos, Vispera, type Guardado as Carta } from './vispera/historia';
import { ORDEN } from './vispera/textos';

export const CULTURAS: Record<string, Cultura> = { escarcha: ESCARCHA, bosque: BOSQUE, hongos: HONGOS, prisma: PRISMA, volcan: VOLCAN, cerezos: CEREZOS, corona: CORONA, voltaje: VOLTAJE, vapor: VAPOR, raiz: RAIZ, medianoche: MEDIANOCHE, marea: MAREA, pliego: PLIEGO };
/** Las ciudades que ya terminaron su historia, en cualquier archipiélago. */
export const contadas: { lista: () => readonly string[] } = { lista: () => [] };
/** Lo que otro paquete le hace decir a la gente de una ciudad sin historia propia. */
export const habla: { de: ((j: Juego, cultura: string, h: Habitante) => ReturnType<Propio>) | null } = { de: null };
/** Opciones que otros paquetes suman a la charla con la gente de una ciudad. */
export const suman = new Set<(j: Juego, cultura: string, h: Habitante) => Dialogo['opciones']>();
/** Metros a la plaza para que lo que se toca sea de esa ciudad. */
const DE_ACA = 40;
/** En cuántas islas se prueba fundar una ciudad donde no había pueblo. */
const PRUEBA = 3;
interface Guardado { /** Qué ciudades hay en esta partida: donde ya se había construido queda el pueblo de antes. */ hay: Record<string, boolean>; escarcha: Relato; bosque: Arbol.Guardado; hongos: Hondo.Guardado; prisma: Aviso.Guardado; volcan: Llaves.Guardado; cerezos: Nombre.Guardado }
const vacio = (): Guardado => ({ hay: {}, escarcha: nuevo(), bosque: Arbol.nuevo(), hongos: Hondo.nuevo(), prisma: Aviso.nuevo(), volcan: Llaves.nuevo(), cerezos: Nombre.nuevo() });

/** El pueblo pasa a ser la ciudad: mismas amistades y tratos, más camas y otro centro. */
export function crecer(t: Poblado, c: Ciudad, cierran: readonly number[]): void {
  // Lo que se abre jugando no se arregla como lo demás.
  Object.assign(t, { origen: t.origen ?? t.centro, centro: c.centro, camas: c.camas, puesto: c.puesto, muelle: c.muelle, antes: c.antes, obra: c.obra.filter(([, b]) => !cierran.includes(b)) });
}

/** Los pueblos vecinos hechos ciudades: cada cultura con sus edificios, su gente y su historia. */
export default {
  id: 'ciudades',
  requiere: ['base'],
  instalar(r) {
    let g = vacio(), cargado = false, vidas = new Map<string, Vida>(), ciudades: Ciudad[] = [], juego: Juego | null = null;
    const vecinoDe = (c: Ciudad): Vecino | undefined => pueblosVecinos.lista().find((v) => claveDe(v.t) === c.clave);
    const ciudadEn = (p: Vec3): Ciudad | undefined => ciudades.find((c) => Math.hypot(c.centro[0] - p[0], c.centro[2] - p[2]) < DE_ACA);
    const vidaDe = (t: Poblado): Vida | undefined => {
      const k = claveDe(t), c = ciudades.find((x) => x.clave === k);
      if (!c || !juego) return undefined;
      let v = vidas.get(k);
      if (!v) { const vecino = vecinoDe(c); if (!vecino) return undefined; vidas.set(k, (v = new Vida(juego, c, CULTURAS[c.cultura]!, ciudades.indexOf(c), (j, h) => { const q = vispera.comenta(c.cultura, h, cuentan[c.cultura]?.propio(vecino, vidas.get(k)!)(j, h) ?? habla.de?.(j, c.cultura, h) ?? {}), mas = [...suman].flatMap((f) => f(j, c.cultura, h)); return mas.length ? { ...q, opciones: [...mas, ...(q.opciones ?? [])] } : q; }))); }
      return v;
    };
    /** Dónde pasa cada historia: en la ciudad más grande de esa cultura. */
    const donde = (clave: string | null) => {
      const ciudad = ciudades.find((c) => c.clave === clave), vecino = ciudad && vecinoDe(ciudad), vida = vecino && vidaDe(vecino.t);
      return ciudad && vecino && vida ? { ciudad, vecino, vida } : null;
    };
    const historia = new Historia(() => donde(g.escarcha.capital)), arbol = new Arbol.Historia(() => donde(g.bosque.capital)), hondo = new Hondo.Historia(() => donde(g.hongos.capital)), aviso = new Aviso.Historia(() => donde(g.prisma.capital)), llaves = new Llaves.Historia(() => donde(g.volcan.capital)), nombre = new Nombre.Historia(() => donde(g.cerezos.capital)), cuentan: Record<string, { propio(v: Vecino, vida: Vida): Propio }> = { escarcha: historia, bosque: arbol, hongos: hondo, prisma: aviso, volcan: llaves, cerezos: nombre };
    const vispera = new Vispera(CULTURAS);
    nombre.sabe = () => vispera.sabeElNombre;
    contadas.lista = () => Object.keys(vispera.g.pistas);
    pueblosVecinos.vida = vidaDe;

    const con = (f: (j: Juego, c: Ciudad, p: Vec3) => boolean) => (j: Juego, p: Vec3): boolean => { const c = ciudadEn(p); return c ? f(j, c, p) : false; };
    bloques(r, {
      [B.COPA]: con((j, c) => historia.fuego(j, c)), [B.RUNA]: con((j, c, p) => historia.piedra(j, c, p)), [B.LENTE]: con((j, c) => historia.lente(j, c)), [B.REJA]: con((j, c) => historia.reja(j, c)), [B.ATRIL]: (j) => historia.atril(j),
      [B.CAMPANA]: () => { campanada(); return true; },
    });
    V.bloques(r, {
      [V.NUDO]: con((j, c, p) => arbol.nudo(j, c, p)), [V.CAMPANILLA]: con((j, c, p) => arbol.campanilla(j, c, p)), [V.RAICES]: con((j, c) => arbol.raices(j, c)), [V.CORTE]: con((j, c) => arbol.corte(j, c)), [V.ANILLOS]: (j) => arbol.anillos(j),
    });
    H.bloques(r, {
      [H.TROMPETA]: con((j, c, p) => hondo.trompeta(j, c, p)), [H.TAMBOR]: con((j, c) => hondo.tambor(j, c)), [H.CERA]: con((j, c) => hondo.cera(j, c)), [H.SOPLO]: con((j, c) => hondo.soplo(j, c)), [H.CUADERNO]: (j) => hondo.cuaderno(j),
      [H.TAMBORCITO]: (_, p) => { Hondo.tocar(p[1]); return true; },
    });
    P.bloques(r, {
      [P.MIRA]: con((j, c, p) => aviso.mira(j, c, p)), [P.TELESCOPIO]: con((j, c, p) => aviso.mira(j, c, p)), [P.ESPEJO]: con((j, c, p) => aviso.espejo(j, c, p)), [P.LAMPARA]: con((j, c) => aviso.lampara(j, c)), [P.CRISTAL]: con((j, c) => aviso.cristal(j, c)), [P.CARTAS]: con((j, c) => aviso.cartas(j, c)),
      [P.PLANETARIO]: (j) => aviso.planetario(j), [P.RELOJ]: (j) => aviso.reloj(j), [P.ARENA]: (j) => { j.avisar(Aviso.falta(j.hora, j.esNoche), 3000); return true; },
    });
    F.bloques(r, {
      ...Object.fromEntries(F.MAQUINAS.map((id) => [id, con((j, c, p) => llaves.maquina(j, c, p))])), [F.EJE]: con((j, c, p) => llaves.eje(j, c, p)), [F.PUERTA]: con((j, c) => llaves.puerta(j, c)), [F.MOLDE]: con((j, c) => llaves.molde(j, c)), [F.LIBRO]: (j) => llaves.libro(j),
    });
    Z.bloques(r, {
      [Z.LAPIDA]: con((j, c, p) => nombre.piedra(j, c, p)), [Z.TIMON]: con((j, c, p) => nombre.timon(j, c, p)), [Z.EMBARCADERO]: con((j, c) => nombre.soltar(j, c)), [Z.BIOMBO]: con((j, c) => nombre.biombo(j, c)), [Z.BORRADA]: con((j, c) => nombre.tablilla(j, c)), [Z.LIBRO]: (j) => nombre.libro(j),
    });
    r.nota({ id: 'ciudades', renglones: (j) => [...historia.renglon(j), ...arbol.renglon(), ...hondo.renglon(), ...aviso.renglon(), ...llaves.renglon(), ...nombre.renglon(), ...vispera.renglon(j)] });
    const madera = { arriba: '#7a5236', lado: '#53361f', pisada: 'madera', dureza: 0.4 } as const;
    r.bloque({ ...madera, id: MESA, nombre: 'Mesa de seis lugares', choca: true, brillo: 0.5, modelo: () => mesa(), vidrio: luzMesa, giro: () => 0, miniatura: chico(mesa, 0.8, 0.45), detalle: 'Acá se juntan los pedazos de una carta. Ponela en casa', alUsar: (j, p) => vispera.tocar(j, p) });
    r.bloque({ ...madera, id: LLAVES, nombre: 'Las llaves de Serena', arriba: '#d9b25a', brillo: 0.3, luz: { color: [0.85, 0.6, 0.32], radio: 11 }, modelo: () => dibujoLlaves(), vidrio: luzLlaves, giro: () => 0, miniatura: chico(dibujoLlaves, 0.75, 0.5), detalle: 'Cinco llaves. Sirven para los dos lados: también encienden' });
    // Por si la mesa se pierde.
    if (r.existe('base:tabla') && r.existe('base:lampara')) r.receta({ da: MESA, cantidad: 1, pide: { 'base:tabla': 6, 'base:lampara': 1 } });
    r.ficha(
      { id: 'ciudades:escarcha', capitulo: 'Pueblos', nombre: 'Ciudades de Escarcha', objeto: B.ESTANDARTE, detalle: 'Piedra, pizarra y un fuego en la plaza que no se apaga. De noche vigila la guardia; al caer el sol, todos van a la taberna.', pista: 'Tienen muralla, en las islas nevadas de afuera.' },
      { id: 'ciudades:bosque', capitulo: 'Pueblos', nombre: 'Ciudades de las copas', objeto: V.ESTANDARTE, detalle: 'Casas redondas en los árboles, unidas por puentes de soga. Se sube por adentro del tronco más grande.', pista: 'Tienen que estar en el bosque, pero no en el suelo' },
      { id: 'ciudades:hongos', capitulo: 'Pueblos', nombre: 'Ciudades que escuchan', objeto: H.ESTANDARTE, detalle: 'Casas adentro de hongos de colores y otra ciudad igual abajo, con galerías. Se baja por adentro de la seta más grande.', pista: 'Están en las islas de los hongos. Si el suelo late, es ahí' },
      { id: 'ciudades:azul', capitulo: 'Pueblos', nombre: 'Hongo despierto', objeto: H.DESPIERTO, detalle: 'Alumbra de azul y late muy despacio.', pista: 'Lo dan en la ciudad de los hongos, a quien averigua qué es lo que late' },
      { id: 'ciudades:prisma', capitulo: 'Pueblos', nombre: 'Ciudades del cielo', objeto: P.ESTANDARTE, detalle: 'Un escalonado blanco con una cascada al frente y un observatorio arriba. Adentro hay salas y un juego de espejos.', pista: 'Están en las islas de arena rosa. Buscá las cúpulas' },
      { id: 'ciudades:astro', capitulo: 'Pueblos', nombre: 'Astro encendido', objeto: P.ASTRO, detalle: 'Un mundo de vidrio que alumbra como un atardecer. Se cuelga del techo.', pista: 'Lo dan en la ciudad del observatorio, a quien averigua a quién avisaron' },
      { id: 'ciudades:volcan', capitulo: 'Pueblos', nombre: 'Ciudades de la fragua', objeto: F.ESTANDARTE, detalle: 'Un volcán hueco con una fragua adentro y un lago de lava arriba. Alrededor, casas de ladrillo negro y techos de cobre.', pista: 'Están en las tierras de volcanes, a dos archipiélagos de casa. Buscá el humo' },
      { id: 'ciudades:cerezos', capitulo: 'Pueblos', nombre: 'Ciudades de los nombres', objeto: Z.ESTANDARTE, detalle: 'Un jardín con canales y puentes rojos, y al fondo una casa de tres techos donde se guardan los nombres de los perdidos.', pista: 'Están en el Valle de los Cerezos, en los archipiélagos vecinos al de casa' },
      { id: 'ciudades:farol-piedra', capitulo: 'Pueblos', nombre: 'Farol de piedra encendido', objeto: Z.PRENDIDO, detalle: 'Se prende para que alguien encuentre el camino de vuelta.', pista: 'Lo dan en la ciudad de los cerezos, a quien pregunta de quién es el farol que sobra' },
      { id: MESA, capitulo: 'Pueblos', nombre: 'La víspera', objeto: MESA, detalle: 'Seis ciudades guardaron un pedazo de la misma carta. Juntos cuentan por qué subió la bruma.', pista: 'Ayudá a una de las grandes ciudades a contar su secreto, hasta el final' },
      { id: LLAVES, capitulo: 'Pueblos', nombre: 'Las llaves de Serena', objeto: LLAVES, detalle: 'Se hicieron para apagar los cinco faros. También sirven para encenderlos.', pista: 'Juntá a las seis ciudades en la misma mesa y esperá la noche' },
      { id: 'ciudades:pebetero', capitulo: 'Pueblos', nombre: 'Pebetero encendido', objeto: F.PEBETERO, detalle: 'Metal que no termina de enfriarse. Alumbra y calienta.', pista: 'Lo dan en la ciudad de la fragua, a quien averigua qué más se hizo ahí' },
      { id: 'ciudades:brote', capitulo: 'Pueblos', nombre: 'Brote del Abuelo', objeto: V.BROTE, detalle: 'Un hijo del árbol grande. Alumbra de verde donde lo pongas.', pista: 'Lo dan en la ciudad de las copas, a quien averigua por qué se seca el árbol' },
      { id: 'ciudades:brasa', capitulo: 'Pueblos', nombre: 'Brasa eterna', objeto: B.BRASA, detalle: 'Un pedazo del fuego de los faros. Alumbra lejos y calienta como un hogar.', pista: 'La dan en la ciudad del fuego, a quien llega hasta el final de su historia.' },
    );

    // Después de todo lo demás: se acomoda a lo que ya hay.
    r.etapa({ id: 'ciudades', orden: 160, anillo: 'tambien', borde: 'solo', generar: (ctx) => {
      // Se van anotando de a una, para que la siguiente las respete.
      const hechas: Ciudad[] = (ctx.datos.ciudades = []);
      for (const t of (ctx.datos.vecindad as Poblado[] | undefined) ?? []) {
        const cultura = CULTURAS[t.bioma], c = cultura && cultura.usa.every((id) => r.existe(id)) ? cultura.fundar(ctx, t, ctx.azar) : null;
        if (c) hechas.push(c);
      }
      // Y las que no nacen de un pueblo: una por vuelta, en la primera isla donde entre.
      for (const cultura of Object.values(CULTURAS)) if (cultura.sitios && cultura.usa.every((id) => r.existe(id))) for (const t of cultura.sitios(ctx).slice(0, PRUEBA)) {
        const c = cultura.fundar(ctx, t, ctx.azar);
        if (c) { hechas.push(c); ((ctx.datos.vecindad ??= []) as Poblado[]).push(t); break; }
      }
    } });

    /** En una partida de antes, donde alguien construyó queda el pueblo que había. */
    const preparar = (j: Juego, m: Mundo): void => {
      const pueblos = (j.datos.vecindad as Poblado[] | undefined) ?? [], planta = (n: number) => r.def(n).id.startsWith('jardin:'), cierran = [B.REJA, V.RAICES, H.CERA, P.CRISTAL, P.ESPEJO, P.ESPEJO_B, P.APAGADO, F.PUERTA, F.FRIO, Z.BIOMBO, Z.FRIO].map((id) => r.num(id));
      ciudades = ((j.datos.ciudades as Ciudad[] | undefined) ?? []).filter((c) => {
        const t = pueblos.find((p) => claveDe(p) === c.clave);
        if (!t) return false;
        if (g.hay[c.clave] === undefined) {
          g.hay[c.clave] = j.partidaNueva || !pisada(m, c, planta);
          if (!j.partidaNueva) { if (g.hay[c.clave]) instalar(m, c); else quitar(m, c); j.jugador.liberar(m); }
        }
        if (g.hay[c.clave]) crecer(t, c, cierran);
        // Donde no había pueblo, sin ciudad no queda nada.
        else if (CULTURAS[c.cultura]!.sitios) pueblos.splice(pueblos.indexOf(t), 1);
        return g.hay[c.clave];
      });
    };
    r.sistema({
      id: 'ciudades',
      guardar: () => g,
      cargar(_, d) { g = { ...vacio(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        // Va antes que los pueblos, que ya se encuentran con la ciudad en su lugar.
        if (!cargado) g = vacio();
        cargado = false;
        juego = historia.juego = arbol.juego = hondo.juego = aviso.juego = llaves.juego = nombre.juego = j;
        historia.g = g.escarcha;
        arbol.g = g.bosque;
        hondo.g = g.hongos;
        aviso.g = g.prisma;
        aviso.olvidar();
        llaves.g = g.volcan;
        llaves.olvidar();
        nombre.g = g.cerezos;
        nombre.olvidar();
        vidas = new Map();
        preparar(j, j.mundo);
        const elegir = (h: { capital: string | null; paso: number }, cultura: string, ...pide: string[]) => {
          const l = ciudades.filter((c) => c.cultura === cultura && pide.every((k) => c.lugares[k]));
          if (!l.some((c) => c.clave === h.capital) && !h.paso) h.capital = l.sort((a, b) => b.edificios.length - a.edificios.length)[0]?.clave ?? null;
        };
        elegir(g.escarcha, 'escarcha', 'atril', 'reja');
        elegir(g.bosque, 'bosque', 'anillos', 'raices', 'nudo');
        elegir(g.hongos, 'hongos', 'cuaderno', 'cera', 'oido');
        elegir(g.prisma, 'prisma', 'mira', 'espejo', 'cartas');
        elegir(g.volcan, 'volcan', 'maquina', 'tren', 'molde');
        elegir(g.cerezos, 'cerezos', 'piedra', 'timon', 'borrada');
        const c = ciudades.find((x) => x.clave === g.escarcha.capital);
        if (c && g.escarcha.paso >= 5) historia.abrir(j, c);
        const b = ciudades.find((x) => x.clave === g.bosque.capital);
        if (b && g.bosque.paso >= 4) arbol.abrir(j, b);
        const h = ciudades.find((x) => x.clave === g.hongos.capital);
        if (h && g.hongos.paso >= 4) hondo.abrir(j, h);
        const q = ciudades.find((x) => x.clave === g.prisma.capital);
        if (q && g.prisma.paso >= 4) aviso.abrir(j, q);
        const f = ciudades.find((x) => x.clave === g.volcan.capital);
        if (f && g.volcan.paso >= 4) llaves.abrir(j, f);
        const n = ciudades.find((x) => x.clave === g.cerezos.capital);
        if (n && g.cerezos.paso >= 4) nombre.abrir(j, n);
      },
      actualizar(j, dt) {
        const c = ciudades.find((x) => x.clave === g.hongos.capital), q = ciudades.find((x) => x.clave === g.prisma.capital), f = ciudades.find((x) => x.clave === g.volcan.capital), n = ciudades.find((x) => x.clave === g.cerezos.capital);
        if (c) hondo.latir(j, c, dt);
        if (q) aviso.alumbrar(j, q);
        if (f) llaves.mover(j, f, dt);
        if (n) nombre.mover(j, n, dt);
      },
    });

    /* La historia que une a las seis va aparte, porque viaja: cada ciudad puede estar en otro archipiélago. */
    let traida = false, espera = 0;
    r.sistema({
      id: 'vispera',
      viaja: true,
      guardar: () => vispera.g,
      cargar(_, d) { vispera.g = { ...sinPedazos(), ...(d as Partial<Carta>) }; traida = true; },
      iniciar(j) { if (!traida) vispera.g = sinPedazos(); traida = false; espera = 1; vispera.iniciar(j); },
      actualizar(j, dt) {
        vispera.actualizar(j, dt);
        // Se mira cada tanto qué ciudades ya contaron lo suyo, también las de una partida de antes.
        if ((espera -= dt) > 0 || j.estado !== 'juego') return;
        espera = 1;
        for (const t of ORDEN) {
          const { final, capital } = g[t], quien = final && !vispera.g.pistas[t] && donde(capital)?.vida.quien('custodia');
          if (final && quien) { vispera.sumar(j, t, { final, nombre: quien.nombre, cara: quien.cara }); break; }
        }
      },
    });
  },
} satisfies Paquete;
