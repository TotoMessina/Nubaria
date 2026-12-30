import type { Juego } from '../../motor/juego';
import type { Jugador, Montura } from '../../motor/jugador';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { siestaEn } from '../necesidades/siesta';
import { reconocer, rumboCama, rumboPuerta } from './casas';
import { CAPACIDAD } from './economia';
import { Convivencia } from './convivencia';
import { ANILLO, DIARIO, Familia } from './familia';
import { Flota } from './flota';
import { oficioDe } from './gente';
import { almacen, almacenChico, anillo, cama, camaChica, diario, estandarte, estandarteChico, marco, mercado, mercadoChico, muelle, muelleChico, puertaChica, puesto, puestoChico } from './modelos';
import { Pueblo, plural, senalar } from './pueblo';
import { recordar } from './lazos';
import type { Puente } from './puente';
import { Puertas } from './puertas';
import { FALTAS, igual } from './registro';
import { ALMACEN, CAMA, deViaje, ESTANDARTE, leerReino, MERCADO, monedero, MUELLE, plantar, PUERTA, puebloDe, PUESTO, RANGOS, rangoDe, reinoNuevo, renta, unidos, vecinosDe } from './reino';
import { soles } from './tratos';
import { anotar } from './vida';

/** Hora en que termina la noche, desde cuándo se puede dormir y qué parte del día pasa por segundo durmiendo. */
const AMANECE = 0.02, ANOCHECE = 0.5, SUENO = 0.16;

/** Quien juega, acostado: no se mueve hasta que amanece. */
class Sueno implements Montura {
  readonly postura = 'acostado' as const;
  constructor(private cama: Vec3) {}
  llevar(j: Jugador): void { j.pos = [this.cama[0] + 0.5, this.cama[1], this.cama[2] + 0.5]; j.vel = [0, 0, 0]; j.enSuelo = true; }
}

