import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import { Perseguidor } from '../bandos/persigue';
import { CULTURAS, habla } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { type Cual, DOMINIOS, type Reino } from '../cosido/dominios';
import { type Cosido, HILO } from '../cosido/tejido';
import { Guardia } from '../guardias/guardia';
import { ademas, rehacer } from '../habilidades/ramas';
import { CARESTIA, conquistaDe } from '../conquista/reglas';
import { fronterasDe } from '../fronteras/reglas';
import type { PuenteMapa } from '../mapa';
import { Parada } from '../trabajos/dibujo';
import { claveDe, type Poblado } from '../vecindad/trazado';
import { Arco } from './dibujo';
import { armar, MOLESTA, RECIBE, tituloDe, VALE } from './encargos';
import { aDe, abrirPaso, amanecer, amigoDe, charlas, colorDe, comoDe, conDe, DEJAR, DONES, enFrase, FARO, hayTregua, jurar, leer, mover, nivelDe, nombreDe, nuevo, PACES, pacesDe, pactarTregua, precioCon, pueden, RIVALIDADES, rivalDe, romper, siguiente, TODOS, TRAE, TRAICION, TRAIDO, trabaDe, TREGUA, type SenoresVivos } from './reglas';
import { costureraDe } from '../costurera/reglas';
import { genteDe } from './ropa';
import { VOCES } from './textos';
import { trazar, type Trazado, USA } from './trazado';

const MONEDA = 'base:moneda', META = 'senores:encargo', ENCENDIDO = 'faros:encendido', CENTRO = 'Quien manda';
type Opciones = Dialogo['opciones'];
/** Metros a los que se ve a un señor, a los que está quien juega de un pendón, y a los que se cruza un paso. */
const SE_VE = 58, ATA = 1.9, CRUZA = 0.85, SALE = 1.7;
/** Segundos en un dominio enemigo antes de que salga la patrulla, y lo más que cobra. */
const LLEGA = 22, PEAJE = 12;
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));

