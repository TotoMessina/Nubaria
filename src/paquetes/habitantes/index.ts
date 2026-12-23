import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { Candil } from './candil';
import { Misiones, type Avance } from './misiones';
import type { Mision, Personaje } from './personajes';
import { construir } from './refugio';

/** Bajada al planear con el manto de Pipa. */
const CON_MANTO = 1.2, MANTO = 'pipa-manto';
/** Lo que se agrega cuando un encargo necesita algo que ya no sale. */
const EN_CALMA = 'Claro que, con las noches en calma, no va a salir ninguno. Tocá un faro encendido y pedile al Hondo que vuelvan.';

export default {
  id: 'habitantes',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    let misiones: Misiones | null = null, guardado: Record<string, Avance> = {}, candiles: Candil[] = [], espera = 0, oyendo = false;

    r.etapa({
      id: 'refugios', orden: 65,
      generar(ctx) {
        const lugares: Record<string, Vec3> = {};
        for (const p of new Misiones(r).gente) { const l = construir(ctx, p); if (l) lugares[p.id] = l; }
        ctx.datos.habitantes = lugares;
      },
    });
    r.nota({
      id: 'misiones',
      renglones: (j) => misiones!.gente.filter((p) => misiones!.aceptada(p)).map((p) => {
        const listo = misiones!.lista(j, p);
        return { titulo: `${p.nombre}:`, listo, detalle: listo ? 'listo, volvé a verle' : misiones!.progreso(j, p).map((x) => `${x.hay}/${x.pide} ${x.que}`).join(', ') };
      }),
    });

    const refrescar = (j: Juego) => {
      for (const c of candiles) c.llama = !!misiones!.actual(c.p) && (!misiones!.aceptada(c.p) || misiones!.lista(j, c.p));
      j.eventos.emitir('contadores', undefined);
    };
    const premiar = (j: Juego, m: Mision) => {
      if (m.premio.corazon) j.sumarCorazon();
      if (m.premio.manto) j.jugador.caidaPlaneo = CON_MANTO;
      [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.08, demora: i * 0.1 }));
    };
    const hablar = (j: Juego, p: Personaje) => {
      const ms = misiones!, m = ms.actual(p), decir = (parrafos: string[], opciones: { texto: string; accion?(): void }[]) => {
        [1, 1.2, 0.9, 1.1].forEach((k, i) => sonar({ tono: p.voz * k * (0.97 + Math.random() * 0.06), dura: 0.07, onda: 'triangle', volumen: 0.05, demora: i * 0.09 }));
        j.hablar({ nombre: p.nombre, color: p.llama, parrafos, opciones });
      };
      if (!m) return decir(p.despedida, [{ texto: 'Hasta luego' }]);
      if (!ms.aceptada(p)) return decir(m.pedido, [{ texto: 'Contá conmigo', accion: () => { ms.aceptar(p); refrescar(j); } }, { texto: 'Ahora no' }]);
      if (!ms.lista(j, p)) return decir([m.espera, ...(m.nocturna && j.nocheEnCalma ? [EN_CALMA] : [])], [{ texto: 'Sigo en eso' }]);
      ms.entregar(j, p);
      premiar(j, m);
      refrescar(j);
      const cosas = Object.entries(m.premio.cosas ?? {}).map(([id, k]) => `${k} × ${r.def(r.num(id)).nombre}`);
      decir([...m.gracias, ...(cosas.length ? [`Recibiste: ${cosas.join(', ')}.`] : [])],
        ms.actual(p) ? [{ texto: '¿Necesitás algo más?', accion: () => hablar(j, p) }, { texto: 'Hasta luego' }] : [{ texto: 'Gracias' }]);
    };

    r.sistema({
      id: 'habitantes',
      guardar: () => misiones?.datos() ?? {},
      cargar(_, datos) { guardado = datos as Record<string, Avance>; },
      iniciar(j) {
        misiones = new Misiones(r, guardado);
        guardado = {};
        if (misiones.hecha(MANTO)) j.jugador.caidaPlaneo = CON_MANTO;
        const lugares = j.datos.habitantes as Record<string, Vec3>;
        candiles = misiones.gente.filter((p) => lugares[p.id]).map((p) => new Candil(p, lugares[p.id]!, (juego) => hablar(juego, p)));
        for (const c of candiles) { c.acomodar(j); j.render.objetos.add(c.cuerpo); j.interactuables.add(c); }
        refrescar(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('criatura:vencida', ({ tipo }) => { if (tipo === 'jiron') { misiones!.vencer(); refrescar(j); } });
        j.eventos.on('hazana', ({ id }) => { misiones!.lograr(id); refrescar(j); });
      },
      actualizar(j, dt) {
        for (const c of candiles) c.actualizar(j, dt);
        if ((espera -= dt) <= 0) { espera = 0.5; refrescar(j); }
      },
    });
  },
} satisfies Paquete;
