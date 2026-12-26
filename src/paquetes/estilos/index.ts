import type { Juego } from '../../motor/juego';
import { rayo } from '../../motor/fisica';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { CULTURAS, contadas } from '../ciudades';
import type { Rol } from '../ciudades/tipos';
import { aspecto, type Datos } from '../pueblo/gente';
import { puenteDe } from '../pueblo/puente';
import { CAMA, puebloDe, type DatosPueblo } from '../pueblo/reino';
import { enPueblo } from '../pueblo/registro';
import { soles } from '../pueblo/tratos';
import { esNino } from '../pueblo/vida';
import { pueblosVecinos } from '../vecindad/extension';
import { ESTILOS, pideDe, type Encargo } from './catalogo';
import { crearSuelo, deFrente, dibujar, probar, type Pieza, type Suelo } from './obra';
import { rollo, Silueta } from './silueta';

export const PLANO = 'estilos:plano';
/** Corazones de amistad para que una ciudad comparta cómo construye. */
export const CONFIANZA = 2;
/** Hasta dónde se puede apuntar con el plano, y cuántas piezas por segundo se ponen. */
const LEJOS = 16, RITMO = 16;
/** Cada cuánto se pone una tanda. */
const TANDA = 0.25;
const COLOR = '#f0c65a';

export const posibles = (r: Registro): string[] => Object.keys(ESTILOS).filter((k) => CULTURAS[k]!.usa.every((id) => r.existe(id)) && pideDe(ESTILOS[k]!).every((id) => r.existe(id)));

/** Un edificio a medio levantar. */
interface EnObra { pueblo: number; estilo: string; plano: string; giro: number; semilla: number; pos: Vec3; van: number; cimientos: Vec3[] }
interface Guardado { obra: EnObra | null; /** Lo que se eligió levantar, por si se guarda con el plano en la mano. */ elegido: { estilo: string; plano: string; vuelta: number; semilla: number } | null }
/** Los estilos que ya enseñaron, y los que ya mandaron su regalo. */
interface Sabidos { sabe: string[]; dados: string[] }

