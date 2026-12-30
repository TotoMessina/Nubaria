import './comienzo.css';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Lugar, Paquete, Vec3 } from '../../motor/tipos';
import { EscenaInicial } from './apertura';
import { type AperturaViva, CERRADO, NADA } from './apertura-reglas';
import { CONTAR } from './apertura-textos';
import { buscarClaro } from './claro';
import { Cartel } from './cartel';
import { nadieDe } from '../nadie/reglas';
import { relatosDe } from '../relatos/reglas';
import { charlas, colorDe, senoresDe } from '../senores/reglas';
import { Libro } from './libro';
import { actual, avanzar, ENCARGO, ESTANDARTE, hayTregua, LANA, leer, nuevo, pasosDe, posibles, RETAL, terminado, TRONCO, velado, type Guardado, type Paso, type Vista } from './reglas';

/** Segundos entre las veces que se mira cómo va, y monedas al terminar: justo lo que pide el primer faro. */
const CADA = 0.4, MONEDAS = 20;
/** Segundos en que un paso recién empezado no se mezcla con consejos de otra cosa. */
const NUEVO = 25;
const MONEDA = 'base:moneda', DUENIA = 'persona:tila';
interface Reino { miCama: Vec3 | null; pueblos: readonly { gente: readonly unknown[] }[] }
interface Encargos { hecho(id: string): boolean; aceptado(id: string): boolean }

