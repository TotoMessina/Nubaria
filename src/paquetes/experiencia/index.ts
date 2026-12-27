import { sale } from '../../motor/dotes';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete, Trato, Vec3 } from '../../motor/tipos';
import { aguas } from '../pesca/aguas';
import { CANA, deMas, ENCANTOS, ESTANTES, mejorar, MONEDAS, NIVELES, posibles, romano, rotular, saleBotin, type Encanto, type Grados } from './encantos';
import { mesa, mesaChica } from './modelos';

export const MESA = 'experiencia:mesa';
const DIAMANTE = 'base:esquirla', MONEDA = 'base:moneda', ESTANTE = 'muebles:estante', VERDE = '#8df03c', VIOLETA = '#c79bff';
/** Hasta dónde cuentan los estantes: a los lados, y arriba o abajo. */
const LADO = 3, ALTO = 2;
/** Puntos que da sacar cada mineral de donde creció. Los que se colocaron a mano no dan nada. */
const MINERALES: Record<string, number> = { [DIAMANTE]: 4, 'horizonte:oro': 5, 'cuevas:cristal': 4, 'volcan:obsidiana': 3, 'prisma:nucleo': 3, 'prisma:cristal': 1 };
/** Los de `supervivencia` dan sus puntos allá, pero Fortuna también los multiplica. */
const VETA = 'supervivencia:mineral-', VETA_MAX = 12, esMineral = (id: string) => id in MINERALES || id.startsWith(VETA);
const CRIATURAS: Record<string, number> = { jiron: 4, arana: 5, topon: 8 }, OTRA = 4, HAZANA = 8;

interface Datos { nivel: number; puntos: number; /** Las primeras partidas no lo tienen. */ total?: number; encantos: Record<string, Grados>; /** Minerales colocados a mano en este archipiélago. */ puestos: string[] }

