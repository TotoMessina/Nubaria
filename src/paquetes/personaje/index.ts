import type { Juego } from '../../motor/juego';
import type { Paquete } from '../../motor/tipos';
import { necesidadesDe } from '../necesidades/siesta';
import { ropaDe } from '../ropa/viva';
import { talentosDe } from '../talentos/index';
import { tratoDe } from '../trato/index';
import { CAMBIAR, juntar, leer, limpiar, nuevo, type Guardado, type PersonajeVivo } from './rasgos';

const MONEDA = 'base:moneda';
/** Segundos de juego hasta la presentación, o hasta avisar en una partida que ya venía de antes. */
const PRESENTA = 0.5, AVISA = 14;

/** Quién es quien juega: su nombre y dos rasgos, que cambian un poco cómo se vive. La cara y la ropa están en `ropa`. */
export default {
  id: 'personaje',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), da = juntar([]), cargado = false, oyendo = false, espera = -1, primera = false;
    const aplicar = (j: Juego): void => {
      da = juntar(g.rasgos);
      necesidadesDe(j)?.natural({ gasta: da.gasta, llena: da.llena, rapido: da.rapido });
      const t = tratoDe(j), h = talentosDe(j);
      if (t) t.natural = da.trato;
      if (h) h.facil = da.practica;
    };
    r.sistema({
      id: 'personaje',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        // `cargar` no se llama si la partida es de antes de este paquete: a esas sólo se les avisa.
        primera = !cargado && j.partidaNueva;
        if (!cargado) g = nuevo();
        cargado = false;
        espera = g.listo ? -1 : primera ? PRESENTA : AVISA;
        j.datos.personaje = {
          get nombre() { return g.nombre; },
          get rasgos() { return g.rasgos; },
          get cuesta() { return j.creativo || !g.rasgos.length || !g.listo ? 0 : CAMBIAR; },
          get rebaja() { return da.rebaja; },
          llamarse(n) { g.nombre = limpiar(n).trim(); j.guardar(); },
          ser(l) {
            if (l.length === g.rasgos.length && l.every((x) => g.rasgos.includes(x))) return true;
            const { cuesta } = this;
            if (cuesta && !j.inventario.gastar(r.num(MONEDA), cuesta)) return false;
            g.rasgos = leer({ rasgos: [...l] }).rasgos;
            aplicar(j);
            j.eventos.emitir('contadores', undefined);
            j.guardar();
            return true;
          },
          presentar() { g.listo = true; j.guardar(); },
        } satisfies PersonajeVivo;
        if (oyendo) return;
        oyendo = true;
        const alegrar = (que: string) => { const k = da.alegra[que]; if (k) j.eventos.emitir('necesidad', { cual: 'diversion', puntos: k, fuente: `rasgo:${que}` }); };
        j.eventos.on('mundo:listo', () => aplicar(j));
        j.eventos.on('logro', ({ que }) => alegrar(que));
        j.eventos.on('jugador:come', () => alegrar('comer'));
        j.eventos.on('jugador:durmio', () => { if (da.descansa) necesidadesDe(j)?.descansar(da.descansa); });
      },
      actualizar(j, dt) {
        if (espera < 0 || (espera -= dt) > 0) return;
        espera = -1;
        const ropa = ropaDe(j);
        if (typeof document === 'undefined' || !ropa) return;
        if (primera) ropa.crear(); else j.avisar(`Ahora podés elegir cómo sos: tu cara, tu nombre y dos rasgos. Apretá ${j.entrada.mapa.nombre('personaje')}.`, 8000);
      },
    });
  },
} satisfies Paquete;