/** Fundar pueblos: estandartes, casas de verdad, gente que viene a vivir y barcos que los unen. */
export default {
  id: 'pueblo',
  requiere: ['base', 'habitantes', 'criaturas'],
  instalar(r) {
    let g = reinoNuevo(), cargado = false, oyendo = false, sueno: Sueno | null = null, antes = 0, sinPueblo = 0;
    let pueblos: Pueblo[] = [], flota = new Flota(g, () => pueblos), convivencia = new Convivencia(g, () => pueblos, r), familia = new Familia(g, () => pueblos, r, convivencia);
    const puertas = new Puertas();
    let pasan: Puente['pasan'] = [];
    /** El pueblo que manda en ese lugar. */
    const de = (p: Vec3): Pueblo | undefined => { const d = puebloDe(g.pueblos, p); return d ? pueblos.find((x) => x.g === d) : undefined; };
    const medir = (j: Juego, p: Vec3) => reconocer(j.mundo, p, r.num(CAMA), r.num(PUERTA));
    const sumar = (j: Juego, d: Pueblo['g']): Pueblo => {
      const p = new Pueblo(j, d, g, r, familia, convivencia);
      p.deOtro = (o) => pueblos.find((x) => x.g === o)?.productos ?? [];
      pueblos.push(p);
      return p;
    };

    /* ---- El reino ---- */
    const imperio = (j: Juego, desde: Pueblo): void => {
      const u = unidos(g), n = rangoDe(u.length, vecinosDe(u)), sigue = RANGOS[n + 1], gana = renta(g);
      j.hablar({
        nombre: RANGOS[n]!.nombre, color: '#f0c65a',
        parrafos: [
          ...g.pueblos.map((p, i) => `${p.nombre}${i ? '' : ' (capital)'}: ${plural(p.gente.length, 'vecino')}${p.estandarte ? '' : ', sin estandarte'}${i && !u.includes(p) ? ', sin ruta a la capital' : ''}${p.hambre ? ', falta comida' : ''}.`),
          `Tenés ${soles(g.soles)}.${gana ? ` Las colonias unidas mandan ${soles(gana)} por día.` : ''}`,
          sigue ? `Para ser ${sigue.nombre}: ${plural(sigue.pueblos, 'pueblo')} unidos por barco y ${plural(sigue.vecinos, 'vecino')} entre todos. Van ${u.length} y ${vecinosDe(u)}.` : 'No hay nada más alto bajo este cielo.',
        ],
        opciones: [{ texto: 'Volver', accion: () => gobernar(j, desde) }],
      });
    };
    const gobernar = (j: Juego, p: Pueblo): void => p.gobernar(j, [...((j.datos.pueblo as Puente).estilo?.opciones(j, p.g) ?? []), { texto: 'Ver el reino', accion: () => imperio(j, p) }, { texto: 'Ver tu vida', accion: () => familia.diario(j) }, ...familia.fiesta(j, p)]);
    /** Los rangos se festejan una vez, cuando se llega. */
    const ascender = (j: Juego): void => {
      const u = unidos(g), n = rangoDe(u.length, vecinosDe(u));
      if (n <= g.rango) return;
      const nuevos = RANGOS.slice(g.rango + 1, n + 1), [x, y, z] = j.jugador.pos;
      g.rango = n;
      anotar(g.vida, `Tus pueblos llegaron a ${RANGOS[n]!.nombre}.`);
      for (const { soles: s, premio } of nuevos) {
        g.soles += s;
        if (premio && r.existe(premio[0])) j.caidos.soltar(r.num(premio[0]), premio[1], [x, y + 1.6, z], [0, 3, 0], 1);
      }
      j.avisar(`Tus pueblos ya son ${RANGOS[n]!.nombre}. Recibís ${soles(nuevos.reduce((s, x2) => s + x2.soles, 0))}.`, 8000);
      [392, 523, 659, 784, 1047, 1319].forEach((tono, i) => sonar({ tono, dura: 0.8, volumen: 0.08, demora: i * 0.15 }));
      j.guardar();
    };
    const amanecer = (j: Juego): void => {
      for (const p of pueblos) p.amanecer(j);
      if (pueblos.length) { familia.amanecer(j); convivencia.amanecer(j); }
      const s = renta(g);
      if (s) { g.soles += s; j.avisar(`Las colonias mandaron ${soles(s)}.`, 4000); }
      j.eventos.emitir('contadores', undefined);
    };

    /* ---- Estandarte y cama ---- */
    const clavar = (j: Juego, pos: Vec3, num: number): void => {
      const vedado = (j.datos.pueblo as Puente).vedado.map((f) => f(pos)).find(Boolean), v = vedado ? { tipo: 'no', por: vedado } as const : plantar(g, pos, j.semilla);
      if (v.tipo === 'no') { j.romper({ pos, num }, true); return j.avisar(v.por, 5500); }
      const p = v.pueblo;
      p.estandarte = [...pos];
      if (v.tipo === 'funda') { g.pueblos.push(p); g.proximoPueblo++; anotar(g.vida, `Fundaste ${p.nombre}.`); }
      const nuevo = v.tipo === 'funda' ? sumar(j, p) : pueblos.find((x) => x.g === p)!;
      nuevo.revisa = 0;
      j.avisar(v.tipo === 'muda' ? `${p.nombre} ahora está acá.` : g.pueblos.length > 1 ? `Fundaste ${p.nombre}. Hacé casas para que llegue gente, y un muelle para unirlo con los demás.` : `Fundaste ${p.nombre}. Ahora hacé tu casa: paredes, techo, puerta, lámpara y cama.`, 7500);
      [392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.08, demora: i * 0.14 }));
    };
    const arrancar = (j: Juego, pos: Vec3): void => {
      const p = pueblos.find((x) => igual(x.g.estandarte, pos));
      if (!p) return;
      p.g.estandarte = null;
      p.revisar(j);
      // Una colonia sin nadie y sin nada se deshace; la capital y las que tienen gente esperan otro lugar.
      if (!p.capital && !p.g.gente.length && !Object.keys(p.g.deposito).length) {
        g.pueblos = g.pueblos.filter((x) => x !== p.g);
        pueblos = pueblos.filter((x) => x !== p);
        flota.olvidar(p.g);
        return j.avisar(`${p.g.nombre} quedó abandonado.`, 4000);
      }
      j.avisar(`Sacaste el estandarte de ${p.g.nombre}. El próximo que plantes va a ser el suyo.`, 5000);
    };
    const acostarse = (j: Juego, pos: Vec3): boolean => {
      if (sueno) return true;
      const p = de(pos), suya = p?.duenio('cama', pos);
      if (suya) { j.avisar(`Es la cama de ${suya.nombre}.`, 2200); return true; }
      if ((j.datos.pueblo as Puente).propias.some((f) => f(pos))) return dormir(j, pos);
      if (!p) { j.avisar('Falta un estandarte cerca. Plantalo y este lugar va a ser tuyo.', 3500); return true; }
      const c = medir(j, pos);
      if (c.falta) { if (c.fuga) senalar(j, c.fuga); j.avisar(`Todavía no es una casa: ${FALTAS[c.falta]}.`, 4000); return true; }
      if (!igual(g.miCama, pos)) { g.miCama = [...pos]; for (const x of pueblos) x.revisa = 0; }
      return dormir(j, pos);
    };
    const dormir = (j: Juego, pos: Vec3): boolean => {
      if (sueno) return true;
      const aca: Vec3 = [pos[0] + 0.5, pos[1], pos[2] + 0.5], mudanza = !igual(j.jugador.nacer, aca);
      if (mudanza) j.jugador.nacer = aca;
      if (!mudanza && !j.jugador.montura && j.hora < ANOCHECE && siestaEn(j, pos)) return true;
      if (j.hora < ANOCHECE || j.jugador.montura) { j.avisar(mudanza ? 'Desde ahora esta es tu cama, y acá reaparecés.' : 'Todavía no tenés sueño. Volvé cuando anochezca.', 3000); return true; }
      sueno = new Sueno(pos);
      j.jugador.montura = sueno;
      j.jugador.pitch = 0.5;
      [392, 330, 262].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.06, demora: i * 0.25 }));
      return true;
    };
    const despertar = (j: Juego) => {
      if (j.jugador.montura === sueno) j.jugador.montura = null;
      sueno = null;
      j.jugador.pitch = 0;
      j.curar(j.salud.max);
      j.avisar('Dormiste hasta el amanecer.', 3000);
      j.eventos.emitir('jugador:durmio', undefined);
      j.guardar();
    };
    /** Los muebles del pueblo sólo sirven cerca de un estandarte. */
    const conPueblo = (hacer: (j: Juego, p: Pueblo, pos: Vec3) => void) => (j: Juego, pos: Vec3): boolean => {
      const p = de(pos);
      if (p) hacer(j, p, pos); else j.avisar('Falta un estandarte cerca: esto es para un pueblo.', 3000);
      return true;
    };

    r.bloque({ id: ESTANDARTE, nombre: 'Estandarte', arriba: '#8f2f3c', lado: '#f0c65a', pisada: 'madera', dureza: 0.8, modelo: estandarte, giro: () => 0, miniatura: estandarteChico, detalle: 'Plantalo para fundar un pueblo. El segundo, en otra isla', alUsar(j, pos) { const p = pueblos.find((x) => igual(x.g.estandarte, pos)); if (p) gobernar(j, p); return true; } });
    r.bloque({ id: CAMA, nombre: 'Cama', arriba: '#4d6d7c', lado: '#9a6f45', pisada: 'madera', dureza: 0.5, modelo: cama, giro: rumboCama, miniatura: camaChica, detalle: 'Para dormir hasta que amanezca. En una casa de tu pueblo, trae a un vecino', alUsar: acostarse });
    r.bloque({ id: PUERTA, nombre: 'Puerta', arriba: '#9a6f45', lado: '#6d4a2e', pisada: 'madera', dureza: 0.5, modelo: marco, giro: rumboPuerta, miniatura: puertaChica, detalle: 'Se abre sola. Ocupa dos bloques de alto' });
    r.bloque({ id: PUESTO, nombre: 'Puesto de trabajo', arriba: '#b98a5a', lado: '#6d4a2e', pisada: 'madera', dureza: 0.6, modelo: puesto, giro: rumboCama, miniatura: puestoChico, detalle: 'Uno por vecino: ahí hace su oficio', alUsar: conPueblo((j, p, pos) => {
      const d = p.duenio('puesto', pos);
      j.avisar(d ? `Es el puesto de ${d.nombre}: ${oficioDe(d).nombre}.` : 'Está libre. Lo va a usar el próximo vecino que no tenga puesto.', 3000);
    }) });
    r.bloque({ id: ALMACEN, nombre: 'Almacén', arriba: '#b98a5a', lado: '#9a6f45', pisada: 'madera', dureza: 0.8, modelo: almacen, giro: rumboCama, miniatura: almacenChico, detalle: `Guarda ${CAPACIDAD} cosas del pueblo. De ahí comen los vecinos`, alUsar: conPueblo((j, p) => p.almacen(j)) });
    r.bloque({ id: MERCADO, nombre: 'Mercado', arriba: '#c4574a', lado: '#efe3c8', pisada: 'madera', dureza: 0.6, modelo: mercado, giro: rumboCama, miniatura: mercadoChico, detalle: 'Pedidos nuevos cada mañana. Vende lo del almacén y compra cosas raras', alUsar: conPueblo((j, p) => p.mercado(j)) });
    r.bloque({ id: MUELLE, nombre: 'Muelle', arriba: '#b98a5a', lado: '#6d4a2e', pisada: 'madera', dureza: 0.8, modelo: muelle, giro: rumboCama, miniatura: muelleChico, detalle: 'A cielo abierto. Barcos de carga y viajes entre tus pueblos', alUsar: conPueblo((j, p) => flota.abrir(j, p)) });
    r.bloque({ id: ANILLO, nombre: 'Anillo', arriba: '#f0c65a', lado: '#8fd6cb', colocable: false, miniatura: anillo, detalle: 'Para proponerle compartir la vida a alguien con 5 corazones de amistad' });
    r.bloque({ id: DIARIO, nombre: 'Diario', arriba: '#8a4a35', lado: '#efe3c8', detalle: 'Clic derecho: tu familia, tus amistades, tus títulos y tu historia', herramienta: { pica: {}, modelo: diario }, enMano(j) { familia.diario(j); return false; } });
    r.recetaSiHay({ da: ANILLO, cantidad: 1, pide: { 'horizonte:oro': 4, 'base:esquirla': 1 } });
    r.receta({ da: DIARIO, cantidad: 1, pide: { 'base:tabla': 2, 'base:fronda': 1 } });
    r.recetaSiHay({ da: ESTANDARTE, cantidad: 1, pide: { 'base:tronco': 3, 'base:nubita': 2, 'maquinas:lingote-cobre': 1 } });
    r.receta({ da: PUERTA, cantidad: 1, pide: { 'base:tabla': 6 } });
    r.receta({ da: CAMA, cantidad: 1, pide: { 'base:tabla': 3, 'base:nubita': 3 } });
    r.receta({ da: ALMACEN, cantidad: 1, pide: { 'base:tabla': 6, 'base:ladrillo': 2 } });
    r.receta({ da: PUESTO, cantidad: 1, pide: { 'base:tabla': 4, 'base:pizarra': 2 } });
    r.recetaSiHay({ da: MERCADO, cantidad: 1, pide: { 'base:tabla': 4, 'base:nubita': 3, 'maquinas:lingote-cobre': 1 } });
    r.recetaSiHay({ da: MUELLE, cantidad: 1, pide: { 'base:tabla': 5, 'base:nubita': 2, 'maquinas:lingote-hierro': 1 } });

    r.nota({ id: 'pueblo', renglones: (j) => {
      const p = de(j.jugador.pos) ?? (pueblos.length === 1 && pueblos[0]!.g.estandarte ? pueblos[0] : undefined), u = unidos(g), e = p?.estado();
      return [
        ...(p && e ? [{ titulo: `${p.g.nombre}:`, detalle: e.texto, listo: e.listo }, ...(p.g.gente.length ? [{ titulo: 'Trabajo:', detalle: p.resumen(), listo: p.listoTrabajo }] : [])] : []),
        ...(pueblos.length > 1 ? [{ titulo: `${RANGOS[rangoDe(u.length, vecinosDe(u))]!.nombre}:`, detalle: `${pueblos.length} pueblos, ${plural(vecinosDe(g.pueblos), 'vecino')}, ${soles(g.soles)}`, listo: u.length === pueblos.length }] : []),
      ];
    } });

    r.nota({ id: 'promesas', renglones: (j) => convivencia.renglones(j) });

    r.lugar({ id: 'pueblo', lista: () => [
      ...(g.miCama ? [{ id: 'casa', nombre: 'Tu casa', pos: g.miCama, signo: 'casa', color: '#ffb48a', propio: true } as const] : []),
      ...g.pueblos.filter((p) => p.estandarte).map((p) => ({ id: `pueblo:${p.id}`, nombre: p.nombre, detalle: `Tu pueblo, con ${plural(p.gente.length, 'vecino')}`, pos: p.estandarte!, signo: 'pueblo', color: '#f0c65a', propio: true } as const)),
    ] });
    r.sistema({
      id: 'pueblo',
      guardar: () => g, // las monedas no: están en la mochila (`monedero`)
      viaja: deViaje,
      cargar(_, datos) { g = leerReino(r, datos); cargado = true; },
      iniciar(j) {
        if (!cargado) g = reinoNuevo();
        cargado = false;
        monedero(j, g);
        puertas.olvidar(); sueno = null; pueblos = []; antes = j.hora;
        j.datos.pueblo = { reino: g, pueblos: () => pueblos, muelle: [], vedado: [], charla: [], faena: [], propias: [], pasan: (pasan = []), dormir,
          vecino: (id) => g.pueblos.flatMap((p) => p.gente).find((d) => d.id === id),
          get celosos() { return convivencia.celosos; },
          reservados: new Set(), propone: null, crece: null, diario: [],
          festejar: (juego, id) => pueblos.find((x) => x.g.id === id)?.festejo(juego),
          gente: (pos) => de(pos)?.vecinos ?? [],
          estilo: null, revestir: () => { for (const p of pueblos) p.revestir(j); },
          volver: (juego, id) => { for (const p of pueblos) p.vuelve(juego, id); },
          viajo: (d, que) => { const p = g.pueblos.find((x) => x.gente.includes(d)); if (p) recordar(g.lazos, { quien: d.id, pueblo: p.id, tipo: 'viaje', que, dia: g.vida.dia }); },
        } satisfies Puente;
        flota = new Flota(g, () => pueblos);
        convivencia = new Convivencia(g, () => pueblos, r);
        familia = new Familia(g, () => pueblos, r, convivencia);
        for (const d of g.pueblos) sumar(j, d);
        flota.retomar(j);
        convivencia.iniciar(j);
        if (oyendo) return;
        oyendo = true;
        const pronto = () => { sinPueblo = Math.min(sinPueblo, 0.2); for (const p of pueblos) p.revisa = Math.min(p.revisa, 0.2); };
        j.eventos.on('bloque:poner', ({ pos, bloque }) => {
          pronto();
          if (bloque.id === ESTANDARTE) return clavar(j, pos, bloque.num);
          const suyo = de(pos);
          if (suyo) convivencia.puso(suyo, bloque, pos);
          if (bloque.id !== CAMA) return;
          if (!de(pos)) return j.avisar('Para que sea una casa de tu pueblo, plantá un estandarte cerca.', 4500);
          const c = medir(j, pos);
          if (c.falta) j.avisar(`Todavía no es una casa: ${FALTAS[c.falta]}.`, 4000);
        });
        j.eventos.on('bloque:romper', ({ pos, bloque }) => { pronto(); const p = bloque.id === CAMA ? de(pos) : undefined, d = p?.duenio('cama', pos); if (p && d) convivencia.rompio(d, p.g.id); if (bloque.id === ESTANDARTE) arrancar(j, pos); });
        j.eventos.on('criatura:vencida', ({ tipo }) => {
          const p = j.esNoche ? de(j.jugador.pos) : undefined;
          if (p?.g.gente.length) convivencia.deTodos(p.g.id, 'defensa', tipo === 'topon' ? 'al jabalí' : 'al murciélago');
        });
      },
      actualizar(j, dt) {
        if (sueno) {
          if (j.jugador.montura !== sueno) sueno = null;
          else if (j.hora >= ANOCHECE || j.hora < AMANECE) j.hora = (j.hora + SUENO * dt) % 1;
          else despertar(j);
        }
        if (j.hora < antes - 0.5) amanecer(j);
        antes = j.hora;
        let cambio = false;
        for (const p of pueblos) if ((p.revisa -= dt) <= 0) { p.revisar(j); cambio = true; }
        // Sin pueblo también puede haber puertas.
        if (cambio || (sinPueblo -= dt) <= 0) { sinPueblo = 4; puertas.acomodar(j, r.num(PUERTA)); }
        puertas.mover([j.jugador.pos, ...pueblos.flatMap((p) => p.vecinos.filter((v) => v.p.animo === 'camina' && !v.p.datos.viaja).map((v) => v.p.cuerpo.pos)), ...pasan.flatMap((f) => f())], dt);
        for (const p of pueblos) p.actualizar(j, dt);
        if (cambio) { familia.reunir(j); ascender(j); if (pueblos.length) familia.premiar(j); }
        flota.actualizar(j, dt);
        convivencia.actualizar(j, dt);
      },
    });
  },
} satisfies Paquete;
