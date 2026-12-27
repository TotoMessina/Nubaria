import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { rumboFrente } from '../muebles/rumbos';
import { POR_PUNTO } from '../necesidades/reglas';
import { necesidadesDe } from '../necesidades/siesta';
import { reconocer, type Casa } from '../pueblo/casas';
import type { Puente } from '../pueblo/puente';
import { FALTAS, igual } from '../pueblo/registro';
import { idDe, querer } from '../pueblo/vida';
import { tratoDe } from '../trato/index';
import { caracterDe } from '../trato/reglas';
import { alEntrar, alIrse, alMirar } from './frases';
import { libro, libroChico } from './modelos';
import { AMISTAD, calificar, consejo, contar, firmar, invitar, NIVELES, nuevo, PARTES, RINDE, TOPE, VISITAS, type Cuentas, type Guardado, type Nota, type Parte } from './reglas';
import { Visita, type Asientos } from './visitas';

const LIBRO = 'casa:libro';
/** Cada cuánto se vuelve a mirar la casa, y metros a los que vale la pena. */
const MIRA = 2, CERCA = 40;
/** Segundos en casa hasta que alguien se anima a venir, y entre una visita y otra. Después de la tarde ya no viene nadie. */
const EN_CASA = 18, ENTRE = 90, TARDE = 0.43;
/** Experiencia por nivel nuevo de la casa. */
const APRENDE = 15;
const minuscula = (t: string) => t.replace(/^./, (c) => c.toLowerCase());
const barra = (n: number) => { const k = Math.round((n / TOPE) * 5); return '●'.repeat(k) + '○'.repeat(5 - k); };

export interface Mirada { casa: Casa; cuentas: Cuentas; nota: Nota; cama: Vec3 | null }
/** Lo que se comparte con otros paquetes, en `juego.datos.casa`. */
export interface CasaViva { /** La casa propia en la que está quien juega. */ aca(): Mirada | null; /** La del pueblo, si está terminada. */ hogar(): Mirada | null; asientos(): Asientos; /** Ya hay gente invitada: no viene nadie más por su cuenta. */ ocupada: boolean; /** Opciones que otros suman al libro de visitas. */ libro: ((j: Juego) => Dialogo['opciones'])[] }
export const casaDe = (j: Juego): CasaViva | undefined => j.datos.casa as CasaViva | undefined;

