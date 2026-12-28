import { rayo, rayoEsfera } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { Llama } from '../estructuras/llamas';
import { FiguraDragon, PIELES } from './figura';
import { COMIDAS, LLENO, Mio } from './mio';
import * as M from './modelos';
import { ESCAMA } from './reglas';

export const HUEVO = 'dragon:huevo', CUERNO = 'dragon:cuerno';
/** Lo que da calor a un huevo, a cuántos bloques, y segundos que tarda en nacer. */
const CALIENTAN = ['muebles:hogar', 'altura:fogata', 'liquidos:lava', 'ciudades:fuego-eterno', 'ciudades:fogon', 'ciudades:brasa'], CERCA = 3;
export const EMPOLLA = 240;
const COME = /^(pesca:(brumina|farolito|manta|cometa|luna|guiso)|mar:pez-.+|cocina:pescado-.+)$/;
export const comeEso = (id: string): boolean => COME.test(id);
/** El fuego de quien monta: hasta dónde llega, desde dónde, segundos entre uno y otro, lo que tarda, metros que quema y daño. */
const LEJOS = 34, DESDE = 6, CADA = 1.4, TARDA = 0.3, QUEMA = 2.4, DANO = 9;

interface Dato { comidas: number; pos: Vec3; gira: number; quieto: boolean; abordo: boolean; piel: number; /** Segundos hasta que vuelve a tener hambre. */ lleno: number }
interface Guardado { mio?: Dato; huevo?: { pos: Vec3; calor: number } }
export interface Crianza { /** ¿Le corresponde un huevo a quien vence, o encuentra la cumbre vacía? */ falta(j: Juego): boolean }

const metros = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

