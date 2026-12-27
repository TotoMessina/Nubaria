import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Dialogo, Interactuable, Paquete, Pieza, Trato, Vec3 } from '../../motor/tipos';
import type { Hueco, Ventana } from '../../motor/ventana';
import { CULTURAS } from '../ciudades';
import { rumboFrente } from '../muebles/rumbos';
import { Cartel } from '../propiedades/cartel';
import { candidatos, DESDE, type Empleado, NIVELES as OFICIO, nivelDe as oficioDe, RASGOS } from '../propiedades/empleados';
import type { Puente } from '../pueblo/puente';
import { FALTAS } from '../pueblo/registro';
import { contar, meter, poner, sacar } from './deposito';
import { DICEN, estrellitas } from './frases';
import { esMueble, frente, mirar, MOSTRADOR, type Sala } from './lugar';
import * as M from './modelos';
import { amanecer, CARTA, conTarea, falta, LOCALES, type Local, lugares, NIVELES, nuevo, PARTES, type Parte, type Rubro, RUBROS, seVende, sueldo, type Tarea, TAREAS, TOPE } from './reglas';
import { Salon } from './salon';

const MONEDA = 'base:moneda', DORADO = '#f0c65a', VERDE = '#7fc48a';
/** Metros a los que se ve la gente y el cartel, segundos entre una mirada al local y otra, y experiencia por nivel. */
const CERCA = 44, REVISA = 6, APRENDE = 20;
/** Lo que cuesta contratar, en sueldos. */
const SENA = 2;
type Opcion = Dialogo['opciones'][number];
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, barra = (n: number) => { const k = Math.round((n / TOPE) * 5); return '●'.repeat(k) + '○'.repeat(5 - k); };
const NO_HAY = 'no hay camino desde la calle hasta el mostrador';

/** Lo que se guarda: los locales puestos y los que esperan, después de sacar su mostrador. */
interface Guardado { dia: number; locales: Local[]; guardados: Local[] }
const vacio = (): Guardado => ({ dia: 1, locales: [], guardados: [] });
interface Vivo { l: Local; salon: Salon; sala: Sala | null; reloj: number; cartel: { dibujo: Cartel; charla: Interactuable; donde: string } | null }

