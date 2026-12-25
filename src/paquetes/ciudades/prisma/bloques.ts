import { RUMBOS } from '../../../motor/formas';
import type { Mundo } from '../../../motor/mundo';
import type { Registro } from '../../../motor/registro';
import type { DefBloque, DefReceta, Vec3 } from '../../../motor/tipos';
import { rumboDe } from '../../formas';
import { rumboFrente, rumboVentana } from '../../muebles/rumbos';
import * as M from './modelos';

const de = (id: string) => `ciudades:${id}` as const;
export const PARED = de('pared-cal'), AZULEJO = de('azulejo'), BALDOSA = de('baldosa-rosa'), ESCALERA = de('escalera-cal'), CELOSIA = de('celosia'), FAROL = de('farol-estrella'), ESTANDARTE = de('estandarte-astro'), APAGADO = de('astro-apagado'), ASTRO = de('astro'),
  TELESCOPIO = de('telescopio'), MIRA = de('mira'), PLANETARIO = de('planetario'), LAMPARA = de('lampara-lente'), ESPEJO = de('espejo'), ESPEJO_B = de('espejo-b'), CRISTAL = de('puerta-cristal'), CARTAS = de('cartas'), RELOJ = de('reloj-sol'), ARENA = de('reloj-arena'), HORNO = de('horno-vidrio'), PULIDOR = de('pulidor'), CARTA = de('carta-cielo');
/** Los colores de cúpula, cada uno con su medio bloque para que salga redonda. */
export const CUPULAS = { turquesa: de('cupula-turquesa'), coral: de('cupula-coral'), oro: de('cupula-oro'), noche: de('cupula-noche') } as const;
export type Esmalte = keyof typeof CUPULAS;

/** El telescopio grande mira hacia donde la cúpula está abierta. */
const haciaElCielo = (m: Mundo, [x, y, z]: Vec3): number => {
  const libre = RUMBOS.find(([a, b]) => { for (let k = 3; k < 10; k++) if (m.solido(x + a * 4, y + k, z + b * 4)) return false; return true; }) ?? RUMBOS[0];
  return Math.atan2(libre[0], libre[1]);
};