/** La casa de quien juega: su nota, lo que rinde vivir en un lugar lindo y la gente que viene de visita. */
export default {
  id: 'casa',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, juego: Juego | null = null, aca: Mirada | null = null, reloj = 0, enCasa = 0, espera = 0, visita: Visita | null = null, renglon = '', trabado = -1, regalo = 0;
    const num = (id: string) => (r.existe(id) ? r.num(id) : 0), id = (n: number) => r.def(n).id, existe = (x: string) => r.existe(x);
    const asientos = (): Asientos => ({ silla: num('muebles:silla'), sillon: num('necesidades:sillon'), mesa: num('muebles:mesa'), fuego: num('muebles:hogar') });
    const puente = (j: Juego) => j.datos.pueblo as Puente | undefined;
    const celda = (j: Juego): Vec3 => { const [x, y, z] = j.jugador.pos; return [Math.floor(x), Math.floor(y + 0.5), Math.floor(z)]; };
    const mirar = (j: Juego, casa: Casa, cama: Vec3 | null): Mirada => { const cuentas = contar(j.mundo, casa, id); return { casa, cuentas, nota: calificar(cuentas), cama }; };
    /** La casa propia desde su cama, esté donde esté quien juega. */
    const principal = (j: Juego): Casa | null => { const cama = puente(j)?.reino.miCama; return cama ? reconocer(j.mundo, cama, num('pueblo:cama'), num('pueblo:puerta')) : null; };
    /** La casa propia en la que está parado: la del pueblo, o una comprada en una ciudad. */
    const donde = (j: Juego): Mirada | null => {
      const p = puente(j), yo = celda(j), cama = p?.reino.miCama;
      if (!p) return null;
      if (cama && Math.hypot(cama[0] - yo[0], cama[2] - yo[2]) < CERCA) {
        const c = principal(j)!;
        if (!c.falta && c.celdas.has(j.mundo.indice(...yo))) return mirar(j, c, cama);
      }
      if (!p.propias.some((f) => f(yo)) || j.mundo.solido(...yo)) return null;
      const c = reconocer(j.mundo, yo, num('vecindad:cama'), num('vecindad:puerta'));
      return c.falta === 'cerrar' ? null : mirar(j, c, null);
    };
    const festejar = (j: Juego, n: Nota): void => {
      if (j.creativo || n.nivel <= g.mejor) return;
      const sube = n.nivel - g.mejor;
      g.mejor = n.nivel;
      for (let i = 0; i < sube; i++) j.eventos.emitir('logro', { que: 'casa' });
      j.eventos.emitir('experiencia', { puntos: APRENDE * sube });
      const [x, y, z] = j.jugador.pos;
      j.render.particulas.estallar([x - 0.5, y + 1.6, z - 0.5], { arriba: '#ffd45c', lado: '#ff8fa6' }, 40);
      j.avisar(`¡Ahora vivís en ${NIVELES[n.nivel]!.de}! ${n.nivel === 1 ? 'Acá comer y dormir te rinde más, y los vecinos van a venir a verte.' : 'Comer y dormir acá te rinde todavía más.'}`, 7000);
      [392, 494, 587, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));
      j.guardar();
    };
    const revisar = (j: Juego): void => {
      reloj = MIRA;
      aca = donde(j);
      if (aca) festejar(j, aca.nota);
      const t = aca ? `${aca.nota.total}${consejo(aca.cuentas, aca.nota, existe)}` : '';
      if (t !== renglon) { renglon = t; j.eventos.emitir('contadores', undefined); }
    };

    /* ---- El libro de visitas ---- */
    const abrir = (j: Juego): boolean => {
      if (j.jugador.agachado) return false;
      revisar(j);
      const c = aca ? null : principal(j), falta = c?.falta ? `Todavía no es una casa: ${FALTAS[c.falta]}.` : 'Este libro es para tu casa: ponelo adentro, donde esté tu cama.';
      const firmas = g.firmas.map((f) => `Día ${f.dia}, ${f.nombre}: «${f.texto}»`);
      if (!aca) { j.hablar({ nombre: 'Libro de visitas', color: '#ffb48a', parrafos: [falta, ...firmas], opciones: [{ texto: 'Cerrar' }] }); return true; }
      const { nota: n, cuentas } = aca, sigue = NIVELES[n.nivel + 1], ayuda = consejo(cuentas, n, existe), rinde = RINDE[n.nivel]!;
      j.hablar({
        nombre: NIVELES[n.nivel]!.nombre, oficio: 'Libro de visitas', color: '#ffb48a',
        avance: { texto: `${n.total} de 100${sigue ? `. Con ${sigue.desde}, ${minuscula(sigue.nombre)}` : ''}`, parte: n.total / 100 },
        parrafos: [
          (Object.keys(PARTES) as Parte[]).map((p) => `${PARTES[p]} ${barra(n.partes[p])}`).join(' · '),
          ayuda ? `Lo que mejor le vendría: ${ayuda}. Cada cosa distinta suma; repetir, casi nada.` : 'No le falta nada.',
          rinde.comida ? `Comer acá llena un ${Math.round(rinde.comida * 100)} % más, y después de dormir te cansás menos por un buen rato.` : 'Con una casa más linda, comer y dormir acá te va a rendir más.',
          ...(firmas.length ? firmas : ['Todavía no firmó nadie.']),
        ],
        opciones: [{ texto: 'Cerrar' }, ...(aca.cama ? casaDe(j)?.libro.flatMap((f) => f(j)) ?? [] : [])],
      });
      return true;
    };
    r.bloque({ id: LIBRO, nombre: 'Libro de visitas', arriba: '#efe3c8', lado: '#9a6f45', pisada: 'madera', dureza: 0.4, choca: true, modelo: libro, giro: rumboFrente, miniatura: libroChico, detalle: 'Clic derecho: la nota de tu casa, qué le falta y lo que dijeron los vecinos', alUsar: abrir });
    r.receta({ da: LIBRO, cantidad: 1, pide: { 'base:tabla': 2, 'base:nubita': 1, 'base:fronda': 1 } });
    r.ficha({ id: LIBRO, capitulo: 'Viajes', nombre: 'Tu casa', objeto: LIBRO, detalle: 'Tiene nota por tamaño, luz, muebles y adornos. En una casa linda comer y dormir rinde más, y los vecinos vienen de visita.', pista: 'Un libro para que firme la gente que te visita' });

    r.nota({ id: 'casa', renglones: (j) => {
      if (!aca) return [];
      const { nota: n, cuentas } = aca, ayuda = consejo(cuentas, n, existe);
      return [{ titulo: `${NIVELES[n.nivel]!.nombre}:`, detalle: `${n.total} de 100${ayuda ? `, le vendría bien ${ayuda}` : ''}${visita?.llego && !j.creativo ? `. Está ${visita.datos.nombre}` : ''}`, listo: n.nivel >= 3 }];
    } });

    /* ---- Las visitas ---- */
    const alguien = (j: Juego): void => {
      const p = puente(j), cama = p?.reino.miCama;
      if (!p || !cama || !aca?.cama) return;
      const { dia, pareja } = p.reino.vida, { casa, nota } = aca;
      if (g.dia !== dia) { g.dia = dia; g.hoy = 0; }
      if (g.hoy >= VISITAS[nota.nivel]! || trabado === dia) return;
      const l = p.gente(cama).filter(({ p: q }) => !q.datos.viaja && q.datos.id !== pareja && !q.cita && q.animo !== 'duerme' && q.animo !== 'llega' && !casa.camas.some((c) => igual(c, q.datos.cama)));
      const elige = invitar(g, dia, l.map((v) => ({ id: idDe(v.p.datos), amistad: v.p.datos.amistad, v })));
      if (!elige) return;
      const { v } = elige, d = v.p.datos, c = caracterDe(d.semilla);
      const decir = (texto: string, signo: string, encanta = false) => { tratoDe(j)?.expresar(v.charla, signo, encanta ? 'encanta' : 'bien'); j.avisar(`${d.nombre}: «${texto}»`, 5000); };
      const como = () => aca?.cama ? aca : { casa, nota, cuentas: contar(j.mundo, casa, id), cama };
      visita = new Visita(v, casa, cama, j, asientos(), {
        llega: () => j.avisar(`Golpean la puerta: ${d.nombre} viene de visita.`, 3500),
        opina: () => {
          const { nota: n } = como(), texto = alEntrar(n, c), primera = !g.firmas.length;
          g.hoy++;
          g.vino[idDe(d)] = dia;
          firmar(g, { dia, nombre: d.nombre, texto });
          querer(d, AMISTAD[n.nivel]!);
          v.charla.persona?.reaccionar?.(n.nivel >= 3 ? 'rie' : n.nivel ? 'asiente' : 'niega');
          decir(texto, n.nivel >= 3 ? '♥' : n.nivel ? '😊' : '🤔', n.nivel >= 2);
          j.eventos.emitir('necesidad', { cual: 'compania', puntos: 10 + n.nivel * 3, fuente: `visita:${d.id}` });
          j.eventos.emitir('logro', { que: 'visita', quien: idDe(d) });
          if (primera && !j.inventario.cuentaDe(LIBRO) && !como().cuentas.adornos.includes(LIBRO)) { j.inventario.sumar(r.num(LIBRO), 1); espera = 0; regalo = 6; }
          j.eventos.emitir('contadores', undefined);
          j.guardar();
        },
        comenta: () => { const x = como(); v.charla.persona?.reaccionar?.('asiente'); decir(alMirar(x.cuentas, x.nota, existe), '💬'); },
        chau: () => decir(alIrse(), '👋'),
      });
    };
    const visitar = (j: Juego, dt: number): void => {
      if (regalo > 0 && (regalo -= dt) <= 0) j.avisar(`${g.firmas[0]?.nombre ?? 'Tu visita'} te trajo un libro de visitas. Ponelo en tu casa: ahí ves su nota y qué le falta.`, 7000);
      if (visita) {
        const fue = visita.actualizar(j, dt);
        if (fue === 'sigue') return;
        // Una vez por día alcanza para avisar que no hay cómo entrar.
        if (fue === 'falla') { trabado = puente(j)?.reino.vida.dia ?? 0; j.avisar(`${visita.datos.nombre} quiso visitarte, pero no encontró cómo llegar hasta adentro de tu casa.`, 5500); }
        visita = null;
        espera = ENTRE;
        j.eventos.emitir('contadores', undefined);
        return;
      }
      espera -= dt;
      enCasa = aca?.cama ? enCasa + dt : 0;
      if (enCasa < EN_CASA || espera > 0 || casaDe(j)?.ocupada || j.esNoche || j.hora > TARDE) return;
      espera = 5;
      alguien(j);
    };

    r.sistema({
      id: 'casa',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j;
        aca = null; visita = null; reloj = 1; enCasa = 0; espera = 0; regalo = 0; renglon = ''; trabado = -1;
        j.datos.casa = { aca: () => aca, hogar() { const c = principal(j); return c && !c.falta ? mirar(j, c, puente(j)!.reino.miCama) : null; }, asientos, ocupada: false, libro: [] } satisfies CasaViva;
        if (oyendo) return;
        oyendo = true;
        // A quien está de visita se le puede preguntar.
        j.eventos.on('mundo:listo', () => puente(j)?.charla.push((q, d) => (visita?.llego && visita.datos === d && aca ? [{ texto: '¿Qué te parece la casa?', accion: () => { if (aca) q.hablar({ nombre: d.nombre, color: '#ffd9a0', parrafos: [alEntrar(aca.nota, caracterDe(d.semilla)), alMirar(aca.cuentas, aca.nota, existe)], opciones: [{ texto: 'Gracias por venir' }] }); } }] : [])));
        const pronto = () => { reloj = Math.min(reloj, 0.2); };
        j.eventos.on('bloque:poner', pronto);
        j.eventos.on('bloque:romper', pronto);
        j.eventos.on('jugador:come', ({ puntos }) => {
          if (!juego || !aca) return;
          const { comida } = RINDE[aca.nota.nivel]!;
          if (!comida) return;
          juego.eventos.emitir('necesidad', { cual: 'hambre', puntos: puntos * POR_PUNTO * comida });
          juego.eventos.emitir('necesidad', { cual: 'diversion', puntos: 3 * aca.nota.nivel, fuente: 'comer-en-casa' });
        });
        j.eventos.on('jugador:durmio', () => {
          if (!juego) return;
          revisar(juego);
          const nivel = aca?.nota.nivel ?? 0, { sueno, descanso } = RINDE[nivel]!;
          if (!nivel || juego.creativo) return;
          necesidadesDe(juego)?.mimar(sueno);
          necesidadesDe(juego)?.descansar(descanso);
          juego.avisar(`Dormiste hasta el amanecer en tu ${minuscula(NIVELES[nivel]!.nombre)}. ${nivel >= 3 ? 'Descansaste como nunca: hoy te vas a cansar mucho menos.' : 'Descansaste bien: por un rato te vas a cansar menos.'}`, 5000);
        });
      },
      actualizar(j, dt) {
        if ((reloj -= dt) <= 0) revisar(j);
        visitar(j, dt);
      },
    });
  },
} satisfies Paquete;