/** Los primeros pasos de una partida nueva, de a uno, y el libro con todo lo que se puede hacer. Las partidas empezadas no cambian. */
export default {
  id: 'comienzo',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = terminado(), cargado = false, oyendo = false, juego: Juego | null = null, pasos: Paso[] = [], espera = 0, eraNoche = false, marcado = '', estrena = false, reciente = 0;
    let escena: EscenaInicial | null = null;
    let cartel: Cartel | null = null, libro: Libro | null = null;

    const picos = () => r.bloques.flatMap((b) => (b?.herramienta && /^Pico/.test(b.nombre) ? [b.id] : []));
    const lugares = (j: Juego): Lugar[] => r.lugares.find((l) => l.id === 'habitantes')?.lista(j) ?? [];
    /** Quien vive más cerca, sin contar a la vecina de siempre. */
    const destino = (j: Juego): Lugar | undefined => {
      const [x, , z] = j.jugador.pos, lejos = (l: Lugar) => Math.hypot(l.pos[0] - x, l.pos[2] - z);
      return lugares(j).filter((l) => l.id !== DUENIA).sort((a, b) => lejos(a) - lejos(b))[0];
    };
    const enOtraIsla = (j: Juego): boolean => {
      const [x, y, z] = j.jugador.pos, sobre = (i: { x: number; y: number; z: number; r: number }) => Math.hypot(i.x - x, i.z - z) < i.r && Math.abs(i.y - y) < 20;
      return j.jugador.enSuelo && !j.jugador.montura && !j.islas.some((i) => i.tipo === 'central' && sobre(i)) && j.islas.some((i) => i.tipo !== 'central' && sobre(i));
    };
    const mirar = (j: Juego): Vista => {
      const reino = (j.datos.pueblo as { reino?: Reino } | undefined)?.reino, e = j.datos.encargos as Encargos | undefined;
      const tiene = (id: string) => (r.existe(id) ? j.inventario.cuentaDe(id) : 0);
      return {
        tiene, puso: (id) => g.puestos.includes(id), pico: picos().some((id) => tiene(id) > 0),
        encargo: e?.hecho(ENCARGO) ? 'hecho' : e?.aceptado(ENCARGO) ? 'aceptado' : 'nuevo',
        casa: !!reino?.miCama, vecinos: reino?.pueblos.reduce((s, p) => s + p.gente.length, 0) ?? 0,
        apertura: g.apertura?.paso ?? CERRADO + 1, cosidas: escena?.cosidas ?? 0, ala: j.jugador.alas, cruzo: enOtraIsla(j), destino: destino(j)?.nombre ?? '', retal: !senoresDe(j)?.sitio('costura') || senoresDe(j)!.conoce('costura'), tecla: (a) => j.entrada.mapa.nombre(a),
      };
    };
    const vigente = (j: Juego): Paso | undefined => (j.creativo ? undefined : actual(g, pasos));
    /** Está con una historia: los primeros pasos no estorban, y sus notas se ven aunque no se haya llegado a Retal. */
    const conHistoria = (j: Juego): boolean => !!relatosDe(j)?.enCurso() || !!nadieDe(j)?.enCurso;
    const pintar = (j: Juego): void => {
      const p = vigente(j);
      cartel?.pintar(p ? { paso: p, vista: mirar(j), numero: pasos.indexOf(p) + 1, total: pasos.length, aparte: conHistoria(j) } : null);
    };
    /** La brújula señala a quien hay que ver en este paso. */
    const marcar = (j: Juego, p: Paso | undefined): void => {
      if (!p || marcado === p.id) return;
      marcado = p.id;
      const l = p.id === 'encargo' ? lugares(j).find((x) => x.id === DUENIA) : p.id === 'viaje' ? destino(j) : p.id === RETAL ? r.lugares.find((x) => x.id === 'senores')?.lista(j).find((x) => x.id === 'senor:costura') : undefined;
      if (l) (j.datos.mapa as { revelar(l: Lugar, seguir?: boolean): void } | undefined)?.revelar(l, true);
    };
    const cerrar = (j: Juego): void => {
      g.fin = true;
      j.calma.ocupada = false;
      // Si se saltea en el medio, el agujero no queda abierto.
      if (g.apertura && g.apertura.paso < CERRADO) { g.apertura = null; escena?.limpiar(); escena = null; }
      j.tregua = false;
      pintar(j);
      j.eventos.emitir('contadores', undefined);
      j.guardar();
    };
    const cumplir = (j: Juego, p: Paso): void => {
      [523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: i * 0.09 }));
      cartel?.festejar();
      // Con esto la casa no espera al horno y al cobre: el resto de los pueblos sí los pide.
      if (p.id === 'encargo' && r.existe(ESTANDARTE) && !g.puestos.includes(ESTANDARTE) && !j.inventario.cuentaDe(ESTANDARTE)) {
        j.inventario.sumar(r.num(ESTANDARTE), 1);
        j.avisar('Tila te regala también un estandarte. Donde lo plantes va a ser tu lugar.', 6000);
      }
    };

    const ordenar = (j: Juego): void => { pasos = pasosDe(posibles((que) => r.existe(que) || r.sistemas.some((s) => s.id === que)).filter((p) => p.id !== RETAL || !!j.datos.cosido), !!g.apertura); };
    /** Dónde se abre el agujero en una partida nueva, con su claro, y mirando para ese lado. */
    const abrir = (j: Juego): void => {
      const tila = (j.datos.habitantes as Record<string, Vec3> | undefined)?.tila;
      if (!tila || !senoresDe(j)?.sitio('costura') || !r.existe(TRONCO) || !r.existe(LANA)) return;
      const s = buscarClaro(j.mundo, j.jugador.pos, tila);
      if (!s) return;
      if (s.nace.join() !== j.jugador.pos.join()) { j.jugador.pos = [...s.nace]; j.jugador.nacer = [...s.nace]; }
      for (const c of s.cambios) j.mundo.cambiar(...c);
      g.apertura = { sitio: s.sitio, giro: s.giro, paso: NADA, conto: false };
    };
    charlas.add((j, d, nombre, volver) => {
      const a = g.apertura;
      if (d !== 'costura' || a?.paso !== CERRADO || a.conto) return [];
      return [{ texto: 'Contarle lo de la mano', accion: () => { a.conto = true; j.guardar(); j.hablar({ nombre, color: colorDe('costura'), oficio: 'el primer retazo', parrafos: [...CONTAR], opciones: [{ texto: 'La Costurera…', accion: volver }] }); } }];
    });

    r.sistema({
      id: 'comienzo',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        // Sin nada guardado, sólo empieza de cero lo que recién nace en casa: el resto son partidas de antes.
        if (!cargado) g = j.partidaNueva && !j.distancia ? nuevo() : terminado();
        cargado = false;
        juego = j;
        // Lo dibujado se fue con el mundo anterior.
        escena = null; estrena = !g.fin && !g.hechos.length && j.partidaNueva && !j.distancia && !j.creativo;
        j.datos.apertura = { get paso() { return g.apertura?.paso ?? CERRADO + 1; }, dice: () => escena?.dice() ?? null, get tila() { return escena?.tila ?? null; }, get retoma() { return !!escena?.retoma && g.apertura!.paso < CERRADO; } } satisfies AperturaViva;
        ordenar(j);
        espera = 0;
        reciente = NUEVO;
        j.calma.ocupada = !g.fin && !j.creativo;
        eraNoche = j.esNoche;
        marcado = '';
        j.guiado = true;
        // Mientras el cartel cuenta los troncos de Tila, no hace falta contarlos dos veces.
        j.velo = (que) => !j.creativo && ((que === 'nota:misiones' && vigente(j)?.id === 'encargo') || (!(que === 'nota:relatos' && (conHistoria(j) || !!relatosDe(j)?.hechas().length || !!senoresDe(j)?.conoce('costura'))) && velado(g, que, () => r.contadores.find((c) => `contador:${c.id}` === que)?.valor(j) ?? '')));
        j.tregua = !j.creativo && hayTregua(g);
        if (typeof document !== 'undefined') {
          cartel ??= new Cartel();
          libro ??= new Libro(j, { siguiendo: () => !!vigente(j), saltar: () => { if (juego) cerrar(juego); } });
          pintar(j);
        }
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:poner', ({ bloque }) => { if (!g.fin && pasos.some((p) => p.pide.includes(bloque.id)) && !g.puestos.includes(bloque.id)) g.puestos.push(bloque.id); });
      },
      actualizar(j, dt) {
        // Los señores se arman después que esto: por eso se busca recién en el primer cuadro.
        if (estrena) { estrena = false; abrir(j); if (g.apertura) { j.jugador.yaw = Math.atan2(g.apertura.sitio[0] + 0.5 - j.jugador.pos[0], j.jugador.pos[2] - g.apertura.sitio[2] - 0.5); ordenar(j); pintar(j); } }
        if (g.apertura && !j.distancia && !j.dimension && !j.creativo) {
          escena ??= new EscenaInicial(j, g.apertura, () => { espera = 0; j.guardar(); });
          escena.actualizar(dt);
        } else if (escena) { escena.limpiar(); escena = null; }
        if (g.fin || j.creativo) return;
        reciente -= dt;
        j.calma.ocupada = reciente > 0 || (g.apertura?.paso ?? CERRADO) < CERRADO;
        if (j.esNoche !== eraNoche) {
          eraNoche = j.esNoche;
          if (eraNoche && j.tregua) j.avisar('Se hace de noche. Por ahora es tranquila, pero más adelante salen murciélagos y monstruos: conviene tener una casa con luz.', 7000);
          if (!eraNoche) g.noches++;
        }
        if ((espera -= dt) > 0) return;
        espera = CADA;
        const nuevos = avanzar(g, pasos, mirar(j));
        for (const p of nuevos) cumplir(j, p);
        j.tregua = hayTregua(g);
        const p = vigente(j);
        marcar(j, p);
        if (!p) {
          if (r.existe(MONEDA)) j.inventario.sumar(r.num(MONEDA), MONEDAS);
          j.avisar(`¡Ya sabés lo básico! Te ganaste ${MONEDAS} monedas: alcanzan para encender un faro. Con ${j.entrada.mapa.nombre('guia')} ves todo lo que se puede hacer.`, 10000);
          return cerrar(j);
        }
        pintar(j);
        if (nuevos.length) { reciente = NUEVO; j.eventos.emitir('contadores', undefined); j.guardar(); }
      },
    });
  },
} satisfies Paquete;
