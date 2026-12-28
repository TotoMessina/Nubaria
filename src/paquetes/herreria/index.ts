import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Herramienta, Paquete, Trato, Vec3 } from '../../motor/tipos';
import { criaderos } from '../supervivencia/criadero';
import { FLECHA } from '../supervivencia/equipo';
import './herreria.css';
import * as M from './modelos';
import { aguja, anchoDe, CALIDADES, calidadDe, ENFRIA, GOLPES, idDe, LANZA, marcaDe, MAZA, PIEZAS, puntuar, RECARGA, TIRO, type Pieza } from './reglas';

export const YUNQUE = 'herreria:yunque';
const HORNO = 'maquinas:horno', COLOR = '#e08a4a';
/** Bloques a los que tiene que haber un horno, y metros a los que se deja la pieza. */
const CALOR = 5, SUELTA = 5;
interface Guardado { hechas: number; /** Lo que está en el yunque: si se cierra el juego a la mitad, vuelve el material. */ pieza?: Pieza['id'] }

/** El yunque: armas con peso propio, forjadas a mano. La calidad sale de los martillazos. */
export default {
  id: 'herreria',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = { hechas: 0 }, cargado = false, recarga = 0, barra: Barra | null = null;
    let forja: { p: Pieza; pos: Vec3; t: number; queda: number; golpe: number; puntos: number[]; semilla: number } | null = null;
    const nombre = (id: string) => r.def(r.num(id)).nombre;

    /* ---- Las armas ---- */
    const comoEs = (p: Pieza, n: number): Herramienta => {
      const c = CALIDADES[n]!, base = { usos: Math.round(p.usos * c.usos), modelo: () => M.DE[p.id](n) }, dano = p.dano + c.dano;
      return p.id === 'lanza' ? { ...base, gesto: 'estocada', cadencia: LANZA.cadencia, alcance: LANZA.alcance, galope: LANZA.galope, golpe: { dano } }
        : p.id === 'maza' ? { ...base, cadencia: MAZA.cadencia, barrido: MAZA.barrido, golpe: { dano, empuje: MAZA.empuje } } : { ...base, gesto: 'estocada' };
    };
    const tirar = (j: Juego, dano: number): boolean => {
      if (recarga > 0) return false;
      if (!r.existe(FLECHA) || !j.inventario.gastar(r.num(FLECHA))) { j.avisar('No te quedan flechas. Se hacen en la mesa de trabajo.', 1800); return false; }
      const [x, y, z] = j.jugador.ojos, d = j.jugador.mirada;
      recarga = RECARGA;
      criaderos.get(j)?.tirar([x + d[0] * 0.4, y - 0.06 + d[1] * 0.4, z + d[2] * 0.4], [d[0] * TIRO, d[1] * TIRO, d[2] * TIRO], dano);
      sonar({ tono: 220, hasta: 90, dura: 0.12, onda: 'square', volumen: 0.08 });
      sonar({ tono: 900, hasta: 400, dura: 0.1, onda: 'triangle', volumen: 0.06, demora: 0.03 });
      j.desgastar(j.inventario.actual);
      return false;
    };
    for (const p of PIEZAS) CALIDADES.forEach((c, n) => {
      r.bloque({
        id: idDe(p, n), nombre: p.nombre + c.nombre, arriba: '#aeb6bd', lado: '#8a6440', ...(p.id === 'ballesta' ? {} : { colocable: false }), detalle: `${p.detalle}. Se forja en el yunque`, herramienta: comoEs(p, n),
        ...(p.id === 'ballesta' ? { enMano: (j: Juego) => tirar(j, p.dano + c.dano) } : {}),
      });
      r.proceso(() => [{ en: YUNQUE, pide: Object.entries(p.pide).map(([id, cantidad]) => ({ ids: [id], cantidad })), da: { [idDe(p, n)]: 1 }, nota: n ? `Con ${c.desde} puntos de ${GOLPES * 2} al martillar` : 'Al martillar, con cualquier puntaje' }]);
    });

    /* ---- El yunque ---- */
    const conHorno = (j: Juego, [x, y, z]: Vec3): boolean => {
      for (let a = -CALOR; a <= CALOR; a++) for (let b = -2; b <= 2; b++) for (let c = -CALOR; c <= CALOR; c++) if (r.bloques[j.mundo.get(x + a, y + b, z + c)]?.id.startsWith(HORNO)) return true;
      return false;
    };
    const alcanza = (j: Juego, p: Pieza) => j.creativo || Object.entries(p.pide).every(([id, k]) => r.existe(id) && j.inventario.cuentaDe(id) >= k);
    const elegir = (j: Juego, pos: Vec3): void => {
      const trato = (p: Pieza): Trato => ({ pide: Object.entries(p.pide).map(([id, cantidad]) => ({ id, cantidad, hay: r.existe(id) ? j.inventario.cuentaDe(id) : 0 })), da: [{ id: idDe(p, 0), cantidad: 1 }], detalle: `${p.nombre}. ${p.detalle}` });
      j.hablar({
        nombre: 'Yunque', color: COLOR,
        parrafos: [`Son ${GOLPES} martillazos: clic derecho en el yunque cuando la aguja pase por la marca. En el medio vale doble.`, `De ${GOLPES * 2} puntos, con ${CALIDADES[1].desde} sale bien templada y con ${CALIDADES[2].desde}, maestra. Errar no rompe nada, y con la práctica la marca se agranda.`, g.hechas ? `Ya forjaste ${g.hechas} ${g.hechas === 1 ? 'pieza' : 'piezas'}.` : ''].filter(Boolean),
        opciones: [{ texto: 'Ahora no' }, ...PIEZAS.filter((p) => alcanza(j, p)).map((p): Dialogo['opciones'][number] => ({ texto: `Forjar: ${p.nombre.toLowerCase()}`, trato: trato(p), accion: () => empezar(j, pos, p) }))],
        tratos: PIEZAS.filter((p) => !alcanza(j, p)).map(trato),
      });
    };
    const empezar = (j: Juego, pos: Vec3, p: Pieza): void => {
      if (forja || !alcanza(j, p)) return;
      if (!j.creativo) for (const [id, k] of Object.entries(p.pide)) j.inventario.gastar(r.num(id), k);
      g.pieza = p.id;
      forja = { p, pos: [...pos], t: 0, queda: ENFRIA, golpe: 0, puntos: [], semilla: Math.floor(Math.random() * 9999) };
      sonar({ tono: 90, hasta: 180, dura: 0.6, onda: 'sawtooth', volumen: 0.04 });
      j.avisar('El metal está al rojo. ¡Dale antes de que se enfríe!', 2500);
    };
    const chispear = (j: Juego, [x, y, z]: Vec3, n: number) => j.render.particulas.estallar([x, y + 0.6, z], { arriba: '#ffd36b', lado: '#ff7a3c' }, n);
    const martillar = (j: Juego): void => {
      const f = forja!, ancho = anchoDe(g.hechas), n = puntuar(aguja(f.t, f.golpe), marcaDe(f.semilla, f.golpe, ancho), ancho);
      f.puntos.push(n);
      f.golpe++; f.t = 0;
      chispear(j, f.pos, 6 + n * 12);
      sonar({ tono: [260, 880, 1320][n]!, hasta: [180, 700, 1250][n]!, dura: 0.35, onda: 'triangle', volumen: 0.12 });
      if (f.golpe >= GOLPES) terminar(j);
    };
    const terminar = (j: Juego): void => {
      const { p, puntos, pos } = forja!, total = puntos.reduce((a, b) => a + b, 0), n = calidadDe(total), id = idDe(p, n);
      forja = null;
      delete g.pieza;
      g.hechas++;
      j.inventario.sumar(r.num(id), 1);
      chispear(j, pos, 30);
      [523, 659, 784, 1047].slice(0, 2 + n).forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.09, demora: 0.1 + i * 0.1 }));
      j.eventos.emitir('experiencia', { puntos: 6 + n * 6 });
      j.eventos.emitir('logro', { que: 'forjar', cosa: ['comun', 'fina', 'maestra'][n]! });
      j.avisar(`${total} de ${GOLPES * 2}. ${n === 2 ? '¡Una obra maestra!' : n ? 'Quedó muy bien.' : 'No es linda, pero pega.'} Forjaste: ${nombre(id).toLowerCase()}.`, 5000);
      j.guardar();
    };
    r.bloque({
      id: YUNQUE, nombre: 'Yunque', arriba: '#4d5157', lado: '#5f4329', pisada: 'dura', dureza: 1.4, choca: true, modelo: M.yunque, giro: () => 0, miniatura: M.yunqueChico, detalle: 'Ponelo cerca de un horno. Clic derecho: forjar lanzas, mazas y ballestas',
      alUsar(j, pos) {
        if (forja) { if (forja.pos.join() === pos.join()) martillar(j); return true; }
        if (!conHorno(j, pos)) { j.avisar(`Hace falta un horno a menos de ${CALOR + 1} bloques para calentar el metal.`, 3500); return true; }
        elegir(j, pos);
        return true;
      },
    });
    r.recetaSiHay({ da: YUNQUE, cantidad: 1, pide: { 'maquinas:lingote-hierro': 5, 'base:tronco': 2 } });
    r.ficha({ id: YUNQUE, capitulo: 'Viajes', nombre: 'La herrería', objeto: YUNQUE, detalle: 'Cinco martillazos a tiempo deciden la calidad. La lanza llega lejos y al galope pega más; la maza es lenta y barre; la ballesta tira fuerte y tarda en cargar.', pista: 'Cinco lingotes de hierro, dos troncos y un horno cerca' });

    r.sistema({
      id: 'herreria',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = { hechas: 0, ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = { hechas: 0 };
        cargado = false;
        forja = null; recarga = 0;
        const p = PIEZAS.find((x) => x.id === g.pieza);
        delete g.pieza;
        if (p && !j.creativo) for (const [id, k] of Object.entries(p.pide)) j.inventario.sumar(r.num(id), k);
      },
      actualizar(j, dt) {
        if (recarga > 0) {
          recarga -= dt;
          const n = j.inventario.actual;
          if (r.bloques[n]?.id.startsWith('herreria:ballesta') && j.inventario.cuenta(n)) j.picado = Math.max(0, 1 - recarga / RECARGA);
          if (recarga <= 0) sonar({ tono: 500, hasta: 620, dura: 0.06, onda: 'square', volumen: 0.03 });
        }
        if (forja) {
          forja.t += dt; forja.queda -= dt;
          const [x, y, z] = j.jugador.pos, [a, b, c] = forja.pos;
          if (forja.queda <= 0 || Math.hypot(a + 0.5 - x, b - y, c + 0.5 - z) > SUELTA || !j.esBloque(forja.pos, YUNQUE)) terminar(j);
        }
        if (typeof document === 'undefined' || (!forja && !barra)) return;
        const ancho = anchoDe(g.hechas);
        (barra ??= new Barra()).pintar(forja && { puntos: forja.puntos, queda: forja.queda, aguja: aguja(forja.t, forja.golpe), marca: marcaDe(forja.semilla, forja.golpe, ancho), ancho });
      },
    });
  },
} satisfies Paquete;

/** La aguja y la marca, en pantalla. */
class Barra {
  private readonly raiz = document.createElement('div');
  constructor() { this.raiz.id = 'fragua'; this.raiz.innerHTML = '<span></span><div><i></i><b></b></div><p></p>'; this.raiz.hidden = true; document.getElementById('hud')?.append(this.raiz); }
  pintar(v: { puntos: number[]; queda: number; aguja: number; marca: number; ancho: number } | null): void {
    this.raiz.hidden = !v;
    if (!v) return;
    const de = (q: string) => this.raiz.querySelector<HTMLElement>(q)!, texto = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; }, i = de('i');
    texto(de('span'), `Martillazo ${v.puntos.length + 1} de ${GOLPES}. Se enfría en ${Math.max(0, Math.ceil(v.queda))}`);
    i.style.left = `${(v.marca - v.ancho / 2) * 100}%`; i.style.width = `${v.ancho * 100}%`;
    de('b').style.left = `${v.aguja * 100}%`;
    texto(de('p'), Array.from({ length: GOLPES }, (_, k) => ['○', '◐', '●'][v.puntos[k] ?? 0]).join(''));
  }
}
