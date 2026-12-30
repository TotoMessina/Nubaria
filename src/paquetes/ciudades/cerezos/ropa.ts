import * as THREE from 'three';
import { barba, melena, moño, trenza } from '../../habitantes/cabellera';
import type { Color } from '../../../motor/tipos';
import { cuelga } from '../../habitantes/talle';
import { en, esfera, paño, piel } from '../../../render/animales';
import { estampa } from '../../../render/estampa';
import { como } from '../../../render/materias';
import { pieza, torno, tubo, vuelta, type Tres } from '../../../render/piezas';
import { frente, oscurecer, pantalon, pecho, pelo, prenda, type Ropa } from '../../habitantes/persona';
import type { Personaje } from '../../habitantes/personajes';
import { accesorio, arreglo, delRopero, detalles, type Variante } from '../../habitantes/vestuario';
import { rollo } from '../escarcha/ropa';
import type { Cultura, Rol } from '../tipos';

type G = THREE.BufferGeometry;
type Cabeza = 'rodete' | 'alto' | 'paja' | 'panuelo' | 'flores' | 'capucha' | 'coletas' | 'corto';
/** Con lo que deja la espalda despejada, puede asomar el pelo. */
const DESPEJADAS: readonly Cabeza[] = ['corto', 'paja'];
interface Traje extends Variante { bata: Color; faja: Color; /** `peinado`: el suyo, a la vista. */ cabeza: Cabeza | 'peinado'; tela?: Color; /** Flores estampadas en la falda. */ flores?: Color; /** Chaleco largo y abierto, encima de la bata. */ chaleco?: Color; delantal?: Color; /** Bata corta, con pantalón. */ corta?: Color; tiras?: true; bolso?: true; barba?: number; pelo?: Color }

const PIEL: Color[] = ['#e2b38f', '#c98f6b', '#a86f50', '#efcaa9', '#8a5a40', '#d6a27e'], PELO: Color[] = ['#1c1618', '#2d2022', '#4a3028', '#15151a', '#6b4636'], OJOS: Color[] = ['#3a2618', '#4a3a2a', '#2a2a30', '#5a4a3a'];
const TINTA = '#2b2730', PAPEL = '#f1e6d2', LACA = como('loza', '#a8382e'), ORO = como('metal', '#d9b25a'), PAJA = '#cdb277', PETALO = '#f2a9c2', ZUECO = '#6b4a45';
/** Cómo se viste cada uno según lo que hace. */
const TRAJES: Record<string, Traje> = {
  custodia: { bata: '#6a4470', faja: ORO, cabeza: 'rodete', chaleco: '#3f2b48', flores: PETALO, pelo: '#d9d4d0' }, mercader: { bata: '#3f6a6a', faja: '#d98a5a', cabeza: 'paja', corta: '#3a3a44', bolso: true }, escriba: { bata: PAPEL, faja: TINTA, cabeza: 'alto', chaleco: '#4a4a58', tiras: true },
  tabernera: { bata: '#d98aa2', faja: '#7a3a4a', cabeza: 'panuelo', tela: PAPEL, delantal: '#f4ecdc' }, velador: { bata: '#33405a', faja: LACA, cabeza: 'capucha', tela: '#28324a', corta: '#262a36' }, jardinera: { bata: '#6f8a5a', faja: '#4a5a3a', cabeza: 'paja', corta: '#4a4438', tiras: true },
  farolero: { bata: '#c9643c', faja: '#4a3028', cabeza: 'corto', delantal: '#8a6a50', corta: '#3e3230', barba: 0.06 }, rastrillo: { bata: '#d8cdb4', faja: '#7f8a6a', cabeza: 'panuelo', tela: '#7f9a8a', corta: '#5a5a50' }, nina: { bata: '#f0b3c6', faja: LACA, cabeza: 'coletas', flores: '#ffffff' },
  nino: { bata: '#6a9ab0', faja: PAPEL, cabeza: 'corto', corta: '#4a5a70' }, cartera: { bata: '#a8382e', faja: PAPEL, cabeza: 'paja', corta: '#33303a', bolso: true }, vecina: { bata: '#8fb0b8', faja: '#c9647e', cabeza: 'flores', flores: PAPEL }, vecino: { bata: '#4f4a58', faja: '#b98a4a', cabeza: 'alto', corta: '#33303a', barba: 0.1 },
};
/** Otros trajes para los que no tienen un oficio a la vista: así dos vecinos rara vez van iguales. */
const OTROS: Record<string, readonly Traje[]> = {
  vecina: [{ bata: '#c9a0b8', faja: '#6a4a78', cabeza: 'peinado', gorro: 'flores', tela: PETALO, extra: 'chal', tonoExtra: '#f0e4d8' }, { bata: '#7a9a78', faja: '#e8d8a8', cabeza: 'rodete', flores: '#f4ecdc' }, { bata: '#d8a868', faja: LACA, cabeza: 'peinado', delantal: PAPEL }, { bata: '#6f7fa8', faja: PETALO, cabeza: 'paja', flores: '#dfe4f0', bolso: true }],
  vecino: [{ bata: '#7a8a9a', faja: TINTA, cabeza: 'peinado', corta: '#3a3a44', chaleco: '#4a5a6a' }, { bata: '#8a6a4a', faja: '#3a4a3a', cabeza: 'corto', tela: LACA, corta: '#4a4038', tiras: true }, { bata: '#5a7a6a', faja: PAPEL, cabeza: 'paja', corta: '#33403a', barba: 0.05 }],
  nina: [{ bata: '#a8c8d8', faja: '#e88a9a', cabeza: 'peinado', flores: PETALO }, { bata: '#f0d08a', faja: LACA, cabeza: 'peinado', gorro: 'flores', tela: PETALO }], nino: [{ bata: '#c9785a', faja: TINTA, cabeza: 'peinado', corta: '#4a4038' }, { bata: '#7a9a6a', faja: PAPEL, cabeza: 'alto', corta: '#4a5a40' }],
};
const florcita = (x: number, y: number, z: number, r: number, tono: Color): G[] => [...vuelta(5, (c, s) => pieza(new THREE.SphereGeometry(r * 0.55, 7, 5), tono, [x + c * r * 0.7, y + s * r * 0.7, z], [1, 1, 0.5])), pieza(new THREE.SphereGeometry(r * 0.3, 6, 5), ORO, [x, y, z + r * 0.2])];