/** Los señores de los dominios: encargos, alianzas, rivales, treguas y los pasos que abre cada faro. Sólo en el Mundo Cosido. */
export default {
  id: 'senores',
  requiere: ['base', 'cosido', 'faros'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, juego: Juego | null = null, espera = 0, enemigo = LLEGA, donde: Reino | null = null, pisa = '';
    let sede: { d: Cual; cuerpo: Guardia; charla: Interactuable } | null = null, marca: Parada | null = null, patrulla: Perseguidor | null = null;
    let arcos: { d: Cual; en: 'casa' | 'faro'; arco: Arco; a: Vec3; charla: Interactuable }[] = [];
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined)), trazado = (j: Juego): Trazado => (j.datos.senores as Trazado | undefined) ?? { sedes: {}, pasos: [] };
    const ciudadDe = (j: Juego, d: Cual): Ciudad | undefined => { const id = DOMINIOS.find((x) => x.id === d)!.ciudad; return id ? ((j.datos.ciudades as Ciudad[] | undefined) ?? []).find((c) => c.cultura === id) : undefined; };
    /** En una partida de antes, donde ya se había construido no hay ciudad: queda sólo quien manda. */
    const falta = (j: Juego, c: Ciudad): boolean => !((j.datos.vecindad as Poblado[] | undefined) ?? []).some((t) => claveDe(t) === c.clave);
    const enPie = (j: Juego, [x, , z]: Vec3): Vec3 => [x, j.mundo.cima(x, z) + 1, z];
    /** Quienes no viven en una ciudad: hay que dibujarlos acá. */
    const solos = (j: Juego): [Cual, Vec3][] => [...(Object.entries(trazado(j).sedes) as [Cual, Vec3][]), ...TODOS.flatMap((d): [Cual, Vec3][] => { const c = genteDe(d) && ciudadDe(j, d); return c && falta(j, c) ? [[d, enPie(j, c.centro)]] : []; })];
    /** Dónde está cada señor, o null si en este mundo no entró. */
    const sitio = (j: Juego, d: Cual): Vec3 | null => { const c = ciudadDe(j, d); return c ? (falta(j, c) ? enPie(j, c.centro) : Object.entries(c.lugares).find(([k]) => k === CULTURAS[c.cultura]!.roles.find((x) => x.id === 'custodia')?.puesto)?.[1][0] ?? c.centro) : trazado(j).sedes[d] ?? null; };
    const quien = (d: Cual): string => VOCES[d].nombre ?? VOCES[d].titulo.replace(/^./, (l) => l.toUpperCase());
    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };

    /** Hace algo que mueve la confianza y cuenta lo que cambió. */
    const mirando = (j: Juego, hacer: () => void): void => {
      const era = TODOS.map((d) => nivelDe(g, d)), tenia = [...g.pactos];
      hacer();
      const l = TODOS.flatMap((d, i) => { const n = nivelDe(g, d); return n === era[i] ? [] : [`${nombreDe(d)}: ${comoDe(n).toLowerCase()}`]; }), caen = tenia.filter((d) => !g.pactos.includes(d));
      if (l.length) j.avisar(`${caen.length ? `Se rompió tu alianza con ${caen.map(enFrase).join(' y ')}. ` : ''}Cambió cómo te ven. ${l.join('. ')}.`, 7000);
      rehacer(j.dotes);
    };
    const don = (d: Parameters<Parameters<typeof ademas.add>[0]>[0]): void => { if (juego && cosido(juego) && !juego.creativo) for (const p of g.pactos) DONES[p]?.da(d); };
    ademas.add(don);

    /* ---- El encargo ---- */
    const meta = (j: Juego): Lugar | null => {
      const e = g.encargo;
      if (!e) return null;
      const pendon = e.clase === 'pendon' && !e.hecho, a = pendon ? e.a! : e.clase === 'carta' ? e.a! : e.de, pos = pendon ? e.punto! : sitio(j, a);
      return pos ? { id: META, nombre: tituloDe(e), detalle: pendon ? 'Atalo sobre la puntada' : `Hablá con ${quien(a)}`, pos, signo: 'mision', color: colorDe(e.de), propio: true } : null;
    };
    const seguir = (j: Juego): void => { const l = meta(j); if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); };
    const marcar = (j: Juego): void => {
      const e = g.encargo, p = e?.clase === 'pendon' && !e.hecho ? e.punto! : null;
      if (marca && marca.pos.join() === p?.join()) return;
      if (marca) { j.render.objetos.remove(marca.objeto); marca = null; }
      if (p) { marca = new Parada(p, false, 1.3); j.render.objetos.add(marca.objeto); }
    };
    const cobrar = (j: Juego, paga: number): void => { j.inventario.sumar(r.num(MONEDA), paga); acorde(659, 784, 988); j.eventos.emitir('experiencia', { puntos: 12 }); };
    const atar = (j: Juego): void => {
      const e = g.encargo;
      if (e?.clase !== 'pendon' || e.hecho || !e.punto || plano([e.punto[0] + 0.5, 0, e.punto[2] + 0.5], j.jugador.pos) > ATA || Math.abs(e.punto[1] - j.jugador.pos[1]) > 2.2) return;
      e.hecho = true;
      j.render.particulas.estallar([e.punto[0], e.punto[1] + 1, e.punto[2]], { arriba: colorDe(e.de), lado: '#c9463d' }, 40);
      acorde(523, 659, 880);
      mirando(j, () => mover(g, e.a!, MOLESTA, false));
      j.avisar(`Ataste el pendón ${conDe(e.de)}. Se ve desde lejos, que es la idea. Volvé a contarlo.`, 6000);
      marcar(j); seguir(j); listo(j);
    };

    /* ---- Las charlas ---- */
    const decir = (j: Juego, d: Cual, nombre: string, parrafos: string[], opciones: Opciones): void => {
      const s = siguiente(g, d), n = nivelDe(g, d);
      j.hablar({ nombre, oficio: `${VOCES[d].titulo} · ${comoDe(n).toLowerCase()}`, color: colorDe(d), parrafos: parrafos.filter(Boolean), opciones, avance: { texto: s === null ? `Confianza: ${g.puntos[d]}` : `Confianza: ${g.puntos[d]} de ${s}`, parte: Math.max(0, Math.min(1, (g.puntos[d] + 50) / 95)) } });
    };
    const mapa = (j: Juego, d: Cual, nombre: string, volver: () => void): void => decir(j, d, nombre, (cosido(j)?.tela.dominios ?? []).map(({ id: x }) => {
      const rival = rivalDe(x), amigo = amigoDe(x);
      return `${nombreDe(x)}: ${comoDe(nivelDe(g, x)).toLowerCase()} (${g.puntos[x]}).${rival ? ` Con ${enFrase(amigo!)}, contra ${enFrase(rival)}${hayTregua(g, x) ? ', en tregua' : ''}.` : ' No toma partido.'}`;
    }), [{ texto: 'Volver', accion: volver }]);
    const pedir = (j: Juego, d: Cual, nombre: string, volver: () => void): void => {
      const v = VOCES[d], no = (t: string) => decir(j, d, nombre, [t], [{ texto: 'Entiendo', accion: volver }]), c = cosido(j);
      if (nivelDe(g, d) === -2) return no('«A vos no te confío ni el clima. Hacé las paces primero.»');
      if (g.encargo) return no(g.encargo.de === d ? '«Lo que te pedí sigue esperando.»' : `«Todavía tenés algo pendiente con ${enFrase(g.encargo.de)}. De a una cosa.»`);
      if (g.pidieron.includes(d)) return no('«Por hoy no hace falta nada más. Mañana, seguro.»');
      const e = c && armar(g, d, j.mundo, c, (j.datos.puntadas as { x: number; y: number; z: number }[] | undefined) ?? [], (x) => !!sitio(j, x), (id) => r.existe(id), Math.random);
      if (!e) return no('«Hoy no se me ocurre nada. Disfrutalo.»');
      const que = e.pide ? `${e.pide.cantidad} de ${r.def(r.num(e.pide.id)).nombre.toLowerCase()}` : '', rival = rivalDe(d), queda = !!rival && !hayTregua(g, d);
      decir(j, d, nombre, [`«${v[e.clase === 'traer' ? 'trae' : e.clase]}»`, `${tituloDe(e)}.${que ? ` Hacen falta ${que}.` : ''} Paga ${monedas(e.paga)}.`, queda ? `Cumplir le va a molestar ${aDe(rival)}.` : ''], [{ texto: 'Ahora no', accion: volver }, { texto: 'Me ocupo', accion: () => {
        g.encargo = e; g.pidieron.push(d);
        acorde(523, 784); marcar(j); seguir(j); listo(j);
      } }]);
    };
    /** Lo que se puede cerrar hablando con este señor. */
    const entregas = (j: Juego, d: Cual, nombre: string): Opciones => {
      const e = g.encargo, v = VOCES[d], cierra = (texto: string, hacer: () => void, paga: number): void => {
        if (g.encargo !== e) return;
        g.encargo = null; marcar(j);
        cobrar(j, paga); mirando(j, hacer); listo(j);
        decir(j, d, nombre, [`«${texto}»`, `Te da ${monedas(paga)}.`], [{ texto: 'Hasta la próxima' }]);
      };
      if (!e) return [];
      if (e.clase === 'traer' && e.de === d && e.pide) {
        const { id, cantidad } = e.pide, hay = j.inventario.cuentaDe(id), cosa = r.def(r.num(id)).nombre.toLowerCase();
        return [{ texto: `Entregar ${cantidad} de ${cosa}`, ...(hay < cantidad ? { apagada: `Tenés ${hay} de ${cantidad}` } : {}), accion: () => { if (g.encargo === e && j.inventario.gastar(r.num(id), cantidad)) cierra(v.gracias, () => mover(g, d, VALE.traer), e.paga); } }];
      }
      if (e.clase === 'pendon' && e.de === d && e.hecho) return [{ texto: 'Contarle del pendón', accion: () => cierra(v.gracias, () => mover(g, d, VALE.pendon), e.paga) }];
      if (e.clase !== 'carta') return [];
      if (e.a === d) return [{ texto: 'Entregar la carta', accion: () => cierra(v.recibe, () => { mover(g, e.de, VALE.carta); mover(g, d, RECIBE, false); }, e.paga) }];
      if (rivalDe(e.de) !== d) return [];
      return [{ texto: `Mostrarle la carta ${conDe(e.de)}`, accion: () => decir(j, d, nombre, [`«¿Correo ${conDe(e.de)}? Te doy ${monedas(e.paga + 15)} por leerlo primero.»`, `${nombreDe(e.de)} se va a enterar, y no lo olvida rápido.`], [
        { texto: 'No, va cerrada' },
        { texto: `Venderla por ${monedas(e.paga + 15)}`, accion: () => cierra('Qué interesante. Vos y yo nunca hablamos.', () => { mover(g, e.de, TRAICION, false); mover(g, d, TRAIDO, false); }, e.paga + 15) },
      ]) }];
    };
    const abrir = (j: Juego, d: Cual, nombre: string): void => {
      const volver = () => abrir(j, d, nombre), v = VOCES[d], n = nivelDe(g, d), oro = j.inventario.cuentaDe(MONEDA), rival = rivalDe(d), traba = trabaDe(g, d), regalo = DONES[d], cuesta = pacesDe(n), e = g.encargo, tregua = hayTregua(g, d);
      if (!g.conocidos.includes(d)) { g.conocidos.push(d); j.eventos.emitir('experiencia', { puntos: 15 }); listo(j); }
      decir(j, d, nombre, [`«${v.saluda[n === 3 ? 3 : n > 0 ? 2 : n === 0 ? 1 : 0]}»`, v.faro && g.pasos.includes(d) && n >= 0 && n < 3 ? `«${v.faro}»` : v.delRival && !tregua && n >= 0 ? `«${v.delRival}»` : tregua ? `Hay tregua con ${enFrase(rival!)}.` : '', TRAE[n + 2] ? `${TRAE[n + 2]!}.` : '', n === 3 && regalo ? `${regalo.nombre}: ${regalo.que}.` : ''], [
        { texto: 'Hasta luego' },
        ...entregas(j, d, nombre),
        ...(e ? [] : [{ texto: '¿Hace falta algo?', accion: () => pedir(j, d, nombre, volver) }]),
        ...(n === 3 && v.da.some(([id]) => r.existe(id)) ? [{ texto: 'Recibir el tributo de hoy', ...(g.cobrados.includes(d) ? { apagada: 'Ya te lo dieron. Mañana hay más' } : {}), accion: () => {
          if (g.cobrados.includes(d)) return;
          g.cobrados.push(d);
          const l = v.da.filter(([id]) => r.existe(id));
          for (const [id, k] of l) j.inventario.sumar(r.num(id), k);
          acorde(784, 988); listo(j);
          decir(j, d, nombre, [`«${v.tributo}»`, `Te da ${l.map(([id, k]) => `${k} de ${r.def(r.num(id)).nombre.toLowerCase()}`).join(' y ')}.`], [{ texto: 'Gracias', accion: volver }]);
        } }] : []),
        ...(rival && n !== 3 && n >= 0 ? [{ texto: 'Jurar una alianza', ...(traba ? { apagada: traba } : {}), accion: () => decir(j, d, nombre, [`Una alianza da el don ${conDe(d)}: ${regalo!.que}. También un tributo por día y sus mejores precios.`, tregua ? 'Con la tregua, a su rival no le importa.' : `Mientras dure, no se puede jurar con ${enFrase(rival)}, y no le va a gustar.`, 'Si después la rompés, te cierran la puerta.'], [{ texto: 'Lo pienso', accion: volver }, { texto: 'Juro', accion: () => {
          let va = false;
          mirando(j, () => { va = jurar(g, d); });
          if (!va) return volver();
          acorde(392, 523, 659, 784);
          j.eventos.emitir('experiencia', { puntos: 40 });
          j.render.particulas.estallar([j.jugador.pos[0] - 0.5, j.jugador.pos[1] + 1, j.jugador.pos[2] - 0.5], { arriba: colorDe(d), lado: '#c9463d' }, 50);
          listo(j);
          decir(j, d, nombre, [`«${v.jura}»`, `Tenés el don ${regalo!.nombre}: ${regalo!.que}.`], [{ texto: 'Que así sea' }]);
        } }]) }] : []),
        ...(d === 'costura' ? RIVALIDADES.filter((p) => pueden(g, p)).map((p) => ({ texto: `Sentar a la mesa ${aDe(p.a)} y ${enFrase(p.b)}`, ...(oro < TREGUA ? { apagada: `La cena cuesta ${monedas(TREGUA)}, y tenés ${oro}` } : {}), accion: () => decir(j, d, nombre, [`«Los dos te abren la puerta. Eso no pasa seguido. Pongo la mesa, vos ponés ${monedas(TREGUA)}, y que nadie elija la silla.»`, 'Con una tregua, ayudar a uno ya no enoja al otro, y podés jurar con los dos.'], [{ texto: 'Todavía no', accion: volver }, { texto: `Pagar la cena (${monedas(TREGUA)})`, accion: () => {
          if (!pueden(g, p) || !j.inventario.gastar(r.num(MONEDA), TREGUA)) return;
          mirando(j, () => pactarTregua(g, p));
          acorde(392, 494, 587, 784, 988); j.eventos.emitir('experiencia', { puntos: 60 }); listo(j);
          decir(j, d, nombre, ['«Comieron callados, se pasaron la sal y nadie tiró un plato. Es la mejor tregua que vi.»', `Hay tregua entre ${enFrase(p.a)} y ${enFrase(p.b)}.`], [{ texto: '¡Salud!' }]);
        } }]) })) : []),
        ...(n < 0 ? [{ texto: `Hacer las paces (${monedas(cuesta)})`, ...(oro < cuesta ? { apagada: `Te faltan ${monedas(cuesta - oro)}` } : {}), accion: () => { if (nivelDe(g, d) >= 0 || !j.inventario.gastar(r.num(MONEDA), cuesta)) return; mirando(j, () => mover(g, d, PACES - g.puntos[d], false)); listo(j); volver(); } }] : []),
        ...(e?.de === d ? [{ texto: 'No voy a poder con lo que me pediste', accion: () => { g.encargo = null; marcar(j); mirando(j, () => mover(g, d, DEJAR, false)); listo(j); volver(); } }] : []),
        ...(n === 3 ? [{ texto: 'Romper la alianza', accion: () => decir(j, d, nombre, ['¿Romper la alianza? Perdés su don y su confianza, y su amigo también se entera.'], [{ texto: 'No, sigue en pie', accion: volver }, { texto: 'Romperla', accion: () => { mirando(j, () => romper(g, d)); acorde(330, 262, 196); listo(j); decir(j, d, nombre, [`«${v.rompe}»`], [{ texto: 'Irme' }]); } }]) }] : []),
        ...[...charlas].flatMap((f) => f(j, d, nombre, volver)),
        { texto: '¿Quién está con quién?', accion: () => mapa(j, d, nombre, volver) },
      ]);
    };
    habla.de = (j, cultura, h) => {
      const d = h.rol.id === 'custodia' && !j.creativo && cosido(j) ? DOMINIOS.find((x) => x.ciudad === cultura) : undefined;
      return d ? { opciones: [{ texto: `Hablar ${conDe(d.id)}`, accion: () => abrir(j, d.id, h.nombre) }] } : {};
    };

    /* ---- Quien está en su sede ---- */
    const sacar = (j: Juego): void => { if (!sede) return; sede.cuerpo.liberar(); j.interactuables.delete(sede.charla); sede = null; };
    const ver = (j: Juego, dt: number): void => {
      const afuera = costureraDe(j)?.deFiesta;
      if (afuera && sede) sacar(j);
      if (afuera) return;
      if (sede) { sede.cuerpo.actualizar(dt, 0, true); if (plano(sede.cuerpo.pos, j.jugador.pos) > SE_VE + 12) sacar(j); return; }
      const hay = solos(j).find(([, p]) => plano(p, j.jugador.pos) < SE_VE), gente = hay && genteDe(hay[0]);
      if (!hay || !gente) return;
      const [d, [x, y, z]] = hay, nombre = quien(d), cuerpo = new Guardia(j, { cultura: '' }, 300 + TODOS.indexOf(d), [x + 0.5, y, z + 0.5], gente.roles[0], gente);
      cuerpo.soltarFarol(); cuerpo.mirar([x + 0.5, y, z + 5]);
      const charla: Interactuable = { radio: 0.75, nombre, rotulo: `Hablar con ${nombre}`, centro: () => [cuerpo.pos[0], cuerpo.pos[1] + 1, cuerpo.pos[2]], alUsar: (q) => { cuerpo.mirar(q.jugador.pos); if (q.creativo) q.avisar(`${nombre} te saluda con la cabeza.`, 2500); else abrir(q, d, nombre); } };
      j.interactuables.add(charla);
      sede = { d, cuerpo, charla };
    };

    /* ---- La patrulla ---- */
    const soltar = (): void => { patrulla?.liberar(); patrulla = null; };
    const vigilar = (j: Juego, dt: number, c: Cosido): void => {
      if (patrulla) { patrulla.actualizar(dt); if (patrulla.acabo) soltar(); return; }
      const [x, , z] = j.jugador.pos, en = conquistaDe(j)?.en(x, z), d = en?.dueno ?? c.dominioEn(x, z)?.id ?? null;
      if (d !== donde) { donde = d; enemigo = LLEGA; }
      if (!d || d === 'propio' || nivelDe(g, d) !== -2 || g.salieron.includes(d) || j.jugador.montura || j.soloCubre || fronterasDe(j)?.pelea || (enemigo -= dt) > 0) return;
      enemigo = 6;
      const p = Perseguidor.sitio(j, Math.random), v = VOCES[d].patrulla, suya = genteDe(d) ?? undefined, cultura = DOMINIOS.find((q) => q.id === d)!.ciudad ?? '';
      if (!p || !v.nombre) return;
      g.salieron.push(d);
      patrulla = new Perseguidor(j, { cultura }, 'patrulla', p, {
        toca() {
          const n = Math.min(PEAJE, j.inventario.cuentaDe(MONEDA));
          if (n) j.inventario.gastar(r.num(MONEDA), n);
          sonar({ tono: 300, hasta: 180, dura: 0.25, onda: 'square', volumen: 0.05 });
          j.avisar(`«${v.dice}» ${n ? `Te cobró ${monedas(n)} de peaje.` : 'No tenías nada para el peaje, y le dio pena.'} Con ${enFrase(d)} se pueden hacer las paces.`, 6000);
          listo(j);
          return 0;
        },
        devuelve() {}, fin() { j.avisar('La patrulla se cansó de seguirte.', 3500); },
      }, { nombre: v.nombre, color: colorDe(d), semilla: 611 + TODOS.indexOf(d), ...(suya ? { suya } : {}), frena: `«${v.dice}»` });
      j.avisar(`Te vieron en ${en && en.casa !== d ? `${en.nombre}, que ahora es ${conDe(d)}` : enFrase(d)}. Viene una patrulla: salí corriendo o pagá el peaje.`, 5000);
    };

    /* ---- Los pasos ---- */
    const cruzar = (j: Juego, a: Vec3, clave: string): void => {
      if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
      const nube = ([x, y, z]: Readonly<Vec3>) => j.render.particulas.estallar([x - 0.5, y + 0.9, z - 0.5], { arriba: '#c9463d', lado: '#ffe3a6' }, 30);
      nube(j.jugador.pos);
      j.jugador.pos = [a[0] + 0.5, a[1] + 0.01, a[2] + 0.5];
      j.jugador.vel = [0, 0, 0];
      j.jugador.liberar(j.mundo);
      pisa = clave;
      nube(j.jugador.pos);
      [330, 494, 659].forEach((tono, i) => sonar({ tono, hasta: tono * 1.5, dura: 0.5, onda: 'sine', volumen: 0.08, demora: i * 0.07 }));
      j.guardar();
    };
    const poner = (j: Juego): void => {
      for (const p of trazado(j).pasos) for (const en of ['casa', 'faro'] as const) {
        const pos = en === 'casa' ? p.casa : p.alla, otro = en === 'casa' ? p.alla : p.casa, d = p.dominio, arco = new Arco(pos, en === 'casa' ? p.miraCasa : p.faro, colorDe(d), g.pasos.includes(d)), otra = `${d}:${en === 'casa' ? 'faro' : 'casa'}`;
        const charla: Interactuable = { radio: 1.2, nombre: en === 'casa' ? `Paso ${aDe(d)}` : 'Paso a casa', rotulo: en === 'casa' ? `Paso ${aDe(d)}` : 'Paso a casa', centro: () => [pos[0] + 0.5, pos[1] + 1.3, pos[2] + 0.5], alUsar: (q) => { if (arco.abierto) cruzar(q, otro, otra); else q.avisar(`Está cosido. Se abre al encender el faro ${conDe(d)}.`, 4000); } };
        j.render.objetos.add(arco.objeto); j.interactuables.add(charla);
        arcos.push({ d, en, arco, a: otro, charla });
      }
    };
    /** Un faro que ya estaba encendido abre el paso sin festejo. */
    const revisar = (j: Juego, callado: boolean): void => {
      for (const p of trazado(j).pasos) {
        if (g.pasos.includes(p.dominio) || !j.esBloque(p.faro, ENCENDIDO)) continue;
        if (callado || j.creativo) g.pasos.push(p.dominio);
        else {
          mirando(j, () => abrirPaso(g, p.dominio));
          acorde(392, 494, 587, 784, 988);
          j.avisar(`Se aflojó una costura: hay un paso abierto entre tu casa y el faro ${conDe(p.dominio)}. Confianza: +${FARO}.`, 8000);
          listo(j);
        }
        for (const x of arcos) if (x.d === p.dominio) x.arco.abierto = true;
      }
    };
    const andar = (j: Juego): void => {
      const [x, y, z] = j.jugador.pos, cerca = (a: Arco) => (Math.abs(a.pos[1] - y) < 1.8 ? Math.hypot(a.pos[0] + 0.5 - x, a.pos[2] + 0.5 - z) : 99);
      if (pisa) { const k = arcos.find((q) => `${q.d}:${q.en}` === pisa); if (!k || cerca(k.arco) > SALE) pisa = ''; return; }
      const k = arcos.find((q) => q.arco.abierto && cerca(q.arco) < CRUZA);
      if (k && !j.jugador.montura) cruzar(j, k.a, `${k.d}:${k.en === 'casa' ? 'faro' : 'casa'}`);
    };

    if (USA.every((id) => r.existe(id))) r.etapa({ id: 'senores', orden: 165, cosido: 'solo', generar: trazar });
    r.nota({ id: 'senores', renglones: (j) => { const e = cosido(j) && g.encargo; return e ? [{ titulo: tituloDe(e), detalle: e.clase === 'traer' && e.pide ? `${Math.min(e.pide.cantidad, j.inventario.cuentaDe(e.pide.id))} de ${e.pide.cantidad}, para ${quien(e.de)}` : e.clase === 'carta' ? `llevásela a ${quien(e.a!)}` : e.hecho ? `contáselo a ${quien(e.de)}` : 'seguí la marca', listo: e.clase === 'traer' && e.pide ? j.inventario.cuentaDe(e.pide.id) >= e.pide.cantidad : !!e.hecho }] : []; } });
    r.lugar({ id: 'senores', lista: (j) => {
      if (!cosido(j)) return [];
      const m = meta(j);
      return [...(m ? [m] : []),
        ...TODOS.flatMap((d): Lugar[] => { const pos = sitio(j, d); return pos ? [{ id: `senor:${d}`, nombre: VOCES[d].nombre ?? `${CENTRO} en ${enFrase(d)}`, detalle: `${nombreDe(d)}. Te ven así: ${comoDe(nivelDe(g, d)).toLowerCase()}`, pos, signo: 'fortaleza', color: colorDe(d), cerca: 30, importante: true, ...(g.conocidos.includes(d) ? { propio: true } : {}) }] : []; }),
        ...arcos.filter((x) => x.arco.abierto).map((x): Lugar => ({ id: `paso:${x.d}:${x.en}`, nombre: x.en === 'casa' ? `Paso ${aDe(x.d)}` : 'Paso a casa', pos: x.arco.pos, signo: 'teletransporte', color: colorDe(x.d), propio: true }))];
    } });
    r.ficha({ id: 'senores', cosido: true, capitulo: 'Pueblos', nombre: 'Los señores', objeto: HILO, detalle: 'Cada dominio tiene quien lo manda. La Corona y Escarcha están enfrentadas con Voltaje y Cañón Rojo; la Selva y los Palmares, con Noche Larga y Tinta; y en los mundos de trece dominios, Umbría y Tierra Brasa, con Valle Cerezo y Prisma. Con encargos se gana confianza, y con confianza se jura una alianza, que trae un don. Retal, en La Costura, puede sentar a dos rivales a la misma mesa.', pista: 'Juntá un pedazo del hilo que cose el mundo.' });

    r.sistema({
      id: 'senores',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        const estrena = !cargado;
        if (estrena) g = nuevo();
        cargado = false;
        juego = j; antes = j.hora; espera = 0; enemigo = LLEGA; donde = null; pisa = '';
        // Lo dibujado se fue con el mundo anterior.
        sede = null; marca = null; patrulla = null; arcos = [];
        if (cosido(j)) j.datos.senoresVivos = { nivel: (d) => (d === 'propio' ? 3 : nivelDe(g, d)), precio: (n) => { const [x, , z] = j.jugador.pos, d = j.creativo ? undefined : cosido(j)?.dominioEn(x, z)?.id, q = d && conquistaDe(j)?.en(x, z); if (!d) return n; const p = precioCon(n, q?.dueno === 'propio' ? 3 : nivelDe(g, q ? q.dueno : d)); return q && q.caliente && p > 0 ? Math.max(p + 1, Math.round(p * CARESTIA)) : p; }, puntos: (d) => (d === 'propio' ? 100 : g.puntos[d]), tregua: (d) => d !== 'propio' && hayTregua(g, d), conoce: (d) => d === 'propio' || g.conocidos.includes(d), mover: (d, n, corre = true) => { if (d === 'propio') return; mirando(j, () => mover(g, d, n, corre)); listo(j); }, sitio: (d) => (d === 'propio' ? null : sitio(j, d)), nombre: quien, pasos: () => [trazado(j).pasos.filter((p) => g.pasos.includes(p.dominio)).length, trazado(j).pasos.length], pactar: () => { g.treguas = RIVALIDADES.filter((p) => sitio(j, p.a) && sitio(j, p.b)).map((p) => p.id); listo(j); } } satisfies SenoresVivos;
        else delete j.datos.senoresVivos;
        rehacer(j.dotes);
        if (!cosido(j)) return;
        poner(j);
        revisar(j, estrena);
        const [x, , z] = j.jugador.pos, en = arcos.find((q) => Math.hypot(q.arco.pos[0] + 0.5 - x, q.arco.pos[2] + 0.5 - z) < SALE);
        if (en) pisa = `${en.d}:${en.en}`;
      },
      actualizar(j, dt) {
        const c = cosido(j);
        if (j.hora < antes - 0.5) amanecer(g);
        antes = j.hora;
        if (!c) { sacar(j); soltar(); return; }
        for (const x of arcos) x.arco.actualizar(dt);
        andar(j);
        ver(j, dt);
        if ((espera -= dt) <= 0) { espera = 0.5; revisar(j, false); }
        if (j.creativo) { soltar(); return; }
        marcar(j); marca?.actualizar(dt);
        atar(j);
        if (j.estado === 'juego') vigilar(j, dt, c);
      },
    });
  },
} satisfies Paquete;
