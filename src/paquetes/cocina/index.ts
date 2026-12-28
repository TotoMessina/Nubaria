import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { comer } from '../jardin/plantas';
import { DibujoFogon } from './dibujo';
import { Fogon, type Guardado } from './fogon';
import { quemadoServido, servida } from './modelos';
import { EFECTOS, INGREDIENTES, PLATOS, type Efecto } from './platos';

const HOGAR = 'muebles:hogar', QUEMADO = 'cocina:quemado';
/** Metros a los que un hogar tiene sartén, y segundos entre búsquedas. */
const CERCA = 14, BUSCA = 0.4;
/** Segundos antes del final en los que se avisa que se pasa un efecto. */
const AVISA = 10;
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const minuscula = (s: string) => s.toLowerCase();
interface Vivo { fogon: Fogon; dibujo: DibujoFogon | null; charla: Interactuable }
interface Datos { fogones: Guardado[]; efectos: Partial<Record<Efecto, number>>; visto: boolean }

/** Qué tan bien cocina quien juega, en `juego.datos.cocina`: lo cambian otros paquetes. */
export interface CocinaViva { rapida: number; /** Lo que espera un plato listo antes de quemarse. */ paciencia: number; /** De 0 a 1: chance de que salgan dos. */ doble: number; /** Lo que duran los efectos de la comida. */ dura: number; /** Termina de golpe lo que se cocina en ese hogar. Devuelve false si no había nada. */ apurar?(pos: Vec3): boolean }
export const cocinaDe = (j: Juego): CocinaViva | undefined => j.datos.cocina as CocinaViva | undefined;

