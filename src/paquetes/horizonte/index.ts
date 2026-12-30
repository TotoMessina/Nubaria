import { ConeGeometry, CylinderGeometry } from 'three';
import type { Lugar } from '../../motor/guardado';
import type { Juego } from '../../motor/juego';
import { DESDE, HASTA, ZONA_CONFIN } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { distancia } from '../../motor/viaje';
import { pieza, unir } from '../../render/piezas';
import { AFUERA } from '../barco/nave';
import { levantar, ORO, repartir, tierras } from './continentes';
import { nombreDe, rumboDe } from './rumbos';

export const BENGALA = 'horizonte:bengala';
/** Metros hacia adentro del final donde se aparece al llegar. */
const ENTRA = 7;
const AZUL = '#9fd8ff';
interface Guardado { visitados: string[] }

/** Más allá del final hay otro archipiélago, y después otro. Se cruza en barco. */
export default {
  id: 'horizonte',
  requiere: ['base', 'archipielago', 'barco'],
  instalar(r) {
    let visitados = new Set<string>(), cargado = false, oyendo = false;
    const nombre = (j: Juego, l: Lugar) => nombreDe(j.semillaEn(l), l);

    r.bloque({ id: ORO, nombre: 'Mineral de oro', detalle: 'Está hondo en la piedra; en otros archipiélagos hay más. De cada uno salen 6 monedas', pisada: 'dura', pide: 3, arriba: '#d9b04a', lado: '#d2a63f', textura: 'roca', dureza: 1.3, brillo: 0.1 });
    r.bloque({ id: 'horizonte:bloque-oro', nombre: 'Bloque de oro', detalle: 'Para lucirse construyendo', pisada: 'dura', pide: 3, arriba: '#f2c84f', lado: '#e8bb42', textura: 'liso', dureza: 1.2, brillo: 0.15 });
    r.receta({ da: 'base:moneda', cantidad: 6, pide: { [ORO]: 1 } });
    r.receta({ da: 'horizonte:bloque-oro', cantidad: 1, pide: { [ORO]: 4 } });
    r.bloque({
      id: BENGALA, nombre: 'Bengala', arriba: '#e8573f', lado: '#c9a36a', detalle: 'Clic derecho lejos de casa: un barco de paso te lleva de vuelta', utensilio: true,
      miniatura: () => unir(pieza(new CylinderGeometry(0.035, 0.035, 0.24, 10), '#e8573f', [0, 0, 0]), pieza(new ConeGeometry(0.05, 0.09, 10), '#f3e3b8', [0, 0.16, 0]), pieza(new CylinderGeometry(0.01, 0.01, 0.3, 6), '#c9a36a', [0.045, -0.08, 0])),
      enMano(j) {
        if (!j.distancia) { j.avisar('Ya estás en casa. Guardala para cuando estés lejos.', 2600); return false; }
        if (j.jugador.montura) { j.avisar('Primero bajate.', 1800); return false; }
        j.hablar({
          nombre: 'Barco de paso', color: AZUL, parrafos: ['Vimos tu bengala. Vamos para tu archipiélago: si querés, te llevamos con todo lo que tengas encima.', ...(j.registro.existe('barco:barco') ? ['Si tenés un barco armado, lo remolcamos.'] : [])],
          opciones: [{ texto: 'Llévenme a casa', accion: () => { void cruzar(j, [0, 0]).then((fue) => { if (fue && !j.creativo) j.inventario.gastar(r.num(BENGALA)); }); } }, { texto: 'Todavía no' }],
        });
        return false; // se gasta recién al llegar
      },
    });
    r.recetaSiHay({ da: BENGALA, cantidad: 1, pide: { 'maquinas:carbon': 2, 'base:tabla': 1 } });

    r.etapa({ id: 'continentes', cosido: 'no', orden: 5, lejos: 'solo', generar: repartir });
    r.etapa({ id: 'tierras-del-anillo', cosido: 'no', orden: 5, anillo: 'solo', generar: tierras });
    r.etapa({ id: 'relieve', cosido: 'no', orden: 31, anillo: 'tambien', confin: 'tambien', lejos: 'solo', generar: (ctx) => levantar(ctx, r.existe('liquidos:agua') ? ctx.num('liquidos:agua') : null, r.existe('escarcha:nieve') && ctx.zona !== ZONA_CONFIN ? ctx.num('escarcha:nieve') : null) });

    /** Mientras se arma el otro lado queda este cartel, y el juego quieto. */
    async function cruzar(j: Juego, a: Lugar, pos?: Vec3): Promise<boolean> {
      const nuevo = !visitados.has(a.join()) && distancia(a) > 0;
      sonar({ tono: 180, hasta: 320, dura: 1.2, onda: 'triangle', volumen: 0.08 });
      j.hablar({ nombre: 'Mar de bruma', color: AZUL, parrafos: [`Navegando hacia ${nombre(j, a)}…`], opciones: [] });
      const fue = await j.viajar(a, pos);
      j.ir('juego');
      if (!fue) return false;
      [262, 330, 392, 523].forEach((tono, i) => sonar({ tono, dura: 0.6, onda: 'triangle', volumen: 0.08, demora: i * 0.14 }));
      j.avisar(!distancia(a) ? 'Volviste a casa.' : nuevo ? `Llegaste a ${nombre(j, a)}. Nadie de tu archipiélago había venido hasta acá.` : `Volviste a ${nombre(j, a)}.`, 7000);
      return true;
    }
    /** Se sale por un lado y se entra por el opuesto. */
    const entrada = ([dx, dz]: [number, number], [x, y, z]: Vec3): Vec3 => [dx ? (dx > 0 ? DESDE - AFUERA + ENTRA : HASTA + AFUERA - ENTRA) : x, y, dz ? (dz > 0 ? DESDE - AFUERA + ENTRA : HASTA + AFUERA - ENTRA) : z];
    const preguntar = (j: Juego, hacia: [number, number]) => {
      if (j.forma !== 'archipielago') return j.avisar('Acá se termina la tela. Del otro lado sólo hay bruma.', 4000);
      const [x, z] = j.archipielago, a: Lugar = [x + hacia[0], z + hacia[1]], d = distancia(a), conocido = visitados.has(a.join());
      j.hablar({
        nombre: 'El final del archipiélago', color: AZUL,
        parrafos: !d ? ['Del otro lado de esta bruma está tu casa.'] : [
          conocido ? `Hacia el ${rumboDe(hacia)} están ${nombre(j, a)}, donde ya estuviste. Lo que dejaste sigue ahí.` : `Hacia el ${rumboDe(hacia)}, detrás de la bruma, se adivina otra tierra: ${nombre(j, a)}.`,
          ...(d > j.distancia ? ['Cuanto más lejos de casa, más raro es lo que se encuentra, y más bravas son las noches.'] : []),
          ...(!j.distancia && !r.bloques.some((b) => b?.id === BENGALA && j.inventario.cuenta(b.num)) ? ['Conviene llevar una bengala, por si te quedás sin barco.'] : []),
        ],
        opciones: [{ texto: d ? 'Seguir viaje' : 'Volver a casa', accion: () => { void cruzar(j, a, entrada(hacia, j.jugador.pos)); } }, { texto: 'Quedarme acá' }],
      });
    };

    r.nota({ id: 'horizonte', renglones: (j) => (j.distancia ? [{ titulo: `${nombre(j, j.archipielago)}:`, detalle: `a ${j.distancia === 1 ? 'un archipiélago' : `${j.distancia} archipiélagos`} de casa, al ${rumboDe(j.archipielago)}`, listo: false }] : []) });
    r.contador({ id: 'horizonte', discreto: true, etiqueta: 'archipiélagos', color: AZUL, valor: () => (visitados.size > 1 ? visitados.size : '') });
    r.ficha({ id: BENGALA, capitulo: 'Viajes', nombre: 'Otros archipiélagos', objeto: BENGALA, detalle: 'Llevando el barco hasta el final de las islas se cruza a otro archipiélago. Cada uno queda como lo dejaste. La bengala te trae de vuelta.', pista: 'Hacé una bengala antes de navegar lejos.' });
    r.sistema({
      id: 'horizonte',
      viaja: true,
      guardar: (): Guardado => ({ visitados: [...visitados] }),
      cargar(_, d) { visitados = new Set((d as Guardado).visitados); cargado = true; },
      iniciar(j) {
        if (!cargado) visitados = new Set();
        cargado = false;
        // El cartel de viaje se arma antes de llegar, así que acá ya se puede anotar.
        visitados.add('0,0').add(j.archipielago.join());
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('borde', ({ hacia }) => preguntar(j, hacia));
      },
    });
  },
} satisfies Paquete;