/** Jugando se suben niveles, y en la mesa de encantamientos se cambian por mejoras para las herramientas. */
export default {
  id: 'experiencia',
  requiere: ['base'],
  instalar(r) {
    let encantos: Record<string, Grados> = {}, puestos = new Set<string>(), cargado: Datos | null = null, oyendo = false, enVeta = false;
    const grado = (j: Juego, encanto: string): number => {
      const n = j.inventario.actual;
      return j.inventario.cuenta(n) ? encantos[r.def(n).id]?.[encanto] ?? 0 : 0;
    };
    const aplicar = (j: Juego): void => {
      const { mejoradas } = j.experiencia;
      mejoradas.clear();
      for (const [id, g] of Object.entries(encantos)) {
        const h = r.existe(id) ? r.def(r.num(id)).herramienta : undefined;
        if (h) mejoradas.set(r.num(id), { herramienta: mejorar(h, g), encantos: rotular(g) });
      }
      aguas.atraccion = 1 + 0.4 * (encantos[CANA]?.atraccion ?? 0);
      aguas.suerte = 2 * (encantos[CANA]?.suerte ?? 0);
    };
    const ganar = (j: Juego, puntos: number): void => {
      if (j.creativo) return;
      const antes = j.experiencia.nivel, justo = puntos * j.dotes.aprende;
      // Lo que no llega a un punto entero sale algunas veces.
      if (j.experiencia.sumar(Math.floor(justo) + Number(sale(justo % 1)))) {
        [587, 784, 1175].forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: i * 0.08 }));
        if (!antes) j.avisar('¡Nivel 1! Los niveles se gastan en una mesa de encantamientos, para mejorar tus herramientas.', 6000);
      } else sonar({ tono: 1250 + Math.random() * 350, dura: 0.08, onda: 'triangle', volumen: 0.025 });
      j.eventos.emitir('contadores', undefined);
      j.eventos.emitir('aprendido', undefined);
    };
    /** Saca los minerales iguales pegados a ese, con lo mismo que da sacarlos de a uno. Los que se pusieron a mano quedan. */
    const seguirVeta = (j: Juego, pos: Vec3, num: number): void => {
      const cola = [pos], van = new Set([pos.join()]), mano = j.inventario.actual;
      enVeta = true;
      while (cola.length && van.size <= VETA_MAX) {
        const [x, y, z] = cola.shift()!;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
          const p: Vec3 = [x + a, y + b, z + c], k = p.join();
          if (van.has(k) || van.size > VETA_MAX || puestos.has(k) || !j.mundo.dentro(...p) || j.mundo.get(...p) !== num) continue;
          van.add(k);
          cola.push(p);
          j.romper({ pos: p, num }, true);
          j.desgastar(mano);
        }
      }
      enVeta = false;
    };

    const estantes = (j: Juego, [x, y, z]: Vec3): number => {
      // Sin el paquete de muebles no hay estantes, así que no se piden.
      if (!r.existe(ESTANTE)) return Infinity;
      const n = r.num(ESTANTE);
      let hay = 0;
      for (let a = -LADO; a <= LADO; a++) for (let b = -1; b <= ALTO; b++) for (let c = -LADO; c <= LADO; c++) if (j.mundo.dentro(x + a, y + b, z + c) && j.mundo.get(x + a, y + b, z + c) === n) hay++;
      return hay;
    };
    const abrir = (j: Juego, pos: Vec3): boolean => {
      const num = j.inventario.actual, b = r.bloques[num], h = b?.herramienta, sirven = b && h && j.inventario.cuenta(num) ? posibles(h, b.id) : [];
      if (!b || !sirven.length) { j.avisar('Traé en la mano lo que quieras encantar: un pico, un hacha, una espada u otra arma, o la caña.', 3500); return true; }
      const mios = encantos[b.id] ?? {}, libros = estantes(j, pos), { nivel, parte } = j.experiencia, monedas = j.inventario.cuentaDe(MONEDA);
      const opciones: Dialogo['opciones'] = [], tratos: Trato[] = [];
      const poner = (e: Encanto, g: number): void => {
        if (!j.creativo) { j.experiencia.gastar(NIVELES[g - 1]!); j.inventario.gastar(r.num(MONEDA), MONEDAS[g - 1]!); }
        encantos[b.id] = { ...mios, [e.id]: g };
        aplicar(j);
        j.render.particulas.estallar([pos[0], pos[1] + 0.8, pos[2]], { arriba: VIOLETA, lado: '#8fd6cb' }, 40);
        [392, 523, 659, 880, 1175].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.06, demora: i * 0.07 }));
        j.eventos.emitir('inventario', undefined);
        j.guardar();
        // Se vuelve a abrir, para seguir con otro.
        abrir(j, pos);
      };
      for (const e of sirven) {
        const g = (mios[e.id] ?? 0) + 1;
        if (g > e.max) continue;
        const niveles = NIVELES[g - 1]!, pide = MONEDAS[g - 1]!, faltan = ESTANTES[g - 1]! - libros, nombre = `${e.nombre} ${romano(g)}`;
        const trato: Trato = {
          pide: j.creativo ? [] : [{ signo: '★', color: VERDE, que: niveles > 1 ? 'niveles' : 'nivel', cantidad: niveles, hay: nivel }, { id: MONEDA, cantidad: pide, hay: monedas }],
          da: [{ signo: '✦', color: VIOLETA, que: nombre, cantidad: 1 }],
          detalle: `${nombre}: ${e.detalle.toLowerCase()}.${faltan > 0 && !j.creativo ? ` ${faltan > 1 ? `Faltan ${faltan} estantes` : 'Falta 1 estante'} con libros cerca de la mesa.` : ''}`,
        };
        if (j.creativo || (nivel >= niveles && monedas >= pide && faltan <= 0)) opciones.push({ texto: nombre, trato, accion: () => poner(e, g) });
        else tratos.push(trato);
      }
      const tiene = rotular(mios);
      j.hablar({
        nombre: 'Mesa de encantamientos', color: VIOLETA, oficio: b.nombre,
        parrafos: [tiene.length ? `Ya tiene ${tiene.join(', ')}.` : 'Todavía no tiene ningún encantamiento.',
          !opciones.length && !tratos.length ? 'No se le puede poner nada más.' : libros === Infinity ? '' : `Hay ${libros === 1 ? '1 estante' : `${libros} estantes`} con libros a menos de ${LADO + 1} bloques. Los grados altos piden más.`],
        ...(j.creativo ? {} : { avance: { texto: `Nivel ${nivel}`, parte } }),
        opciones: [...opciones, { texto: 'Cerrar' }], tratos,
      });
      return true;
    };

    r.bloque({
      id: MESA, nombre: 'Mesa de encantamientos', arriba: '#a3303a', lado: '#3a2f4c', pisada: 'dura', dureza: 1.2, choca: true, brillo: 0.1, luz: { color: [0.4, 0.26, 0.6], radio: 6 },
      modelo: mesa, giro: () => 0, miniatura: mesaChica, detalle: 'Clic derecho con una herramienta en la mano: se mejora con niveles y monedas', alUsar: abrir,
    });
    r.receta({ da: MESA, cantidad: 1, pide: { 'base:pizarra': 4, [DIAMANTE]: 2, 'base:tabla': 1 } });
    r.ficha({
      id: 'encantamientos', capitulo: 'Encantamientos', nombre: 'Mesa de encantamientos', objeto: MESA,
      detalle: `Se usa con la herramienta en la mano. Los estantes con libros cerca permiten grados más altos. Existen: ${ENCANTOS.map((e) => `${e.nombre} (${e.detalle.toLowerCase()})`).join(', ')}.`,
      pista: 'Se hace con piedra, tablas y diamantes.',
    });
    r.sistema({
      id: 'experiencia',
      guardar: (j): Datos => ({ nivel: j.experiencia.nivel, puntos: j.experiencia.puntos, total: j.experiencia.total, encantos, puestos: [...puestos] }),
      cargar(_, d) { cargado = d as Datos; },
      // Los niveles y las mejoras van con vos; lo colocado queda allá.
      viaja: (mio, alla) => ({ ...(mio as Datos), puestos: (alla as Datos | undefined)?.puestos ?? [] }),
      iniciar(j) {
        encantos = { ...cargado?.encantos };
        puestos = new Set(cargado?.puestos);
        j.experiencia.activa = true;
        j.experiencia.reiniciar(cargado?.nivel, cargado?.puntos, cargado?.total);
        cargado = null;
        aplicar(j);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('experiencia', ({ puntos }) => ganar(j, puntos));
        j.eventos.on('bloque:poner', ({ pos, bloque }) => { if (esMineral(bloque.id)) puestos.add(pos.join()); });
        j.eventos.on('bloque:romper', ({ pos, bloque, perdido }) => {
          if (!esMineral(bloque.id) || puestos.delete(pos.join()) || perdido || j.creativo) return;
          const puntos = MINERALES[bloque.id], k = deMas(grado(j, 'fortuna')) + Number(sale(j.dotes.veta));
          if (puntos) ganar(j, puntos);
          if (k) for (const [id, n] of Object.entries(bloque.suelta ?? { [bloque.id]: 1 })) j.soltar(id, n * k, pos);
          if (j.dotes.vetaEntera && !enVeta && !j.jugador.agachado) seguirVeta(j, pos, bloque.num);
        });
        j.eventos.on('criatura:vencida', ({ tipo }) => {
          ganar(j, CRIATURAS[tipo] ?? OTRA);
          const c = j.enMira?.centro();
          if (c && !j.creativo && saleBotin(grado(j, 'botin'))) j.caidos.soltar(r.num(MONEDA), 5, [...c], [0, 3.5, 0]);
        });
        j.eventos.on('hazana', () => ganar(j, HAZANA));
      },
    });
  },
} satisfies Paquete;
