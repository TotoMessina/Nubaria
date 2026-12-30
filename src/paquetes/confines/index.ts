import { sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { lamina, pieza, unir, vuelta } from '../../render/piezas';
import { asignar, pintar, repartir } from './islas';
import { levantar, MARAVILLAS, type Maravilla } from './maravillas';
import { canon, palmares, sabana, selva } from './plantas';

const COFRE = 'cofres:cofre', MONEDA = 'base:moneda', CORAZON = 'cofres:latido', DORADO = '#ffd76a';
/** Metros de más, desde el borde de una maravilla, a los que cuenta como haber llegado y a los que se anota en el mapa. */
const LLEGA = 5, ASOMA = 24;
/** Lo que deja encontrar una, y lo que dejan todas las de un archipiélago. */
const PREMIO = 25, PUNTOS = 30, TODAS = 150;
/** Segundos hasta contar que hay tierras nuevas. */
const CUENTA = 25;
interface Guardado { vistas: string[]; /** El corazón se da una sola vez, en el primer archipiélago que se completa. */ corazon: boolean; sabe: boolean }
const nuevo = (): Guardado => ({ vistas: [], corazon: false, sabe: false });

const helecho = (k = 1) => unir(...vuelta(8, (_, __, a, i) => pieza(lamina((0.42 + (i % 3) * 0.06) * k, 0.15 * k, 0.16 * k, 0.4), i % 2 ? '#4f9a4a' : '#3d8443', [0, 0.02, 0], [1, 1, 1], [0, -a, 0.75 + (i % 2) * 0.3])));

/** Los confines: tierras enormes que rodean a todas las demás, con cuatro biomas propios y ocho maravillas para encontrar. */
export default {
  id: 'confines',
  requiere: ['base', 'archipielago', 'horizonte'],
  instalar(r) {
    let g = nuevo(), cargado = false, maravillas: Maravilla[] = [], espera = 0, reloj = 0;
    const madera = { pisada: 'madera', textura: ['anillos', 'corteza'], dureza: 0.7 } as const, hoja = { textura: 'hojas', follaje: 'hojas', amortigua: 0.6, dureza: 0.2 } as const, franja = { pisada: 'dura', pide: 1, textura: 'arenisca', dureza: 0.8 } as const;

    /* ---- Sabana ---- */
    r.bloque({ id: 'sabana:pasto', nombre: 'Pasto seco', detalle: 'El suelo de la sabana. Se puede sembrar encima', arriba: '#b89a4c', lado: '#8f6c48', textura: ['hierba', 'tierra'], follaje: 'hierba', dureza: 0.4 });
    r.bloque({ ...madera, id: 'sabana:tronco', nombre: 'Tronco de baobab', detalle: 'De cada uno salen 2 tablas', arriba: '#cdab84', lado: '#a58468' });
    r.bloque({ ...hoja, id: 'sabana:hojas', nombre: 'Hojas de baobab', detalle: 'Caer sobre hojas duele menos', arriba: '#93924a', lado: '#838241' });
    r.bloque({ id: 'sabana:termitero', nombre: 'Termitero', detalle: 'Tierra dura como un ladrillo. Sirve para construir', pisada: 'dura', arriba: '#b0673f', lado: '#a45d38', textura: 'tierra', dureza: 0.6 });
    /* ---- Selva ---- */
    r.bloque({ id: 'selva:pasto', nombre: 'Pasto de la selva', detalle: 'Siempre húmedo. Se puede sembrar encima', arriba: '#3f7a3a', lado: '#5d4a34', textura: ['hierba', 'tierra'], follaje: 'hierba', dureza: 0.4 });
    r.bloque({ ...madera, id: 'selva:tronco', nombre: 'Tronco de la selva', detalle: 'De cada uno salen 2 tablas', arriba: '#a5835c', lado: '#6a5540' });
    r.bloque({ ...hoja, id: 'selva:hojas', nombre: 'Hojas de la selva', detalle: 'Caer sobre hojas duele menos', arriba: '#357a3c', lado: '#2c6a34' });
    r.bloque({ ...hoja, id: 'selva:liana', nombre: 'Liana', detalle: 'Cuelga de los árboles grandes. De adorno', arriba: '#5c9a45', lado: '#4d8a3c' });
    r.bloque({ id: 'selva:helecho', nombre: 'Helecho', detalle: 'De adorno', arriba: '#4f9a4a', lado: '#3d8443', dureza: 0.05, modelo: () => helecho(), miniatura: () => helecho(0.45) });
    r.bloque({ id: 'selva:musgosa', nombre: 'Piedra con musgo', detalle: 'Para que una obra parezca de hace siglos', pisada: 'dura', pide: 1, arriba: '#66804f', lado: '#647552', textura: 'roca', dureza: 0.9 });
    /* ---- Cañón ---- */
    r.bloque({ id: 'canon:arena', nombre: 'Arena roja', detalle: 'El suelo del cañón. Se puede sembrar encima', arriba: '#c8703f', lado: '#bb6638', textura: 'arena', dureza: 0.3 });
    r.bloque({ ...franja, id: 'canon:terracota', nombre: 'Terracota', detalle: 'La roca del cañón, para construir', arriba: '#b4582f', lado: '#a94f2a' });
    r.bloque({ ...franja, id: 'canon:clara', nombre: 'Terracota clara', detalle: 'La roca del cañón, para construir', arriba: '#e0b083', lado: '#d6a375' });
    r.bloque({ ...franja, id: 'canon:oscura', nombre: 'Terracota oscura', detalle: 'La roca del cañón, para construir', arriba: '#7c3b29', lado: '#713525' });
    r.bloque({ id: 'canon:cactus', nombre: 'Cactus', detalle: 'De adorno. Sin espinas, por suerte', arriba: '#6f9a4e', lado: '#5b8843', textura: 'corteza', dureza: 0.3 });
    /* ---- Palmares ---- */
    r.bloque({ id: 'palmares:arena', nombre: 'Arena blanca', detalle: 'El suelo de los palmares. Se puede sembrar encima', arriba: '#efe2c0', lado: '#e3d3ad', textura: 'arena', dureza: 0.3 });
    r.bloque({ ...madera, id: 'palmares:tronco', nombre: 'Tronco de palmera', detalle: 'De cada uno salen 2 tablas', arriba: '#d8bd8c', lado: '#b09468' });
    r.bloque({ ...hoja, id: 'palmares:hojas', nombre: 'Hojas de palmera', detalle: 'Caer sobre hojas duele menos', arriba: '#6fae4a', lado: '#5f9c40' });
    r.bloque({ id: 'palmares:coral', nombre: 'Coral rosado', detalle: 'Quedó en seco cuando se fue el mar', pisada: 'dura', arriba: '#f08a86', lado: '#e67a78', textura: 'seta', dureza: 0.4 });
    r.bloque({ id: 'palmares:coral-dorado', nombre: 'Coral dorado', detalle: 'Quedó en seco cuando se fue el mar', pisada: 'dura', arriba: '#f2b84e', lado: '#e6a83f', textura: 'seta', dureza: 0.4 });
    /* ---- De las maravillas ---- */
    r.bloque({ id: 'confines:hueso', nombre: 'Hueso gigante', detalle: 'Nadie sabe de qué animal es', pisada: 'dura', arriba: '#e9e0c9', lado: '#ddd2b8', textura: 'liso', dureza: 0.7 });
    r.bloque({ id: 'confines:vela', nombre: 'Lona de vela', detalle: 'Tela gruesa, curtida por la sal', arriba: '#e6d9ba', lado: '#ddcfae', textura: 'lana', dureza: 0.25, amortigua: 0.4 });
    for (const id of ['sabana', 'selva', 'palmares']) r.receta({ da: 'base:tabla', cantidad: 2, pide: { [`${id}:tronco`]: 1 } });
    for (const id of ['sabana', 'selva', 'palmares']) r.receta({ da: 'base:nubita', cantidad: 2, pide: { [`${id}:hojas`]: 3 } });

    const fondo = 'base:pizarra', confin = true;
    r.bioma({ id: 'sabana', nombre: 'Sabana de los Baobabs', confin, aire: '#ffdf9a', grados: 28, suelo: { cima: 'sabana:pasto', relleno: 'base:arcilla', fondo }, decorar: sabana });
    r.bioma({ id: 'selva', nombre: 'Selva Honda', confin, aire: '#b9f0a0', grados: 25, suelo: { cima: 'selva:pasto', relleno: 'base:arcilla', fondo }, decorar: selva });
    r.bioma({ id: 'canon', nombre: 'Cañón Rojo', confin, aire: '#ffb58a', grados: 30, precipitacion: { nombre: 'Lluvia de arena', color: '#dc9a68', caida: 2.4, tamano: 0.08 }, suelo: { cima: 'canon:arena', relleno: 'canon:terracota', fondo }, capas: ['canon:clara', 'canon:oscura'], decorar: canon });
    r.bioma({ id: 'palmares', nombre: 'Costa de los Palmares', confin, llano: true, aire: '#c8f4ff', grados: 27, suelo: { cima: 'palmares:arena', relleno: 'palmares:arena', fondo }, decorar: palmares });

    r.etapa({ id: 'islas-de-los-confines', cosido: 'no', orden: 5, confin: 'solo', generar: repartir });
    r.etapa({ id: 'biomas-de-los-confines', cosido: 'no', orden: 25, confin: 'solo', generar: asignar });
    r.etapa({ id: 'franjas-del-canon', orden: 32, confin: 'solo', generar: pintar });
    // Después del agua y los minerales, y antes de los refugios de montaña, que buscan roca que nadie usó.
    r.etapa({ id: 'maravillas', orden: 135, confin: 'solo', generar: (ctx) => levantar(ctx, r.existe(COFRE) ? COFRE : null) });

    /* ---- Encontrarlas ---- */
    const def = (id: string) => MARAVILLAS.find((d) => d.id === id)!;
    r.contador({ id: 'maravillas', discreto: true, etiqueta: 'maravillas', color: DORADO, valor: () => (g.vistas.length ? `${g.vistas.length}/${maravillas.length}` : '') });
    r.lugar({ id: 'maravillas', lista: () => maravillas.map((m) => ({ id: `maravilla:${m.id}`, nombre: def(m.id).nombre, detalle: g.vistas.includes(m.id) ? def(m.id).al : 'Una maravilla de los confines. Acercate a verla', pos: m.centro, signo: 'maravilla', color: DORADO, cerca: m.radio + ASOMA })) });
    r.sistema({
      id: 'confines',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      // Las maravillas son de cada archipiélago; lo demás va con quien juega.
      viaja: (d, alla) => ({ ...(d as Guardado), vistas: (alla as Guardado | undefined)?.vistas ?? [] }),
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        maravillas = (j.datos.maravillas as Maravilla[] | undefined) ?? [];
        espera = 0;
        reloj = CUENTA;
      },
      actualizar(j, dt) {
        // En una partida empezada, que se sepa que el mundo ahora es más grande.
        if (!g.sabe && maravillas.length && (reloj -= dt) <= 0) { g.sabe = true; if (!j.partidaNueva) j.avisar('La bruma se corrió. Más allá de las últimas islas aparecieron otras tierras: los confines.', 9000); }
        if ((espera -= dt) > 0) return;
        espera = 0.5;
        const { pos } = j.jugador, m = maravillas.find((x) => !g.vistas.includes(x.id) && Math.hypot(x.centro[0] - pos[0], x.centro[2] - pos[2]) < x.radio + LLEGA && Math.abs(x.centro[1] - pos[1]) < 30);
        if (!m) return;
        g.vistas.push(m.id);
        g.sabe = true;
        const todas = g.vistas.length === maravillas.length, corazon = todas && !g.corazon && r.existe(CORAZON);
        j.inventario.sumar(r.num(MONEDA), PREMIO + (todas ? TODAS : 0));
        if (corazon) { g.corazon = true; j.inventario.sumar(r.num(CORAZON), 1); }
        j.eventos.emitir('experiencia', { puntos: PUNTOS });
        j.eventos.emitir('contadores', undefined);
        [392, 494, 587, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.9, onda: 'triangle', volumen: 0.08, demora: i * 0.13 }));
        j.avisar(todas ? `${def(m.id).nombre}. Era la última: ya viste todas las maravillas de estos confines. Te llevás ${PREMIO + TODAS} monedas${corazon ? ' y un corazón' : ''}.` : `${def(m.id).nombre}. ${def(m.id).al} (+${PREMIO} monedas)`, 9000);
        j.guardar();
      },
    });
  },
} satisfies Paquete;