function cabeza(tipo: Cabeza, c: Color, tela: Color): G[] {
  const corto = () => melena(c, frente(0.183, 0.092, 0.02), 0.012), nudo = (y: number, z: number, r: number) => moño(c, [0, y, z], r, [1, 0.86, 1]), aguja = (y: number, z: number, tono: Color) => pieza(tubo([[-0.11, y + 0.03, z], [0.11, y - 0.02, z + 0.01]] as Tres[], 0.0055, 0.5, 5, 6), tono, [0, 0, 0]);
  switch (tipo) {
    // Rodete grande con dos agujas y una flor.
    case 'rodete': return [corto(), nudo(0.25, -0.07, 0.066), nudo(0.3, -0.06, 0.036), aguja(0.27, -0.07, LACA), aguja(0.245, -0.08, ORO), ...florcita(0.085, 0.235, 0.0, 0.026, PETALO)];
    // Un nudo alto atado con una cinta.
    case 'alto': return [corto(), nudo(0.285, -0.03, 0.036), rollo(0.026, 0.009, 0.258, -0.03, LACA), piel(paño(6, 3, (u, v) => [0.02 + u * 0.05 + (v - 0.5) * 0.016, 0.258 - u * 0.09, -0.055 - u * 0.03]), LACA, 0.08)];
    // Sombrero de paja, ancho y en punta, atado abajo del mentón.
    case 'paja': return [corto(), piel(torno([[0, 0.325], [0.05, 0.296], [0.13, 0.244], [0.225, 0.178], [0.222, 0.17], [0.12, 0.226], [0, 0.29]], 40), (x, y, z) => (Math.sin(Math.atan2(z, x) * 26) > 0.55 || Math.abs((y * 60) % 3) < 0.4 ? '#b0935a' : PAJA), 0.1), ...[-1, 1].map((k) => pieza(tubo([[k * 0.1, 0.19, 0.01], [k * 0.093, 0.06, 0.04], [k * 0.03, -0.055, 0.07]] as Tres[], 0.004, 1, 9, 5), LACA, [0, 0, 0]))];
    case 'panuelo': return [piel(pelo(frente(0.186, 0.12, 0.02), 0.02, 9), tela, 0.08), rollo(0.098, 0.01, 0.186, -0.002, oscurecer(tela, 0.82), 1, 1.13, 0.12), pieza(new THREE.SphereGeometry(0.02, 9, 7), tela, [0, 0.15, -0.125]), ...[-1, 1].map((k) => piel(paño(6, 3, (u, v) => [k * (0.01 + u * 0.05) + (v - 0.5) * 0.03, 0.15 - u * 0.1, -0.128 - Math.sin(u * 2.6) * 0.03]), tela, 0.1))];
    // Pelo largo con una corona de flores.
    case 'flores': return [corto(), ...trenza(0, 8, c).map((g) => g.translate(0, 0, -0.2)), ...vuelta(11, (x, z, _a, i) => florcita(0, 0, 0, 0.021, i % 3 ? PETALO : PAPEL).map((g) => g.rotateY(Math.atan2(x, z)).translate(x * 0.103, 0.205 + Math.sin(i * 2) * 0.004, z * 0.118 - 0.004))).flat()];
    case 'capucha': return [corto(), piel(pelo((a) => (a < 0.85 ? 0.205 : a < 1.35 ? 0.205 - ((a - 0.85) / 0.5) * 0.36 : -0.155), 0.03, 6), tela, 0.12), rollo(0.105, 0.02, -0.07, 0, oscurecer(tela, 0.85), 1.05, 1.05)];
    case 'coletas': return [melena(c, frente(0.187, 0.11, 0.03), 0.013), ...[-1, 1].flatMap((k) => [moño(c, [k * 0.1, 0.225, -0.04], 0.042), rollo(0.02, 0.008, 0.215, 0, LACA).translate(k * 0.088, 0, -0.035)])];
    case 'corto': return [corto(), rollo(0.1, 0.009, 0.182, -0.002, tela, 1, 1.13, 0.1)];
  }
}