/** Los pueblos propios pueden vivir como una de las seis ciudades: la ropa, lo que se dice y los edificios que se encargan. */
export default {
  id: 'estilos',
  requiere: ['base', 'pueblo', 'ciudades'],
  instalar(r) {
    let g: Guardado = { obra: null, elegido: null }, s: Sabidos = { sabe: [], dados: [] }, traido = false, trajeron = false, espera = 0, tanda = 0;
    let suelo: Suelo | null = null, silueta: Silueta | null = null, dibujada = '', hecho: { clave: string; piezas: Pieza[] } | null = null, ahora: { pos: Vec3; giro: number; por: string | null; cimientos: Vec3[] } | null = null, mirado = '';
    /** Los que se pueden hacer con los paquetes que hay. Se sabe recién cuando están todos cargados. */
    let hay: string[] = [];
    const encargo = (estilo: string, plano: string): Encargo | undefined => ESTILOS[estilo]?.encargos.find((e) => e.plano.id === plano);
    const piezas = (estilo: string, e: Encargo, giro: number, semilla: number): Pieza[] => {
      const clave = [estilo, e.plano.id, giro, semilla].join();
      if (hecho?.clave !== clave) hecho = { clave, piezas: dibujar(r, estilo, e, giro, semilla) };
      return hecho.piezas;
    };
    const camasDe = (l: readonly Pieza[]): number => l.filter((p) => p[3] === r.num(CAMA)).length;
    const lugar = (l: readonly Pieza[]): string => { const n = camasDe(l); return n ? `Tiene ${n === 1 ? 'una cama' : `${n} camas`}.` : 'No tiene camas: es para juntarse.'; };
    const estiloDe = (p: DatosPueblo | null | undefined): string | undefined => (p?.estilo && hay.includes(p.estilo) ? p.estilo : undefined);
    const decir = (j: Juego, nombre: string, parrafos: string[], opciones: Dialogo['opciones']): void => j.hablar({ nombre, color: COLOR, parrafos, opciones });

    /* ---- La gente ---- */
    /** La ropa es de la ciudad; la cara sigue siendo la suya. */
    const visto = (d: Datos, p: DatosPueblo) => {
      const estilo = estiloDe(p);
      if (!estilo) return undefined;
      const nino = esNino(d), sirven = CULTURAS[estilo]!.roles.filter((x: Rol) => !!x.nino === nino && x.id !== 'custodia' && !x.vela), yo = aspecto(d);
      if (!sirven.length) return undefined;
      return { ...CULTURAS[estilo]!.aspecto(sirven[(d.semilla + d.id) % sirven.length]!, d.semilla), id: yo.id, nombre: yo.nombre, piel: yo.piel, pelo: yo.pelo, ojos: yo.ojos, voz: yo.voz };
    };
    const aprender = (j: Juego, estilo: string): void => {
      s.sabe.push(estilo);
      j.avisar(`Te enseñaron cómo se construye ${ESTILOS[estilo]!.en}. Tocá el estandarte de tu pueblo para usar su estilo.`, 8000);
      [392, 523, 659].forEach((tono, i) => sonar({ tono, dura: 0.6, onda: 'triangle', volumen: 0.07, demora: i * 0.14 }));
    };

    /* ---- El estandarte ---- */
    const elegir = (j: Juego, p: DatosPueblo): void => {
      const usa = estiloDe(p), faltan = hay.filter((k) => !s.sabe.includes(k));
      decir(j, `Cómo es ${p.nombre}`, [
        usa ? `Ahora se vive como ${ESTILOS[usa]!.en}: ${ESTILOS[usa]!.como}.` : 'Todavía no tiene un estilo propio.',
        s.sabe.length ? 'Cambia la ropa de la gente y los edificios que podés encargar. Lo que ya está construido no se toca.' : '',
        faltan.length ? `Para aprender otros hacen falta ${CONFIANZA} corazones de amistad con su gente, o terminar la historia de su ciudad. Te falta aprender cómo se vive ${faltan.map((k) => ESTILOS[k]!.en).join(', ')}.` : '',
      ].filter(Boolean), [
        ...s.sabe.filter((k) => hay.includes(k) && k !== usa).map((k) => ({ texto: `${ESTILOS[k]!.nombre}: ${ESTILOS[k]!.como}`, accion: () => adoptar(j, p, k) })),
        ...(usa ? [{ texto: 'Volver a como era antes', accion: () => adoptar(j, p, null) }] : []), { texto: 'Dejarlo así' },
      ]);
    };
    const adoptar = (j: Juego, p: DatosPueblo, k: string | null): void => {
      if (k) p.estilo = k; else delete p.estilo;
      puenteDe(j).revestir();
      if (!k) { g.elegido = null; j.guardar(); return j.avisar(`${p.nombre} volvió a su ropa de siempre.`, 3500); }
      const e = ESTILOS[k]!, primera = !s.dados.includes(k);
      if (primera) { s.dados.push(k); j.inventario.sumar(r.num(e.estandarte), 2); j.inventario.sumar(r.num(e.farol), 2); }
      [523, 659, 784, 1046].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.07, demora: i * 0.12 }));
      j.guardar();
      decir(j, p.nombre, [`Desde hoy, en ${p.nombre} se vive como ${e.en}. La gente ya se cambió de ropa.`, ...(primera ? ['Te mandaron dos estandartes y dos faroles para empezar.'] : [])], [{ texto: 'Encargar un edificio', accion: () => encargar(j, p) }, { texto: 'Después' }]);
    };
    const encargar = (j: Juego, p: DatosPueblo): void => {
      const k = estiloDe(p);
      if (!k) return elegir(j, p);
      const { reino } = puenteDe(j);
      decir(j, `Edificios como ${ESTILOS[k]!.en}`, [`Elegís uno, y con el plano en la mano ves cómo quedaría. Se paga recién al empezar.${j.creativo ? '' : ` Tenés ${soles(reino.soles)}.`}`, 'Las casas ya vienen con camas, puerta y luz: sirven para que llegue gente.'], [
        ...ESTILOS[k]!.encargos.map((e) => ({ texto: `${e.nombre}, ${e.plano.ancho} × ${e.plano.fondo}: ${soles(e.precio)}`, accion: () => {
          g.elegido = { estilo: k, plano: e.plano.id, vuelta: 0, semilla: Math.floor(Math.random() * 1e6) };
          if (!j.inventario.cuentaDe(PLANO)) j.inventario.sumar(r.num(PLANO), 1);
          j.avisar(`Poné el plano en la mano y mirá dónde querés la puerta. Clic derecho para seguir.`, 7000);
        } })), { texto: 'Ninguno' },
      ]);
    };
    /** Lo que se suma al estandarte. */
    const opciones = (j: Juego, p: DatosPueblo): Dialogo['opciones'] => [{ texto: 'El estilo del pueblo', accion: () => elegir(j, p) }, ...(estiloDe(p) ? [{ texto: 'Encargar un edificio', accion: () => encargar(j, p) }] : [])];

    /* ---- El plano ---- */
    /** Dónde quedaría la puerta: el piso que se mira. */
    const apuntado = (j: Juego): Vec3 | null => {
      const m = j.mundo, a = rayo(m, j.jugador.ojos, j.jugador.mirada, LEJOS);
      if (!a) return null;
      let [x, y, z] = a.pos;
      while (y > 0 && !m.solido(x, y, z)) y--;
      for (let k = 0; k < 3 && m.solido(x, y + 1, z); k++) y++;
      return [x, y, z];
    };
    const medir = (j: Juego): void => {
      const q = g.elegido, e = q && encargo(q.estilo, q.plano), pos = e ? apuntado(j) : null;
      if (!q || !e || !pos || !suelo) { ahora = null; mirado = ''; return silueta?.ocultar(); }
      const giro = (deFrente(pos, j.jugador.pos) + q.vuelta) % 4, clave = [q.estilo, q.plano, q.semilla, giro, pos, Math.floor(espera)].join();
      if (clave === mirado) return;
      mirado = clave;
      const l = piezas(q.estilo, e, giro, q.semilla), { pueblos } = puenteDe(j).reino, p = puebloDe(pueblos, pos), v = !p ? { por: 'Falta un estandarte cerca: esto es para un pueblo.' } : estiloDe(p) !== q.estilo ? { por: `${p.nombre} tiene otro estilo.` } : probar(j.mundo, suelo, l, pos, giro, (c) => enPueblo(p.estandarte, c) && puebloDe(pueblos, c) === p);
      ahora = 'por' in v ? { pos, giro, por: v.por, cimientos: [] } : { pos, giro, por: null, cimientos: v.cimientos };
      if (!silueta) { silueta = new Silueta(); j.render.objetos.add(silueta.objeto); }
      if (dibujada !== hecho!.clave) { dibujada = hecho!.clave; silueta.armar(l); }
      silueta.mostrar(pos, !ahora.por);
    };
    const usar = (j: Juego): void => {
      const q = g.elegido, e = q && encargo(q.estilo, q.plano), p = puebloDe(puenteDe(j).reino.pueblos, j.jugador.pos.map(Math.floor) as Vec3);
      if (!q || !e) { if (p) encargar(j, p); else j.avisar('El plano está en blanco. Elegí un edificio en el estandarte de tu pueblo.', 4000); return; }
      medir(j);
      const a = ahora, falta = !j.creativo && puenteDe(j).reino.soles < e.precio;
      if (!a) return j.avisar('Mirá al piso, donde querés que quede la puerta.', 3000);
      const por = a.por ?? (g.obra ? 'Todavía están levantando otro edificio.' : falta ? `No te alcanza: sale ${soles(e.precio)} y tenés ${soles(puenteDe(j).reino.soles)}.` : null);
      decir(j, e.nombre, [por ?? `Va a quedar con la puerta acá. Sale ${soles(e.precio)}.`, `Mide ${e.plano.ancho} × ${e.plano.fondo}. ${lugar(piezas(q.estilo, e, a.giro, q.semilla))}`], [
        ...(por ? [] : [{ texto: 'Levantarlo acá', accion: () => empezar(j, e, a) }]),
        { texto: 'Girarlo', accion: () => { q.vuelta = (q.vuelta + 1) % 4; mirado = ''; } },
        ...(p ? [{ texto: 'Elegir otro edificio', accion: () => encargar(j, p) }] : []),
        { texto: 'Guardar el plano', accion: () => { g.elegido = null; } }, { texto: 'Seguir mirando' },
      ]);
    };
    const empezar = (j: Juego, e: Encargo, a: NonNullable<typeof ahora>): void => {
      const q = g.elegido, { reino } = puenteDe(j), p = puebloDe(reino.pueblos, a.pos);
      if (!q || !p || g.obra || (!j.creativo && reino.soles < e.precio)) return;
      if (!j.creativo) reino.soles -= e.precio;
      g.obra = { pueblo: p.id, estilo: q.estilo, plano: q.plano, giro: a.giro, semilla: q.semilla, pos: a.pos, van: 0, cimientos: a.cimientos };
      g.elegido = null;
      j.avisar(`Empezó la obra: ${e.nombre.toLowerCase()}.`, 4000);
      j.guardar();
    };

    /* ---- La obra ---- */
    const lista = (o: EnObra): Pieza[] | null => { const e = encargo(o.estilo, o.plano); return e ? piezas(o.estilo, e, o.giro, o.semilla) : null; };
    const seguir = (j: Juego, o: EnObra): void => {
      const l = hay.includes(o.estilo) ? lista(o) : null, m = j.mundo;
      if (!l) { g.obra = null; return; }
      const base = o.cimientos.length, cimiento = r.num(ESTILOS[o.estilo]!.cimiento), gente = [j.jugador.pos, ...puenteDe(j).reino.pueblos.flatMap((p) => p.gente.map((d) => d.pos))];
      let puso: Vec3 | null = null;
      for (let k = 0; k < RITMO * TANDA && o.van < base + l.length; ) {
        const q = o.van < base ? null : l[o.van - base]!, n = q ? q[3] : cimiento, p: Vec3 = q ? [o.pos[0] + q[0], o.pos[1] + q[1], o.pos[2] + q[2]] : o.cimientos[o.van]!;
        // Nadie queda adentro de una pared: se espera a que se corra.
        if (r.solidos[n] && gente.some((c) => Math.abs(c[0] - p[0] - 0.5) < 0.85 && Math.abs(c[2] - p[2] - 0.5) < 0.85 && p[1] > c[1] - 0.95 && p[1] < c[1] + 1.9)) break;
        o.van++;
        // Lo que alguien haya puesto ahí mientras tanto queda.
        if (m.get(...p) === n || suelo!.traba(m, ...p)) continue;
        m.cambiar(...p, n);
        if (n) puso = p;
        k++;
      }
      if (puso) {
        j.render.particulas.estallar(puso, r.def(m.get(...puso)), 5);
        const d = Math.hypot(...puso.map((v, i) => v - j.jugador.pos[i]!));
        if (d < 30) sonar({ tono: 170 + Math.random() * 60, dura: 0.06, onda: 'square', volumen: 0.05 * (1 - d / 30) });
      }
      if (o.van < base + l.length) return;
      const e = encargo(o.estilo, o.plano)!;
      g.obra = null;
      j.avisar(`Quedó lista: ${e.nombre.toLowerCase()}. ${camasDe(l) ? 'Si las camas están libres, va a llegar gente.' : 'Es para todo el pueblo.'}`, 5000);
      [392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.07, demora: i * 0.12 }));
      j.eventos.emitir('contadores', undefined);
      j.guardar();
    };

    r.bloque({ id: PLANO, nombre: 'Plano de obra', arriba: '#dfe9f2', lado: '#5f8fae', detalle: 'Muestra cómo quedaría un edificio. Se elige en el estandarte de tu pueblo', herramienta: { pica: {}, modelo: rollo }, enMano(j) { usar(j); return false; } });
    r.recetaSiHay({ da: PLANO, cantidad: 1, pide: { 'base:nubita': 1, 'base:tabla': 1, 'maquinas:carbon': 1 } });
    r.ficha({ id: 'estilos:plano', capitulo: 'Pueblos', nombre: 'Tu pueblo, a tu manera', objeto: PLANO, detalle: 'Tus pueblos pueden vivir como una de las seis ciudades: su ropa, sus casas y sus tabernas.', pista: `Hacete querer en una ciudad, hasta los ${CONFIANZA} corazones, y tocá el estandarte de tu pueblo` });
    r.nota({ id: 'estilos', renglones: () => { const o = g.obra, l = o && lista(o); return o && l ? [{ titulo: 'Obra:', detalle: `${encargo(o.estilo, o.plano)!.nombre.toLowerCase()}, ${Math.floor((o.van / (o.cimientos.length + l.length)) * 100)} %`, listo: false }] : []; } });

    // Lo que se aprendió viaja; la obra se queda donde está.
    r.sistema({ id: 'estilos-sabidos', viaja: true, guardar: () => s, cargar(_, d) { s = { sabe: [], dados: [], ...(d as Partial<Sabidos>) }; trajeron = true; }, iniciar() { if (!trajeron) s = { sabe: [], dados: [] }; trajeron = false; } });
    r.sistema({
      id: 'estilos',
      guardar: () => g,
      cargar(_, d) { g = { obra: null, elegido: null, ...(d as Partial<Guardado>) }; traido = true; },
      iniciar(j) {
        if (!traido) g = { obra: null, elegido: null };
        traido = false;
        silueta?.borrar();
        silueta = null; ahora = null; hecho = null; dibujada = ''; mirado = ''; espera = tanda = 0;
        suelo = crearSuelo(r);
        hay = posibles(r);
        const p = puenteDe(j);
        p.estilo = { visto, opciones, dice: (x) => { const k = estiloDe(x); return k ? ESTILOS[k]!.dice : []; } };
        p.revestir();
      },
      actualizar(j, dt) {
        if (j.estado !== 'juego') return;
        const antes = Math.floor(espera);
        espera += dt;
        if (Math.floor(espera) !== antes) {
          // Una por vez, para que se lea cada cartel.
          const nuevo = hay.find((k) => !s.sabe.includes(k) && (contadas.lista().includes(k) || pueblosVecinos.lista().some((v) => v.t.bioma === k && v.corazones >= CONFIANZA)));
          if (nuevo && Math.floor(espera) % 4 === 1) aprender(j, nuevo);
          if (g.obra) j.eventos.emitir('contadores', undefined);
        }
        if (g.obra && (tanda += dt) >= TANDA) { tanda = 0; seguir(j, g.obra); }
        if (g.elegido && j.inventario.actual === r.num(PLANO)) medir(j); else if (silueta?.objeto.visible) { silueta.ocultar(); ahora = null; mirado = ''; }
      },
    });
  },
} satisfies Paquete;
