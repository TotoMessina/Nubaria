import { sonar } from '../../motor/sonido';
import type { Juego } from '../../motor/juego';
import type { Paquete } from '../../motor/tipos';
import * as Corona from '../ciudades/corona/bloques';
import * as Marea from '../ciudades/marea/bloques';
import * as Medianoche from '../ciudades/medianoche/bloques';
import * as Pliego from '../ciudades/pliego/bloques';
import * as Raiz from '../ciudades/raiz/bloques';
import * as Vapor from '../ciudades/vapor/bloques';
import * as Voltaje from '../ciudades/voltaje/bloques';
import { acercar, SIN_TINTE, type Tinte } from '../../render/ambiente';
import { DOMINIOS } from './dominios';
import * as plantas from './plantas';
import { HILO, puntadas, repartir, tejer, type Cosido } from './tejido';

interface Guardado { vistos: string[] }
/** Qué tan rápido cambia el cielo, por segundo. */
const CAMBIA = 0.6;

/** El Mundo Cosido: trece dominios de universos distintos en un solo mundo. Es el mapa de las partidas nuevas. */
export default {
  id: 'cosido',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    let vistos = new Set<string>(), cargado = false, espera = 0, cielo: Tinte | null = null;
    const cosido = true;

    r.bloque({ id: HILO, nombre: 'Hilo gigante', detalle: 'Con esto está cosido el mundo. Para puentes y adornos', arriba: '#c9463d', lado: '#b53a35', textura: 'lana', dureza: 0.4, amortigua: 0.3 });
    r.bloque({ id: 'voltaje:placa', nombre: 'Placa de Voltaje', detalle: 'El suelo de Voltaje. Zumba apenas', pisada: 'dura', arriba: '#4a5468', lado: '#3c4557', textura: 'laminas', dureza: 0.7 });
    r.bloque({ id: 'voltaje:chapa', nombre: 'Chapa oscura', detalle: 'Metal liso, para construir', pisada: 'dura', arriba: '#2f3542', lado: '#282d39', textura: 'liso', dureza: 0.7 });
    r.bloque({ id: 'voltaje:neon', nombre: 'Neón', detalle: 'Alumbra con luz celeste', pisada: 'cristal', arriba: '#5ff0ff', lado: '#4fe0f2', textura: 'farol', dureza: 0.4, brillo: 0.95, luz: { color: [0.25, 0.85, 1], radio: 9 } });
    r.bloque({ id: 'noche:pasto', nombre: 'Pasto de la noche', detalle: 'El suelo de Noche Larga. Se puede sembrar encima', arriba: '#54487a', lado: '#40364f', textura: ['hierba', 'tierra'], follaje: 'hierba', dureza: 0.4 });
    r.bloque({ id: 'noche:tronco', nombre: 'Tronco seco', detalle: 'De cada uno salen 2 tablas', pisada: 'madera', arriba: '#6a6070', lado: '#3a3340', textura: ['anillos', 'corteza'], dureza: 0.7 });
    r.bloque({ id: 'tinta:papel', nombre: 'Papel', detalle: 'El suelo de Tinta. Se puede sembrar encima', arriba: '#f1efe8', lado: '#e6e3da', textura: 'liso', dureza: 0.3 });
    r.bloque({ id: 'tinta:negra', nombre: 'Tinta seca', detalle: 'Un trazo negro, para construir', arriba: '#1d1c20', lado: '#18171b', textura: 'liso', dureza: 0.4 });
    r.receta({ da: 'base:tabla', cantidad: 2, pide: { 'noche:tronco': 1 } });

    for (const { bloques } of [Corona, Voltaje, Vapor, Raiz, Medianoche, Marea, Pliego]) bloques(r);

    const ciudad = { capitulo: 'Pueblos', cosido } as const;
    r.ficha(
      { ...ciudad, id: 'cosido:corona', nombre: 'Alta Corona', objeto: Corona.ESTANDARTE, detalle: 'Una muralla clara, casas de vigas a la vista y un castillo de cuatro torres. Se puede entrar a ver a la reina, y subir a la terraza.', pista: 'Está en el medio de La Corona, al sur de La Costura. Buscá los techos rojos' },
      { ...ciudad, id: 'cosido:voltaje', nombre: 'Ciudad Voltaje', objeto: Voltaje.CARTEL, detalle: 'Torres de chapa y vidrio con neón en cada piso. La gente es de metal, y muy educada.', pista: 'Está en el medio de Voltaje, al norte de La Costura. De noche se ve sola' },
      { ...ciudad, id: 'cosido:vapor', nombre: 'Última Parada', objeto: Vapor.CARTEL, detalle: 'Un pueblo de tablas y cobre alrededor de una locomotora que nunca llegó. Se puede subir a la cabina.', pista: 'Está en el medio de Cañón Rojo, al sudoeste. Seguí las chimeneas' },
      { ...ciudad, id: 'cosido:raiz', nombre: 'Raíz Honda', objeto: Raiz.CRANEO, detalle: 'Chozas de caña al pie de una pirámide con musgo. En la plaza hay un costillar que se cruza por abajo.', pista: 'Está en algún claro de Selva Honda, al oeste. Buscá la pirámide' },
      { ...ciudad, id: 'cosido:medianoche', nombre: 'Villa Vigilia', objeto: Medianoche.VITRAL, detalle: 'Caserones de techo negro y una mansión con un rosetón violeta. Adentro hay un piano.', pista: 'Está en algún llano de Noche Larga, al noroeste. Los vitrales alumbran desde lejos' },
      { ...ciudad, id: 'cosido:marea', nombre: 'Puerto Sal', objeto: Marea.ANCLA, detalle: 'Barracas con un casco dado vuelta de techo, alrededor de un galeón varado. Se sube a la cubierta por adentro.', pista: 'Está en la arena del Mar de los Palmares, al sudeste. Buscá las velas' },
      { ...ciudad, id: 'cosido:pliego', nombre: 'Borrador', objeto: Pliego.TINTERO, detalle: 'Una ciudad de papel con los filos en tinta. El castillo tiene dos lápices de torre y un libro de techo.', pista: 'Está en Tinta, al este. Es lo único con renglones' },
    );

    const fondo = 'base:pizarra';
    r.bioma({ id: 'voltaje', nombre: 'Voltaje', cosido, llano: true, aire: '#8ff4ff', grados: 20, suelo: { cima: 'voltaje:placa', relleno: 'voltaje:chapa', fondo }, decorar: plantas.voltaje });
    r.bioma({ id: 'noche', nombre: 'Noche Larga', cosido, aire: '#b9a6e8', grados: 10, suelo: { cima: 'noche:pasto', relleno: 'base:arcilla', fondo }, decorar: plantas.noche });
    r.bioma({ id: 'tinta', nombre: 'Tinta', cosido, llano: true, aire: '#ffffff', grados: 18, suelo: { cima: 'tinta:papel', relleno: 'tinta:papel', fondo }, decorar: plantas.tinta });

    const si = (id: string) => (r.existe(id) ? r.num(id) : null);
    r.etapa({ id: 'retazos', orden: 5, cosido: 'solo', viva: true, generar: repartir });
    r.etapa({ id: 'tejido', orden: 31, cosido: 'solo', generar: (ctx) => tejer(ctx, si('liquidos:agua'), si('escarcha:nieve'), si('horizonte:oro')) });
    r.etapa({ id: 'puntadas', orden: 34, cosido: 'solo', generar: puntadas });

    /** El cielo cambia de a poco al pasar de un dominio a otro. */
    const pintar = (j: Juego, dt: number): void => {
      const c = j.dimension ? undefined : (j.datos.cosido as Cosido | undefined), [x, , z] = j.jugador.pos, d = c?.dominioEn(x, z);
      if (!c) { cielo = j.render.tinte = null; return; }
      const meta: Tinte = { ...SIN_TINTE, ...d?.cielo };
      j.render.tinte = cielo = cielo ? (d ? acercar(cielo, meta, 1 - Math.exp(-dt * CAMBIA)) : cielo) : meta;
    };

    r.lugar({ id: 'dominios', lista: (j) => { const c = j.datos.cosido as Cosido | undefined; return c ? DOMINIOS.filter((d) => vistos.has(d.id)).map((d) => { const [x, z] = c.tela.medio(d); return { id: `dominio:${d.id}`, nombre: d.nombre, detalle: d.dice, pos: [x, 40, z] as const, signo: 'pueblo', color: d.color, propio: true, importante: true }; }) : []; } });
    r.sistema({
      id: 'cosido',
      guardar: (): Guardado => ({ vistos: [...vistos] }),
      cargar(_, d) { vistos = new Set((d as Guardado).vistos); cargado = true; },
      iniciar() { if (!cargado) vistos = new Set(); cargado = false; espera = 3; cielo = null; },
      actualizar(j, dt) {
        pintar(j, dt);
        if ((espera -= dt) > 0) return;
        espera = 0.5;
        const [x, , z] = j.jugador.pos, d = (j.datos.cosido as Cosido | undefined)?.dominioEn(x, z);
        if (!d || vistos.has(d.id)) return;
        vistos.add(d.id);
        [220, 330, 440].forEach((tono, i) => sonar({ tono, dura: 0.9, onda: 'triangle', volumen: 0.07, demora: i * 0.16 }));
        j.avisar(`${d.nombre}. ${d.dice}`, 6000);
        j.eventos.emitir('experiencia', { puntos: 15 });
      },
    });
  },
} satisfies Paquete;
