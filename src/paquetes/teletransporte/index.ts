import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Lugar, Paquete, Vec3 } from '../../motor/tipos';
import type { PuenteMapa } from '../mapa';
import { punto, rumboA } from '../mapa/bitacora';
import { base, chica } from './modelo';
import { clave, Espera, estorbo, numerar } from './red';

export const TELE = 'teletransporte:teletransportador';
const CELESTE = '#8ff0e4', VIOLETA = '#c79bff';
/** Metros hasta un lugar conocido para nombrarlo al elegir, y destinos que entran en la lista. */
const CERCA = 45, MUESTRA = 9;

/** Teletransportadores: se ponen dos o más, y al pararse en uno se llega a otro. */
export default {
  id: 'teletransporte',
  requiere: ['base', 'maquinas', 'mapa'],
  instalar(r) {
    let numeros: Record<string, number> = {}, puestos: Vec3[] = [], espera = new Espera(), busca = 0, sonido = 0;

    r.bloque({
      id: TELE, nombre: 'Teletransportador', arriba: VIOLETA, lado: '#4a4658', dureza: 0.8, pisada: 'dura', brillo: 0.8, luz: { color: [0.35, 0.55, 0.6], radio: 5 }, modelo: base, miniatura: chica, giro: () => 0,
      detalle: 'Poné uno en cada punto y parate encima: te lleva al otro. Con más de dos, elegís a cuál ir', alUsar: (j, pos) => { usar(j, pos); return true; },
    });
    r.receta({ da: TELE, cantidad: 2, pide: { 'base:esquirla': 3, 'maquinas:lingote-cobre': 3, 'base:pizarra': 3 } });
    r.ficha({ id: 'teletransportador', capitulo: 'Viajes', nombre: 'Teletransportador', objeto: TELE, detalle: 'Se hacen de a dos. Lleva a cualquier otro que hayas puesto en el mismo archipiélago.', pista: 'Se arma con diamantes, lingotes de cobre y piedra.' });

    /** Dan luz, así que alcanza con mirar las luces del mundo. */
    const buscar = (j: Juego): void => {
      const n = r.num(TELE);
      puestos = [...j.mundo.luces.keys()].filter((i) => j.mundo.celdas[i] === n).map((i) => j.mundo.posicion(i));
      numeros = numerar(numeros, puestos);
      puestos.sort((a, b) => numeros[clave(a)]! - numeros[clave(b)]!);
    };
    const nombre = (p: Vec3): string => `Teletransportador ${numeros[clave(p)]}`;
    const lejos = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[2] - b[2]);
    /** Un lugar que ya se conoce, para acordarse de cuál es cuál. */
    const alLado = (j: Juego, p: Vec3): string => {
      const faltan = new Set((j.datos.mapa as PuenteMapa | undefined)?.faltan().map((l) => l.id));
      const l = r.lugares.filter((d) => d.id !== 'teletransporte').flatMap((d) => d.lista(j)).filter((x: Lugar) => !faltan.has(x.id) && lejos(x.pos, p) < CERCA).sort((a, b) => lejos(a.pos, p) - lejos(b.pos, p))[0];
      return l ? `, cerca de: ${l.nombre}` : '';
    };

    const ir = (j: Juego, desde: Vec3, a: Vec3): void => {
      const mal = estorbo(j.mundo, a), no = !j.esBloque(a, TELE) ? 'ya no está' : mal && { tapado: 'está tapado: dejale dos bloques libres arriba', 'sin piso': 'no tiene piso debajo' }[mal];
      if (no) { espera.llegar(desde); sonar({ tono: 200, hasta: 120, dura: 0.3, onda: 'sawtooth', volumen: 0.05 }); return j.avisar(`${nombre(a)} ${no}.`, 4000); }
      const nube = (p: Vec3) => { for (const y of [0, 1]) j.render.particulas.estallar([p[0], p[1] + y, p[2]], { arriba: CELESTE, lado: VIOLETA }, 24); };
      nube(desde);
      j.jugador.pos = [a[0] + 0.5, a[1] + 0.01, a[2] + 0.5];
      j.jugador.vel = [0, 0, 0];
      espera.llegar(a);
      nube(a);
      [523, 784, 1047].forEach((tono, i) => sonar({ tono, hasta: tono * 1.5, dura: 0.5, onda: 'sine', volumen: 0.08, demora: i * 0.06 }));
      j.guardar();
    };
    const usar = (j: Juego, desde: Vec3): void => {
      buscar(j);
      espera.llegar(desde);
      if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
      const otros = puestos.filter((p) => clave(p) !== clave(desde));
      if (!otros.length) return j.avisar('Falta el otro: poné un segundo teletransportador donde quieras llegar.', 4500);
      if (otros.length === 1) return ir(j, desde, otros[0]!);
      const cercanos = [...otros].sort((a, b) => lejos(a, desde) - lejos(b, desde)).slice(0, MUESTRA).sort((a, b) => numeros[clave(a)]! - numeros[clave(b)]!);
      j.hablar({ nombre: nombre(desde), color: VIOLETA, parrafos: ['¿A cuál querés ir?', otros.length > MUESTRA ? `Se muestran los ${MUESTRA} más cercanos.` : ''].filter(Boolean), opciones: [
        { texto: 'Quedarme acá' },
        ...cercanos.map((p) => ({ texto: `${numeros[clave(p)]}: al ${punto(rumboA(desde, p))}, a ${Math.round(lejos(desde, p))} m${alLado(j, p)}`, accion: () => ir(j, desde, p) })),
      ] });
    };

    r.lugar({ id: 'teletransporte', lista: () => puestos.map((p) => ({ id: `tele:${clave(p)}`, nombre: nombre(p), pos: p, signo: 'teletransporte', color: VIOLETA, propio: true })) });
    r.sistema({
      id: 'teletransporte',
      guardar: () => ({ numeros }),
      cargar(_, d) { numeros = { ...(d as { numeros?: Record<string, number> } | null)?.numeros }; },
      iniciar(j) {
        // Si se guardó parado en uno, no sale andando al cargar.
        espera = new Espera(); busca = 0;
        buscar(j);
        const sobre = pisado(j);
        if (sobre) espera.llegar(sobre);
      },
      actualizar(j, dt) {
        if ((busca -= dt) <= 0) { busca = 0.5; buscar(j); }
        // Al llegar se cae un poquito: eso no cuenta como haberse bajado.
        const sobre = pisado(j);
        if (espera.pasar(sobre, j.jugador.enSuelo ? dt : 0)) return usar(j, sobre!);
        const { carga } = espera;
        if (!sobre || carga >= 1 || (sonido -= dt) > 0) return;
        sonido = 0.2;
        j.render.particulas.estallar([sobre[0], sobre[1] + carga, sobre[2]], { arriba: CELESTE, lado: VIOLETA }, 3);
        sonar({ tono: 330 + carga * 400, dura: 0.18, onda: 'sine', volumen: 0.04 });
      },
    });
    const pisado = (j: Juego): Vec3 | null => {
      const { pos, montura } = j.jugador, p: Vec3 = [Math.floor(pos[0]), Math.floor(pos[1] + 0.05), Math.floor(pos[2])];
      return !montura && j.esBloque(p, TELE) ? p : null;
    };
  },
} satisfies Paquete;