/** Cocinar en el hogar a leña. Los platos dan, además de vida, algo por un rato. */
export default {
  id: 'cocina',
  requiere: ['base', 'muebles', 'fauna', 'jardin', 'pesca', 'corral'],
  instalar(r) {
    let vivos = new Map<string, Vivo>(), queda: Partial<Record<Efecto, number>> = {}, guardado: Datos | null = null, visto = false, busca = 0, segundo = 0, chispa = 0, oyendo = false;
    const efectos = Object.keys(EFECTOS) as Efecto[], num = r.num(HOGAR), nombre = (id: string) => minuscula(r.def(r.num(id)).nombre);
    const enMano = (j: Juego) => { const n = j.inventario.actual; return j.inventario.cuenta(n) > 0 ? r.def(n).id : ''; };

    for (const { id, nuevo } of PLATOS) {
      if (!nuevo) continue;
      const { cura, dura = 0, efectos: da = [] } = nuevo, cuanto = cura === 2 ? 'un corazón' : `${cura / 2} corazones`;
      r.bloque({
        id, nombre: nuevo.nombre, arriba: nuevo.arriba, miniatura: () => servida(id),
        detalle: `Se come: cura ${cuanto}${da.length ? `. ${da.map((e) => EFECTOS[e].aviso).join('. ')}, por ${dura / 60 === 1 ? 'un minuto' : `${dura / 60} minutos`}` : ''}`,
        enMano(j) {
          // Con la vida completa sólo se come por lo que da.
          if (!da.length || j.salud.vida < j.salud.max || j.jugador.conHambre) { if (!comer(j, cura)) return false; } else {
            sonar({ tono: 420, hasta: 640, dura: 0.12, onda: 'triangle' });
            j.render.gesto('come');
          }
          for (const e of da) queda[e] = Math.max(queda[e] ?? 0, dura * (cocinaDe(j)?.dura ?? 1));
          if (da.length) { j.avisar(`${da.map((e) => EFECTOS[e].aviso).join('. ')}.`, 3000); j.eventos.emitir('contadores', undefined); }
          return true;
        },
      });
    }
    r.bloque({ id: QUEMADO, nombre: 'Comida quemada', arriba: '#2a2421', detalle: 'Se come igual: cura medio corazón', miniatura: quemadoServido, enMano: (j) => comer(j, 1) });
    // Sólo se ven mientras duran.
    for (const e of efectos) r.contador({ id: `cocina-${e}`, etiqueta: EFECTOS[e].etiqueta, color: EFECTOS[e].color, valor: () => (queda[e] ? reloj(queda[e]!) : '') });

    const nuevo = (j: Juego, pos: Vec3): Vivo => {
      const f = new Fogon(pos), [x, y, z] = pos;
      const charla: Interactuable = {
        // Un poco hacia el frente. Con otra cosa en la mano no estorba: se puede construir la chimenea.
        centro() { const g = r.def(num).giro!(j.mundo, pos); return [x + 0.5 + Math.sin(g) * 0.25, y + 0.5, z + 0.5 + Math.cos(g) * 0.25]; },
        get radio() { return !j.jugador.agachado && (f.estado !== 'vacio' || INGREDIENTES[enMano(j)]) ? 0.64 : 0; },
        get rotulo() {
          const id = enMano(j), p = f.daria(id);
          if (f.estado === 'vacio') return `Cocinar ${nombre(p!.id)}`;
          if (f.estado === 'listo') return `Sacar ${nombre(f.plato!.id)}`;
          if (f.estado === 'quemado') return 'Sacar lo que se quemó';
          return p ? `Agregar ${nombre(id)}: ${nombre(p.id)}` : `Se está haciendo: ${nombre(f.plato!.id)} (${f.falta})`;
        },
        get gesto() { return f.estado !== 'crudo' || f.daria(enMano(j)) ? 'da' : undefined; },
        alUsar(juego) {
          const { estado, plato } = f;
          if (estado === 'listo' || estado === 'quemado') {
            const dos = estado === 'listo' && Math.random() < (cocinaDe(juego)?.doble ?? 0);
            juego.inventario.sumar(r.num(estado === 'listo' ? plato!.id : QUEMADO), dos ? 2 : 1);
            if (dos) juego.avisar(`Te rindió para dos: ${nombre(plato!.id)}.`, 2500);
            f.vaciar();
            if (estado === 'listo') juego.eventos.emitir('logro', { que: 'cocinar', cosa: plato!.id }); else juego.eventos.emitir('logro', { que: 'quemar' });
            return sonar({ tono: 500, hasta: 720, dura: 0.12, onda: 'triangle' });
          }
          const id = enMano(juego);
          if (!f.echar(id)) return INGREDIENTES[id] ? juego.avisar('Eso no combina con lo que hay en la sartén.', 2000) : undefined;
          juego.inventario.gastar(juego.inventario.actual);
          for (let i = 0; i < 6; i++) sonar({ tono: 2600 + Math.random() * 1800, hasta: 1500, dura: 0.05, onda: 'square', volumen: 0.012, demora: i * 0.05 });
        },
      };
      const v: Vivo = { fogon: f, dibujo: null, charla };
      vivos.set(pos.join(), v);
      return v;
    };
    const esconder = (j: Juego, v: Vivo) => {
      j.interactuables.delete(v.charla);
      if (!v.dibujo) return;
      j.render.objetos.remove(v.dibujo.objeto);
      v.dibujo.liberar();
      v.dibujo = null;
    };
    const lejos = (j: Juego, [x, y, z]: Vec3) => Math.hypot(x + 0.5 - j.jugador.pos[0], y - j.jugador.pos[1], z + 0.5 - j.jugador.pos[2]);
    /** Sólo los hogares cercanos tienen dibujo; de los lejanos queda la cuenta de lo que se cocina. */
    const buscar = (j: Juego) => {
      for (const [i, { pos: [x, y, z] }] of j.mundo.luces) {
        if (j.mundo.celdas[i] !== num) continue;
        const pos: Vec3 = [Math.floor(x), Math.floor(y), Math.floor(z)];
        if (lejos(j, pos) > CERCA) continue;
        const v = vivos.get(pos.join()) ?? nuevo(j, pos);
        if (v.dibujo) continue;
        v.dibujo = new DibujoFogon(pos, r.def(num).giro!(j.mundo, pos), (id) => r.def(r.num(id)).miniatura!());
        j.render.objetos.add(v.dibujo.objeto);
        j.interactuables.add(v.charla);
      }
      for (const [k, v] of vivos) {
        const { pos } = v.fogon, hay = j.mundo.get(...pos) === num;
        if (hay && lejos(j, pos) <= CERCA) {
          v.dibujo!.objeto.rotation.y = r.def(num).giro!(j.mundo, pos);
          if (!visto && lejos(j, pos) < 4) { visto = true; j.avisar('En el hogar se puede cocinar: clic derecho con un huevo, un pescado, zanahorias, papas, trigo, arándanos o miel. Sacalo antes de que se queme.', 7000); }
          continue;
        }
        esconder(j, v);
        if (!hay || v.fogon.estado === 'vacio') vivos.delete(k);
      }
    };
    /** Le pasa al personaje lo que está activo. */
    const aplicar = (j: Juego) => {
      const de = (e: Efecto) => (queda[e] ? EFECTOS[e].fuerza : 1);
      j.jugador.brio = de('brio');
      j.jugador.planeo = de('aire');
      j.jugador.aguante = de('aguante');
    };

    r.proceso(() => PLATOS.map((p) => ({
      en: HOGAR, da: { [p.id]: 1 }, nota: 'Al fuego',
      pide: [...new Set(p.lleva)].map((x) => ({ ids: Object.keys(INGREDIENTES).filter((id) => INGREDIENTES[id] === x), cantidad: p.lleva.filter((y) => y === x).length })),
    })));
    const COMUN = { huevo: 'huevo', pescado: 'pescado', zanahoria: 'zanahoria', arandano: 'arándano', miel: 'miel', trigo: 'trigo', papa: 'papa', harina: 'harina', tomate: 'tomate', calabaza: 'calabaza', maiz: 'maíz', leche: 'leche', queso: 'queso' };
    r.ficha(...PLATOS.map(({ id, lleva }) => {
      const b = r.def(r.num(id)), [primero, ...resto] = lleva.map((x) => COMUN[x]);
      return {
        id: `plato:${id}`, capitulo: 'Cocina', nombre: b.nombre, objeto: id, detalle: `Lleva ${[primero, ...resto].join(' y ').replace(/ y (?=.* y )/g, ', ')}. ${b.detalle ? `${b.detalle}.` : ''}`,
        pista: resto.length ? `Lleva ${primero} y ${resto.length === 1 ? 'una cosa más' : 'dos cosas más'}. Probá en el hogar a leña.` : `Se hace sólo con ${primero}, en el hogar a leña.`,
      };
    }));
    r.sistema({
      id: 'cocina',
      guardar: (): Datos => ({ fogones: [...vivos.values()].filter((v) => v.fogon.estado !== 'vacio').map(({ fogon: f }) => ({ pos: [...f.pos], echado: [...f.echado], reloj: f.reloj })), efectos: { ...queda }, visto }),
      cargar(_, d) { guardado = d as Datos; },
      viaja: (d, alla) => ({ ...(d as Datos), fogones: (alla as Datos | undefined)?.fogones ?? [] }),
      iniciar(j) {
        for (const v of vivos.values()) esconder(j, v);
        vivos = new Map();
        queda = { ...guardado?.efectos };
        visto = guardado?.visto ?? false;
        for (const g of guardado?.fogones ?? []) Object.assign(nuevo(j, g.pos).fogon, { echado: g.echado, reloj: g.reloj });
        guardado = null;
        busca = 0;
        j.datos.cocina = { rapida: 1, paciencia: 1, doble: 0, dura: 1, apurar: (pos) => vivos.get(pos.join())?.fogon.apurar() ?? false } satisfies CocinaViva;
        aplicar(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:caido', () => { queda = {}; aplicar(j); });
        // Al desarmar el hogar, lo que había en la sartén cae al piso.
        j.eventos.on('bloque:romper', ({ pos, bloque }) => {
          const v = bloque.id === HOGAR && vivos.get(pos.join());
          if (!v) return;
          const { estado, plato, echado } = v.fogon;
          for (const id of estado === 'listo' ? [plato!.id] : estado === 'quemado' ? [QUEMADO] : echado) j.soltar(id, 1, pos);
          esconder(j, v);
          vivos.delete(pos.join());
        });
      },
      actualizar(j, dt) {
        if ((busca -= dt) <= 0) { busca = BUSCA; buscar(j); }
        chispa -= dt;
        for (const v of vivos.values()) {
          const f = v.fogon, d = lejos(j, f.pos);
          if (f.avanzar(dt, cocinaDe(j)) && d < CERCA) {
            if (f.estado === 'listo') [784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.35, volumen: 0.09 / (1 + d / 4), demora: i * 0.12 }));
            else { sonar({ tono: 200, hasta: 90, dura: 0.4, onda: 'sawtooth', volumen: 0.05 }); j.avisar(`Se te quemó: ${nombre(f.plato!.id)}.`, 2500); }
          }
          v.dibujo?.actualizar(f, dt);
          if (chispa <= 0 && f.estado === 'crudo' && d < 9) sonar({ tono: 2200 + Math.random() * 2400, hasta: 1200, dura: 0.03, onda: 'square', volumen: 0.012 / (1 + d / 2) });
        }
        if (chispa <= 0) chispa = 0.05 + Math.random() * 0.12;

        for (const e of efectos) {
          const antes = queda[e];
          if (!antes) continue;
          const ahora = antes - dt;
          if (ahora <= 0) delete queda[e]; else queda[e] = ahora;
          if (antes > AVISA && ahora <= AVISA) j.avisar(`Se te está pasando: ${EFECTOS[e].etiqueta}.`, 2500);
          if (ahora <= 0) j.eventos.emitir('contadores', undefined);
        }
        aplicar(j);
        if ((segundo += dt) < 1) return;
        segundo = 0;
        if (efectos.some((e) => queda[e])) j.eventos.emitir('contadores', undefined);
      },
    });
  },
} satisfies Paquete;