/** Lo que se construye en la ciudad de prisma: cal, azulejos y cúpulas esmaltadas. `usar` son los que hacen algo. */
export function bloques(r: Registro, usar: Partial<Record<string, DefBloque['alUsar']>>): void {
  const cal = { arriba: '#f2eadb', lado: '#e9dfcd', textura: 'nieve', pisada: 'dura', dureza: 0.7 } as const;
  r.bloque({ id: PARED, nombre: 'Pared encalada', ...cal, detalle: 'Blanca para que rebote el sol. Adentro siempre está fresco' });
  for (let k = 0; k < 4; k++) r.bloque({ id: k ? `${ESCALERA}-${k}` : ESCALERA, nombre: 'Escalera encalada', ...cal, forma: { clase: 'escalera', rumbo: k },
    ...(k ? { colocable: false, suelta: { [ESCALERA]: 1 } } : { detalle: 'Sube hacia donde mirás, y se camina sin saltar', alColocar: (j) => { const n = rumboDe(j.jugador.yaw); return r.num(n ? `${ESCALERA}-${n}` : ESCALERA); } }) });
  r.bloque({ id: AZULEJO, nombre: 'Azulejo', arriba: '#58809a', lado: '#4c728d', textura: 'ladrillo', pisada: 'dura', dureza: 0.8, detalle: 'Barro esmaltado de azul. Para guardas y zócalos' });
  r.bloque({ id: BALDOSA, nombre: 'Baldosa rosa', arriba: '#d3a58c', lado: '#c0917a', textura: 'ladrillo', pisada: 'dura', dureza: 0.8, detalle: 'Arenisca cortada y pulida' });
  const TONOS: Record<Esmalte, [nombre: string, arriba: DefBloque['arriba'], lado: DefBloque['arriba']]> = { turquesa: ['turquesa', '#3fa39b', '#358f8a'], coral: ['coral', '#d5745c', '#c4654f'], oro: ['dorada', '#dcae52', '#cc9c43'], noche: ['azul noche', '#3a4c86', '#324275'] };
  for (const [k, [nombre, arriba, lado]] of Object.entries(TONOS) as [Esmalte, (typeof TONOS)[Esmalte]][]) {
    const comun = { arriba, lado, textura: 'liso', pisada: 'dura', dureza: 0.7 } as const;
    r.bloque({ id: CUPULAS[k], nombre: `Cúpula ${nombre}`, ...comun, detalle: 'Tejas esmaltadas, para techos redondos' });
    r.bloque({ id: `${CUPULAS[k]}-losa`, nombre: `Media cúpula ${nombre}`, ...comun, forma: { clase: 'losa' }, detalle: 'Para que las cúpulas salgan redondas' });
  }
  const mueble = { arriba: '#b98f5f', lado: '#8a5f3e', pisada: 'madera', dureza: 0.5 } as const, fijo = { colocable: false } as const;
  r.bloque({ id: CELOSIA, nombre: 'Celosía', ...cal, dureza: 0.4, choca: true, modelo: M.celosia, giro: rumboVentana, miniatura: M.chico(M.celosia, 0.42, 0.45), detalle: 'Deja pasar el aire y corta el sol en estrellas' });
  r.bloque({ id: FAROL, nombre: 'Farol de estrella', ...mueble, arriba: '#ffe6a8', lado: '#d9ae58', dureza: 0.2, brillo: 0.3, luz: { color: [0.6, 0.42, 0.24], radio: 8 }, modelo: M.farol, vidrio: M.luzFarol, giro: () => 0, miniatura: M.chico(M.farol, 0.5, 0.55), detalle: 'Se cuelga de un techo' });
  r.bloque({ id: ESTANDARTE, nombre: 'Estandarte del astro', ...mueble, arriba: '#26304f', dureza: 0.2, modelo: M.estandarte, giro: rumboFrente, miniatura: M.chico(M.estandarte, 0.2, 0.1), detalle: 'Una estrella encima de la bruma. Va contra una pared' });
  r.bloque({ id: APAGADO, nombre: 'Astro apagado', ...mueble, arriba: '#5c6474', lado: '#7c7466', pisada: 'cristal', dureza: 0.2, modelo: M.apagado, giro: () => 0, miniatura: M.chico(M.apagado, 0.42, 0.5), detalle: 'Un mundo de vidrio que perdió la luz. Se cuelga de un techo' });
  r.bloque({ id: ASTRO, nombre: 'Astro encendido', ...mueble, arriba: '#ffd6a0', lado: '#d9ae58', pisada: 'cristal', dureza: 0.2, brillo: 0.4, luz: { color: [0.44, 0.3, 0.2], radio: 9 }, modelo: M.astro, vidrio: M.luzAstro, giro: () => 0, miniatura: M.chico(M.astro, 0.42, 0.5), detalle: 'Alumbra como un atardecer chiquito. Se cuelga de un techo' });
  r.bloque({ id: ARENA, nombre: 'Reloj de arena', ...mueble, arriba: '#e2b48c', choca: true, modelo: M.arena, vidrio: M.vidrioArena, giro: () => 0, miniatura: M.chico(M.arena, 0.42, 0.45), detalle: 'Al usarlo dice cuánto falta para que cambie el día', alUsar: usar[ARENA] });
  const obra = { ...mueble, ...fijo, suelta: { [PARED]: 1 }, choca: true } as const;
  r.bloque({ id: HORNO, nombre: 'Horno de vidrio', ...obra, pisada: 'dura', luz: { color: [0.9, 0.45, 0.16], radio: 6 }, modelo: M.horno, vidrio: M.fuegoHorno, giro: rumboFrente });
  r.bloque({ id: PULIDOR, nombre: 'Banco de pulir lentes', ...obra, modelo: M.pulidor, vidrio: M.lentes, giro: rumboFrente });
  r.bloque({ id: CARTA, nombre: 'Carta del cielo', ...obra, modelo: M.carta, giro: rumboFrente });
  const propio = { ...mueble, ...fijo, dureza: Infinity, suelta: {} } as const, con = (id: string) => (usar[id] ? { alUsar: usar[id]! } : {});
  r.bloque({ id: TELESCOPIO, nombre: 'El telescopio grande', ...propio, choca: true, modelo: M.telescopio, vidrio: M.lenteTelescopio, giro: haciaElCielo, ...con(TELESCOPIO) });
  r.bloque({ id: MIRA, nombre: 'Mira de terraza', ...propio, choca: true, modelo: M.mira, vidrio: M.lenteMira, giro: rumboFrente, ...con(MIRA) });
  r.bloque({ id: PLANETARIO, nombre: 'El planetario', ...propio, choca: true, modelo: M.planetario, giro: () => 0, ...con(PLANETARIO) });
  r.bloque({ id: RELOJ, nombre: 'Reloj de sol', ...propio, pisada: 'dura', choca: true, modelo: M.reloj, giro: () => 0, ...con(RELOJ) });
  r.bloque({ id: LAMPARA, nombre: 'La lámpara de la lente', ...propio, choca: true, luz: { color: [0.8, 0.45, 0.7], radio: 6 }, modelo: M.lampara, vidrio: M.luzLampara, giro: (m, [x, y, z]) => { const [a, b] = RUMBOS.find(([p, q]) => !m.solido(x + p, y, z + q) && m.cubo(x - p, y, z - q)) ?? RUMBOS[0]; return Math.atan2(a, b); }, ...con(LAMPARA) });
  // El mismo espejo, puesto en una diagonal o en la otra.
  for (const [id, giro] of [[ESPEJO, Math.PI / 4], [ESPEJO_B, -Math.PI / 4]] as const) r.bloque({ id, nombre: 'Espejo giratorio', ...propio, pisada: 'cristal', choca: true, modelo: M.espejo, vidrio: M.luna, giro: () => giro, ...con(ESPEJO) });
  r.bloque({ id: CRISTAL, nombre: 'Puerta de cristal', ...fijo, arriba: '#f3d3e8', lado: '#e8bcd9', textura: 'cristal', pisada: 'cristal', dureza: Infinity, suelta: {}, brillo: 0.2, ...con(CRISTAL) });
  r.bloque({ id: CARTAS, nombre: 'El cajón de las cartas', ...propio, choca: true, modelo: M.cartas, giro: rumboFrente, ...con(CARTAS) });

  // Se aprenden mirando: cualquiera puede construir con esto en su propio pueblo.
  const receta = (d: DefReceta) => { if (Object.keys(d.pide).every((id) => r.existe(id))) r.receta(d); };
  receta({ da: PARED, cantidad: 4, pide: { 'prisma:arenisca': 2, 'prisma:arena': 1 } });
  receta({ da: ESCALERA, cantidad: 4, pide: { [PARED]: 3 } });
  receta({ da: BALDOSA, cantidad: 4, pide: { 'prisma:arenisca': 3 } });
  receta({ da: AZULEJO, cantidad: 4, pide: { 'base:ladrillo': 2, 'cuevas:cristal': 1 } });
  receta({ da: CELOSIA, cantidad: 2, pide: { [PARED]: 2 } });
  const TINTAS: Record<Esmalte, string> = { turquesa: 'hongos:laminilla', coral: 'jardin:baya', oro: 'base:arcilla', noche: 'cuevas:cristal' };
  for (const [k, tinta] of Object.entries(TINTAS) as [Esmalte, string][]) { receta({ da: CUPULAS[k], cantidad: 4, pide: { 'base:ladrillo': 4, [tinta]: 1 } }); receta({ da: `${CUPULAS[k]}-losa`, cantidad: 4, pide: { [CUPULAS[k]]: 2 } }); }
  receta({ da: FAROL, cantidad: 2, pide: { 'base:lampara': 1, 'prisma:cristal': 1 } });
  receta({ da: ESTANDARTE, cantidad: 1, pide: { 'base:nubita': 2, 'prisma:cristal': 1 } });
  receta({ da: APAGADO, cantidad: 1, pide: { 'prisma:cristal': 3 } });
  receta({ da: ARENA, cantidad: 1, pide: { 'prisma:arena': 2, 'prisma:cristal': 1, 'base:tabla': 1 } });
}
