import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Paquete, Vec3 } from '../../motor/tipos';
import { Asiento } from './asiento';
import * as M from './modelos';
import { rumboFrente, rumboSilla, rumboVentana } from './rumbos';

const VENTANA = 'muebles:ventana', MESA = 'muebles:mesa', SILLA = 'muebles:silla', HOGAR = 'muebles:hogar';
/** Alcanza para proteger, curar y contar como la lámpara de una casa. */
const LUZ: DefBloque['luz'] = { color: [0.66, 0.43, 0.2], radio: 9 };
const LIBROS = [
  'Las zanahorias crecen de noche sólo si tienen una lámpara cerca.',
  'Quien camina agachado no se cae de los bordes, ni asusta a los conejos.',
  'Las criaturas de la noche no entran donde hay una luz fuerte.',
  'Con viento a favor, un planeo llega mucho más lejos.',
  'Caer sobre hojas duele menos. Con una capa alcanza.',
  'Las gallinas ponen más rápido si comen semillas.',
  'Descansar en una silla cura despacio. Al lado del fuego, más.',
  'Huevo y arándanos a la sartén: panqueques, y se planea mucho más lejos.',
  'Antes de una pelea, pescado con zanahoria. Los golpes duelen la mitad.',
  'La cazuela de la casa lleva huevo, zanahoria y pescado. En ese orden sale bien.',
];

