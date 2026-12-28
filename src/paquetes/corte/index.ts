import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Vec3 } from '../../motor/tipos';
import { vidriar } from '../../render/vidrio';
import { asedioDe } from '../asedio/reglas';
import { bandosDe } from '../bandos/reglas';
import { feudoDe } from '../feudo/reglas';
import { rumboFrente } from '../muebles/rumbos';
import { reinoDe } from '../reino/reglas';
import { Tarjeta } from '../trabajos/dibujo';
import { Banquete } from './cena';
import { plano, sillas, type Silla } from './escena';
import { ASUNTOS, invitadoDe, type Invitado, INVITADOS, SABORES } from './gente';
import { AMIGO, amanecer, BUFON as PAGA_BUFON, cerrar, type Cita, comoTrata, CORTES, type CorteViva, costo, CUPO, DESDE, DURA, espadasDe, type Guardado, HASTA, JUGLAR as PAGA_JUGLAR, leer, MINIMO, nivelDe, nuevo, tratoDe, vienen } from './reglas';
import * as T from './trajes';

const MONEDA = 'base:moneda', CANDELABRO = 'corte:candelabro', TAPIZ = 'corte:tapiz', VINO = '#c98a9a';
/** Lo que viste un salón, además de la mesa. Cuenta cada cosa distinta. */
const ADORNOS = [CANDELABRO, TAPIZ, 'reino:pendon', 'muebles:hogar', 'muebles:alfombra', 'muebles:cuadro', 'muebles:maceta'];
/** Metros al trono para que entren, y a los que la cena se termina sola. */
const CERCA = 26, LEJOS = 90;
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, lista = (l: readonly string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`);
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.09, demora: i * 0.11 }));

/** La corte: banquetes en el salón propio, con invitados, juglara, bufón e intrigas. */
export default {
  id: 'corte',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, oyendo = false, antes = 0, fiesta: Banquete | null = null, tarjeta: Tarjeta | null = null, borrador: Omit<Cita, 'faltan'> = { quienes: [], juglar: true, bufon: false };
    const num = (id: string) => (r.existe(id) ? r.num(id) : -1);
    const lugar = (j: Juego): { trono: Vec3; salon: ReadonlySet<number> } | null => { const k = reinoDe(j); return k?.trono && k.salon ? { trono: k.trono, salon: k.salon } : null; };
    const asientos = (j: Juego): Silla[] => { const l = lugar(j); return l ? sillas(j, l.salon, num('muebles:silla'), num('muebles:mesa')) : []; };
    const adornos = (j: Juego): number => {
      const l = lugar(j), m = j.mundo, quiere = new Set(ADORNOS.map(num).filter((n) => n > 0)), hay = new Set<number>();
      // Lo que choca queda fuera de las celdas del salón, así que también se mira al lado.
      if (l) for (const i of l.salon) { const [x, y, z] = m.posicion(i); for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]] as const) { const n = m.get(x + a, y + b, z + c); if (quiere.has(n)) hay.add(n); } }
      return hay.size;
    };
    const enCurso = () => !!fiesta && (fiesta.fase === 'llegan' || fiesta.fase === 'mesa');

    /* ---- La cena ---- */
    const empezar = (j: Juego): void => {
      const l = lugar(j), c = g.cita, s = asientos(j);
      if (!l || !c || enCurso()) return;
      if (s.length < MINIMO) { j.avisar('Hay gente en la puerta, pero no hay dónde sentarla. Poné sillas al lado de una mesa, en el salón del trono.', 5000); return; }
      fiesta?.liberar();
      fiesta = new Banquete(j, g, c, l.salon, l.trono, s, adornos(j));
      acorde(392, 494, 587, 784);
      const afuera = c.quienes.length - s.length;
      j.avisar(`Empieza el banquete: llega la gente.${afuera > 0 ? ` Faltan sillas: ${afuera === 1 ? 'una persona se vuelve' : `${afuera} personas se vuelven`} a su casa.` : ''}`, 5000);
    };
    const terminar = (j: Juego, desdeElTrono = false): void => {
      const f = fiesta;
      if (!f || !enCurso()) return;
      const { nota: n, monedas: deja, amigos, sube } = cerrar(g, f.cena), bien = n.estrellas >= 4;
      f.despedir();
      if (deja) j.inventario.sumar(r.num(MONEDA), deja);
      j.eventos.emitir('necesidad', { cual: 'compania', puntos: 8 * n.estrellas, fuente: 'banquete' });
      j.eventos.emitir('experiencia', { puntos: 6 * n.estrellas });
      if (n.estrellas >= 3) j.eventos.emitir('fama', { por: 'banquete', puntos: n.estrellas - 1 + (f.cena.gente.some((x) => x.id === 'aldara' && tratoDe(g, x.id) >= AMIGO) ? 4 : 0) });
      if (bien) { bandosDe(j)?.hecho('banquete'); feudoDe(j)?.festejar(5); j.eventos.emitir('hazana', { id: 'banquete' }); }
      for (const [id, que] of [['celsa', 'mesa-magos'], ['pia', 'mesa-bandada']] as const) if (f.cena.gente.some((x) => x.id === id) && tratoDe(g, id) >= AMIGO) bandosDe(j)?.hecho(que);
      acorde(...(bien ? [523, 659, 784, 1047] : n.estrellas === 3 ? [440, 523, 659] : [392, 349]));
      const DICE = ['', 'Se fueron rápido. Uno dijo que tenía un caballo en el fuego.', 'Una noche corta. La próxima sale mejor.', 'Una buena noche. Ya preguntaron cuándo es la otra.', '¡Un gran banquete! Va a dar que hablar.', '¡Un banquete de los que se cuentan!'];
      const parrafos = [DICE[n.estrellas]!, `Comida ${n.comida}/40 · Música y risas ${n.fiesta}/20 · Charla ${n.charla}/15 · Salón ${n.salon}/10 · Intriga ${n.intriga}/15`, ...(deja ? [`Dejaron ${monedas(deja)} de regalo.`] : []), ...amigos.map((a) => `${a.nombre} ahora es de tu amistad. ${a.amigo}.`), ...(sube ? [`Tu corte creció: ${CORTES[nivelDe(g.prestigio)].nombre}. Ahora también aceptan venir ${lista(INVITADOS.filter((x) => x.desde === nivelDe(g.prestigio)).map((x) => x.nombre))}.`] : [])];
      if (j.estado === 'juego' || desdeElTrono) j.hablar({ nombre: 'El banquete', oficio: `${n.estrellas} de 5 estrellas`, color: VINO, avance: { texto: `${n.total} de 100`, parte: n.total / 100 }, parrafos, opciones: [{ texto: 'Buenas noches' }] });
      else j.avisar(`${n.estrellas} de 5 estrellas. ${parrafos.filter((_, i) => i !== 1).join(' ')}`, 8000);
      j.guardar();
    };

    /* ---- El trono ---- */
    const sobre = (i: Invitado): string => [comoTrata(tratoDe(g, i.id)).toLowerCase(), ...(g.sabe.includes(i.id) ? [`le gusta ${SABORES[i.gusta[0]]} y ${SABORES[i.gusta[1]]}, no ${SABORES[i.odia]}`] : []), ...(g.oyo.includes(i.id) ? [ASUNTOS[i.asunto].toLowerCase()] : [])].join('; ');
    const planear = (j: Juego, volver: () => void): void => {
      const otra = () => planear(j, volver), l = vienen(g), hay = asientos(j).length, b = borrador, pago = costo(b), sigue = CORTES[nivelDe(g.prestigio) + 1];
      b.quienes = b.quienes.filter((id) => l.some((x) => x.id === id));
      const opciones: Dialogo['opciones'] = [{ texto: 'Volver', accion: volver }];
      if (g.cita) {
        const hoy = g.cita.faltan <= 0;
        opciones.push({ texto: 'Hacerlos pasar', ...(!hoy ? { apagada: 'Llegan mañana' } : j.hora >= HASTA ? { apagada: 'Ya es muy tarde' } : asedioDe(j)?.pelea ? { apagada: 'Hay un asedio en la puerta' } : hay < MINIMO ? { apagada: 'Faltan sillas al lado de una mesa' } : {}), accion: () => empezar(j) });
        opciones.push({ texto: 'Suspender el banquete', accion: () => { j.inventario.sumar(r.num(MONEDA), costo(g.cita!)); g.cita = null; j.avisar('Mandaste a avisar que será otro día. Te devolvieron las monedas.', 3500); j.guardar(); } });
      } else {
        const falta = hay < MINIMO ? 'Faltan sillas al lado de una mesa' : b.quienes.length < MINIMO ? `Elegí por lo menos ${MINIMO} invitados` : j.inventario.cuentaDe(MONEDA) < pago ? 'No te alcanza' : '';
        opciones.push({ texto: `Mandar las invitaciones (${monedas(pago)})`, ...(falta ? { apagada: falta } : {}), accion: () => {
          if (!j.inventario.gastar(r.num(MONEDA), pago)) return;
          g.cita = { ...b, quienes: [...b.quienes], faltan: 1 };
          acorde(587, 784);
          j.avisar('Salieron las cartas. Mañana a la tarde vienen: andá cocinando.', 5000); j.guardar();
        } });
        const tope = Math.min(CUPO, hay);
        for (const i of l) { const va = b.quienes.includes(i.id); opciones.push({ texto: `${va ? '✔' : '○'} ${i.nombre}`, ...(!va && b.quienes.length >= tope ? { apagada: tope < CUPO ? 'No hay más sillas' : `Entran ${CUPO}` } : {}), accion: () => { b.quienes = va ? b.quienes.filter((x) => x !== i.id) : [...b.quienes, i.id]; otra(); } }); }
        opciones.push({ texto: `${b.juglar ? '✔' : '○'} Una juglara (${monedas(PAGA_JUGLAR)})`, accion: () => { b.juglar = !b.juglar; otra(); } }, { texto: `${b.bufon ? '✔' : '○'} Un bufón (${monedas(PAGA_BUFON)})`, accion: () => { b.bufon = !b.bufon; otra(); } });
      }
      const van = (g.cita ?? b).quienes.map((id) => invitadoDe(id)!);
      j.hablar({
        nombre: 'Dar un banquete', oficio: CORTES[nivelDe(g.prestigio)].nombre, color: VINO,
        ...(sigue ? { avance: { texto: `Prestigio ${g.prestigio}. Con ${sigue.desde}, ${sigue.nombre.toLowerCase()}`, parte: Math.min(1, g.prestigio / sigue.desde) } } : {}),
        parrafos: [
          g.cita ? `${g.cita.faltan > 0 ? 'Mañana' : 'Hoy'} a la tarde ${van.length === 1 ? 'viene' : 'vienen'} ${lista(van.map((i) => i.nombre))}. Llegan cuando estés en el castillo.` : 'Las cartas salen hoy y la gente viene mañana a la tarde. Cada persona come hasta dos platos distintos de los que cocinaste.',
          hay < MINIMO ? 'Hacen falta por lo menos dos sillas al lado de una mesa, en el salón del trono.' : `Hay ${hay} sillas con mesa y ${adornos(j)} adornos distintos. Visten el salón los candelabros, tapices, pendones, cuadros, alfombras, macetas y un hogar.`,
          ...van.map((i) => `${i.nombre}: ${sobre(i)}.`),
        ], opciones,
      });
    };

    /* ---- Bloques ---- */
    r.bloque({ id: CANDELABRO, nombre: 'Candelabro de pie', arriba: '#ffd27a', lado: '#4a4644', pisada: 'cristal', dureza: 0.4, luz: { color: [0.7, 0.45, 0.2], radio: 10 }, modelo: T.candelabro, vidrio: () => vidriar(T.llamas(), '#ffd98a', 0.95, 1.8), giro: () => 0, miniatura: T.candelabroChico, detalle: 'Cinco velas. Viste mucho un salón' });
    r.bloque({ id: TAPIZ, nombre: 'Tapiz', arriba: '#7a2f3c', lado: '#d9c08a', pisada: 'blanda', dureza: 0.3, modelo: T.tapiz, giro: rumboFrente, miniatura: T.tapizChico, detalle: 'Ponelo contra una pared. El ciervo te sigue con la mirada' });
    r.receta({ da: CANDELABRO, cantidad: 1, pide: { 'base:lampara': 2, 'base:pizarra': 1, 'base:tabla': 1 } });
    r.receta({ da: TAPIZ, cantidad: 1, pide: { 'base:nubita': 5, 'base:tabla': 2 } });
    r.ficha({ id: 'corte', capitulo: 'Pueblos', nombre: 'La corte', objeto: CANDELABRO, detalle: 'Desde el trono se invita gente a comer al salón. Se les sirve lo que cocinaste, con música, un bufón y alguna intriga. Quienes la pasan bien se vuelven amistades, y ayudan.', pista: 'Un trono sin nadie a cenar es una silla muy cara' });
    r.nota({ id: 'corte', renglones: (j) => (!g.cita || enCurso() || !lugar(j) ? [] : [{ titulo: 'Banquete:', detalle: g.cita.faltan > 0 ? 'es mañana a la tarde. Falta cocinar' : j.hora > HASTA ? 'ya se hizo tarde' : 'es hoy a la tarde, en tu salón', listo: false }]) });

    r.sistema({
      id: 'corte',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        fiesta = null; antes = j.hora; borrador = { quienes: [], juglar: true, bufon: false };
        tarjeta ??= new Tarjeta();
        tarjeta.pintar(null);
        j.datos.corte = {
          get cena() { return enCurso(); }, amigo: (id) => tratoDe(g, id) >= AMIGO, get espadas() { return espadasDe(g); },
          opciones: (volver) => (!lugar(j) ? [] : enCurso() ? [{ texto: 'Dar por terminado el banquete', accion: () => terminar(j, true) }] : [{ texto: g.cita ? 'El banquete' : 'Dar un banquete', accion: () => planear(j, volver) }]),
          resumen: () => (!g.cita || enCurso() || !lugar(j) ? '' : g.cita.faltan > 0 ? 'Mañana a la tarde hay banquete.' : 'Hoy a la tarde hay banquete.'),
        } satisfies CorteViva;
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:romper', ({ pos }) => fiesta?.mueble(pos));
      },
      actualizar(j, dt) {
        const nace = j.hora < antes - 0.5, l = lugar(j);
        antes = j.hora;
        // Se cerró el juego en medio de una cena: lo servido vuelve, y se empieza otra vez.
        if (g.servido.length && !enCurso()) { for (const id of g.servido) if (r.existe(id)) j.inventario.sumar(r.num(id), 1); g.servido = []; }
        if (fiesta) {
          const f = fiesta, u = j.jugador.pos, pasa = f.actualizar(dt);
          if (f.fase === 'fin') fiesta = null;
          // Se durmió, se fue lejos o empezó un asedio: se despiden solos.
          else if (enCurso() && (pasa || nace || asedioDe(j)?.pelea || (f.mesa[0] && plano(f.mesa[0].silla.pos, u) > LEJOS))) terminar(j);
        }
        const f = fiesta;
        tarjeta?.pintar(f?.fase === 'mesa' ? { titulo: `Banquete · platos servidos: ${f.cena.gente.reduce((s, c) => s + c.platos.length, 0)} de ${f.mesa.length * 2}`, grande: f.apura || (f.bailando ? 'Están bailando' : 'Todos a la mesa'), parte: f.queda / DURA, apura: !!f.apura } : null);
        if (nace && !enCurso()) {
          const que = amanecer(g);
          if (que === 'hoy') j.avisar('Hoy a la tarde hay banquete en tu castillo.', 5000);
          else if (que === 'nadie') j.avisar('Tus invitados golpearon la puerta un rato largo. Se volvieron con hambre, pero sin rencor.', 5000);
          if (que) j.guardar();
        }
        if (g.cita && g.cita.faltan <= 0 && !fiesta && l && j.estado === 'juego' && j.hora > DESDE && j.hora < HASTA && !asedioDe(j)?.pelea && plano(l.trono, j.jugador.pos) < CERCA && asientos(j).length >= MINIMO) empezar(j);
      },
    });
  },
} satisfies Paquete;
