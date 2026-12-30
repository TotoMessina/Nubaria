import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { rumboCama, rumboPuerta } from '../pueblo/casas';
import { existentes } from '../pueblo/economia';
import { Flota } from '../pueblo/flota';
import { cama, camaChica, marco, mercado, mercadoChico, muelle, muelleChico, puertaChica } from '../pueblo/modelos';
import { puenteDe, type Escala } from '../pueblo/puente';
import { Puertas } from '../pueblo/puertas';
import { ABRIR, entre, rutaNueva, type Ruta } from '../pueblo/rutas';
import { AMIGO, dibujados } from '../pueblo/vida';
import { BANCO, BARRIL, BRASERO, FUENTE } from './gentes';
import { pueblosVecinos } from './extension';
import { banco, barril, brasero, chico, fuente } from './modelos';
import { amanecer, estadoNuevo, ROTURA, type Estado } from './trato';
import { CAMA, claveDe, instalar, MUELLE, pisado, poblar, PUERTA, PUESTO, quitar, reparar, type Poblado } from './trazado';
import { CELESTE, Vecino } from './vecino';

/** Metros a la plaza para que cuente como haber llegado, para fundar, y desde los que se arregla lo roto sin que se vea. */
const LLEGA = 20, SEPARACION = 40, SIN_VER = 80;
/** Cada cuántas mañanas alguien cuenta de un pueblo que todavía no conocés. */
const RUMOR = 3;
const PUNTOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'] as const;
export const haciaDonde = (de: Readonly<Vec3>, a: Readonly<Vec3>): string => PUNTOS[(Math.round(Math.atan2(a[0] - de[0], de[2] - a[2]) / (Math.PI / 4)) + 8) % 8]!;

interface Guardado { sin: string[]; dia: number; estados: Record<string, Estado>; rutas: Ruta[]; viaje: number | null }

