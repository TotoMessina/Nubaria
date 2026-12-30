import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { paño, par, piel } from '../../render/animales';
import { completar } from '../../render/materias';
import type { Tela } from '../../render/brazo';
import { pieza, unir } from '../../render/piezas';
import { bufanda, frente, oscurecer, pecho, pelo, Persona, type Ropa } from '../habitantes/persona';
import { barba, barbita, cola, cresta, melena, moño, rizos, trenzasLargas } from '../habitantes/cabellera';
import type { Personaje } from '../habitantes/personajes';
import { abajo, arriba, lentes, sombrero } from '../habitantes/vestuario';
import { rasgosElegidos } from '../habitantes/rasgos';
import { DE_QUIEN_JUEGA } from '../habitantes/talle';
import type { Traje } from './viva';
import { OJOS, PELOS, PIELES, type Aspecto, type Atuendo } from './prendas';

type G = THREE.BufferGeometry;
const CLARA = '#efe6d4', SUELA = '#efe9dc';
const mas = (c: Color, k: number) => oscurecer(c, k);
const corta = (p: string) => p.slice(5);

/* ---- La cabeza ---- */
function cabellera(a: Aspecto, tapado: boolean): G[] {
  const c = PELOS[a.pelo]!, corto = () => melena(c, frente(0.183, 0.092, 0.02), 0.012, true);
  const l: G[] = a.barba === 'sin' ? [] : [a.barba === 'corta' ? barbita(c) : barba(c, 0.1)];
  if (a.corte === 'rapado') l.push(piel(pelo(frente(0.183, 0.1, 0.03), 0.0025, 5), c, 0.1));
  else if (a.corte === 'corto') l.push(corto());
  else if (a.corte === 'rodete') l.push(corto(), moño(c, tapado ? [0, 0.12, -0.13] : [0, 0.262, -0.07], 0.045));
  else if (a.corte === 'cola') l.push(corto(), cola(c), pieza(new THREE.TorusGeometry(0.016, 0.006, 8, 16), mas(c, 0.45), [0, 0.183, -0.102], [1, 1, 1], [0.35, 0, 0]));
  else if (a.corte === 'trenzas') l.push(melena(c, frente(0.188, 0.11, 0.03), 0.013, true), ...trenzasLargas(c));
  else if (a.corte === 'cresta') l.push(
    piel(pelo(frente(0.183, 0.1, 0.05), 0.002, 5), `#${new THREE.Color(PIELES[a.piel]!).lerp(new THREE.Color(c), 0.4).getHexString()}`, 0.1),
    // Con sombrero, sólo queda lo rapado.
    ...(tapado ? [] : [cresta(c)]),
  );
  else if (a.corte === 'largo') l.push(melena(c, (g) => (g < 0.75 ? 0.182 : g < 1.3 ? 0.182 - ((g - 0.75) / 0.55) * 0.31 : -0.13 - (g - 1.3) * 0.045), 0.013, true));
  else l.push(...rizos(c, frente(0.187, 0.11, 0.035), 0.012, { tapado, fino: true }));
  return l;
}
/** Va por el pecho, con el nudo abajo del cuello. */
const corbata = (c: Color, afuera: number): G[] => [
  piel(paño(16, 4, (u, v) => { const y = 1.36 - u * 0.33, x = (v - 0.5) * (0.026 + 0.034 * Math.min(1, u * 1.3)) * (u > 0.9 ? (1 - u) * 10 : 1); return [x, y, pecho(x, y, afuera) + 0.004]; }), (_x, y) => (Math.sin(y * 150) > 0.72 ? mas(c, 0.6) : c), 0.04),
  pieza(new THREE.SphereGeometry(0.019, 10, 8), c, [0, 1.368, pecho(0, 1.36, afuera) + 0.002], [1, 0.9, 0.6]),
];

const calzado = (id: string, c: Color): { color: Color; alta: number } => (id === 'zapatillas' ? { color: c, alta: 0.075 } : id === 'zapatos' ? { color: c, alta: 0.06 } : id === 'altas' ? { color: c, alta: 0.42 } : { color: c, alta: 0.2 });

/** Quien juega, de pie y con lo que lleva puesto. */
export function vestir(t: Atuendo, a: Aspecto, traje?: Pick<Traje, 'armar' | 'tela' | 'ancho'>): Persona {
  const cejas = { finas: 0.6, normales: 1, gruesas: 1.55 }[a.cejas];
  const p: Omit<Personaje, 'pinta'> = { id: 'yo', nombre: '', bioma: '', ropa: t.torso.color, piel: traje?.tela().piel ?? PIELES[a.piel]!, pelo: PELOS[a.pelo]!, ojos: OJOS[a.ojos]!.color, cejas, talle: DE_QUIEN_JUEGA[a.cuerpo], cara: traje ? null : rasgosElegidos(a.rostro, cejas), ...(a.marca === 'ninguna' ? {} : { marca: a.marca }), llama: '#ffd9a0', voz: 300, techo: '', misiones: [], despedida: [] };
  const yo = new Persona({ ...p, pinta: traje?.armar ?? ((): Ropa => {
    const s = arriba(corta(t.torso.id), t.torso.color), pie = calzado(corta(t.pies.id), t.pies.color), gorro = corta(t.cabeza.id), d = corta(t.detalle.id), tapa = !['sin-gorro', 'corona'].includes(gorro);
    const ropa = [...s.ropa, ...(d === 'bufanda' ? bufanda(t.detalle.color) : d === 'corbata' ? corbata(t.detalle.color, s.afuera) : [])], piernas = [...(s.piernas ?? []), ...abajo(corta(t.piernas.id), t.piernas.color, p.piel, pie)];
    if (corta(t.pies.id) === 'zapatillas') { const suelas = par(pieza(new THREE.BoxGeometry(0.094, 0.02, 0.22), SUELA, [0.094, 0.011, 0.035])), n = piernas.length - 2; suelas.forEach((x, i) => { piernas[n + i] = unir(piernas[n + i]!, x); }); }
    // Lo de abajo y el gorro no son de lo mismo que el abrigo.
    for (const g of [...piernas.slice(-2)]) completar(g, 'algodon');
    return { tela: s.tela, cabeza: [...cabellera(a, tapa), ...sombrero(gorro, t.cabeza.color), ...(d.startsWith('anteojos') ? lentes(t.detalle.color, d === 'anteojos-sol') : [])], ropa, piernas, manga: s.manga, puno: s.puno, ...(s.corta ? { corta: p.piel } : {}) };
  }) });
  if (traje?.ancho) yo.ensanchar(traje.ancho);
  return yo;
}
/** Lo que se ve en los brazos al jugar. */
export function telaDe(t: Atuendo, a: Aspecto): Tela & { piel: Color } {
  const s = arriba(corta(t.torso.id), t.torso.color);
  for (const g of s.ropa) g.dispose();
  return { manga: corta(t.torso.id) === 'rayas' ? (_x, _y, z) => ((z * 9) % 1 < 0.5 ? s.manga : CLARA) : s.manga, puno: s.puno, costura: s.costura ?? s.puno, corta: !!s.corta, tela: s.tela ?? 'algodon', piel: PIELES[a.piel]! };
}
