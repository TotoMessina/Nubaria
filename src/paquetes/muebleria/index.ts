import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Paquete, Trato, Vec3 } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { famaDe, NIVELES, precioDe } from '../fama/reglas';
import { rumboFrente } from '../muebles/rumbos';
import { Actividad, ACTIVIDADES } from '../necesidades/actividad';
import { necesidadesDe } from '../necesidades/siesta';
import { ciudadesDe } from '../propiedades/catalogo';
import { Tienda } from '../propiedades/locales';
import { ropaDe } from '../ropa/viva';
import { haciaDonde } from '../vecindad';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import * as M from './modelos';

const MONEDA = 'base:moneda';
export interface Mueble { id: `muebles:${string}`; precio: number; /** Nivel de fama desde el que se vende. */ fama?: number }
export const VENTA: readonly Mueble[] = [
  { id: 'muebles:lampara', precio: 90 }, { id: 'muebles:globo', precio: 110 }, { id: 'muebles:ropero', precio: 120 }, { id: 'muebles:espejo', precio: 140 }, { id: 'muebles:reloj', precio: 180 },
  { id: 'muebles:arana', precio: 280 }, { id: 'muebles:tocadiscos', precio: 300 }, { id: 'muebles:piano', precio: 550 }, { id: 'muebles:busto', precio: 700, fama: 3 },
];
/** Un vals corto: cada nota con lo que dura, en tiempos. 0 es silencio. */
const VALS: readonly (readonly [tono: number, dura: number])[] = [[392, 1], [523, 2], [494, 1], [523, 2], [659, 1], [587, 2], [440, 1], [587, 3], [349, 1], [494, 2], [440, 1], [494, 2], [587, 1], [523, 2], [392, 1], [523, 2], [0, 1]];
const BAJO = [131, 147, 98, 131] as const, TIEMPO = 0.34, OYE = 16, BAILAN = 7;

/** La hora como en un reloj: el juego amanece a las seis. */
export function horaDe(hora: number): string {
  const m = Math.floor((((hora * 24 + 6) % 24) * 60) / 5) * 5, h = Math.floor(m / 60), q = h % 12 || 12;
  const parte = h < 6 ? 'de la madrugada' : h < 13 ? 'de la mañana' : h < 20 ? 'de la tarde' : 'de la noche';
  return `${q === 1 ? 'Es la' : 'Son las'} ${q}:${String(m % 60).padStart(2, '0')} ${h === 12 ? 'del mediodía' : parte}.`;
}

