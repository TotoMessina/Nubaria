import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Dialogo, Paquete, Pieza, Trato, Vec3 } from '../../motor/tipos';
import { PRECIOS } from '../pueblo/economia';
import type { Puente } from '../pueblo/puente';
import { enPueblo } from '../pueblo/registro';
import type { PuertoVivo } from '../puerto/index';
import { chico, cohete, farolito, halo, molinete, PAPEL } from './modelos';
import { Orquesta } from './musica';
import { agendaNueva, amanecer, CADA, CIERRA, entran, paga, type Agenda } from './reglas';
import { Visita, type Papel } from './visita';

const COHETE = 'feria:cohete', DORADO = '#f0c65a';
/** Hora a la que se avisa que mañana hay feria. */
const VISPERA = 0.42;
/** Segundos que espera el aviso de la mañana: a esa hora hay otros, y se ve uno solo. */
const ESPERA = 7;
/** Segundos que sube un cohete, y metros. */
const SUBE = 1.1, ALTURA = 15;
const FUEGO: readonly Color[] = ['#ffd36b', '#ff7d8f', '#8fd6cb', '#b7a6f2', '#ffb27a'];
const soles = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;

/** Cada tantos días llegan barcos al mercado del puerto. Las reglas están en `reglas.ts` y lo que se ve, en `visita.ts`. */
export default {
  id: 'feria',
  requiere: ['base', 'puerto'],
  instalar(r) {
    let agenda: Agenda = agendaNueva(), cargada = false, antes = 0, visita: Visita | null = null, orquesta = new Orquesta(), anuncio = 0;
    let cohetes: { pos: Vec3; t: number }[] = [];
    const nombre = (id: string) => r.def(r.num(id)).nombre, existe = (id: string) => r.existe(id), puerto = (j: Juego) => j.datos.puerto as PuertoVivo;

    for (const [de, color] of Object.entries(PAPEL)) r.bloque({
      id: `feria:farolito-${de}`, nombre: `Farolito de papel ${de}`, arriba: color, lado: '#a5764a', pisada: 'madera', dureza: 0.3, luz: { color: de === 'azul' ? [0.6, 0.8, 1] : de === 'rojo' ? [1, 0.62, 0.5] : [1, 0.84, 0.52], radio: 9 },
      modelo: () => farolito(color), vidrio: () => halo(color), miniatura: () => chico(farolito(color), 0.75, 0.24), detalle: 'Se clava en el piso y alumbra. Lo venden en la feria del puerto',
    });
    r.bloque({ id: 'feria:molinete', nombre: 'Molinete de papel', arriba: PAPEL.rojo, lado: PAPEL.amarillo, pisada: 'madera', dureza: 0.2, modelo: molinete, miniatura: () => chico(molinete(), 0.6, 0.32), detalle: 'Para adornar. Lo venden en la feria del puerto' });
    r.bloque({
      id: COHETE, nombre: 'Cohete de feria', arriba: PAPEL.rojo, lado: PAPEL.azul, utensilio: true, miniatura: cohete, detalle: 'Clic derecho a cielo abierto: sube y estalla en colores. Lo venden en la feria del puerto',
      enMano(j) {
        const [x, y, z] = j.jugador.ojos, m = j.mundo;
        if (m.cima(Math.floor(x), Math.floor(z)) >= y) { j.avisar('Acá hay techo. Buscá un lugar a cielo abierto.', 2200); return false; }
        cohetes.push({ pos: [x, y, z], t: 0 });
        sonar({ tono: 320, hasta: 1500, dura: SUBE, onda: 'triangle', volumen: 0.05 });
        return true;
      },
    });
    r.ficha({ id: 'feria:cohete', capitulo: 'Viajes', nombre: 'Feria del puerto', objeto: COHETE, detalle: `Cada ${CADA} mañanas bajan barcos junto al mercado del puerto, hasta que anochece: compran caro, venden cosas raras y hay música.`, pista: 'Poné un mercado del puerto y esperá unos días.' });
    r.nota({ id: 'feria', renglones: () => (agenda.abierta ? [{ titulo: agenda.abierta.cosecha ? 'Feria de la cosecha:' : 'Feria del puerto:', detalle: 'hoy, hasta que anochezca', listo: true }] : []) });
    r.lugar({ id: 'feria', lista: () => (agenda.abierta ? [{ id: 'feria', nombre: 'Feria del puerto', detalle: 'Hasta que anochezca', pos: agenda.abierta.lugar, signo: 'pueblo', color: '#ff9f6b', propio: true } as const] : []) });

    /* ---- Las charlas ---- */
    const hablar = (j: Juego, papel: Papel): void => {
      const a = agenda.abierta, arca = puerto(j).arca(), inv = j.inventario;
      if (!a || !visita?.lista) return j.avisar('Están por irse. Volvé en la próxima feria.', 2500);
      const quien = visita.gente.find((g) => g.papel === papel)!.v.datos.nombre, vale = () => agenda.abierta === a;
      const pago = (n: number, hay?: number): Pieza => ({ signo: '●', color: DORADO, que: n === 1 ? 'moneda' : 'monedas', cantidad: n, ...(hay === undefined ? {} : { hay }) });
      const decir = (parrafos: string[], opciones: Dialogo['opciones'], tratos: Trato[] = []) => j.hablar({ nombre: quien, oficio: 'Feria del puerto', color: '#ff9f6b', parrafos, opciones: [{ texto: 'Hasta luego' }, ...opciones], tratos });
      const listo = () => { [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 })); j.eventos.emitir('contadores', undefined); j.guardar(); hablar(j, papel); };
      if (papel === 'compra') {
        const quieren = a.compras.filter((c) => c.lotes > 0), lote = (id: string) => PRECIOS[id]![0], puede = quieren.filter((c) => entran(c, inv.cuentaDe(c.id)));
        decir([quieren.length ? 'Compro para tres islas, y pago mejor que en los pueblos. Pero sólo esto:' : 'Ya tengo la bodega llena. ¡Gracias! Nos vemos en la próxima feria.', `Tenés ${soles(arca.soles)}.`],
          puede.map((c) => { const n = entran(c, inv.cuentaDe(c.id)), k = n * lote(c.id), s = paga(c.id, n); return { texto: `Vender ${k} × ${nombre(c.id)}: ${soles(s)}`, trato: { pide: [{ id: c.id, cantidad: k }], da: [pago(s)], detalle: `Quiere ${c.lotes * lote(c.id)} × ${nombre(c.id)}.` }, accion: () => { if (vale() && c.lotes >= n && inv.gastar(r.num(c.id), k)) { c.lotes -= n; arca.soles += s; listo(); } } }; }),
          quieren.filter((c) => !puede.includes(c)).map((c) => ({ pide: [{ id: c.id, cantidad: c.lotes * lote(c.id), hay: inv.cuentaDe(c.id) }], da: [pago(paga(c.id, c.lotes))], detalle: `Quiere ${c.lotes * lote(c.id)} × ${nombre(c.id)}.` })));
      } else if (papel === 'vende') {
        const quedan = a.ventas.filter((v) => !v.vendida), trato = (v: (typeof quedan)[number]): Trato => ({ pide: [pago(v.soles, arca.soles)], da: [{ id: v.id, cantidad: v.cantidad }], detalle: `${v.cantidad} × ${nombre(v.id)}: ${soles(v.soles)}` });
        decir([quedan.length ? 'Traigo rarezas de todas las islas. De cada cosa hay una sola tanda.' : 'Me vaciaste la manta. En la próxima feria traigo más.', `Tenés ${soles(arca.soles)}.`],
          quedan.filter((v) => v.soles <= arca.soles).map((v) => ({ texto: `Comprar ${v.cantidad} × ${nombre(v.id)}`, trato: trato(v), accion: () => { if (vale() && !v.vendida && arca.soles >= v.soles) { v.vendida = true; arca.soles -= v.soles; inv.sumar(r.num(v.id), v.cantidad); listo(); } } })),
          quedan.filter((v) => v.soles > arca.soles).map(trato));
      } else {
        // El pueblo donde está el mercado, si hay uno con gente.
        const p = (j.datos.pueblo as Puente | undefined)?.pueblos().find((x) => enPueblo(x.g.estandarte, a.lugar)) as { g: { nombre: string; gente: unknown[] }; festejo?(j: Juego): void } | undefined;
        decir([`Ahora suena «${orquesta.tonada.nombre}». ¿Te la canto otra vez o pasamos a la que sigue?`], [
          { texto: 'Que toque otra', accion: () => { orquesta.cambiar(); j.avisar(`Suena «${orquesta.tonada.nombre}».`, 2500); } },
          ...(p?.festejo && p.g.gente.length && !a.baile ? [{ texto: `Que baile todo ${p.g.nombre}`, accion: () => { if (!vale()) return; a.baile = true; p.festejo!(j); j.avisar(`${p.g.nombre} deja todo y sale a bailar alrededor del estandarte.`, 4500); } }] : []),
        ]);
      }
    };

    const quitar = () => { visita?.sacar(); visita = null; };
    const subir = (j: Juego, dt: number) => {
      for (const c of cohetes) {
        const antesT = c.t;
        c.t += dt;
        const p = (t: number): Vec3 => [c.pos[0] - 0.5, c.pos[1] + ALTURA * Math.min(1, t / SUBE) ** 0.8, c.pos[2] - 0.5];
        if (c.t < SUBE) { if (Math.floor(antesT * 14) !== Math.floor(c.t * 14)) j.render.particulas.estallar(p(c.t), { arriba: '#ffd36b', lado: '#ffb27a' }, 2); continue; }
        for (let i = 0; i < 3; i++) { const [x, y, z] = p(SUBE), color = () => FUEGO[Math.floor(Math.random() * FUEGO.length)]!; j.render.particulas.estallar([x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 2, z + (Math.random() - 0.5) * 3], { arriba: color(), lado: color() }, 34); }
        sonar({ tono: 170, hasta: 60, dura: 0.45, onda: 'triangle', volumen: 0.12 });
        [1400, 1900, 1650].forEach((tono, i) => sonar({ tono, hasta: tono * 0.6, dura: 0.12, volumen: 0.02, demora: 0.12 + i * 0.09 }));
      }
      cohetes = cohetes.filter((c) => c.t < SUBE);
    };

    r.sistema({
      id: 'feria',
      guardar: (): Agenda => agenda,
      cargar(_, d) {
        const a = { ...agendaNueva(), ...(d as Partial<Agenda> | null) };
        // Si se sacó un paquete, lo que nombraba ya no está.
        if (a.abierta) a.abierta = { ...a.abierta, compras: a.abierta.compras.filter((c) => existe(c.id) && PRECIOS[c.id]), ventas: a.abierta.ventas.filter((v) => existe(v.id)) };
        agenda = a; cargada = true;
      },
      iniciar(j) {
        if (!cargada) agenda = agendaNueva();
        cargada = false;
        quitar();
        cohetes = []; orquesta = new Orquesta(); anuncio = 0; antes = j.hora;
      },
      actualizar(j, dt) {
        if (cohetes.length) subir(j, dt);
        const { hora } = j;
        if (hora < antes - 0.5) {
          agenda = amanecer(agenda, puerto(j).mercados()[0], existe, Math.random, (j.datos.estacion as { actual: string } | undefined)?.actual === 'otono');
          if (agenda.abierta) {
            anuncio = ESPERA;
            [392, 494, 587, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.08, demora: i * 0.13 }));
          }
        } else if (antes < VISPERA && hora >= VISPERA && hora < 0.9 && agenda.falta === 1 && puerto(j).mercados().length) j.avisar('Mañana hay feria en el puerto. Es un buen momento para juntar lo que quieras vender.', 6000);
        antes = hora;
        if (anuncio > 0 && (anuncio -= dt) <= 0 && agenda.abierta) j.avisar(agenda.abierta.cosecha ? '¡Hoy es la feria de la cosecha! Compran el doble y traen más rarezas. Se quedan hasta que anochezca.' : '¡Hoy hay feria en el puerto! Ya se ven los barcos. Se quedan hasta que anochezca.', 7000);
        const a = agenda.abierta;
        if (a && (hora >= CIERRA || !puerto(j).mercados().some((p) => p.join() === a.lugar.join()))) { agenda.abierta = null; if (visita?.lista) j.avisar('Los barcos de la feria levantan ancla. Hasta la próxima.', 4000); }
        // Al abrir la partida en plena feria, ya están.
        if (agenda.abierta && !visita) visita = new Visita(j, agenda.abierta.lugar, hora > 0.06, (p) => hablar(j, p));
        if (!visita) return;
        if (!agenda.abierta) visita.despedir();
        const { musico, lista } = visita;
        if (!visita.actualizar(dt, lista)) return quitar();
        if (lista && musico) orquesta.actualizar(dt, Math.hypot(musico[0] - j.jugador.pos[0], musico[2] - j.jugador.pos[2]));
      },
    });
  },
} satisfies Paquete;