/** Un negocio propio, hecho con bloques: la gente entra, compra, opina y paga según cómo quedó. */
export default {
  id: 'negocio',
  requiere: ['base'],
  instalar(r) {
    let g = vacio(), cargado = false, oyendo = false, juego: Juego | null = null, antes = 0, vivos: Vivo[] = [];
    const num = (id: string) => (r.existe(id) ? r.num(id) : 0), nombre = (id: string) => r.def(r.num(id)).nombre.toLowerCase(), existe = (id: string) => r.existe(id);
    const tope = (id: string) => (juego ? juego.inventario.tope(r.num(id)) : 64);
    const numeros = () => ({ mostrador: r.num(MOSTRADOR), puerta: num('pueblo:puerta'), id: (n: number) => r.def(n).id, mueble: (n: number) => esMueble(r, n), asientos: { silla: num('muebles:silla'), sillon: num('necesidades:sillon'), mesa: num('muebles:mesa'), fuego: num('muebles:hogar') } });
    const listo = (j: Juego) => { j.eventos.emitir('contadores', undefined); j.guardar(); };
    const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.08, demora: i * 0.09 }));
    const pago = (cantidad: number, hay?: number): Pieza => ({ id: MONEDA, cantidad, ...(hay === undefined ? {} : { hay }) });
    const lejos = (j: Juego, p: Readonly<Vec3>) => Math.hypot(p[0] - j.jugador.pos[0], p[1] - j.jugador.pos[1], p[2] - j.jugador.pos[2]);

    const revivir = (l: Local): Vivo => {
      const v: Vivo = { l, sala: null, reloj: 0, cartel: null, salon: new Salon(l, { nombre, hablarCon: (e) => { if (juego) ficha(juego, v, e, false); }, cambio: () => juego?.eventos.emitir('contadores', undefined), dia: () => g.dia }) };
      return v;
    };
    const cerrarCartel = (j: Juego, v: Vivo) => { if (!v.cartel) return; v.cartel.dibujo.liberar(); j.interactuables.delete(v.cartel.charla); v.cartel = null; };
    const soltar = (j: Juego, v: Vivo) => { v.salon.liberar(j); cerrarCartel(j, v); };
    const revisar = (j: Juego, v: Vivo): void => {
      v.reloj = REVISA;
      if (!v.l.rubro) return;
      v.sala = mirar(j, v.l.pos, v.l.rubro, numeros());
      const { nota, falta: f } = v.sala;
      if (f || j.creativo || nota.nivel <= v.l.mejor) return;
      const sube = nota.nivel - v.l.mejor;
      v.l.mejor = nota.nivel;
      j.eventos.emitir('logro', { que: 'local' });
      j.eventos.emitir('experiencia', { puntos: APRENDE * sube });
      j.render.particulas.estallar([v.l.pos[0], v.l.pos[1] + 1, v.l.pos[2]], { arriba: DORADO, lado: VERDE }, 40);
      acorde(392, 523, 659, 784);
      j.avisar(`${v.l.nombre} ya es un ${NIVELES[nota.nivel]!.nombre.toLowerCase()}: viene más gente y paga mejor.${lugares(nota.nivel) > lugares(nota.nivel - sube) ? ' Hay lugar para contratar a alguien.' : ''}`, 7000);
      j.guardar();
    };
    /** El local al que pertenece un mostrador: varios en la misma pieza son del mismo. */
    const deEse = (j: Juego, pos: Vec3): Vivo | undefined => vivos.find((v) => v.l.pos.join() === pos.join()) ?? vivos.find((v) => { revisar(j, v); return v.sala?.mostradores.some((p) => p.join() === pos.join()); });

    /* ---- La ventana del mostrador ---- */
    const decir = (j: Juego, l: Local, parrafos: string[], opciones: Opcion[], mas: Partial<Dialogo> = {}) => j.hablar({ nombre: l.nombre || 'Tu negocio', ...(l.rubro ? { oficio: RUBROS[l.rubro].nombre } : {}), color: VERDE, parrafos: parrafos.filter(Boolean), opciones, ...mas });
    const usar = (j: Juego, pos: Vec3): boolean => {
      if (j.jugador.agachado) return false;
      let v = deEse(j, pos);
      if (!v) {
        if (vivos.length >= LOCALES) { j.avisar(`Ya tenés ${LOCALES} negocios. Para abrir otro, sacá el mostrador de alguno: todo lo suyo te espera.`, 5000); return true; }
        const era = g.guardados.pop(), l = era ? { ...era, pos: [...pos] as Vec3 } : nuevo(pos);
        g.locales.push(l);
        vivos.push(v = revivir(l));
        if (era) j.avisar(`${l.nombre} abre acá, con todo lo que tenía.`, 4500);
      }
      if (!v.l.rubro) { rubros(j, v); return true; }
      revisar(j, v);
      if (!v.salon.atender(j, v.sala)) abrir(j, v);
      return true;
    };
    const rubros = (j: Juego, v: Vivo): void => {
      const { l } = v, es = l.rubro;
      decir(j, l, [es ? 'Al cambiar de rubro, lo que haya en el depósito y no se venda acá vuelve a tu mochila.' : '¿Qué vas a abrir? Después lo podés cambiar.', ...Object.values(RUBROS).map((d) => `${d.nombre}: ${d.que}`)], [
        { texto: es ? 'Dejarlo así' : 'Todavía no sé', ...(es ? { accion: () => abrir(j, v) } : {}) },
        ...(Object.keys(RUBROS) as Rubro[]).filter((k) => k !== es).map((k): Opcion => ({ texto: RUBROS[k].nombre, accion: () => {
          l.rubro = k;
          l.nombre = RUBROS[k].nombres.find((n) => !g.locales.some((x) => x.nombre === n)) ?? RUBROS[k].nombres[0]!;
          l.cosas.forEach((c, i) => { if (c && !seVende(k, c[0])) { j.inventario.sumar(r.num(c[0]), c[1]); l.cosas[i] = null; } });
          acorde(523, 659, 784);
          revisar(j, v); listo(j); abrir(j, v);
        } })),
      ]);
    };
    const porque = (s: Sala): string => (s.falta === 'paso' ? NO_HAY : s.falta ? FALTAS[s.falta] : '');
    const abrir = (j: Juego, v: Vivo): void => {
      const { l } = v, s = v.sala, rubro = l.rubro!, volver = () => abrir(j, v);
      if (!s) return;
      const { nota: n } = s, sigue = NIVELES[n.nivel + 1], ayuda = falta(rubro, s.vista, n, existe), van = v.salon.cuantos(s, true), vino = l.hoy + v.salon.clientes.filter((c) => c.opinar).length, hay = Object.values(contar(l.cosas)).reduce((a, b) => a + b, 0);
      const parrafos = s.falta ? [`Todavía no puede entrar nadie: ${porque(s)}.`, 'Un local es una pieza cerrada, con techo, puerta, una lámpara y el mostrador adentro.'] : [
        (Object.keys(PARTES) as Parte[]).map((p) => `${PARTES[p]} ${barra(n.partes[p])}`).join(' · '),
        ayuda ? `Lo que mejor le vendría: ${ayuda}.` : 'No le falta nada.',
        `${estrellitas(l.fama)} ${vino ? `Hoy ${vino === 1 ? 'vino 1 persona' : `vinieron ${vino} personas`} de unas ${van}, y entraron ${monedas(l.entro)}.` : `Hoy todavía no vino nadie. Se esperan unas ${van} personas.`}${hay ? '' : ` El depósito está vacío: sin ${RUBROS[rubro].vende} no viene nadie.`}`,
        ...l.opiniones.slice(0, 3).map((o) => `${o.nombre} ${estrellitas(o.estrellas)} «${o.texto}»`),
      ];
      decir(j, l, parrafos, [
        { texto: 'Hasta luego' },
        ...(l.caja ? [{ texto: `Retirar ${monedas(l.caja)}`, accion: () => { const k = l.caja; l.caja = 0; j.inventario.sumar(r.num(MONEDA), k); acorde(988, 1319); listo(j); volver(); } }] : []),
        { texto: `Depósito (${hay})`, accion: () => deposito(j, v) },
        { texto: `Precios: ${CARTA[l.precio]!.nombre.toLowerCase()}`, accion: () => { l.precio = (l.precio + 1) % CARTA.length; listo(j); volver(); } },
        ...(lugares(n.nivel) || l.gente.length ? [{ texto: `Empleados (${l.gente.length} de ${Math.max(l.gente.length, lugares(n.nivel))})`, accion: () => personal(j, v) }] : []),
        { texto: l.abierto ? 'Cerrar por hoy' : 'Abrir', accion: () => { l.abierto = !l.abierto; listo(j); volver(); } },
        { texto: 'Cambiar el nombre', accion: () => { const t = RUBROS[rubro].nombres; l.nombre = t[(t.indexOf(l.nombre) + 1) % t.length]!; listo(j); volver(); } },
        { texto: 'Cambiar de rubro', accion: () => rubros(j, v) },
      ], { avance: { texto: `${NIVELES[n.nivel]!.nombre}: ${n.total} de 100${sigue ? `. Con ${sigue.desde}, ${sigue.nombre.toLowerCase()}` : ''}`, parte: n.total / 100 } });
    };
    const deposito = (j: Juego, v: Vivo): void => {
      const { l } = v, vive = () => vivos.includes(v), va = (id: string) => !!l.rubro && seVende(l.rubro, id);
      const w: Ventana = {
        titulo: `Depósito de ${l.nombre}`, vive, actualizar() { /* no hace nada */ },
        huecos: () => l.cosas.map((c): Hueco => ({ clase: 'guarda', num: c ? r.num(c[0]) : 0, k: c?.[1] ?? 0, que: 'Para vender' })),
        estado: () => (l.rubro ? `Acá se vende ${RUBROS[l.rubro].vende}. Lo demás no entra.` : ''),
        botones: () => [{ texto: 'Dejar todo lo que se vende', puede: !j.inventario.sinFin && j.inventario.casillas.some((c) => c.num && va(r.def(c.num).id)), hacer() {
          const inv = j.inventario;
          inv.casillas.forEach((c, i) => { if (!c.num || !va(r.def(c.num).id)) return; const k = meter(l.cosas, r.def(c.num).id, c.k, tope); if (k) inv.sacar(i, k); });
          sonar({ tono: 420, hasta: 560, dura: 0.1, onda: 'triangle', volumen: 0.08 });
        } }],
        poner: (i, n, k) => (vive() && va(r.def(n).id) ? poner(l.cosas, i, r.def(n).id, k, tope) : 0),
        sacar: (i, k) => (vive() ? sacar(l.cosas, i, k) : 0),
        recibir: (n, k) => (vive() && va(r.def(n).id) ? meter(l.cosas, r.def(n).id, k, tope) : 0),
      };
      sonar({ tono: 110, hasta: 240, dura: 0.22, onda: 'sawtooth', volumen: 0.035 });
      j.abrirVentana(w);
    };

    /* ---- Empleados ---- */
    const nivel = (v: Vivo) => v.sala?.nota.nivel ?? 0;
    const personal = (j: Juego, v: Vivo): void => {
      const { l } = v, libres = lugares(nivel(v)) - l.gente.length, buscan = (Object.keys(TAREAS) as Tarea[]).filter((t) => libres > 0 && !conTarea(l, t));
      decir(j, l, [
        ...l.gente.map((e) => `${e.nombre}, ${TAREAS[e.puesto as Tarea].nombre.toLowerCase()}: ${OFICIO[oficioDe(e)]}. Cobra ${sueldo(nivel(v), e)} por día.`),
        ...buscan.map((t) => `${TAREAS[t].nombre}: ${TAREAS[t].que}`),
        libres > 0 ? 'Los sueldos salen de la caja cada mañana.' : l.gente.length < 2 ? 'Con un local mejor hay lugar para otra persona.' : 'El equipo está completo.',
      ], [{ texto: 'Volver', accion: () => abrir(j, v) }, ...buscan.map((t): Opcion => ({ texto: `Buscar: ${TAREAS[t].nombre.toLowerCase()}`, accion: () => elegir(j, v, t) })), ...l.gente.map((e): Opcion => ({ texto: `Hablar de ${e.nombre}`, accion: () => ficha(j, v, e, true) }))]);
    };
    const elegir = (j: Juego, v: Vivo, t: Tarea): void => {
      const { l } = v, hay = j.inventario.cuentaDe(MONEDA), opciones: Opcion[] = [], tratos: NonNullable<Dialogo['tratos']> = [];
      const nombres = Object.values(CULTURAS)[l.edad % Object.keys(CULTURAS).length]!.nombres;
      for (const e of candidatos(l.pos.join(), { nivel: 1, caja: 0, dias: 0, edad: l.edad, contrato: l.contrato, gente: l.gente }, t, nombres)) {
        const s = sueldo(nivel(v), e), sena = s * SENA, trato: Trato = { pide: [pago(sena, hay)], da: [{ signo: '☺', color: VERDE, que: e.nombre, cantidad: 1 }], detalle: `${e.nombre}: ${RASGOS[e.rasgo].dicen} ${s} por día` };
        if (hay < sena) { tratos.push(trato); continue; }
        opciones.push({ texto: 'Contratar', trato, accion: () => {
          if (conTarea(l, t) || l.gente.length >= lugares(nivel(v)) || !j.inventario.gastar(r.num(MONEDA), sena)) return;
          l.gente.push({ ...e }); l.contrato++;
          acorde(523, 659, 784);
          j.avisar(`${e.nombre} empieza hoy en ${l.nombre}. ${TAREAS[t].que}`, 6000);
          j.eventos.emitir('logro', { que: 'contratar', cosa: t });
          listo(j);
        } });
      }
      decir(j, l, [`${TAREAS[t].nombre}. ${TAREAS[t].que}`, 'Contratar cuesta dos sueldos, una sola vez. Cada dos días se presenta gente distinta.'], [{ texto: 'Volver', accion: () => personal(j, v) }, ...opciones], { tratos });
    };
    const ficha = (j: Juego, v: Vivo, e: Empleado, deCaja: boolean): void => {
      const { l } = v, t = e.puesto as Tarea, n = oficioDe(e), dichos = DICEN[t];
      if (!l.gente.includes(e)) return;
      v.salon.gesto(e, 'asiente');
      decir(j, l, [
        `${e.nombre}: «${dichos[(l.edad + e.semilla) % dichos.length]!}»`,
        `${TAREAS[t].nombre}: ${OFICIO[n]}. Cobra ${sueldo(nivel(v), e)} por día. ${RASGOS[e.rasgo].dicen}${t === 'compras' && n < DESDE.length - 1 ? ' Cuando sepa más, va a comprar más barato.' : ''}`,
      ], [{ texto: deCaja ? 'Volver' : 'Hasta luego', ...(deCaja ? { accion: () => personal(j, v) } : {}) }, { texto: 'Despedir', accion: () => decir(j, l, [`¿Despedir a ${e.nombre}?`], [{ texto: 'No, se queda', accion: () => ficha(j, v, e, deCaja) }, { texto: 'Sí, despedir', accion: () => { l.gente = l.gente.filter((x) => x !== e); listo(j); } }]) }]);
    };

    /* ---- Bloques ---- */
    const madera = { arriba: '#c39763', lado: '#9a6f45', pisada: 'madera', dureza: 0.6, choca: true } as const satisfies Partial<DefBloque>;
    r.bloque({ id: MOSTRADOR, nombre: 'Mostrador', ...madera, modelo: M.mostrador, giro: rumboFrente, miniatura: M.mostradorChico, detalle: 'Ponelo en un local cerrado y con puerta para abrir tu negocio. Clic derecho: atender y administrar', alUsar: usar });
    r.bloque({ id: 'negocio:barra', nombre: 'Barra', ...madera, modelo: M.barra, giro: () => 0, miniatura: M.barraChica, detalle: 'Al lado de un mostrador lo hace más largo' });
    r.bloque({ id: 'negocio:exhibidor', nombre: 'Exhibidor', ...madera, modelo: M.exhibidor, giro: rumboFrente, miniatura: M.exhibidorChico, detalle: 'Muestra lo que se vende. Suma en la nota de un almacén o un taller' });
    r.receta({ da: MOSTRADOR, cantidad: 1, pide: { 'base:tabla': 5, 'base:pizarra': 3 } });
    r.receta({ da: 'negocio:barra', cantidad: 2, pide: { 'base:tabla': 5, 'base:tronco': 1 } });
    r.receta({ da: 'negocio:exhibidor', cantidad: 1, pide: { 'base:tabla': 5, 'base:tronco': 2, 'base:fronda': 1 } });
    r.ficha({ id: MOSTRADOR, capitulo: 'Viajes', nombre: 'Tu negocio', objeto: MOSTRADOR, detalle: 'Un local cerrado, con puerta, lámpara y mostrador. Elegís qué vender, llenás el depósito y la gente entra, opina y paga según cómo quedó. Si atendés vos, dejan propina.', pista: 'Un mueble con campanita, para quien quiera vender' });
    r.lugar({ id: 'negocio', lista: () => vivos.filter((v) => v.l.rubro).map(({ l }) => ({ id: `negocio:${l.pos.join()}`, nombre: l.nombre, detalle: `En la caja: ${monedas(l.caja)}`, pos: l.pos, signo: 'negocio', color: VERDE, propio: true })) });
    r.nota({ id: 'negocio', renglones: (j) => vivos.flatMap(({ l, sala, salon }) => {
      if (!sala || !l.rubro || lejos(j, l.pos) > 14) return [];
      const c = salon.espera, vacio = !l.cosas.some(Boolean);
      return [{ titulo: `${l.nombre}:`, detalle: sala.falta ? porque(sala) : c?.pedido ? `${c.cuerpo.nombre} pide ${salon.que(c.pedido)}` : !l.abierto ? 'cerrado' : vacio ? 'falta mercadería en el depósito' : `hoy ${monedas(l.entro)}`, listo: !sala.falta && !vacio && !c }];
    }) });

    const manana = (j: Juego): void => {
      g.dia++;
      const dicen: string[] = [];
      for (const v of vivos) {
        const { l } = v;
        if (!l.rubro) continue;
        const entro = l.entro, m = amanecer(l, nivel(v), (id, k) => meter(l.cosas, id, k, tope));
        if (m.seFue) dicen.push(`${m.seFue.nombre} dejó ${l.nombre}: hace días que la caja no alcanza para su sueldo.`);
        else if (entro || m.sueldos) dicen.push(`${l.nombre}: ayer entraron ${monedas(entro)}${m.sueldos + m.compras ? `, y salieron ${m.sueldos + m.compras} en sueldos y mercadería` : ''}. En la caja hay ${l.caja}.`);
      }
      if (dicen.length) j.avisar(dicen.join(' '), 7000);
    };
    /** Sin su mostrador el local se guarda entero: vuelve al poner otro. */
    const faltantes = (j: Juego): void => {
      for (const v of [...vivos]) {
        const { l } = v;
        if (j.mundo.get(...l.pos) === r.num(MOSTRADOR)) continue;
        const otro = v.sala?.mostradores.find((p) => j.mundo.get(...p) === r.num(MOSTRADOR));
        if (otro) { l.pos = [...otro]; v.reloj = 0; continue; }
        soltar(j, v);
        vivos = vivos.filter((x) => x !== v);
        g.locales = g.locales.filter((x) => x !== l);
        if (!l.rubro) continue;
        g.guardados.push(l);
        j.avisar(`${l.nombre} cerró, pero no se pierde nada: la caja, el depósito y las opiniones vuelven con el próximo mostrador que pongas y uses.`, 6500);
        listo(j);
      }
    };
    const colgar = (j: Juego, v: Vivo, dt: number): void => {
      const { l, sala } = v, f = sala && !sala.falta ? frente(j.mundo, sala) : null;
      if (!f) return cerrarCartel(j, v);
      const donde = `${f.pos.join()}:${f.mira.join()}`;
      if (v.cartel?.donde !== donde) {
        cerrarCartel(j, v);
        const dibujo = new Cartel(f.pos, f.mira), { x, y, z } = dibujo.objeto.position, centro: Vec3 = [x, y, z];
        v.cartel = { dibujo, donde, charla: { radio: 0.45, get nombre() { return l.nombre; }, rotulo: 'Administrar', centro: () => centro, alUsar: (q) => { revisar(q, v); abrir(q, v); } } };
        j.render.objetos.add(dibujo.objeto);
        j.interactuables.add(v.cartel.charla);
      }
      v.cartel.dibujo.escribir(l.nombre, l.abierto ? estrellitas(l.fama) : 'CERRADO', l.abierto ? '#3f7a5c' : '#7a5a4a');
      v.cartel.dibujo.actualizar(dt, !!l.caja);
    };

    r.sistema({
      id: 'negocio',
      guardar: () => g,
      cargar(_, d) { g = { ...vacio(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = vacio();
        cargado = false;
        for (const v of vivos) soltar(j, v);
        // Lo que ya no existe porque se sacó un paquete no se vende.
        g.locales = g.locales.map((l) => ({ ...nuevo(l.pos), ...l, cosas: nuevo(l.pos).cosas.map((_, i) => { const c = l.cosas?.[i]; return c && existe(c[0]) ? c : null; }) }));
        juego = j; antes = j.hora; vivos = g.locales.map(revivir);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('mundo:listo', () => {
          const p = j.datos.pueblo as Puente | undefined;
          p?.pasan.push(() => vivos.flatMap((v) => v.salon.cuerpos));
          // A alguien del pueblo se lo atiende también hablándole.
          p?.charla.push((q, d) => vivos.flatMap((v) => (v.salon.espera?.cuerpo.vecino?.datos === d ? [{ texto: `Atender: ${v.salon.que(v.salon.espera.pedido!)}`, accion: () => { v.salon.atender(q, v.sala); } }] : [])));
        });
        const pronto = ({ pos }: { pos: Vec3 }) => { for (const v of vivos) if (Math.hypot(pos[0] - v.l.pos[0], pos[2] - v.l.pos[2]) < 24) v.reloj = Math.min(v.reloj, 0.3); };
        j.eventos.on('bloque:poner', pronto);
        j.eventos.on('bloque:romper', pronto);
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) manana(j);
        antes = j.hora;
        faltantes(j);
        for (const v of vivos) {
          if (!v.l.rubro) continue;
          const cerca = lejos(j, v.l.pos) < CERCA;
          // De lejos nada cambia: alcanza con haberlo mirado una vez.
          if ((v.reloj -= dt) <= 0 && (cerca || !v.sala)) revisar(j, v);
          v.salon.actualizar(j, v.sala, cerca, dt);
          if (cerca) colgar(j, v, dt); else cerrarCartel(j, v);
        }
      },
    });
  },
} satisfies Paquete;