/** Los muebles que no se fabrican: se compran en las ciudades y todos sirven para algo. */
export default {
  id: 'muebleria',
  requiere: ['base'],
  instalar(r) {
    /** Los tocadiscos que están sonando. */
    let suenan = new Map<string, { pos: Vec3; nota: number; falta: number; tiempo: number; baile: number }>(), tic = 0;
    const madera = { arriba: '#9a6f45', lado: '#6b3328', pisada: 'madera', dureza: 0.6, choca: true, giro: rumboFrente } as const satisfies Partial<DefBloque>;
    const usar = (f: (j: Juego, p: Vec3) => void) => (j: Juego, p: Vec3): boolean => { if (j.jugador.agachado || j.jugador.montura) return false; f(j, p); return true; };
    const vestirse = usar((j) => { const x = ropaDe(j); if (x) x.abrir(false); else j.avisar('No tenés otra ropa.', 2000); });

    r.bloque({ id: 'muebles:piano', nombre: 'Piano', ...madera, modelo: M.piano, miniatura: M.chicos.piano, detalle: 'Clic derecho para tocar. A quien esté cerca le gusta', alUsar: usar((j, p) => {
      if (!necesidadesDe(j)) { [262, 330, 392, 523].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.08, demora: i * 0.12 })); return; }
      j.jugador.montura = new Actividad({ ...ACTIVIDADES.guitarra, da: { diversion: 6.5 }, empieza: 'Tocás el piano. Para parar, caminá.', termina: 'Cerrás la tapa del piano, con ganas de más.' }, [...p], j.mundo.get(...p));
    }) });
    r.bloque({ id: 'muebles:tocadiscos', nombre: 'Tocadiscos', ...madera, modelo: M.tocadiscos, miniatura: M.chicos.tocadiscos, detalle: 'Clic derecho para poner o sacar la música: entretiene, y la gente baila', alUsar: usar((j, p) => {
      const k = p.join();
      if (suenan.delete(k)) return j.avisar('Levantás la púa.', 1800);
      suenan.set(k, { pos: [...p], nota: 0, falta: 0.6, tiempo: 0, baile: 2 });
      sonar({ tono: 900, hasta: 300, dura: 0.35, onda: 'sawtooth', volumen: 0.015 });
      j.avisar('Ponés un vals.', 1800);
    }) });
    r.bloque({ id: 'muebles:ropero', nombre: 'Ropero', ...madera, modelo: M.ropero, miniatura: M.chicos.ropero, detalle: 'Clic derecho para cambiarte de ropa', alUsar: vestirse });
    r.bloque({ id: 'muebles:espejo', nombre: 'Espejo', ...madera, arriba: '#c79a4a', lado: '#5a3a26', pisada: 'cristal', dureza: 0.4, modelo: M.espejo, vidrio: M.vidrioEspejo, miniatura: M.chicos.espejo, detalle: 'Clic derecho para mirarte y cambiarte', alUsar: vestirse });
    r.bloque({ id: 'muebles:reloj', nombre: 'Reloj de pie', ...madera, modelo: M.reloj, miniatura: M.chicos.reloj, detalle: 'Clic derecho para ver la hora', alUsar: usar((j) => {
      j.avisar(`${horaDe(j.hora)}${j.esNoche ? '' : ' De noche, mejor tener las lámparas prendidas.'}`, 3500);
      [523, 415].forEach((tono, i) => sonar({ tono, dura: 0.9, onda: 'sine', volumen: 0.08, demora: i * 0.45 }));
    }) });
    r.bloque({ id: 'muebles:globo', nombre: 'Globo terráqueo', ...madera, arriba: '#6fa9c4', lado: '#5a3a26', modelo: M.globo, miniatura: M.chicos.globo, detalle: 'Clic derecho para ver para dónde queda la ciudad más cercana', alUsar: usar((j) => {
      sonar({ tono: 240, hasta: 420, dura: 0.3, onda: 'triangle', volumen: 0.05 });
      const [x, , z] = j.jugador.pos, lejos = (p: Readonly<Vec3>) => Math.hypot(p[0] - x, p[2] - z), [c] = ciudadesDe(j).sort((a, b) => lejos(a.centro) - lejos(b.centro));
      if (!c) return j.avisar('Lo hacés girar. En este archipiélago no hay ninguna ciudad marcada.', 3500);
      const nombre = pueblosVecinos.lista().find((v) => claveDe(v.t) === c.clave)?.t.nombre ?? 'La ciudad más cercana', d = Math.round(lejos(c.centro) / 10) * 10;
      j.avisar(d < 60 ? `Lo hacés girar. Estás en ${nombre}.` : `Lo hacés girar. ${nombre} queda al ${haciaDonde(j.jugador.pos, c.centro)}, a unos ${d} metros.`, 4500);
    }) });
    r.bloque({ id: 'muebles:lampara', nombre: 'Lámpara de pie', arriba: '#ffdf9a', lado: '#c79a4a', pisada: 'cristal', dureza: 0.3, luz: { color: [0.7, 0.5, 0.27], radio: 10 }, modelo: M.lampara, vidrio: M.brilloLampara, giro: () => 0, miniatura: M.chicos.lampara, detalle: 'Da luz y calidez a un cuarto' });
    r.bloque({ id: 'muebles:arana', nombre: 'Araña de techo', arriba: '#ffdf9a', lado: '#c79a4a', pisada: 'cristal', dureza: 0.3, luz: { color: [0.76, 0.54, 0.28], radio: 12 }, modelo: M.arana, vidrio: M.brilloArana, giro: () => 0, miniatura: M.chicos.arana, detalle: 'Ponela contra el techo: seis velas alumbran una sala entera' });
    r.bloque({ id: 'muebles:busto', nombre: 'Busto de mármol', ...madera, arriba: '#dcd8d0', lado: '#b9b4ab', pisada: 'dura', dureza: 0.9, modelo: M.busto, miniatura: M.chicos.busto, detalle: 'Con tu cara, o algo parecido. Sólo lo hacen para celebridades' });

    const abrir = (j: Juego): void => {
      const f = famaDe(j), oro = j.inventario.cuentaDe(MONEDA), nivel = j.creativo ? 9 : f?.nivel ?? 9;
      const trato = (m: Mueble): Trato => ({ pide: [{ id: MONEDA, cantidad: precioDe(j, m.precio), ...(puede(m) ? {} : { hay: oro }) }], da: [{ id: m.id, cantidad: 1 }], detalle: `${r.def(r.num(m.id)).nombre}. ${(m.fama ?? 0) > nivel ? `Sólo para quien tiene fama de ${NIVELES[m.fama!]!.nombre.toLowerCase()}` : r.def(r.num(m.id)).detalle ?? ''}` });
      const puede = (m: Mueble) => (m.fama ?? 0) <= nivel && (j.creativo || oro >= precioDe(j, m.precio));
      j.hablar({ nombre: 'Mueblería', color: '#8fc0a0', parrafos: [`Tenés ${oro} monedas. Todo suma para la nota de tu casa: lo distinto vale más que lo repetido.`, ...(f ? [f.resumen()] : []), ...[bandosDe(j)?.resumen('corona') ?? ''].filter(Boolean)], tratos: VENTA.filter((m) => !puede(m)).map(trato), opciones: [
        { texto: 'Hasta luego' },
        ...VENTA.filter(puede).map((m) => ({ texto: 'Comprar', trato: trato(m), accion: () => {
          if (!j.creativo && !j.inventario.gastar(r.num(MONEDA), precioDe(j, m.precio))) return;
          j.inventario.sumar(r.num(m.id), 1);
          [523, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.08, demora: i * 0.09 }));
          j.avisar(`${r.def(r.num(m.id)).nombre}: está en tu mochila. Ponelo en tu casa.`, 3500);
          j.guardar();
          abrir(j);
        } })),
      ] });
    };
    const tienda = new Tienda('muebleria', { nombre: 'Mueblería', rotulo: 'Ver los muebles', arriba: 'MUEBLERÍA', abajo: 'Para tu casa', fondo: '#2f6650', color: '#8fc0a0' }, abrir);
    r.lugar({ id: 'muebleria', lista: () => tienda.lugares() });
    r.ficha({ id: 'muebleria', capitulo: 'Viajes', nombre: 'La mueblería', objeto: 'muebles:piano', detalle: 'Piano, tocadiscos, ropero, espejo, reloj, lámparas y más. No se fabrican: se compran en las ciudades. Todos suman para la nota de tu casa.', pista: 'Buscá el cartel verde de una ciudad.' });

    r.sistema({
      id: 'muebleria',
      iniciar(j) { suenan = new Map(); tienda.iniciar(j); },
      actualizar(j, dt) {
        tienda.actualizar(j, dt);
        const [x, y, z] = j.jugador.pos, lejos = ([a, b, c]: Readonly<Vec3>) => Math.hypot(a + 0.5 - x, b - y, c + 0.5 - z), num = r.num('muebles:tocadiscos');
        for (const [k, s] of suenan) {
          const d = lejos(s.pos);
          if (j.mundo.get(...s.pos) !== num) { suenan.delete(k); continue; }
          if ((s.falta -= dt) <= 0) {
            const [tono, dura] = VALS[s.nota]!, v = 0.07 * Math.max(0, 1 - d / OYE);
            s.falta += dura * TIEMPO;
            if (v && tono) sonar({ tono, dura: dura * TIEMPO * 1.5, onda: 'triangle', volumen: v });
            // El bajo marca el primer tiempo de cada tres.
            if (v) for (let i = 0; i < dura; i++) if ((s.tiempo + i) % 3 === 1) sonar({ tono: BAJO[Math.floor((s.tiempo + i) / 6) % 4]!, dura: 0.5, onda: 'triangle', volumen: v * 0.8, demora: i * TIEMPO });
            s.tiempo += dura;
            s.nota = (s.nota + 1) % VALS.length;
          }
          if ((s.baile -= dt) > 0) continue;
          s.baile = 5;
          if (d < OYE / 2) j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 3, fuente: 'tocadiscos' });
          for (const q of j.interactuables) if (q.persona && !q.persona.ocupado) { const [a, b, c] = q.centro(); if (Math.hypot(a - s.pos[0] - 0.5, b - s.pos[1], c - s.pos[2] - 0.5) < BAILAN) q.persona.reaccionar?.('baila'); }
        }
        // El reloj de pie sólo se oye al lado.
        if ((tic -= dt) > 0) return;
        tic = 1;
        const cel = r.num('muebles:reloj'), o = [Math.floor(x), Math.floor(y), Math.floor(z)] as const;
        for (let a = -3; a <= 3; a++) for (let b = -1; b <= 2; b++) for (let c = -3; c <= 3; c++) if (j.mundo.get(o[0] + a, o[1] + b, o[2] + c) === cel) return sonar({ tono: Math.floor(j.hora * 480) % 2 ? 1500 : 1250, dura: 0.02, onda: 'square', volumen: 0.012 });
      },
    });
  },
} satisfies Paquete;