/** El huevo, la cría y el dragón propio. Va siempre con quien juega. */
export function criar(r: Registro): Crianza {
  let g: Guardado = {}, cargado = false, oyendo = false, avisado = false, fuegos: Llama[] = [], espera = 0, mira = 0, aleteo = 0;
  let vivo: { m: Mio; figura: FiguraDragon; charla: Interactuable } | null = null;
  const chispear = (j: Juego, [x, y, z]: Readonly<Vec3>, n: number, arriba: `#${string}` = '#ffb347', lado: `#${string}` = '#ff5a1f'): void => j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba, lado }, n);
  const gruñir = (m: Mio, volumen = 0.07): void => { const k = 1.9 - m.tam; sonar({ tono: 170 * k, hasta: 90 * k, dura: 0.45, onda: 'sawtooth', volumen }); };
  const enMano = (j: Juego): string => { const n = j.inventario.actual; return n && j.inventario.cuenta(n) > 0 ? r.def(n).id : ''; };
  const apagar = (): void => { for (const f of fuegos) f.liberar(); fuegos = []; };

  const montar = (j: Juego, m: Mio): void => {
    if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 1800);
    if (!m.montar(j.mundo, j.jugador)) return j.avisar('Acá no tiene lugar para levantar vuelo. Llevalo a un lugar más abierto.', 2500);
    const t = j.entrada.mapa;
    gruñir(m);
    j.avisar(`${t.nombre('saltar')}: levantar vuelo y subir. ${t.nombre('avanzar')}: ir hacia donde mirás. ${t.nombre('correr')}: más rápido. ${t.nombre('agacharse')}: bajar, y en el piso, desmontar. Clic izquierdo: fuego.`, 9000);
  };
  const comer = (j: Juego, m: Mio): void => {
    const d = g.mio!;
    if (d.lleno > 0) return j.avisar('Está lleno. Dentro de un rato vuelve a tener hambre.', 2500);
    j.inventario.gastar(j.inventario.actual);
    d.comidas = ++m.comidas;
    d.lleno = LLENO;
    chispear(j, m.centro, 24, '#ffd45c', PIELES[d.piel]!.tela);
    [392, 523, 659].forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: i * 0.09 }));
    if (m.grande) {
      j.inventario.sumar(r.num(CUERNO), 1);
      j.eventos.emitir('fama', { por: 'aventura', puntos: 20, unica: 'dragon:mio' });
      j.eventos.emitir('hazana', { id: 'dragon:criado' });
      j.avisar('¡Creció! Ya lo podés montar: clic derecho. Se le cayó un cuerno de leche; soplalo y viene desde donde esté.', 9000);
    } else j.avisar(`¡Le encantó! Creció un poco. ${COMIDAS - m.comidas === 1 ? 'Con una comida más' : `Con ${COMIDAS - m.comidas} comidas más`} ya se deja montar.`, 4500);
    j.guardar();
  };
  const poner = (j: Juego, d: Dato): Mio => {
    const m = new Mio([...d.pos], d.comidas), figura = new FiguraDragon(PIELES[d.piel] ?? PIELES[0]!, true);
    m.gira = d.gira; m.quieto = d.quieto;
    const da = (): boolean => !m.grande && comeEso(enMano(j));
    const charla: Interactuable = {
      get nombre() { return m.grande ? 'Tu dragón' : 'Tu cría de dragón'; },
      get radio() { return m.abordo ? 0 : 0.5 + 1.1 * m.tam; },
      centro: () => m.centro,
      get rotulo() { return da() ? 'Darle pescado' : j.jugador.agachado || !m.grande ? (m.quieto ? 'Decirle que te siga' : 'Decirle que se quede') : 'Montar al dragón'; },
      get gesto() { return da() ? 'da' : 'acaricia'; },
      alUsar(q) {
        if (da()) return comer(q, m);
        if (m.grande && !q.jugador.agachado) return montar(q, m);
        m.quieto = !m.quieto;
        gruñir(m, 0.05);
        q.avisar(m.quieto ? 'Se queda acá hasta que lo llames.' : m.grande ? 'Te sigue. De pie, clic derecho para montarlo.' : 'Te sigue. Para crecer necesita pescado.', 3000);
      },
    };
    vivo = { m, figura, charla };
    j.render.objetos.add(figura.objeto);
    j.interactuables.add(charla);
    figura.actualizar(m, 1);
    return m;
  };

  /* ---- El huevo ---- */
  const nacer = (j: Juego, [x, y, z]: Vec3): void => {
    j.ponerBloque([x, y, z], null);
    delete g.huevo;
    g.mio = { comidas: 0, pos: [x + 0.5, y, z + 0.5], gira: 0, quieto: false, abordo: false, piel: Math.floor(Math.random() * PIELES.length), lleno: 0 };
    gruñir(poner(j, g.mio), 0.12);
    chispear(j, [x + 0.5, y + 0.5, z + 0.5], 40, '#7b63a8', '#d9a441');
    [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.6, onda: 'triangle', volumen: 0.08, demora: i * 0.12 }));
    j.eventos.emitir('experiencia', { puntos: 40 });
    j.avisar(`¡Se rompió el cascarón! Nació un dragón ${PIELES[g.mio.piel]!.nombre}. Dale pescado, cualquiera sirve, y va a crecer.`, 8000);
    j.guardar();
  };
  const caliente = (j: Juego, [x, y, z]: Vec3): boolean => {
    for (let a = -CERCA; a <= CERCA; a++) for (let b = -CERCA; b <= CERCA; b++) for (let c = -CERCA; c <= CERCA; c++) { const id = r.bloques[j.mundo.get(x + a, y + b, z + c)]?.id; if (id && CALIENTAN.some((q) => id === q || id.startsWith(`${q}-`))) return true; }
    return false;
  };
  const empollar = (j: Juego, seg: number): void => {
    const h = g.huevo;
    if (!h || g.mio) return;
    if (!j.esBloque(h.pos, HUEVO)) { delete g.huevo; return; }
    if (!caliente(j, h.pos)) return;
    h.calor += seg;
    if (metros(h.pos, j.jugador.pos) < 20 && Math.random() < 0.12 + 0.4 * (h.calor / EMPOLLA)) { chispear(j, [h.pos[0] + 0.5, h.pos[1] + 0.6, h.pos[2] + 0.5], 4, '#d9a441', '#ff9a3c'); sonar({ tono: 700, hasta: 420, dura: 0.05, onda: 'square', volumen: 0.02 }); }
    if (h.calor >= EMPOLLA && metros(h.pos, j.jugador.pos) < 24) nacer(j, h.pos);
  };
  r.bloque({
    id: HUEVO, nombre: 'Huevo de dragón', arriba: '#7b63a8', lado: '#d9a441', pisada: 'dura', dureza: 0.6, monton: 1, choca: true, brillo: 0.15, luz: { color: [0.35, 0.22, 0.5], radio: 4 }, modelo: M.huevo, giro: () => 0, miniatura: M.huevoChico, detalle: 'Ponelo a menos de 4 bloques de un hogar, una fogata o lava, y esperá cerca',
    alUsar(j, pos) {
      if (g.mio) j.avisar('Tu dragón lo huele y mira para otro lado. Con uno alcanza.', 2500);
      else if (!caliente(j, pos)) j.avisar('Está frío. Necesita un hogar, una fogata o lava a menos de 4 bloques.', 3500);
      else { const k = (g.huevo?.calor ?? 0) / EMPOLLA; j.avisar(k < 0.35 ? 'Está tibio. Adentro algo late despacio.' : k < 0.75 ? 'Está calentito, y se mueve.' : '¡Tiene una rajadura! Falta muy poco.', 3000); }
      return true;
    },
  });
  r.bloque({
    id: CUERNO, nombre: 'Cuerno de dragón', arriba: '#ddcfae', lado: '#d9a441', monton: 1, utensilio: true, miniatura: M.cuerno, detalle: 'Clic derecho: tu dragón viene desde donde esté',
    enMano(j) {
      [220, 330].forEach((tono, i) => sonar({ tono, hasta: tono * 1.05, dura: 0.9, onda: 'sawtooth', volumen: 0.06, demora: i * 0.25 }));
      if (!vivo) j.avisar('Suena lejos, y no contesta nadie.', 2000);
      else if (!vivo.m.abordo) j.avisar(vivo.m.llamar(j.mundo, j.jugador.pos) ? 'Tu dragón te escuchó.' : 'Te escuchó, pero acá no tiene dónde posarse. Probá en un lugar abierto.', 2500);
      return false;
    },
  });
  r.recetaSiHay({ da: CUERNO, cantidad: 1, pide: { [ESCAMA]: 2, 'horizonte:oro': 1 } });
  r.ficha({ id: HUEVO, capitulo: 'Monstruos', nombre: 'Huevo de dragón', objeto: HUEVO, detalle: 'Al calor de un fuego nace una cría. Con tres pescados crece y se la puede montar.', pista: 'Queda en la cumbre cuando se vence a un dragón.' });
  r.lugar({ id: 'dragon-mio', lista: () => (vivo && !vivo.m.abordo ? [{ id: 'dragon:mio', nombre: vivo.m.grande ? 'Tu dragón' : 'Tu cría de dragón', pos: vivo.m.pie, signo: 'animal', color: PIELES[g.mio!.piel]!.tela, propio: true, importante: true }] : []) });

  /* ---- Montado ---- */
  const escupir = (j: Juego, m: Mio): void => {
    const o = j.jugador.ojos, d = j.jugador.mirada, pared = rayo(j.mundo, o, d, LEJOS, true);
    let lejos = pared ? metros(pared.punto, o) : LEJOS, presa = false;
    for (const q of j.golpeables) { if (!q.hostil || q.radio <= 0) continue; const t = rayoEsfera(o, d, q.centro(), q.radio + 0.8); if (t !== null && t < lejos) { lejos = t; presa = true; } }
    // Muy cerca, el clic es para pegar o picar.
    if (lejos < DESDE && !presa) return;
    espera = CADA;
    m.sopla = 0.6;
    const p = o.map((v, i) => v + d[i]! * lejos) as Vec3;
    for (let k = 1; k < 9; k++) chispear(j, [o[0] + d[0] * lejos * k / 9, o[1] - 0.6 * (1 - k / 9) + d[1] * lejos * k / 9, o[2] + d[2] * lejos * k / 9], 4);
    sonar({ tono: 150, hasta: 420, dura: 0.4, onda: 'sawtooth', volumen: 0.08 });
    if (!pared && !presa) return;
    const f = new Llama([p[0], p[1] - (presa ? 0.8 : 0), p[2]], TARDA, QUEMA);
    fuegos.push(f);
    j.render.objetos.add(f.objeto);
  };
  const arder = (j: Juego, dt: number): void => {
    fuegos = fuegos.filter((f) => {
      const pasa = f.actualizar(dt), c: Vec3 = [f.pos[0], f.pos[1] + 0.6, f.pos[2]];
      if (pasa === 'fin') { f.liberar(); return false; }
      if (pasa !== 'sale') return true;
      chispear(j, c, 24);
      sonar({ tono: 130, hasta: 45, dura: 0.4, onda: 'sawtooth', volumen: 0.08 });
      // Sólo a lo que ataca: ni animales, ni vecinos, ni bloques.
      const van: Golpeable[] = [...j.golpeables].filter((q) => q.hostil && q.radio > 0 && metros(q.centro(), c) < QUEMA + q.radio);
      for (const q of van) { const e = q.centro(), l = Math.hypot(e[0] - c[0], e[2] - c[2]) || 1; q.alGolpear(j, [(e[0] - c[0]) / l, 0, (e[2] - c[2]) / l], { dano: DANO, empuje: 1, congela: 0 }); }
      return true;
    });
  };

  r.sistema({
    id: 'dragon-mio',
    guardar(): Guardado { if (g.mio && vivo) { const { m } = vivo; Object.assign(g.mio, { comidas: m.comidas, pos: [...m.pie], gira: m.gira, quieto: m.quieto, abordo: m.abordo }); } return g; },
    cargar(_, d) { g = structuredClone(d as Guardado); cargado = true; },
    // El dragón va con quien juega; un huevo a medio empollar se queda donde está.
    viaja(trae, alla, [x, y, z]) {
      const { mio } = trae as Guardado, { huevo } = (alla as Guardado | undefined) ?? {};
      return { ...(huevo ? { huevo } : {}), ...(mio ? { mio: { ...mio, quieto: false, pos: mio.abordo ? [x, y, z] : [x + 3, y + 2, z + 3] } } : {}) };
    },
    iniciar(j) {
      if (!cargado) g = {};
      cargado = false;
      vivo = null; avisado = false; espera = mira = 0; apagar();
      if (g.mio) { const { abordo } = g.mio, m = poner(j, g.mio); if (abordo && j.salud.vida) { m.volando = true; m.montar(j.mundo, j.jugador); } }
      if (oyendo) return;
      oyendo = true;
      j.eventos.on('bloque:poner', ({ pos, bloque }) => {
        if (bloque.id !== HUEVO || g.mio) return;
        g.huevo = { pos: [...pos], calor: 0 };
        j.avisar(caliente(j, pos) ? 'Acá está calentito. Quedate cerca: tarda medio día.' : 'Necesita calor: un hogar, una fogata o lava a menos de 4 bloques.', 4500);
      });
      j.eventos.on('jugador:reaparece', () => { if (vivo) { vivo.m.abordo = false; vivo.m.llamar(j.mundo, j.jugador.pos); } });
    },
    actualizar(j, dt) {
      arder(j, dt);
      if ((mira -= dt) <= 0) { mira = 1; empollar(j, 1); }
      if (!vivo) return;
      const { m, figura } = vivo, u = j.jugador;
      g.mio!.lleno = Math.max(0, g.mio!.lleno - dt);
      if (m.abordo && u.montura !== m) m.abordo = false;
      if (m.abordo && m.pideBajar) { m.bajar(j.mundo, u); j.entrada.desfijar(); }
      espera -= dt;
      if (m.abordo) {
        if (!m.salida) avisado = false;
        else if (!avisado) { avisado = true; j.eventos.emitir('borde', { hacia: m.salida }); return; }
        if (j.entrada.pica && espera <= 0 && !j.enMira) escupir(j, m);
      } else m.esperar(j.mundo, u.pos, u.enSuelo && !u.montura, dt);
      if (m.volando && (aleteo -= dt) <= 0) { aleteo = 1.43; const l = metros(m.pie, u.pos); if (l < 40) sonar({ tono: 120 - 25 * m.tam, hasta: 45, dura: 0.3, onda: 'triangle', volumen: 0.07 * m.tam / (1 + l / 12) }); }
      figura.actualizar(m, dt);
    },
  });
  return { falta: (j) => !g.mio && !g.huevo && !j.inventario.cuentaDe(HUEVO) && ![...j.caidos.lista].some((c) => c.num === r.num(HUEVO)) };
}
