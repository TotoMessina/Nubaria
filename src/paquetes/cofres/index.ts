import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { RESPIRADERO } from '../corrientes';
import { botin, ENGRANAJE, LATIDO } from './botin';
import { cofre, engranaje, latido } from './modelos';
import { ABIERTO, ANTIGUO, CERRADO, construirRuinas, retirar, type Ruina } from './ruinas';

/** Metros desde los que un cofre cerrado se hace oír, y cada cuántos segundos. */
const SE_OYE = 12, TINTINEO = 2.6;

/** Ruinas repartidas por las islas, con cofres que tiran su botín al piso. */
export default {
  id: 'cofres',
  requiere: ['base', 'archipielago', 'corrientes'],
  instalar(r) {
    let ruinas: Ruina[] = [], retiradas: string[] = [], cargado = false, espera = 0;
    const llamadores = new Map<string, Interactuable>();
    const cerrado = (j: Juego, c: Ruina) => j.esBloque(c.cofre, c.antiguo ? ANTIGUO : CERRADO);

    const abrir = (j: Juego, pos: Vec3): boolean => {
      const orden = ruinas.findIndex((c) => c.cofre.join() === pos.join()), c = ruinas[orden];
      if (!c || !cerrado(j, c)) return true;
      j.ponerBloque(pos, ABIERTO);
      j.interactuables.delete(llamadores.get(pos.join())!);
      const cosas = botin(r, j.semilla, orden, c.antiguo), giro = Math.random() * 6.28;
      cosas.forEach(([id, k], i) => {
        const a = giro + (i / cosas.length) * Math.PI * 2;
        j.caidos.soltar(r.num(id), k, [pos[0] + 0.5, pos[1] + 0.6, pos[2] + 0.5], [Math.cos(a) * 2, 4 + i * 0.4, Math.sin(a) * 2], 1);
      });
      j.render.particulas.estallar(pos, r.def(r.num(c.antiguo ? ANTIGUO : ENGRANAJE)), c.antiguo ? 45 : 22);
      (c.antiguo ? [392, 523, 659, 784, 1047] : [440, 554, 659]).forEach((tono, i) => sonar({ tono, dura: 0.45, volumen: 0.08, demora: 0.12 + i * 0.09 }));
      sonar({ tono: 130, hasta: 210, dura: 0.25, onda: 'sawtooth', volumen: 0.04 });
      if (c.antiguo) j.avisar('Un cofre antiguo. Adentro algo todavía late.', 4500);
      j.eventos.emitir('experiencia', { puntos: c.antiguo ? 30 : 12 });
      j.eventos.emitir('logro', { que: 'cofre' });
      j.eventos.emitir('contadores', undefined);
      j.guardar();
      return true;
    };

    const comun = { arriba: '#9a6a43', lado: '#c79a4b', colocable: false, pisada: 'madera' } as const;
    r.bloque({ ...comun, id: CERRADO, nombre: 'Cofre', dureza: Infinity, modelo: () => cofre('#9a6a43', '#c79a4b', '#6fe0cf'), detalle: 'Clic derecho para abrirlo', luz: { color: [0.4, 0.32, 0.16], radio: 4 }, alUsar: abrir });
    r.bloque({ ...comun, id: ANTIGUO, nombre: 'Cofre antiguo', arriba: '#ffc65c', lado: '#5d6fa8', dureza: Infinity, modelo: () => cofre('#46568c', '#ffc65c', '#ff7d61'), luz: { color: [0.55, 0.4, 0.2], radio: 6 }, alUsar: abrir });
    r.bloque({ ...comun, id: ABIERTO, nombre: 'Cofre vacío', dureza: 0.5, modelo: () => cofre('#8a6243', '#a5854c', '#4c6f6a', true), suelta: { 'base:tabla': 3 } });
    r.bloque({ id: ENGRANAJE, nombre: 'Engranaje', arriba: '#c79a4b', lado: '#a87d38', detalle: 'Sale de los cofres. Es para armar el ventilador, el gancho y el barco', colocable: false, miniatura: engranaje });
    r.bloque({
      id: LATIDO, nombre: 'Corazón', arriba: '#ff7d61', lado: '#ffe3a6', detalle: 'Clic derecho: suma un corazón para siempre', miniatura: latido,
      enMano(j) {
        j.sumarCorazon();
        [330, 330, 494].forEach((tono, i) => sonar({ tono, dura: 0.3, volumen: 0.1, demora: i * 0.18 }));
        j.avisar('Tenés un corazón más.', 3500);
        return true;
      },
    });
    r.receta({ da: RESPIRADERO, cantidad: 1, pide: { [ENGRANAJE]: 1, 'base:nubita': 2, 'base:ladrillo': 2 } });

    r.etapa({ id: 'ruinas', orden: 80, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar: construirRuinas });
    r.contador({ id: 'cofres', discreto: true, etiqueta: 'cofres', color: '#e0b060', valor: (j) => `${ruinas.filter((c) => !cerrado(j, c)).length}/${ruinas.length}` });
    r.lugar({ id: 'cofres', lista: (j) => ruinas.map((c) => {
      const hay = cerrado(j, c);
      return { id: `ruina:${c.cofre.join()}`, nombre: c.antiguo ? 'Ruina antigua' : 'Ruina', detalle: hay ? 'Tiene un cofre sin abrir' : 'Ya abriste su cofre', pos: c.cofre, signo: 'cofre', color: hay ? '#e0b060' : '#a9a9b5', cerca: 14 };
    }) });
    r.sistema({
      id: 'cofres',
      guardar: () => retiradas,
      cargar(_, datos) { retiradas = datos as string[]; cargado = true; },
      iniciar(j) {
        const todas = j.datos.ruinas as Ruina[];
        // Partidas de antes de que hubiera ruinas: no se pisa nada de lo hecho.
        if (!cargado) retiradas = j.partidaNueva ? [] : retirar(j.mundo, todas);
        cargado = false;
        ruinas = todas.filter((c) => !retiradas.includes(c.cofre.join()));
        llamadores.clear();
        for (const c of ruinas) {
          if (!cerrado(j, c)) continue;
          const [x, y, z] = c.cofre;
          const l: Interactuable = { radio: 0.55, rotulo: c.antiguo ? 'Abrir el cofre antiguo' : 'Abrir el cofre', centro: () => [x + 0.5, y + 0.4, z + 0.5], alUsar: (juego) => { abrir(juego, c.cofre); } };
          llamadores.set(c.cofre.join(), l);
          j.interactuables.add(l);
        }
      },
      actualizar(j, dt) {
        if ((espera -= dt) > 0) return;
        espera = TINTINEO;
        const [x, y, z] = j.jugador.ojos;
        const cerca = Math.min(...ruinas.filter((c) => cerrado(j, c)).map(({ cofre: [a, b, c] }) => Math.hypot(a + 0.5 - x, b + 0.5 - y, c + 0.5 - z)));
        if (cerca < SE_OYE) [1319, 1760].forEach((tono, i) => sonar({ tono, dura: 0.5, volumen: 0.035 * (1 - cerca / SE_OYE) + 0.004, demora: i * 0.12 }));
      },
    });
  },
} satisfies Paquete;
