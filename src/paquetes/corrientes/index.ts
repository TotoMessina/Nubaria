import type { Juego } from '../../motor/juego';
import { crearFondo } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { DibujoCorrientes } from './dibujo';
import { desdeBloque, empuje, FUERZA, trazar, type Corriente } from './trazado';

export const RESPIRADERO = 'corrientes:respiradero';

/** Columnas de aire entre las islas: quien planea adentro, sube. */
export default {
  id: 'corrientes',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    let fijas: Corriente[] = [], todas: Corriente[] = [], propias = new Map<number, Corriente>(), dibujo = new DibujoCorrientes();
    let seg = 0, espera = 0, sabe = false, visto = false, oyendo = false, cargado = false;
    const aire = crearFondo('bandpass');

    r.bloque({
      id: RESPIRADERO, nombre: 'Ventilador', arriba: '#cfe9ee', lado: '#7f8f9a', textura: ['laminas', 'roca'], pisada: 'dura', dureza: 0.6, brillo: 0.4,
      detalle: 'Sopla hacia arriba: saltá adentro y te eleva', luz: { color: [0.3, 0.45, 0.5], radio: 4 },
    });
    r.etapa({ id: 'corrientes', orden: 90, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar(ctx) { ctx.datos.corrientes = trazar(ctx.mundo, ctx.islas, ctx.vecinas).corrientes; } });

    /** Los respiraderos echan luz, así que alcanza con mirar las luces del mundo. */
    const buscar = (j: Juego) => {
      const num = r.num(RESPIRADERO), nuevas = new Map<number, Corriente>();
      for (const i of j.mundo.luces.keys()) {
        if (j.mundo.celdas[i] !== num) continue;
        const c = desdeBloque(j.mundo, j.mundo.posicion(i)), antes = propias.get(i);
        nuevas.set(i, antes?.tope === c.tope ? antes : c);
      }
      propias = nuevas;
      todas = [...fijas, ...propias.values()].filter((c) => c.tope - c.base >= 1);
    };

    r.sistema({
      id: 'corrientes',
      guardar: () => sabe,
      viaja: true,
      cargar(_, datos) { sabe = datos === true; cargado = true; },
      iniciar(j) {
        if (!cargado) sabe = false;
        visto = false;
        cargado = false;
        fijas = (j.datos.corrientes as Corriente[] | undefined) ?? [];
        propias = new Map(); espera = 0;
        j.jugador.ascenso = 0;
        dibujo = new DibujoCorrientes();
        j.render.objetos.add(dibujo.objeto);
        buscar(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('estado', (e) => { if (e !== 'juego') aire(0, 500); });
      },
      actualizar(j, dt) {
        seg += dt;
        if ((espera -= dt) <= 0) { espera = 0.4; buscar(j); }
        const p = j.jugador.pos, f = (j.jugador.ascenso = empuje(todas, p));
        dibujo.actualizar(todas, seg, p, Math.max(0, Math.min(1, Math.sin(j.hora * Math.PI * 2) * 3 + 0.4)));
        const cerca = todas.reduce((m, c) => (p[1] > c.base - 6 && p[1] < c.tope + 6 ? Math.min(m, Math.hypot(c.x - p[0], c.z - p[2]) - c.radio) : m), Infinity);
        aire(f ? 0.12 : Math.max(0, 0.06 * (1 - cerca / 9)), 500 + (f / FUERZA) * 350);
        if (sabe || cerca > 5) return;
        if (!j.jugador.alas) {
          if (!visto) j.avisar('Una corriente de aire. Con un ala puesta te llevaría hacia arriba: se cose en la mesa de trabajo.', 7000);
          visto = true;
          return;
        }
        sabe = true;
        j.avisar(`Una corriente de aire. Saltá adentro y mantené ${j.entrada.mapa.nombre('saltar')}: te lleva hacia arriba y después planeás hasta otra isla.`, 8000);
      },
    });
  },
} satisfies Paquete;