/** Lo que hace falta para armar una casa: ventanas, faroles y muebles. */
export default {
  id: 'muebles',
  requiere: ['base'],
  instalar(r) {
    const madera = { arriba: '#b98a5a', lado: '#9a6f45', pisada: 'madera', dureza: 0.5 } as const;
    const farol = { arriba: '#ffd27a', lado: '#3d3b3a', pisada: 'cristal', dureza: 0.3, luz: LUZ } as const;
    const sentarse = (j: Juego, pos: Vec3): boolean => {
      // Agachado se puede poner algo al lado en vez de sentarse.
      if (j.jugador.agachado || j.jugador.montura) return false;
      if (!Asiento.entra(j.mundo, pos)) { j.avisar('No hay lugar para sentarse ahí.', 2000); return true; }
      j.jugador.montura = new Asiento(pos, r.num(SILLA));
      j.jugador.yaw = Math.PI - rumboSilla(j.mundo, pos, r.num(MESA), r.num(HOGAR));
      j.jugador.pitch = -0.1;
      sonar({ tono: 170, hasta: 120, dura: 0.12, onda: 'triangle', volumen: 0.07 });
      j.avisar('Te sentaste a descansar. Movete para levantarte.', 2500);
      return true;
    };

    r.bloque({ id: VENTANA, nombre: 'Ventana', ...madera, pisada: 'cristal', dureza: 0.4, choca: true, modelo: M.ventana, vidrio: M.vidrioVentana, giro: rumboVentana, miniatura: M.ventanaChica, detalle: 'Cierra la pared y deja ver afuera' });
    r.bloque({ id: 'muebles:farol-mesa', nombre: 'Farol de mesa', ...farol, modelo: M.farolMesa, vidrio: M.brilloMesa, giro: () => 0, miniatura: M.farolMesaChico, detalle: 'Se apoya en el piso o sobre una mesa' });
    r.bloque({ id: 'muebles:farol-colgante', nombre: 'Farol colgante', ...farol, modelo: M.farolColgante, vidrio: M.brilloColgante, giro: () => 0, miniatura: M.farolColganteChico, detalle: 'Ponelo contra el techo' });
    r.bloque({ id: 'muebles:farol-pared', nombre: 'Farol de pared', ...farol, modelo: M.farolPared, vidrio: M.brilloPared, giro: rumboFrente, miniatura: M.farolParedChico, detalle: 'Ponelo contra una pared' });
    r.bloque({ id: MESA, nombre: 'Mesa', ...madera, choca: true, modelo: M.mesa, giro: () => 0, miniatura: M.mesaChica, detalle: 'Varias juntas hacen una mesa larga' });
    r.bloque({ id: SILLA, nombre: 'Silla', ...madera, modelo: M.silla, giro: (m, p) => rumboSilla(m, p, r.num(MESA), r.num(HOGAR)), miniatura: M.sillaChica, detalle: 'Para sentarte a descansar: cura despacio', alUsar: sentarse });
    r.bloque({ id: 'muebles:estante', nombre: 'Estante con libros', ...madera, choca: true, modelo: M.estante, giro: rumboFrente, miniatura: M.estanteChico, detalle: 'Los libros tienen consejos', alUsar(j) {
      if (j.jugador.agachado) return false;
      j.avisar(`Leíste: «${LIBROS[Math.floor(Math.random() * LIBROS.length)]}»`, 5000);
      sonar({ tono: 420, hasta: 300, dura: 0.08, onda: 'triangle', volumen: 0.04 });
      j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 14, fuente: 'libro' });
      j.eventos.emitir('logro', { que: 'usar', cosa: 'libro' });
      return true;
    } });
    r.bloque({ id: HOGAR, nombre: 'Hogar a leña', arriba: '#7d7a75', lado: '#6b6864', pisada: 'dura', dureza: 0.9, luz: { color: [0.75, 0.37, 0.13], radio: 10 }, choca: true, modelo: M.hogar, vidrio: M.fuego, giro: rumboFrente, miniatura: M.hogarChico, detalle: 'Da luz y sirve para cocinar. Arriba le podés armar la chimenea' });
    r.bloque({ id: 'muebles:alfombra', nombre: 'Alfombra', arriba: '#8a3a33', lado: '#d9c79c', dureza: 0.2, modelo: M.alfombra, giro: () => 0, miniatura: M.alfombraChica });
    r.bloque({ id: 'muebles:cuadro', nombre: 'Cuadro', arriba: '#e9a071', lado: '#b8924a', pisada: 'madera', dureza: 0.2, modelo: M.cuadro, giro: rumboFrente, miniatura: M.cuadroChico, detalle: 'Ponelo contra una pared' });
    r.bloque({ id: 'muebles:maceta', nombre: 'Maceta', arriba: '#64863f', lado: '#a9603d', dureza: 0.2, modelo: M.maceta, miniatura: M.macetaChica });

    r.receta({ da: VENTANA, cantidad: 2, pide: { 'base:tabla': 2, 'base:pizarra': 1 } });
    for (const cual of ['mesa', 'colgante', 'pared']) r.receta({ da: `muebles:farol-${cual}`, cantidad: 1, pide: { 'base:lampara': 1, 'base:pizarra': 1 } });
    r.receta({ da: MESA, cantidad: 1, pide: { 'base:tabla': 5 } });
    r.receta({ da: SILLA, cantidad: 1, pide: { 'base:tabla': 2 } });
    r.receta({ da: 'muebles:estante', cantidad: 1, pide: { 'base:tabla': 4, 'base:fronda': 2 } });
    r.receta({ da: HOGAR, cantidad: 1, pide: { 'base:ladrillo': 4, 'base:tronco': 2 } });
    r.receta({ da: 'muebles:alfombra', cantidad: 2, pide: { 'base:nubita': 1 } });
    r.receta({ da: 'muebles:cuadro', cantidad: 1, pide: { 'base:tabla': 1, 'base:nubita': 1 } });
    r.receta({ da: 'muebles:maceta', cantidad: 1, pide: { 'base:arcilla': 2, 'base:fronda': 1 } });

    let chispa = 0;
    r.sistema({
      id: 'muebles',
      actualizar(j, dt) {
        const [x, y, z] = j.jugador.pos, a = j.jugador.montura;
        if (a instanceof Asiento) j.curar(a.descanso());
        if ((chispa -= dt) > 0) return;
        chispa = 0.3 + Math.random() * 0.6;
        const num = r.num(HOGAR);
        for (const [i, luz] of j.mundo.luces) {
          const d = Math.hypot(luz.pos[0] - x, luz.pos[1] - y, luz.pos[2] - z);
          if (d > 9 || j.mundo.celdas[i] !== num) continue;
          sonar({ tono: 900 + Math.random() * 1400, hasta: 200, dura: 0.02, onda: 'square', volumen: 0.02 / (1 + d / 2) });
        }
      },
    });
  },
} satisfies Paquete;
