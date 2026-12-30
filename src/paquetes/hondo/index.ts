import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { NUDOS } from './combate';
import { Cuerpo } from './cuerpo';
import { Encuentro } from './encuentro';
import { ronda } from './ronda';

interface Guardado { rotos: number; calmo: boolean; sinJirones: boolean }
const NUEVO: Guardado = { rotos: 0, calmo: false, sinJirones: false };
const LLAMA = '#ffd36b', VISTA_FINAL = 260;
/** La canción de Lirio: tres notas que bajan y una que se queda esperando. */
const CANCION: [tono: number, demora: number, dura: number][] = [[659, 0, 0.7], [587, 0.6, 0.7], [494, 1.2, 1], [698, 2.1, 2.6], [330, 0, 1.2], [294, 1.2, 1], [349, 2.1, 2.6]];

export default {
  id: 'hondo',
  requiere: ['base', 'faros'],
  instalar(r) {
    let est: Guardado = { ...NUEVO }, encuentro: Encuentro | null = null, nadador: Cuerpo | null = null, seg = 0, espera = 0, oyendo = false, listos = false, cargado = false;
    let llamadores: Interactuable[] = [];

    r.bloque({
      id: 'hondo:sueno', nombre: 'Ámbar gris', detalle: 'Regalo de la ballena. Alumbra y rebota', arriba: '#ece2c4', lado: '#c3b8e2', textura: 'cristal', pisada: 'cristal', dureza: 0.5, brillo: 0.9, rebote: 0.9,
      luz: { color: [0.75, 0.65, 1], radio: 14 },
    });

    const faros = (j: Juego) => (j.datos.faros as Vec3[] | undefined) ?? [];
    const todos = (j: Juego) => faros(j).length > 0 && faros(j).every((f) => j.esBloque(f, 'faros:encendido'));
    const aplicar = (j: Juego) => {
      j.nocheEnCalma = est.sinJirones || !!encuentro;
      if (!est.calmo) return;
      j.visibilidad = Math.max(j.visibilidad, VISTA_FINAL);
      if (!nadador) { nadador = new Cuerpo(true); j.render.objetos.add(nadador.objeto); }
    };
    /** Los faros responden al clic derecho cuando están los cinco y no hay un encuentro en curso. */
    const revisar = (j: Juego) => {
      const antes = listos;
      listos = todos(j) && !encuentro;
      if (listos === antes) return;
      for (const l of llamadores) j.interactuables.delete(l);
      llamadores = listos ? faros(j).map((f) => ({
        radio: 0.95, rotulo: est.calmo ? 'Hablarle al Hondo' : 'Llamar a lo que duerme', centro: (): Vec3 => [f[0] + 0.5, f[1] + 0.5, f[2] + 0.5],
        alUsar: () => (est.calmo ? preguntar(j, ['Desde muy lejos te llega un zumbido grave, contento.']) : llamar(j, f)),
      })) : [];
      for (const l of llamadores) j.interactuables.add(l);
      j.eventos.emitir('contadores', undefined);
    };
    const llamar = (j: Juego, f: Vec3) => j.hablar({
      nombre: 'El faro', color: LLAMA,
      parrafos: ['La luz late despacio, como si esperara a alguien. Abajo, muy abajo, algo late igual.',
        est.rotos ? `Todavía le quedan ${NUDOS - est.rotos} nudos de red.` : 'Si lo llamás, va a subir. Conviene tener la vida llena, algo para curarte y una buena herramienta: viene enredada, dolorida y de mal humor.'],
      opciones: [{
        texto: 'Llamarlo', accion() {
          j.jugador.nacer = [...j.jugador.pos];
          encuentro = new Encuentro(j, f, est.rotos, (n) => { est.rotos = n; j.guardar(); }, () => cantar(j));
          revisar(j);
          aplicar(j);
        },
      }, { texto: 'Todavía no' }],
    });
    const preguntar = (j: Juego, antes: string[]) => {
      const elegir = (sinJirones: boolean) => () => { est.sinJirones = sinJirones; aplicar(j); j.guardar(); };
      j.hablar({
        nombre: 'El Hondo', color: '#b9a8ff',
        parrafos: [...antes, 'Donde ella canta, los murciélagos no salen de sus cuevas. ¿Qué le pedís para las noches?'],
        opciones: [{ texto: 'Noches tranquilas', accion: elegir(true) }, { texto: 'Que sigan los murciélagos', accion: elegir(false) }],
      });
    };
    const cantar = (j: Juego) => {
      CANCION.forEach(([tono, demora, dura]) => sonar({ tono, demora, dura, volumen: 0.08 }));
      est = { rotos: NUDOS, calmo: true, sinJirones: est.sinJirones };
      j.sumarCorazon();
      j.eventos.emitir('experiencia', { puntos: 100 });
      j.inventario.sumar(r.num('hondo:sueno'), 6);
      encuentro?.irse();
      aplicar(j);
      preguntar(j, ['Cantás tres notas que bajan y una que se queda esperando. La ballena la completa, tan grave que la sentís en los pies.',
        'Hacía años que arrastraba esas redes. La bruma se afina hasta volverse aire, y las luces de los faros se tocan entre sí por primera vez en años.',
        'Las mariposas suben a posársele en el lomo. Te deja un corazón más y 6 bloques de ámbar gris.']);
    };

    r.nota({
      id: 'hondo',
      renglones: (j) => encuentro ? [{ titulo: `El Hondo, ${encuentro.combate.rotos}/${NUDOS} nudos:`, detalle: encuentro.consejo, listo: encuentro.combate.fase === 'posado' || encuentro.combate.fase === 'calma' }]
        : !est.calmo && todos(j) ? [{ titulo: 'Algo se mueve abajo:', detalle: 'tocá un faro encendido para llamarlo', listo: false }] : [],
    });
    r.ficha({ id: 'hondo', capitulo: 'Animales', nombre: 'El Hondo', detalle: 'La ballena que duerme bajo la bruma. Libre de sus redes, canta y nada entre las islas.', pista: 'Algo enorme duerme abajo. Encendé los cinco faros y volvé a tocar uno.', figura: () => new Cuerpo().objeto, lejos: 120 });
    r.sistema({
      id: 'hondo',
      guardar: () => est,
      viaja: true,
      cargar(_, datos) { est = { ...NUEVO, ...(datos as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) est = { ...NUEVO };
        cargado = false;
        encuentro = null; nadador = null; llamadores = []; listos = false; espera = 0;
        aplicar(j);
        revisar(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:caido', () => encuentro?.irse());
      },
      actualizar(j, dt) {
        seg += dt;
        if (encuentro && !encuentro.actualizar(dt)) { encuentro = null; aplicar(j); }
        if (nadador) {
          // Después del final, nada tranquilo alrededor del archipiélago.
          const { pos, angulo } = ronda(j.islas, seg), o = nadador.objeto;
          o.position.set(...pos);
          o.rotation.y = -angulo;
          nadador.animar(dt, NUDOS, false, true);
          o.visible = !encuentro;
        }
        if ((espera -= dt) <= 0) { espera = 0.4; revisar(j); if (encuentro) j.eventos.emitir('contadores', undefined); }
      },
    });
  },
} satisfies Paquete;
