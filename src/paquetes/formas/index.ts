import { rayo } from '../../motor/fisica';
import { RUMBOS } from '../../motor/formas';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Paquete, Vec3 } from '../../motor/tipos';

/** Con qué se hacen. Para sumar un material alcanza con un renglón: usa 10 números de bloque. */
const MATERIALES = [
  { id: 'madera', de: 'base:tabla', nombre: 'de madera', tejas: {} },
  { id: 'piedra', de: 'base:pizarra', nombre: 'de piedra', tejas: {} },
  { id: 'ladrillo', de: 'base:ladrillo', nombre: 'de ladrillo', tejas: { nombre: 'Techo de tejas', arriba: '#a8523a', textura: ['liso', 'ladrillo'] } },
] as const;

/** Hacia dónde sube lo que se coloca: siempre alejándose de quien lo pone. */
export const rumboDe = (yaw: number): number => {
  const x = Math.sin(yaw), z = -Math.cos(yaw);
  return RUMBOS.reduce((mejor, [a, b], i) => (a * x + b * z > RUMBOS[mejor]![0] * x + RUMBOS[mejor]![1] * z ? i : mejor), 0);
};

/** Medios bloques, escaleras y techos inclinados. */
export default {
  id: 'formas',
  requiere: ['base'],
  instalar(r) {
    for (const { id, de, nombre, tejas } of MATERIALES) {
      const { arriba, lado, pisada, dureza, pide, texturas } = r.def(r.num(de)), comun = { arriba, lado, pisada, dureza, pide, textura: texturas };
      const losa = `formas:losa-${id}` as const, alta = `${losa}-alta` as const;

      /** Dos medios del mismo material hacen un bloque entero. */
      const completar = (toca: 1 | -1) => (j: Juego, pos: Vec3): boolean => {
        const a = rayo(j.mundo, j.jugador.ojos, j.jugador.mirada, 6), num = r.num(losa);
        if (j.inventario.actual !== num || a?.normal[1] !== toca || a.pos.join() !== pos.join() || j.jugador.ocupa(pos) || !j.inventario.gastar(num)) return false;
        j.ponerBloque(pos, de);
        sonar({ tono: 260, hasta: 330, dura: 0.08, onda: 'triangle', volumen: 0.1 });
        j.eventos.emitir('bloque:poner', { pos, bloque: r.def(r.num(de)) });
        return true;
      };
      r.bloque({
        ...comun, id: losa, nombre: `Medio bloque ${nombre}`, forma: { clase: 'losa' }, detalle: 'Se sube sin saltar. Apuntá a la mitad de arriba de una pared para que quede alto. Dos juntos hacen un bloque', alUsar: completar(1),
        alColocar: (_, a) => r.num(a.normal[1] < 0 || (!a.normal[1] && a.punto[1] - a.pos[1] > 0.5) ? alta : losa),
      });
      r.bloque({ ...comun, id: alta, nombre: `Medio bloque ${nombre}`, forma: { clase: 'alta' }, colocable: false, suelta: { [losa]: 1 }, alUsar: completar(-1) });

      /** Cuatro bloques, uno por rumbo; el primero es el que se lleva en la mochila. */
      const girado = (clase: 'escalera' | 'techo', def: Pick<DefBloque, 'nombre' | 'detalle'> & Partial<DefBloque>) => {
        const base = `formas:${clase}-${id}` as const, con = (k: number): `${string}:${string}` => (k ? `${base}-${k}` : base);
        for (let k = 0; k < 4; k++) r.bloque({ ...comun, ...def, id: con(k), forma: { clase, rumbo: k }, ...(k ? { colocable: false, suelta: { [base]: 1 } } : { alColocar: (j: Juego) => r.num(con(rumboDe(j.jugador.yaw))) }) });
      };
      girado('escalera', { nombre: `Escalera ${nombre}`, detalle: 'Sube hacia donde mirás, y se camina sin saltar. En las esquinas dobla sola' });
      girado('techo', { nombre: `Techo ${nombre}`, detalle: 'Baja hacia vos, y en las esquinas dobla solo. Cierra la casa como cualquier pared', ...tejas });

      r.receta({ da: losa, cantidad: 6, pide: { [de]: 3 } });
      r.receta({ da: `formas:escalera-${id}`, cantidad: 4, pide: { [de]: 3 } });
      r.receta({ da: `formas:techo-${id}`, cantidad: 6, pide: { [de]: 3 } });
    }
  },
} satisfies Paquete;
