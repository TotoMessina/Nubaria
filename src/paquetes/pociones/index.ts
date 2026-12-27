import { rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import type { Hueco } from '../../motor/ventana';
import { Caldero, FRASCO, LLENO, LUGARES, TURBIA, type Guardado, type Saber } from './caldero';
import { duracion, idDe, POCIONES, type Pocion } from './mezclas';
import * as M from './modelos';

export const MESA = 'pociones:mesa';
/** Metros a los que se llena un frasco, segundos de aviso antes de que se pase un efecto, y lo que dura uno que salió de una turbia. */
const ALCANCE = 5.5, AVISA = 10, DE_TURBIA = 30;
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
interface Datos { mesas: Guardado[]; queda: Record<string, number>; conocidas: string[]; fallidas: string[] }

/** Mesa de pociones: las mezclas se descubren probando y quedan en el cuaderno. */
export default {
  id: 'pociones',
  requiere: ['base'],
  instalar(r) {
    const saber: Saber = { conocidas: new Set(), fallidas: new Set() };
    let mesas = new Map<string, Caldero>(), queda: Record<string, number> = {}, cargado: Datos | null = null, version = -1, segundo = 0, burbuja = 0, oyendo = false;
    const nombre = (id: string) => r.def(r.num(id)).nombre;
    // Se instala después de todo lo que nombra: lo que no está acá, no está.
    const hay = POCIONES.filter((p) => p.lleva.every((id) => r.existe(id)));
    const aplicar = (j: Juego) => {
      const e = j.jugador.efectos;
      e.reiniciar();
      for (const p of hay) if (queda[p.id]) e.sumar(p.da);
    };
    const tomar = (j: Juego, p: Pocion, dura: number) => {
      queda[p.id] = Math.max(queda[p.id] ?? 0, dura);
      if (p.cura) j.curar(p.cura);
      aplicar(j);
      j.avisar(`${p.detalle}.`, 3000);
      j.eventos.emitir('contadores', undefined);
    };
    const tragar = (j: Juego) => {
      j.render.gesto('come');
      [360, 300, 380].forEach((tono, i) => sonar({ tono, hasta: tono * 0.6, dura: 0.12, demora: i * 0.14, volumen: 0.09 }));
      j.inventario.sumar(r.num(FRASCO), 1);
    };

    r.bloque({
      id: FRASCO, nombre: 'Frasco', arriba: '#dcebf0', miniatura: () => M.frasco('#c4d6dc'), detalle: 'Clic derecho sobre agua para llenarlo. Es para la mesa de pociones',
      enMano(j) {
        const a = rayo(j.mundo, j.jugador.ojos, j.jugador.mirada, ALCANCE, false, true), l = a && j.mundo.liquido(...a.pos);
        if (!l || !l.def.riega) { j.avisar('Apuntá al agua para llenarlo.', 1800); return false; }
        j.inventario.sumar(r.num(LLENO), 1);
        sonar({ tono: 300, hasta: 760, dura: 0.25, onda: 'sine', volumen: 0.1 });
        return true;
      },
    });
    r.bloque({ id: LLENO, nombre: 'Frasco con agua', arriba: '#5fa8c4', miniatura: () => M.frasco('#5fa8c4'), detalle: 'Va abajo, en la mesa de pociones', enMano(j) { j.avisar('Va en la mesa de pociones, abajo.', 2000); return false; } });
    for (const p of hay) for (const larga of p.unica ? [false] : [false, true]) r.bloque({
      id: idDe(p, larga), nombre: `${p.nombre}${larga ? ' larga' : ''}`, arriba: p.color, miniatura: () => M.frasco(p.color, larga),
      detalle: `Clic derecho para tomarla. ${p.detalle}${p.unica ? '' : `. Dura ${reloj(duracion(p, larga))}`}`,
      enMano(j) { tragar(j); tomar(j, p, duracion(p, larga)); return true; },
    });
    r.bloque({
      id: TURBIA, nombre: 'Poción turbia', arriba: '#6f6a4c', miniatura: () => M.frasco('#6f6a4c'), detalle: 'Una mezcla que no salió. Si la tomás, puede pasar cualquier cosa por un ratito',
      enMano(j) { const l = hay.filter((p) => !p.unica); tragar(j); if (l.length) tomar(j, l[Math.floor(Math.random() * l.length)]!, DE_TURBIA); return true; },
    });
    for (const p of hay) r.contador({ id: `pociones-${p.id}`, etiqueta: p.corto, color: p.color, valor: () => (queda[p.id] ? reloj(queda[p.id]!) : '') });

    const caldero = (pos: Vec3): Caldero => { const k = pos.join(); let c = mesas.get(k); if (!c) mesas.set(k, (c = new Caldero([...pos], saber))); return c; };
    const andar = (j: Juego, dt: number) => {
      const [x, y, z] = j.jugador.pos;
      burbuja -= dt;
      for (const c of mesas.values()) {
        const lejos = Math.hypot(c.pos[0] + 0.5 - x, c.pos[1] - y, c.pos[2] + 0.5 - z);
        if (c.hace && burbuja <= 0 && lejos < 12) {
          burbuja = 0.18 + Math.random() * 0.2;
          sonar({ tono: 180 + Math.random() * 260, hasta: 620, dura: 0.07, onda: 'sine', volumen: 0.05 / (1 + lejos / 3) });
          j.render.particulas.estallar([c.pos[0], c.pos[1] + 0.6, c.pos[2]], { arriba: '#b8f0a0', lado: '#7bd46a' }, 1);
        }
        const t = c.avanzar(dt);
        if (!t) continue;
        if (t.id === TURBIA) {
          sonar({ tono: 220, hasta: 90, dura: 0.5, onda: 'sawtooth', volumen: 0.05 });
          const ids = t.mezcla.split('+'), sirve = ids.filter((id) => hay.some((p) => !saber.conocidas.has(p.id) && p.lleva.includes(id)));
          j.avisar(`Salió turbia. ${sirve.length ? `${sirve.map(nombre).join(' y ')}: para algo ${sirve.length > 1 ? 'sirven, pero no juntos' : 'sirve, pero no con eso'}.` : 'Nada de eso da algo nuevo.'}`, 5000);
        } else {
          [523, 659, 784].concat(t.nueva ? [1046] : []).forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.08, demora: i * 0.09 }));
          j.avisar(t.nueva ? `¡Descubriste una mezcla! ${nombre(t.id)}. Sacala y queda anotada en el cuaderno.` : `Está lista: ${nombre(t.id).toLowerCase()}.`, t.nueva ? 5000 : 2500);
          if (t.nueva) j.eventos.emitir('experiencia', { puntos: 15 });
        }
      }
    };
    const abrir = (j: Juego, pos: Vec3) => {
      const c = caldero(pos), FRASCOS = LUGARES, SALE = LUGARES + 1, num = (id?: string) => (id ? r.num(id) : 0);
      const vive = () => j.mundo.get(...pos) === r.num(MESA);
      j.abrirVentana({
        titulo: 'Mesa de pociones', vive, avance: () => c.avance, actualizar: (dt) => andar(j, dt),
        huecos: (): Hueco[] => [
          ...c.cosas.map((x) => ({ clase: 'entra' as const, num: num(x?.[0]), k: x?.[1] ?? 0, que: 'Para mezclar' })),
          { clase: 'fuego', num: c.frascos ? num(LLENO) : 0, k: c.frascos, que: 'Frascos con agua', pide: num(LLENO) },
          { clase: 'sale', num: num(c.sale?.[0]), k: c.sale?.[1] ?? 0 },
        ],
        estado: () => (c.hace ? 'Se está haciendo. Tarda veinte segundos.' : c.falta || `${c.pronostico(nombre)} Una de cada cosa alcanza para tres frascos.`),
        botones: () => [{ texto: 'Mezclar', puede: !c.falta, hacer() { if (c.empezar()) sonar({ tono: 240, hasta: 520, dura: 0.4, onda: 'sine', volumen: 0.1 }); } }],
        poner(i, n, k) { const { id } = r.def(n); return !vive() ? 0 : i === FRASCOS ? (id === LLENO ? c.embotellar(k) : 0) : i < LUGARES ? c.poner(i, id, k) : 0; },
        sacar(i, k) {
          if (!vive()) return 0;
          if (i < LUGARES) return c.sacar(i, k);
          const n = Math.min(k, i === FRASCOS ? c.frascos : i === SALE ? c.sale?.[1] ?? 0 : 0);
          if (i === FRASCOS) c.frascos -= n; else if (n) c.sale = n < c.sale![1] ? [c.sale![0], c.sale![1] - n] : null;
          return n;
        },
        recibir(n, k) {
          const { id } = r.def(n);
          if (!vive()) return 0;
          if (id === LLENO) return c.embotellar(k);
          const ya = c.cosas.findIndex((x) => x?.[0] === id), i = ya >= 0 ? ya : c.cosas.indexOf(null);
          return i < 0 ? 0 : c.poner(i, id, k);
        },
      });
    };
    r.bloque({
      id: MESA, nombre: 'Mesa de pociones', arriba: '#6d4a2e', lado: '#55585c', pisada: 'dura', dureza: 0.9, choca: true, modelo: M.mesa, giro: () => 0, miniatura: M.mesaChica, luz: { color: [0.5, 0.9, 0.4], radio: 4 },
      detalle: 'Mezclá flores, hongos, peces y minerales en frascos con agua. Las mezclas se descubren probando',
      alUsar(j, pos) { if (j.jugador.agachado) return false; abrir(j, pos); return true; },
    });
    const receta = (da: string, cantidad: number, pide: Record<string, number>) => { if (Object.keys(pide).every((id) => r.existe(id))) r.receta({ da, cantidad, pide }); };
    receta(FRASCO, 3, { 'granja:vidrio': 3 });
    receta(MESA, 1, { 'granja:vidrio': 2, 'horizonte:oro': 1, 'maquinas:lingote-cobre': 2, 'base:pizarra': 4 });
    // En el buscador se ve dónde se hacen, pero no con qué: eso hay que descubrirlo.
    r.proceso(() => hay.flatMap((p) => [false, ...(p.unica ? [] : [true])].map((larga) => ({
      en: MESA, da: { [idDe(p, larga)]: 1 }, pide: [{ ids: [LLENO], cantidad: 1 }, ...(larga ? [{ ids: ['base:esquirla'], cantidad: 1 }] : [])],
      nota: saber.conocidas.has(p.id) ? `Con ${p.lleva.map((id) => nombre(id).toLowerCase()).join(' y ')}` : 'Lo demás se descubre probando. Hay una pista en el cuaderno',
    }))));
    r.ficha(...hay.map((p) => ({
      id: `pocion:${p.id}`, capitulo: 'Pociones', nombre: p.nombre, objeto: idDe(p), pista: `${p.pista} Se mezcla en la mesa de pociones.`,
      detalle: `Lleva ${p.lleva.map((id) => nombre(id).toLowerCase()).join(' y ').replace(/ y (?=.* y )/g, ', ')}. ${p.detalle}.${p.unica ? '' : ' Con un diamante dura más.'}`,
    })));

    r.sistema({
      id: 'pociones',
      guardar: (): Datos => ({ mesas: [...mesas.values()].filter((c) => !c.vacio).map((c) => c.guardar()), queda: { ...queda }, conocidas: [...saber.conocidas], fallidas: [...saber.fallidas] }),
      cargar(_, d) { cargado = d as Datos; },
      viaja: (d, alla) => ({ ...(d as Datos), mesas: (alla as Datos | undefined)?.mesas ?? [] }),
      iniciar(j) {
        const g = cargado, esta = (c: [string, number] | null) => (c && r.existe(c[0]) ? c : null);
        cargado = null;
        saber.conocidas = new Set(g?.conocidas); saber.fallidas = new Set(g?.fallidas);
        queda = { ...g?.queda };
        // Si se sacó un paquete, lo que nombraba ya no está.
        mesas = new Map((g?.mesas ?? []).map((m) => [m.pos.join(), new Caldero(m.pos, saber, { ...m, cosas: m.cosas.map(esta), sale: esta(m.sale), hace: m.hace && r.existe(m.hace.id) ? m.hace : null })]));
        version = -1; segundo = 0;
        aplicar(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:caido', () => { queda = {}; aplicar(j); j.eventos.emitir('contadores', undefined); });
      },
      actualizar(j, dt) {
        if (version !== j.mundo.versionSueltos) {
          version = j.mundo.versionSueltos;
          for (const [k, c] of mesas) if (j.mundo.get(...c.pos) !== r.num(MESA)) { mesas.delete(k); for (const [id, n] of c.contenido) j.soltar(id, n, c.pos); }
        }
        andar(j, dt);
        let cambio = false;
        for (const p of hay) {
          const antes = queda[p.id];
          if (!antes) continue;
          const ahora = antes - dt;
          if (ahora <= 0) { delete queda[p.id]; cambio = true; } else queda[p.id] = ahora;
          if (antes > AVISA && ahora <= AVISA) j.avisar(`Se te está pasando: ${p.corto.toLowerCase()}.`, 2500);
        }
        if (cambio) aplicar(j);
        if ((segundo += dt) >= 1 || cambio) { segundo = 0; if (cambio || Object.keys(queda).length) j.eventos.emitir('contadores', undefined); }
      },
    });
  },
} satisfies Paquete;
