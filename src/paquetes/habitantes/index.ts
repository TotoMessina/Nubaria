import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Pieza, Trato, Vec3 } from '../../motor/tipos';
import { Misiones, type Avance } from './misiones';
import type { Mision, Personaje } from './personajes';
import { aperturaDe, CERRADO } from '../comienzo/apertura-reglas';
import { construir } from './refugio';
import { Vecino, type VecinosVivos } from './vecino';

/** Bajada al planear con el manto de Pipa. */
const CON_MANTO = 1.2, MANTO = 'pipa-manto';
const OFICIO: Record<Personaje['pinta'], string> = { pollera: 'Dulces y lámparas', farero: 'Cuidado de faros', mameluco: 'Inventos', tapado: 'Cristales y canciones', vecindad: 'Vecindad' };
/** Lo que se agrega cuando un encargo necesita algo que ya no sale. */
const EN_CALMA = 'Claro que, con las noches en calma, no va a salir ninguno. Tocá un faro encendido y pedile al Hondo que vuelvan.';

export default {
  id: 'habitantes',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    let misiones: Misiones | null = null, guardado: Record<string, Avance> = {}, vecinos: Vecino[] = [], espera = 0, oyendo = false;
    /** Los que están de visita en otro lado. */
    const visita = new Map<string, { lugar: Vec3; habla(j: Juego): void }>();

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
      for (const c of vecinos) c.llama = !!misiones!.actual(c.p) && (!misiones!.aceptada(c.p) || misiones!.lista(j, c.p));
      j.eventos.emitir('contadores', undefined);
    };
    const premiar = (j: Juego, m: Mision) => {
      if (m.premio.corazon) j.sumarCorazon();
      if (m.premio.manto) j.jugador.caidaPlaneo = CON_MANTO;
      [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.08, demora: i * 0.1 }));
    };
    /** El encargo, dibujado como intercambio. */
    const cambio = (j: Juego, p: Personaje, m: Mision): Trato => {
      const { meta, premio } = m, cuenta = misiones!.progreso(j, p), va = misiones!.aceptada(p);
      const cosas = (c: Record<string, number>): Pieza[] => Object.entries(c).map(([id, cantidad]) => ({ id, cantidad }));
      const da: Pieza[] = cosas(premio.cosas ?? {});
      if (premio.corazon) da.push({ signo: '♥', color: '#ff5a4a', que: 'Un corazón más', cantidad: 1 });
      if (premio.manto) da.push({ signo: '☂\uFE0E', color: '#ffcf7a', que: 'Manto para planear', cantidad: 1 });
      const frase = `${cuenta.map((x) => x.que).join(', ')} por ${da.map((x) => (x.id ? r.def(r.num(x.id)).nombre : x.que!).toLowerCase()).join(' y ')}`;
      return {
        da, pide: meta.tipo === 'traer' ? cosas(meta.pide).map((x) => ({ ...x, hay: j.inventario.cuentaDe(x.id!) }))
          : cuenta.map((x) => ({ signo: '!', color: '#ffc65c', que: x.que, cantidad: x.pide, ...(va ? { hay: x.hay } : {}) })),
        detalle: `${frase.charAt(0).toUpperCase()}${frase.slice(1)}`,
      };
    };
    const hablar = (j: Juego, p: Personaje) => {
      const quien = vecinos.find((c) => c.p.id === p.id), ms = misiones!, m = ms.actual(p), decir = (parrafos: string[], opciones: Dialogo['opciones'], tratos: Trato[] = []) => {
        [1, 1.2, 0.9, 1.1].forEach((k, i) => sonar({ tono: p.voz * k * (0.97 + Math.random() * 0.06), dura: 0.07, onda: 'triangle', volumen: 0.05, demora: i * 0.09 }));
        const total = p.misiones.length, hechas = p.misiones.filter((x) => ms.hecha(x.id)).length;
        j.hablar({ nombre: p.nombre, color: p.llama, oficio: OFICIO[p.pinta], avance: { texto: `Encargos cumplidos: ${hechas} de ${total}`, parte: total ? hechas / total : 1 }, parrafos, opciones, tratos, vive: (dt) => quien?.actualizar(j, dt) });
        quien?.decir(parrafos.join(' '));
      };
      const medio = p.id === 'tila' ? aperturaDe(j)?.dice() : null;
      if (medio) return decir(medio, [{ texto: 'Voy' }]);
      if (!m) return decir(p.despedida, [{ texto: 'Hasta luego' }]);
      if (!ms.aceptada(p)) return decir(m.conocida && aperturaDe(j)?.paso === CERRADO ? m.conocida : m.pedido, [{ texto: 'Contá conmigo', accion: () => { ms.aceptar(p); refrescar(j); } }, { texto: 'Ahora no' }], [cambio(j, p, m)]);
      if (!ms.lista(j, p)) return decir([m.espera, ...(m.nocturna && j.nocheEnCalma && !j.tregua ? [EN_CALMA] : [])], [{ texto: 'Sigo en eso' }], [cambio(j, p, m)]);
      decir(['¡Lo lograste! ¿Hacemos el cambio?'], [{ texto: 'Entregar', trato: cambio(j, p, m), accion: () => cobrar(j, p, m, decir) }, { texto: 'Todavía no' }]);
    };
    const cobrar = (j: Juego, p: Personaje, m: Mision, decir: (parrafos: string[], opciones: Dialogo['opciones']) => void) => {
      const ms = misiones!;
      if (!ms.entregar(j, p)) return hablar(j, p);
      premiar(j, m);
      j.eventos.emitir('experiencia', { puntos: 12 });
      refrescar(j);
      const cosas = Object.entries(m.premio.cosas ?? {}).map(([id, k]) => `${k} × ${r.def(r.num(id)).nombre}`);
      decir([...m.gracias, ...(cosas.length ? [`Recibiste: ${cosas.join(', ')}.`] : [])],
        ms.actual(p) ? [{ texto: '¿Necesitás algo más?', accion: () => hablar(j, p) }, { texto: 'Hasta luego' }] : [{ texto: 'Gracias' }]);
    };

    r.lugar({ id: 'habitantes', lista: () => vecinos.map(({ p, cuerpo: { position: q }, llama }) => ({
      id: `persona:${p.id}`, nombre: p.nombre, detalle: llama ? `${OFICIO[p.pinta]}. Te está esperando` : OFICIO[p.pinta], pos: [q.x, q.y, q.z], signo: 'persona', color: p.llama, cerca: 16,
    })) });
    r.sistema({
      id: 'habitantes',
      guardar: () => misiones?.datos() ?? {},
      viaja: true,
      cargar(_, datos) { guardado = datos as Record<string, Avance>; },
      iniciar(j) {
        const ms = (misiones = new Misiones(r, guardado));
        j.datos.encargos = { hecho: (id: string) => ms.hecha(id), aceptado: (id: string) => ms.gente.some((p) => ms.aceptada(p) && ms.actual(p)?.id === id) };
        guardado = {};
        visita.clear();
        j.datos.vecinos = {
          lista: () => vecinos.map(({ p }) => ({ id: p.id, nombre: p.nombre })),
          invitar(id, a) {
            const c = vecinos.find((q) => q.p.id === id);
            if (!c || (!a && !visita.has(id))) return;
            c.baila = false;
            if (a) visita.set(id, a); else visita.delete(id);
            c.ir(j, a?.lugar ?? null, true);
          },
          bailar(id) { const c = vecinos.find((q) => q.p.id === id); if (c && visita.has(id)) c.baila = true; },
        } satisfies VecinosVivos;
        if (misiones.hecha(MANTO)) j.jugador.caidaPlaneo = CON_MANTO;
        const lugares = (j.datos.habitantes as Record<string, Vec3> | undefined) ?? {};
        vecinos = misiones.gente.filter((p) => lugares[p.id]).map((p) => new Vecino(p, lugares[p.id]!, (juego) => (visita.get(p.id)?.habla ?? ((q: Juego) => hablar(q, p)))(juego)));
        for (const c of vecinos) { c.acomodar(j); j.render.objetos.add(c.cuerpo); j.interactuables.add(c); }
        refrescar(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('criatura:vencida', ({ tipo }) => { if (tipo === 'jiron') { misiones!.vencer(); refrescar(j); } });
        j.eventos.on('hazana', ({ id }) => { misiones!.lograr(id); refrescar(j); });
      },
      actualizar(j, dt) {
        const tila = vecinos.find((c) => c.p.id === 'tila'), viva = aperturaDe(j);
        // En la escena del principio, Tila viene corriendo.
        if (tila && !visita.has('tila')) tila.ir(j, viva?.tila ?? null, viva?.retoma);
        for (const c of vecinos) c.actualizar(j, dt);
        if ((espera -= dt) <= 0) { espera = 0.5; refrescar(j); }
      },
    });
  },
} satisfies Paquete;
