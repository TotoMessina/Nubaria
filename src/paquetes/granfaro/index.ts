import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import type { Hueco } from '../../motor/ventana';
import { Haces, maqueta, maquetaChica, mesa, mesaChica, pasarela, pasarelaChica } from './dibujo';
import { ETAPAS, Obra, type Guardado } from './etapas';
import { type Celda, etapa as celdasDe, LUGAR_LUZ, LUGAR_MESA, LUZ, MESA, PASARELA } from './plano';
import { entrada, levantar, type Lugares, mudar, pisado, type Sitio } from './trazado';

const MAQUETA = 'granfaro:maqueta', MONEDA = 'base:moneda', ENCENDIDO = 'faros:encendido';
/** Segundos entre capa y capa al levantarse, metros a los que se anuncia, y experiencia por etapa. */
const CAPA = 0.4, LLEGA = 22, PUNTOS = 50;
const RUMBOS = ['este', 'sudeste', 'sur', 'sudoeste', 'oeste', 'noroeste', 'norte', 'noreste'];

/** Un faro enorme en ruinas que se repara por etapas, con materiales de todas las islas. */
export default {
  id: 'granfaro',
  requiere: ['base', 'archipielago', 'formas'],
  instalar(r) {
    let obra = new Obra(), guardado: (Partial<Guardado> & { visto?: boolean; lugar?: number }) | undefined, visto = false, lugar = 0, haces: Haces | null = null, capas: Celda[][] = [], reloj = 0;
    const existe = (id: string) => r.existe(id), llamadores: Interactuable[] = [];
    const sitioDe = (j: Juego) => (j.datos.granfaro as Lugares | undefined)?.sitios[lugar];
    const en = ({ centro: [x, y, z] }: Sitio, [a, b, c]: Vec3): Vec3 => [x + a, y + b, z + c];

    /* ---- Levantar una etapa ---- */
    const ponerCapa = (j: Juego, s: Sitio, capa: readonly Celda[]): void => {
      const m = j.mundo;
      for (const [x, y, z, id] of capa) {
        const p = en(s, [x, y, z]), hay = m.get(...p), va = id ? r.num(id) : 0;
        if (hay === va) continue;
        // Lo que puso quien juega no se pierde: cae al piso.
        if (hay && m.cambios.has(m.indice(...p)) && !m.liquido(...p)) j.romper({ pos: p, num: hay }, true);
        m.cambiar(...p, va);
      }
      j.jugador.liberar(m);
    };
    const enCapas = (n: number): Celda[][] => {
      const l = new Map<number, Celda[]>();
      for (const c of celdasDe(n, existe)) l.set(c[1], [...(l.get(c[1]) ?? []), c]);
      return [...l.values()];
    };
    const empezar = (j: Juego): void => {
      if (!obra.avanzar()) return;
      capas = enCapas(obra.etapa - 1);
      reloj = 0;
      if (j.estado !== 'juego') j.ir('juego');
      j.guardar();
    };
    const terminar = (j: Juego): void => {
      const e = ETAPAS[obra.etapa - 1]!;
      obra.alza = false;
      j.inventario.sumar(r.num(MONEDA), e.premio);
      if (e.corazon) j.sumarCorazon();
      j.eventos.emitir('experiencia', { puntos: PUNTOS });
      if (obra.terminada) j.inventario.sumar(r.num(MAQUETA), 1);
      (obra.terminada ? [262, 392, 523, 659, 784, 1046, 1318] : [392, 523, 659, 784]).forEach((tono, i) => sonar({ tono, dura: 0.8, onda: 'triangle', volumen: 0.1, demora: i * 0.14 }));
      j.avisar(`${e.hecha} Te llevás ${obra.terminada ? `${e.premio} monedas, un corazón más y una maqueta del faro` : `${e.premio} monedas${e.corazon ? ' y un corazón más' : ''}`}.`, obra.terminada ? 11000 : 7000);
      alumbrar(j);
      j.guardar();
    };
    const alumbrar = (j: Juego): void => {
      const s = sitioDe(j);
      if (haces) { j.render.objetos.remove(haces.objeto); haces.liberar(); haces = null; }
      for (const l of llamadores.splice(0)) j.interactuables.delete(l);
      if (!s || !obra.terminada || obra.alza) return;
      haces = new Haces(en(s, LUGAR_LUZ));
      j.render.objetos.add(haces.objeto);
      for (const f of (j.datos.faros as Vec3[] | undefined) ?? []) {
        const prendido = () => existe(ENCENDIDO) && j.esBloque(f, ENCENDIDO);
        const l: Interactuable = { radio: 0.75, centro: () => [f[0] + 0.5, f[1] + 0.5, f[2] + 0.5], get rotulo() { return prendido() ? 'Viajar con la luz' : 'Encender el faro'; }, nombre: 'Faro', alUsar: (x) => { if (prendido()) viajar(x, f); else r.def(x.mundo.get(...f)).alUsar?.(x, f); } };
        llamadores.push(l);
        j.interactuables.add(l);
      }
    };

    /* ---- Viajar entre faros ---- */
    const viajar = (j: Juego, desde?: Vec3): void => {
      const s = sitioDe(j)!, [x, , z] = s.centro;
      const faros = ((j.datos.faros as Vec3[] | undefined) ?? []).filter((f) => existe(ENCENDIDO) && j.esBloque(f, ENCENDIDO) && f.join() !== desde?.join());
      const ir = (a: Vec3) => () => {
        if (j.jugador.montura) return j.avisar('Bajate primero.', 2000);
        j.jugador.pos = [...a];
        j.jugador.vel = [0, 0, 0];
        j.jugador.liberar(j.mundo);
        j.render.particulas.estallar([Math.floor(a[0]), Math.floor(a[1]), Math.floor(a[2])], { arriba: '#ffe3a6', lado: '#ffc65c' }, 50);
        sonar({ tono: 260, hasta: 1040, dura: 0.7, onda: 'triangle', volumen: 0.1 });
      };
      const nombre = (f: Vec3) => { const isla = j.islas.find((i) => i.tipo === 'faro' && Math.hypot(i.x - f[0], i.z - f[2]) < i.r); return `Faro del ${RUMBOS[(Math.round(Math.atan2(f[2] - z, f[0] - x) / (Math.PI / 4)) + 8) % 8]}${isla?.bioma ? ` · ${isla.bioma.nombre}` : ''}`; };
      j.hablar({
        nombre: desde ? 'Faro' : 'Gran Faro', color: '#ffc65c',
        parrafos: [faros.length || desde ? 'La luz te lleva hasta cualquier faro encendido.' : 'Todavía no hay otros faros encendidos. Cuando prendas alguno, vas a poder viajar hasta ahí.'],
        opciones: [...(desde ? [{ texto: 'Gran Faro', accion: ir(entrada(s)) }] : []), ...faros.map((f) => ({ texto: nombre(f), accion: ir([f[0] + 2.3, f[1] - 1, f[2] + 0.5]) })), { texto: 'Quedarme acá' }],
      });
    };

    /* ---- La mesa de obra ---- */
    const entregar = (j: Juego): void => {
      const inv = j.inventario;
      let n = 0;
      for (const { id, hay, total } of obra.pedidos) {
        const num = r.num(id), k = inv.sinFin ? total - hay : Math.min(total - hay, inv.cuenta(num));
        if (k && (inv.sinFin || inv.gastar(num, k))) n += obra.poner(id, k);
      }
      if (n) sonar({ tono: 300, hasta: 520, dura: 0.2, onda: 'triangle', volumen: 0.1 });
    };
    const abrir = (j: Juego, pos: Vec3): void => {
      const n = obra.etapa, e = ETAPAS[n]!, vive = () => obra.etapa === n && j.esBloque(pos, MESA);
      j.abrirVentana({
        titulo: `Gran Faro: ${e.nombre}`, vive,
        huecos: () => obra.pedidos.map(({ id, hay, total }): Hueco => ({ clase: 'guarda', num: hay ? r.num(id) : 0, k: hay, de: total, pide: r.num(id), que: r.def(r.num(id)).nombre })),
        estado: () => `Etapa ${n + 1} de ${ETAPAS.length}. Materiales: ${e.isla}. ${e.detalle} Premio: ${e.premio} monedas${e.corazon ? ' y un corazón' : ''}.`,
        botones: () => [{ texto: 'Entregar lo que tengo', puede: obra.pedidos.some((p) => p.hay < p.total && (j.inventario.sinFin || j.inventario.cuentaDe(p.id) > 0)), hacer: () => entregar(j) }],
        poner: (i, num, k) => (vive() && obra.pedidos[i]?.id === r.def(num).id ? obra.poner(r.def(num).id, k) : 0),
        sacar: (i, k) => { const p = obra.pedidos[i]; return vive() && p ? obra.sacar(p.id, k) : 0; },
        recibir: (num, k) => (vive() ? obra.poner(r.def(num).id, k) : 0),
        // Con lo último en su lugar, la obra arranca sola.
        actualizar() { if (obra.lista && !j.inventario.mano.num) empezar(j); },
      });
    };

    const madera = { arriba: '#8a6240', lado: '#5b3b23', pisada: 'madera', colocable: false } as const;
    r.bloque({
      ...madera, id: MESA, nombre: 'Planos del Gran Faro', dureza: Infinity, choca: true, modelo: mesa, giro: () => 0, miniatura: mesaChica,
      alUsar(j, pos) {
        if (!sitioDe(j)) return false;
        if (obra.alza) j.avisar('La torre se está levantando.', 2000);
        else if (obra.terminada) viajar(j);
        else abrir(j, pos);
        return true;
      },
    });
    r.bloque({ ...madera, id: PASARELA, nombre: 'Pasarela', dureza: 0.6, choca: true, claro: true, modelo: pasarela, giro: () => 0, miniatura: pasarelaChica, ...(existe('base:tabla') ? { suelta: { 'base:tabla': 1 } } : {}) });
    r.bloque({ id: LUZ, nombre: 'La gran luz', arriba: '#fff0c4', lado: '#ffd98a', textura: 'cristal', pisada: 'cristal', dureza: Infinity, brillo: 1, luz: { color: [1, 0.82, 0.48], radio: 24 }, colocable: false, alUsar(j) { if (!sitioDe(j) || !obra.terminada) return false; viajar(j); return true; } });
    r.bloque({ id: MAQUETA, nombre: 'Maqueta del Gran Faro', arriba: '#e58fae', lado: '#d9a08e', detalle: 'El recuerdo de haberlo reparado. Alumbra como una lámpara', pisada: 'madera', dureza: 0.3, modelo: maqueta, giro: () => 0, miniatura: maquetaChica, luz: { color: [1, 0.82, 0.5], radio: 12 } });

    r.etapa({ id: 'granfaro', orden: 130, borde: 'solo', lejos: 'no', anillo: 'tambien', generar: (ctx) => levantar(ctx, existe) });
    r.lugar({ id: 'granfaro', lista: (j) => {
      const s = sitioDe(j);
      return s ? [{ id: 'granfaro', nombre: 'Gran Faro', detalle: obra.terminada ? 'Encendido. Desde ahí se viaja a los demás faros' : `En ruinas: etapa ${obra.etapa + 1} de ${ETAPAS.length}. Los planos están al lado de la puerta`, pos: entrada(s), signo: 'faro', color: obra.terminada ? '#ffc65c' : '#ff9f8a', propio: true }] : [];
    } });
    r.ficha({ id: MAQUETA, capitulo: 'Viajes', nombre: 'El Gran Faro', objeto: MAQUETA, detalle: 'Lo levantaste piso por piso con materiales de todas las islas. Su luz une los faros encendidos: desde cualquiera se viaja a los demás.', pista: 'Hay un faro enorme en ruinas, marcado en el mapa. Al lado de la puerta están los planos con lo que hace falta.' });

    r.sistema({
      id: 'granfaro',
      viaja: true,
      guardar: () => ({ ...obra.guardar(), visto, ...(lugar ? { lugar } : {}) }),
      cargar(_, d) { guardado = d as Partial<Guardado>; },
      iniciar(j) {
        obra = new Obra(existe, guardado);
        visto = !!guardado?.visto;
        capas = [];
        // Afuera se recuerda igual en cuál de los lugares quedó, para cuando se vuelva.
        lugar = guardado?.lugar ?? 0;
        const sitios = (j.datos.granfaro as Lugares | undefined)?.sitios;
        if (sitios) {
          // Una partida de antes de que existiera: si ahí ya se construyó, va a otro lado.
          if (!guardado && !j.partidaNueva) lugar = Math.max(0, sitios.findIndex((s) => !pisado(j.mundo, s)));
          if (!sitios[lugar]) lugar = 0;
          if (lugar) mudar(j.mundo, sitios[0]!, sitios[lugar]!);
        }
        guardado = undefined;
        const s = sitioDe(j);
        if (s) {
          // En una partida de antes, la isla puede haber aparecido donde estaba parado quien juega.
          if (!j.partidaNueva) j.jugador.liberar(j.mundo);
          const m = en(s, LUGAR_MESA);
          if (!j.esBloque(m, MESA)) j.ponerBloque(m, MESA);
          // Se cerró el juego a mitad de la obra.
          if (obra.alza) { for (const c of enCapas(obra.etapa - 1)) ponerCapa(j, s, c); terminar(j); return; }
        }
        alumbrar(j);
      },
      actualizar(j, dt) {
        const s = sitioDe(j);
        if (!s) return;
        haces?.actualizar(dt, j.esNoche);
        const ve = Math.max(0, ...ETAPAS.slice(0, obra.etapa).map((e) => e.vista ?? 0)), [x, y, z] = j.jugador.pos;
        if (j.visibilidad < ve) j.visibilidad = ve;
        if (!visto && Math.hypot(x - s.centro[0], z - s.centro[2]) < LLEGA && Math.abs(y - s.centro[1]) < 14) {
          visto = true;
          j.avisar('Las ruinas del Gran Faro. Al lado de la puerta están los planos: dicen qué hace falta para levantarlo de nuevo.', 8000);
        }
        if (!obra.alza || (reloj -= dt) > 0) return;
        reloj = CAPA;
        const capa = capas.shift();
        if (!capa) return terminar(j);
        ponerCapa(j, s, capa);
        const llenas = capa.filter((c) => c[3]);
        for (let i = 0; i < 6 && llenas.length; i++) { const c = llenas[Math.floor(Math.random() * llenas.length)]!; j.render.particulas.estallar(en(s, [c[0], c[1], c[2]]), r.def(r.num(c[3]!)), 5); }
        sonar({ tono: 130 + capa[0]![1] * 9, hasta: 90 + capa[0]![1] * 9, dura: 0.2, onda: 'triangle', volumen: 0.13 });
      },
    });
  },
} satisfies Paquete;
