import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete } from '../../motor/tipos';
import type { Cual } from '../cosido/dominios';
import type { Cosido } from '../cosido/tejido';
import { eleccionDe } from '../costurera/reglas';
import { reinos, type Reinos } from '../mapa/reinos';
import { aDe, charlas, colorDe, conDe, enFrase, nombreDe, rivalDe, senoresDe } from '../senores/reglas';
import { amanecer, APOYO, apoyar, batalla, CARACTER, type ConquistaViva, DURA, enPaz, genteDe, type Guardado, HARTO, leer, libres, nuevo, parDe, RECUERDA, REFUERZO, reforzar, tieneDe, vasallosDe, vecinosDe } from './reglas';
import { armar, type Tablero } from './tablero';
import { COLOR, contar, mayus, titular } from './textos';
import { type Trama, tramar } from './trama';

const MONEDA = 'base:moneda';
const lista = (l: readonly string[]): string => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '');
const cuantas = (n: number, una: string): string => `${n} ${una}${n === 1 ? '' : 's'}`;

/** Los reinos se mueven solos: cada mañana juntan gente, pactan, se sacan comarcas y a veces uno domina a otro. Sólo en el Mundo Cosido. */
export default {
  id: 'conquista',
  requiere: ['base', 'cosido'],
  instalar(r) {
    let crudo: unknown = null, cargado = false, t: Tablero | null = null, g: Guardado | null = null, trama: Trama | null = null, antes = 0, espera = 0;
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined));
    /** Con esos finales no hay guerra: uno trae la paz, y el otro se lleva las fronteras. */
    const quieta = (j: Juego): string => { const e = eleccionDe(j); return e === 'gobernar' ? 'Con vos al frente de La Costura, los reinos están en paz.' : e === 'descoser' ? 'El mundo está descosido: ya no hay fronteras por las que pelear.' : ''; };
    const tregua = (j: Juego) => (a: Cual, b: Cual): boolean => { const s = senoresDe(j); return !!s && s.tregua(a) && rivales(a, b); };
    const rivales = (a: Cual, b: Cual): boolean => rivalDe(a) === b;
    const anotar = (l: string[]): void => { g!.parte.push(...l); };

    const estadoDe = (j: Juego, d: Cual): string => {
      const v = g!.vasallos[d], suyos = vasallosDe(g!, d), n = tieneDe(g!, d).length;
      if (v) return `Le responde ${aDe(v.de)}${v.animo > HARTO * 0.7 ? ', y está por levantarse' : v.animo > HARTO * 0.35 ? ', y se nota que le molesta' : ''}.`;
      const contra = g!.campanas[d]?.contra;
      return [`Tiene ${cuantas(n, 'comarca')} y ${genteDe(g!, d)} de tropa.`, suyos.length ? `Le ${suyos.length > 1 ? 'responden' : 'responde'} ${lista(suyos.map(enFrase))}.` : '', contra && !enPaz(g!, d, contra, { tregua: tregua(j) }) && !quieta(j) ? `Viene avanzando contra ${enFrase(contra)}.` : ''].filter(Boolean).join(' ');
    };

    /* ---- La vista del mapa ---- */
    const vista = (j: Juego): Reinos | null => {
      const c = cosido(j), s = senoresDe(j);
      if (!c || !g || !t || !s) return null;
      trama ??= tramar(c.tela, t, (d) => s.sitio(d));
      const tab = t, ge = g, num = new Map(tab.zonas.map((z, i) => [z.id, i])), orden = [...tab.reinos].sort((a, b) => Number(!!ge.vasallos[a]) - Number(!!ge.vasallos[b]) || tieneDe(ge, b).length - tieneDe(ge, a).length);
      return {
        ...trama,
        comarcas: tab.zonas.map((z, i) => {
          const { de, gente } = ge.zonas[z.id]!, v = ge.vasallos[z.de], [x, zz] = trama!.fichas[i]!;
          return { nombre: z.nombre, x, z: zz, color: COLOR[de]!, ...(v && v.de === de ? { raya: COLOR[z.de]! } : {}), gente, capital: z.capital, detalle: `${z.capital ? `Capital ${conDe(z.de)}` : `Comarca ${conDe(z.de)}`}. ${de === z.de ? 'La tiene su gente' : `Ahora la tiene ${enFrase(de)}`}, con ${gente} de tropa.${v ? ` ${mayus(enFrase(z.de))} le responde ${aDe(v.de)}.` : ''}` };
        }),
        pasos: tab.pasos.map(([a, b]) => [num.get(a)!, num.get(b)!]),
        medio: 'La Costura',
        filas: orden.map((d) => ({ nombre: nombreDe(d), color: COLOR[d]!, detalle: estadoDe(j, d), cuenta: ge.vasallos[d] ? 'vasallo' : String(tieneDe(ge, d).length) })),
        parte: [...ge.parte, ...ge.antes.map((q) => `Día ${q.dia}: ${q.que}`)],
        resumen: quieta(j) || (ge.empezada ? `Día ${ge.dia} de la guerra. ${cuantas(libres(ge, tab).length, 'reino')} ${libres(ge, tab).length === 1 ? 'libre' : 'libres'}.` : 'Por ahora nadie se mueve. Hablá con algún señor y vas a empezar a enterarte.'),
      };
    };

    /* ---- Con cada señor ---- */
    const estado = (j: Juego, d: Cual, nombre: string, volver: () => void): void => {
      const s = senoresDe(j)!, ge = g!, tab = t!, otra = () => estado(j, d, nombre, volver), oro = j.inventario.cuentaDe(MONEDA), pinta = (oficio: string, parrafos: string[], opciones: Dialogo['opciones']) => j.hablar({ nombre, oficio, color: colorDe(d), parrafos: parrafos.filter(Boolean), opciones });
      const calla = { texto: ge.calla ? 'Que me avisen cada mañana' : 'No quiero avisos de la guerra', accion: () => { ge.calla = !ge.calla; j.guardar(); otra(); } }, para = quieta(j);
      if (d === 'costura') return pinta('La guerra de los reinos', [para, ...(ge.parte.length ? ge.parte.slice(0, 4) : ['«Hoy, nada. Disfrutá el silencio, que lo cosí yo.»']), 'La Costura no toma partido: por acá pasan todos, y todos se limpian los pies.'], [{ texto: 'Volver', accion: volver }, calla]);
      const v = ge.vasallos[d], hecho = ge.hoy.includes(d) ? 'Por hoy ya hiciste bastante acá' : '', echado = s.nivel(d) < 0 ? 'Primero tienen que confiar un poco en vos' : '', sin = (n: number) => (oro < n ? `Cuesta ${n} monedas, y tenés ${oro}` : '');
      const con = (texto: string, traba: string, accion: () => void) => ({ texto, ...(traba ? { apagada: traba } : {}), accion });
      /** Cobra, marca el día y guarda. */
      const paga = (n: number): boolean => { if (ge.hoy.includes(d) || (n > 0 && !j.inventario.gastar(r.num(MONEDA), n))) return false; ge.hoy.push(d); return true; };
      const lindan = vecinosDe(ge, tab, d).filter((q) => !ge.vasallos[q] && !enPaz(ge, d, q, { tregua: tregua(j) })), amigos = vecinosDe(ge, tab, d).filter((q) => enPaz(ge, d, q, { tregua: tregua(j) }));
      const opciones: Dialogo['opciones'] = [{ texto: 'Volver', accion: volver }];
      if (para) return pinta('La guerra de los reinos', [para], opciones);
      if (v) opciones.push(con(`Ayudarlos a levantarse (${APOYO.cuesta} monedas)`, hecho || echado || sin(APOYO.cuesta), () => {
        if (!paga(APOYO.cuesta)) return;
        const libre = apoyar(ge, d);
        s.mover(d, APOYO.vale, false); s.mover(v.de, -APOYO.vale, false);
        if (libre) { anotar([contar({ que: 'alza', quien: d, a: libre }, tab)]); [392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.11 })); }
        j.guardar();
        pinta(libre ? 'De pie otra vez' : 'En voz baja', [libre ? `«¡Hoy! ¡Es hoy!» Sacaron los pendones viejos de abajo de las camas. ${nombreDe(d)} ya no le responde ${aDe(libre)}.` : '«Esto nunca pasó. Gracias.» Guardaron las monedas en una bota.', `A ${enFrase(v.de)} no le va a gustar.`], [{ texto: 'Suerte', accion: otra }]);
      }));
      else {
        opciones.push(con(`Mandar refuerzos (${REFUERZO.cuesta} monedas)`, hecho || echado || sin(REFUERZO.cuesta), () => {
          if (ge.hoy.includes(d) || oro < REFUERZO.cuesta) return;
          const id = reforzar(ge, tab, d, REFUERZO.gente);
          if (!id) return pinta('Está todo lleno', ['«No entra nadie más. Hay gente durmiendo en los estantes.» No te cobran nada.'], [{ texto: 'Entiendo', accion: otra }]);
          paga(REFUERZO.cuesta);
          s.mover(d, REFUERZO.vale, false); j.guardar();
          pinta('Refuerzos en camino', [`Con eso alcanza para sumar gente en ${tab.de.get(id)!.nombre}, donde más falta hacía.`], [{ texto: 'Que les vaya bien', accion: otra }]);
        }));
        for (const q of lindan.filter((x) => s.conoce(x)).slice(0, 3)) opciones.push(con(`Pedirles una paz con ${enFrase(q)}`, hecho || (s.nivel(d) < 1 || s.nivel(q) < 1 ? 'Los dos lados te tienen que abrir la puerta' : ''), () => {
          if (!paga(0)) return;
          ge.pactos[parDe(d, q)] = DURA.mesa; delete ge.campanas[d]; if (ge.campanas[q]?.contra === d) delete ge.campanas[q];
          anotar([`${mayus(enFrase(d))} y ${enFrase(q)} hicieron las paces por ${DURA.mesa} días, porque se los pediste.`]);
          j.guardar();
          pinta('Hay trato', [`Firmaron por ${DURA.mesa} días. Discutieron más por la lapicera que por la frontera.`], [{ texto: 'Bien firmado', accion: otra }]);
        }));
      }
      opciones.push(calla);
      pinta('La guerra de los reinos', [estadoDe(j, d), v ? 'Un reino vasallo guarda su casa y a quien lo manda, pero no pelea por su cuenta. Con el tiempo se cansa y se levanta.' : `${CARACTER[d]!.dice}.`, lindan.length ? `Se puede cruzar con ${lista(lindan.map(enFrase))}.` : '', !v && amigos.length ? `Tiene trato con ${lista(amigos.map(enFrase))}.` : '', 'El tablero entero está en el mapa, en la vista Reinos.'], opciones);
    };
    charlas.add((j, d, nombre, volver) => (cosido(j) && g && j.datos.conquista ? [{ texto: 'La guerra de los reinos', accion: () => estado(j, d, nombre, volver) }] : []));

    /* ---- Cada mañana ---- */
    const manana = (j: Juego): void => {
      const s = senoresDe(j), ge = g!, tab = t!;
      if (!s || !ge.empezada || quieta(j)) return;
      ge.antes = [...ge.parte.map((que) => ({ dia: ge.dia, que })), ...ge.antes].slice(0, RECUERDA);
      const primera = ge.dia === 0, l = amanecer(ge, tab, { azar: Math.random, tregua: tregua(j) });
      ge.parte = l.filter((x) => x.que !== 'renueva').map((x) => contar(x, tab));
      const que = titular(l, tab, (d) => s.conoce(d));
      if (que && !ge.calla) j.avisar(primera ? `Los reinos empezaron a moverse. ${que}` : que, 6000);
      j.guardar();
    };

    r.sistema({
      id: 'conquista',
      // En otra dimensión no hay tablero, pero lo guardado tiene que volver igual.
      guardar: () => g ?? crudo ?? undefined,
      cargar(_, d) { crudo = d; cargado = true; },
      iniciar(j) {
        const c = cosido(j);
        if (!cargado) crudo = null;
        cargado = false;
        trama = null; t = null; g = null; antes = j.hora; espera = 0;
        delete j.datos.conquista;
        if (c) {
          t = armar(c.tela.dominios, (d) => c.tela.lugar(d), c.tela.trece ? 4 : 3);
          g = crudo ? leer(crudo, t) : nuevo(t);
          crudo = null;
          j.datos.conquista = {
            senor: (d) => g?.vasallos[d]?.de ?? null,
            fuerza: (a, b) => { const x = genteDe(g!, a), y = genteDe(g!, b); return x + y ? x / (x + y) : 0.5; },
            batalla: (gana, pierde) => { if (!g!.empezada || quieta(j)) return ''; const l = batalla(g!, t!, gana, pierde).map((x) => contar(x, t!)); anotar(l); return l.join(' '); },
          } satisfies ConquistaViva;
        }
        reinos.leer = vista;
      },
      actualizar(j, dt) {
        const nace = j.hora < antes - 0.5;
        antes = j.hora;
        if (!g || !t || !cosido(j)) return;
        if (nace) manana(j);
        if (g.empezada || (espera -= dt) > 0) return;
        espera = 1;
        const s = senoresDe(j);
        if (s && t.reinos.some((d) => s.conoce(d))) { g.empezada = true; j.guardar(); }
      },
    });
  },
} satisfies Paquete;