function vestir(p: Personaje, t: Traje): Ropa {
  const sombra = oscurecer(t.bata, 0.76), ropa: G[] = [
    // Una bata cruzada: el lado izquierdo tapa al derecho y se ve el borde.
    prenda((x, y, z) => { const cruce = 0.1 - (1.4 - y) * 0.36; return z > 0.02 && y > 1.04 && Math.abs(x + cruce) < 0.017 ? PAPEL : z > 0.02 && y > 1.2 && Math.abs(x - cruce) < 0.017 ? PAPEL : y < 0.9 ? sombra : t.bata; }, 0.014, 0, 'cerezos-3'),
    // La faja, ancha, con su cordón y el moño atrás.
    piel(paño(6, 40, (u, v) => { const a = v * Math.PI * 2, y = 0.95 + u * 0.14, r = 0.152 + Math.sin(u * Math.PI) * 0.006; return [Math.cos(a) * r * 1.05, y, Math.sin(a) * r * 0.82]; }), t.faja, 0.06), rollo(0.158, 0.007, 1.02, 0, oscurecer(t.faja, 0.6), 1.05, 0.82),
    ...[-1, 1].map((k) => piel(paño(7, 7, (u, v) => [k * (0.01 + u * 0.12), 1.03 + (v - 0.5) * 0.13 * Math.sin(0.4 + u * 2.4), -0.135 - Math.sin(u * Math.PI) * 0.05]), t.faja, 0.09)), piel(en(esfera(0.028, 9), [0, 1.03, -0.15]), oscurecer(t.faja, 0.85), 0.08),
    // Los hombros de la manga, un poco caídos.
    ...[-1, 1].map((k) => piel(en(new THREE.SphereGeometry(0.078, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), [k * 0.175, 1.315, 0], [1, 1.05, 1], [0, 0, -k * 0.5]), t.bata, 0.08)),
  ];
  if (t.chaleco) { const tono = t.chaleco; ropa.push(estampa(paño(20, 34, (u, v) => { const a = (v - 0.5) * 5.1, r = 0.158 + u * 0.085; return [Math.sin(a) * r * 1.12, 1.37 - u * 0.86, -Math.cos(a) * r * 0.84 - Math.sin(v * 30) * 0.004 * u]; }), (x, y, z) => (y < 0.55 ? ORO : z > 0.05 && Math.abs(x) < 0.135 ? ORO : tono), 0.08, 'cerezos-2')); }
  if (t.delantal) { const tono = t.delantal; ropa.push(cuelga(estampa(paño(14, 12, (u, v) => { const y = 0.96 - u * 0.46, x = (v - 0.5) * (0.2 + u * 0.1); return [x, y, pecho(x, 0.9, 0.036) + (0.96 - y) * 0.14]; }), (x, y) => (Math.abs(x) > 0.12 || y < 0.52 ? oscurecer(tono, 0.82) : tono), 0.07, 'cerezos-1'))); }
  // Tiras que atan las mangas para que no estorben.
  if (t.tiras) ropa.push(...[-1, 1].map((k) => pieza(tubo([[k * 0.15, 1.38, -0.03], [k * 0.05, 1.27, -0.13], [-k * 0.13, 1.12, -0.1]] as Tres[], 0.009, 1, 12, 6), LACA, [0, 0, 0])));
  if (t.bolso) ropa.push(pieza(tubo([[0.13, 1.385, 0], [0, 1.24, 0.138], [-0.17, 0.98, 0.07]] as Tres[], 0.011, 1, 14, 6), PAPEL, [0, 0, 0]), piel(en(esfera(0.085, 14), [-0.2, 0.9, 0.03], [0.62, 1, 1]), PAPEL, 0.08), ...florcita(-0.255, 0.9, 0.03, 0.02, PETALO));
  const piernas = pantalon(t.corta ?? oscurecer(t.bata, 0.6), ZUECO, 0.13), abajo = t.corta ? 0.34 : 0.78, flores = t.flores;
  piernas.unshift(estampa(en(paño(16, 84, (u, v) => { const a = v * Math.PI * 2, r = 0.148 + 0.05 * u * (t.corta ? 1.2 : 1) + (Math.abs(a - Math.PI * 0.42) < 0.05 ? 0.006 : 0); return [Math.cos(a) * r * 1.04, -u * abajo, Math.sin(a) * r * 0.9]; }), [0, 0.95, 0]), (x, y, z) => {
    if (y < 0.95 - abajo + 0.035) return PAPEL;
    if (z > 0 && Math.abs(x - 0.035) < 0.007) return PAPEL;
    const a = Math.atan2(z, x);
    return flores && Math.hypot(((a * 2.1 + Math.floor(y * 7) * 0.5) % 1 + 1) % 1 - 0.5, ((y * 7) % 1) - 0.5) < 0.27 && y < 0.72 ? flores : t.bata;
  }, 0.06, `cerezos-0-${!!flores}${!!t.corta}`));
  if (t.extra) ropa.push(...accesorio(t.extra, t.tonoExtra ?? ZUECO, 0.017, !t.corta));
  return { tela: 'seda', cabeza: [...(t.cabeza === 'peinado' ? arreglo(p, t.gorro, t.tela ?? t.faja) : [...cabeza(t.cabeza, p.pelo, t.tela ?? t.faja), ...detalles(p, DESPEJADAS.includes(t.cabeza))]), ...(t.barba ? [barba(p.pelo, t.barba)] : [])], ropa, piernas, manga: t.bata, puno: PAPEL };
}
export const aspecto: Cultura['aspecto'] = (rol: Rol, n: number) => {
  const t = delRopero(TRAJES, OTROS, rol, n);
  return { id: rol.id, nombre: '', semilla: n, ella: !!rol.ella, nino: !!rol.nino, bioma: 'cerezos', ropa: t.bata, piel: PIEL[n % PIEL.length]!, pelo: t.pelo ?? PELO[(n >> 3) % PELO.length]!, ojos: OJOS[(n >> 6) % OJOS.length]!, llama: '#ffd9a0', voz: 0, techo: '', misiones: [], despedida: [], pinta: (p) => vestir(p, t) };
};