/** Otros pueblos en las islas de afuera: amistad, intercambios y rutas de barco. */
export default {
  id: 'vecindad',
  requiere: ['base', 'archipielago', 'pueblo'],
  instalar(r) {
    let vecinos: Vecino[] = [], g: Guardado = { sin: [], dia: 0, estados: {}, rutas: [], viaje: null }, cargado = false, oyendo = false, antes = 0, reloj = 0, aviso = 0;
    let flota: Flota | null = null, puertas = new Puertas(), obra = new Map<number, Vecino>();
    const clave = claveDe;
    pueblosVecinos.lista = () => vecinos;

    const vecinoEn = (p: Vec3): Vecino | undefined => vecinos.find((v) => v.lejos(p) < SEPARACION);
    const abrirPuesto = (j: Juego, p: Vec3): boolean => { vecinoEn(p)?.comerciar(j); return true; };
    const abrirMuelle = (j: Juego, p: Vec3): boolean => { vecinoEn(p)?.barcos(j); return true; };
    const ajeno = { colocable: false, pisada: 'madera' } as const;
    r.bloque({ ...ajeno, id: CAMA, nombre: 'Cama', arriba: '#4d6d7c', lado: '#9a6f45', dureza: 0.5, modelo: cama, giro: rumboCama, miniatura: camaChica, suelta: { 'base:tabla': 1 }, alUsar(j, pos) { if (pueblosVecinos.mio?.(pos)) return puenteDe(j).dormir(j, pos); j.avisar('Es la cama de otra persona.', 2200); return true; } });
    r.bloque({ ...ajeno, id: PUERTA, nombre: 'Puerta', arriba: '#9a6f45', lado: '#6d4a2e', dureza: 0.5, modelo: marco, giro: rumboPuerta, miniatura: puertaChica, suelta: { 'base:tabla': 1 } });
    r.bloque({ ...ajeno, id: PUESTO, nombre: 'Puesto de trueque', arriba: '#c4574a', lado: '#efe3c8', dureza: 0.8, modelo: mercado, giro: rumboCama, miniatura: mercadoChico, suelta: { 'base:tabla': 1 }, alUsar: abrirPuesto });
    r.bloque({ ...ajeno, id: MUELLE, nombre: 'Muelle vecino', arriba: '#b98a5a', lado: '#6d4a2e', dureza: 0.8, modelo: muelle, giro: rumboCama, miniatura: muelleChico, suelta: { 'base:tabla': 1 }, alUsar: abrirMuelle });
    const hecho = 'Sólo se consigue en un pueblo vecino que te tenga confianza';
    r.bloque({ id: BANCO, nombre: 'Banco de plaza', arriba: '#b98a5a', lado: '#4a4745', pisada: 'madera', dureza: 0.4, modelo: banco, giro: rumboCama, miniatura: chico(banco), detalle: `Para descansar la vista. ${hecho}` });
    r.bloque({ id: BRASERO, nombre: 'Brasero', arriba: '#ff8a3a', lado: '#4a4745', pisada: 'dura', dureza: 0.4, luz: { color: [1, 0.55, 0.25], radio: 11 }, modelo: brasero, miniatura: chico(brasero), detalle: `Alumbra con luz cálida. ${hecho}` });
    r.bloque({ id: BARRIL, nombre: 'Barril', arriba: '#9a6f45', lado: '#4a4745', pisada: 'madera', dureza: 0.4, choca: true, modelo: barril, miniatura: chico(barril), detalle: `De adorno. ${hecho}` });
    r.bloque({ id: FUENTE, nombre: 'Fuente', arriba: '#6fc0d6', lado: '#b4836c', pisada: 'dura', dureza: 0.5, choca: true, modelo: fuente, miniatura: chico(fuente), detalle: `Para una plaza linda. ${hecho}` });

    // Después de las cuevas: no mueve nada de lo que ya estaba.
    r.etapa({ id: 'vecindad', orden: 98, anillo: 'tambien', borde: 'solo', generar: (ctx) => poblar(ctx, r.existe('muebles:ventana')) });
    const conocidos = () => vecinos.filter((v) => v.e.conocido);
    r.contador({ id: 'vecindad', discreto: true, etiqueta: 'pueblos amigos', color: CELESTE, valor: () => (conocidos().length ? `${vecinos.filter((v) => v.corazones >= AMIGO).length}/${vecinos.length}` : '') });
    r.lugar({ id: 'vecindad', lista: () => vecinos.map((v) => ({
      id: `vecindad:${clave(v.t)}`, nombre: v.t.nombre, detalle: v.e.conocido ? `Pueblo vecino ${dibujados(v.corazones)}` : 'Un pueblo que todavía no visitaste', pos: v.t.centro, signo: 'pueblo', color: CELESTE, ...(v.e.conocido ? { propio: true } : {}),
    })) });
    r.nota({ id: 'vecindad', renglones: (j) => vecinos.flatMap((v) => {
      const x = v.e.encargo;
      if (!x?.tomado || x.hecho) return [];
      const partes = Object.entries(x.pide).map(([id, k]) => ({ texto: `${r.def(r.num(id)).nombre} ${Math.min(k, j.inventario.cuentaDe(id))}/${k}`, ya: j.inventario.cuentaDe(id) >= k }));
      return [{ titulo: `${v.t.nombre}:`, detalle: partes.map((p) => p.texto).join(', '), listo: partes.every((p) => p.ya) }];
    }) });

    /* ---- Barcos ---- */
    const propios = (j: Juego): readonly Escala[] => puenteDe(j).pueblos();
    const opciones = (j: Juego, desde: Escala, hasta: Escala, v: Vecino, mio: Escala): Dialogo['opciones'] => {
      const x = entre(g.rutas, desde.g.id, hasta.g.id), arca = puenteDe(j).reino, volver = () => (desde === v ? v.barcos(j) : j.ir('juego'));
      if (x) return [
        ...(desde.muelle && hasta.muelle ? [{ texto: `Viajar a ${hasta.g.nombre}`, accion: () => flota!.viajar(j, desde, x) }] : []),
        ...(mio.g.estandarte ? [{ texto: `Qué manda ${mio.g.nombre}${desde === v ? '' : ` a ${v.t.nombre}`}`, accion: () => flota!.cargar(j, mio, v, x, volver) }] : []),
      ];
      if (v.corazones < AMIGO || !desde.muelle || !hasta.muelle || arca.soles < ABRIR) return [];
      return [{ texto: `Abrir ruta con ${hasta.g.nombre} (${ABRIR} monedas)`, accion: () => {
        arca.soles -= ABRIR;
        const nueva = rutaNueva(mio.g.id, v.g.id);
        nueva.manda[v.g.id] = [...v.gente.da];
        g.rutas.push(nueva);
        [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.07, demora: i * 0.1 }));
        j.eventos.emitir('contadores', undefined);
        j.guardar();
        flota!.cargar(j, mio, v, nueva, volver);
      } }];
    };
    const rumbo = (j: Juego, v: Vecino): string => `${haciaDonde(j.jugador.pos, v.t.centro)}, a unos ${Math.round(v.lejos(j.jugador.pos) / 10) * 10} metros`;
    const preguntar = (j: Juego, p: Escala): Dialogo['opciones'] => (vecinos.length ? [{ texto: '¿Qué otros pueblos hay?', accion: () => j.hablar({
      nombre: `Muelle de ${p.g.nombre}`, color: '#9fd8e8',
      parrafos: vecinos.map((v) => `${v.t.nombre}: al ${rumbo(j, v)}. ${v.e.conocido ? dibujados(v.corazones) : 'Todavía no fuiste.'}`), opciones: [{ texto: 'Gracias' }],
    }) }] : []);

    const manana = (j: Juego): void => {
      g.dia++;
      for (const v of vecinos) {
        v.amanecer(j, g.dia, g.rutas.some((x) => x.b === v.g.id));
        if (v.lejos(j.jugador.pos) > SIN_VER) reparar(j.mundo, v.t, pueblosVecinos.mio);
      }
      const nuevos = vecinos.filter((v) => !v.e.conocido).sort((a, b) => a.lejos(j.jugador.pos) - b.lejos(j.jugador.pos));
      if (nuevos[0] && g.dia % RUMOR === 1) j.avisar(`Un barco de paso trajo noticias: al ${rumbo(j, nuevos[0])}, hay un pueblo que se llama ${nuevos[0].t.nombre}.`, 9000);
      j.eventos.emitir('contadores', undefined);
    };

    r.sistema({
      id: 'vecindad',
      guardar: () => g,
      cargar(_, d) { g = d as Guardado; cargado = true; },
      iniciar(j) {
        const m = j.mundo, todos = (j.datos.vecindad as Poblado[] | undefined) ?? [];
        // En una partida de antes, donde ya se construyó no aparece ningún pueblo.
        if (!cargado) {
          g = { sin: [], dia: 0, estados: {}, rutas: [], viaje: null };
          if (!j.partidaNueva) {
            const planta = (n: number) => r.def(n).id.startsWith('jardin:');
            for (const t of todos) if (pisado(m, t, planta)) { quitar(m, t); g.sin.push(clave(t)); } else instalar(m, t);
            j.jugador.liberar(m);
          }
        }
        cargado = false;
        antes = j.hora; reloj = 0; obra = new Map(); puertas = new Puertas();
        const puente = puenteDe(j);
        vecinos = todos.flatMap((t, i) => {
          if (g.sin.includes(clave(t))) return [];
          const nuevo = !g.estados[clave(t)], e = (g.estados[clave(t)] ??= estadoNuevo()), v = new Vecino(i, t, e, () => puente.reino, j.semilla);
          e.deposito = v.g.deposito = existentes(r, e.deposito);
          // Si se sacó un paquete, lo que nombraban los tratos ya no está.
          const falta = [...e.trueques.flatMap((x) => [x.pide, x.da]), e.encargo?.pide ?? {}].some((c) => Object.keys(c).some((id) => !r.existe(id)));
          if (falta) e.encargo = null;
          if (nuevo || falta) amanecer(r, v.gente, e, Math.random);
          v.ruta = (juego) => propios(juego).filter((p) => p.muelle).flatMap((p) => opciones(juego, v, p, v, p));
          for (const [c, b] of t.obra) if (b) obra.set(c, v);
          return [v];
        });
        const ids = new Set([...puente.reino.pueblos.map((p) => p.id), ...vecinos.map((v) => v.g.id)]);
        g.rutas = g.rutas.filter((x) => ids.has(x.a) && ids.has(x.b));
        for (const x of g.rutas) x.bodega = existentes(r, x.bodega);
        // Los barcos se pagan con la misma arca que los del reino.
        flota = new Flota({ get rutas() { return g.rutas; }, set rutas(x) { g.rutas = x; }, get soles() { return puente.reino.soles; }, set soles(n) { puente.reino.soles = n; }, get viaje() { return g.viaje; }, set viaje(n) { g.viaje = n; } }, () => [...puente.pueblos(), ...vecinos]);
        flota.retomar(j);
        puente.muelle.push((juego, p) => [...vecinos.flatMap((v) => opciones(juego, p, v, v, p)), ...preguntar(juego, p)]);
        puente.vedado.push((p) => { const v = vecinoEn(p); return v ? `Acá ya vive la gente de ${v.t.nombre}. Buscá otro lugar para tu pueblo.` : null; });
        puertas.acomodar(j, r.num(PUERTA));
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:romper', ({ pos }) => {
          const v = obra.get(j.mundo.indice(...pos));
          if (!v || pueblosVecinos.mio?.(pos)) return;
          v.querer(j, -ROTURA);
          reloj = 0;
          if (aviso <= 0) { aviso = 20; j.avisar(`Eso es de la gente de ${v.t.nombre}, y no les gustó. Mañana lo arreglan.`, 4500); }
        });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) manana(j);
        antes = j.hora;
        aviso -= dt;
        for (const v of vecinos) v.actualizar(j, dt);
        puertas.mover([j.jugador.pos, ...vecinos.flatMap((v) => v.caminan)], dt);
        flota!.actualizar(j, dt);
        if ((reloj -= dt) > 0) return;
        reloj = 1;
        puertas.acomodar(j, r.num(PUERTA));
        const suyos = puenteDe(j).reino.pueblos;
        if (g.rutas.some((x) => !suyos.some((p) => p.id === x.a))) g.rutas = g.rutas.filter((x) => suyos.some((p) => p.id === x.a));
        for (const v of vecinos) {
          v.pagar(j);
          if (v.e.conocido || v.lejos(j.jugador.pos) > LLEGA || Math.abs(v.t.centro[1] - j.jugador.pos[1]) > 12) continue;
          v.e.conocido = true;
          j.avisar(`Llegaste a ${v.t.nombre}. Hablá con su gente o mirá qué cambian en el puesto del toldo.`, 7000);
          [392, 494, 587, 784].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.08, demora: i * 0.14 }));
          j.eventos.emitir('contadores', undefined);
          j.guardar();
        }
      },
    });
  },
} satisfies Paquete;
