import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, paño, piel, type Tono } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { completar } from '../../render/materias';
import type { Tela } from '../../render/brazo';
import { pieza } from '../../render/piezas';
import { bufanda, falda, frente, oscurecer, pecho, pelo, Persona, type Postura, type Ropa } from '../habitantes/persona';
import { barba, barbita, cola, colaDe, cresta, despeinado, melena, moño, ondas, rizos, tirante, trenzasLargas } from '../habitantes/cabellera';
import type { Personaje } from '../habitantes/personajes';
import { accesorio, arriba, lentes, sombrero, type Arriba } from '../habitantes/vestuario';
import type { Rasgos } from '../habitantes/cara';
import { rasgosElegidos } from '../habitantes/rasgos';
import { DE_QUIEN_JUEGA, type Talle } from '../habitantes/talle';
import { esculpir, type Niveles } from '../fisico/reglas';
import { cadera, camisa, conRuedo, equipo, hombros, mangas, mochila, mono, musculosa, panuelo, piernas, type Calzado } from './cuerpo';
import { enBrazo, sobre, type Estampado } from './dibujos';
import type { Traje } from './viva';
import { OJOS, PELOS, PIELES, type Aspecto, type Atuendo, type Lugar } from './prendas';

type G = THREE.BufferGeometry;
const CLARA = '#efe6d4', PANUELO = '#d5962f', ATA = [0, 0.206, -0.104] as const;
const mas = (c: Color, k: number) => oscurecer(c, k);
const corta = (p: string) => p.slice(5);

/* ---- La cabeza ---- */
function cabellera(a: Aspecto, tapado: boolean): G[] {
  const c = PELOS[a.pelo]!, corto = () => melena(c, frente(0.183, 0.092, 0.02), 0.012, true);
  const l: G[] = a.barba === 'sin' ? [] : [a.barba === 'corta' ? barbita(c) : barba(c, 0.1)];
  if (a.corte === 'rapado') l.push(piel(pelo(frente(0.183, 0.1, 0.03), 0.0025, 5), c, 0.1));
  else if (a.corte === 'corto') l.push(...(tapado ? [corto()] : despeinado(c)));
  else if (a.corte === 'rodete') l.push(...(tapado ? [corto(), moño(c, [0, 0.12, -0.13], 0.045)] : [tirante(c, [0, 0.258, -0.062]), moño(c, [0, 0.279, -0.072], 0.05)]));
  else if (a.corte === 'cola' && !tapado) l.push(tirante(c, ATA), colaDe(c, ATA), pieza(new THREE.TorusGeometry(0.0165, 0.0075, 8, 18), mas(c, 0.45), [ATA[0], ATA[1] + 0.004, ATA[2] - 0.006], [1, 1, 1], [0.5, 0, 0]));
  else if (a.corte === 'cola') l.push(corto(), cola(c), pieza(new THREE.TorusGeometry(0.016, 0.006, 8, 16), mas(c, 0.45), [0, 0.183, -0.102], [1, 1, 1], [0.35, 0, 0]));
  else if (a.corte === 'trenzas') l.push(melena(c, frente(0.188, 0.11, 0.03), 0.013, true), ...trenzasLargas(c));
  else if (a.corte === 'cresta') l.push(
    piel(pelo(frente(0.183, 0.1, 0.05), 0.002, 5), `#${new THREE.Color(PIELES[a.piel]!).lerp(new THREE.Color(c), 0.4).getHexString()}`, 0.1),
    // Con sombrero, sólo queda lo rapado.
    ...(tapado ? [] : [cresta(c)]),
  );
  else if (a.corte === 'largo' && !tapado) l.push(...ondas(c));
  else if (a.corte === 'largo') l.push(melena(c, (g) => (g < 0.75 ? 0.182 : g < 1.3 ? 0.182 - ((g - 0.75) / 0.55) * 0.31 : -0.13 - (g - 1.3) * 0.045), 0.013, true));
  else l.push(...rizos(c, frente(0.187, 0.11, 0.035), 0.012, { tapado, fino: true }));
  return l;
}
/** Va por el pecho, con el nudo abajo del cuello. */
const corbata = (c: Color, afuera: number): G[] => [
  piel(paño(16, 4, (u, v) => { const y = 1.36 - u * 0.33, x = (v - 0.5) * (0.026 + 0.034 * Math.min(1, u * 1.3)) * (u > 0.9 ? (1 - u) * 10 : 1); return [x, y, pecho(x, y, afuera) + 0.004]; }), (_x, y) => (Math.sin(y * 150) > 0.72 ? mas(c, 0.6) : c), 0.04),
  pieza(new THREE.SphereGeometry(0.019, 10, 8), c, [0, 1.368, pecho(0, 1.36, afuera) + 0.002], [1, 0.9, 0.6]),
];

/** Cómo se para para que lo miren, con el farol en la mano. */
export const POSTURA: Postura = { libre: [0.2, 0.74, -0.1, -1.5], otro: [-0.12, 0.2, -1.15, 0.05], abre: 0.1, gira: -0.06, cabeza: [-0.02, 0.05], adelanta: 0.05 };

/** Lo que se pidió para esa prenda: el estampado, con su segundo color. */
const pedido = ({ dibujo, otro }: Atuendo[Lugar]): Estampado | undefined => (dibujo && dibujo !== 'liso' ? { dibujo, otro: otro ?? CLARA } : undefined);
const RADIO = 0.142, FALDA = 0.2;
/** Lo de arriba, con el segundo color y el estampado que se eligieron. */
function deArriba(q: Atuendo['torso']): Arriba & { id: string; dibujo: Estampado | undefined } {
  const id = corta(q.id), dibujo = pedido(q);
  return { id, dibujo, ...arriba(id, q.color, q.otro, false, { segundo: q.otro, clave: dibujo ? `:${dibujo.dibujo}` : '', pinta: (t, falda) => sobre(t, q.color, dibujo, falda ? 'pollera' : 'torso', falda ? FALDA : RADIO) }) };
}
/** Lo que se le ve a alguien del cuerpo que tiene ahora. */
const talleDe = (a: Aspecto, f?: Niveles): Talle => (f ? esculpir(DE_QUIEN_JUEGA[a.cuerpo], f) : DE_QUIEN_JUEGA[a.cuerpo]);
/** Los cachetes, la papada y el cuello acompañan al cuerpo. */
function caraDe(a: Aspecto, cejas: number, { cachetes: g = 0, musculo: m = 0 }: Talle): Rasgos {
  const r = rasgosElegidos(a.rostro, cejas), mas = Math.max(0, g), menos = Math.max(0, -g);
  return g || m ? { ...r, mandibula: r.mandibula * (1 + 0.17 * mas - 0.06 * menos + 0.04 * m), mofletes: (r.mofletes ?? 0) * (1 - 0.6 * menos) + 2.3 * mas, pomulos: r.pomulos * (1 - 0.35 * mas + 0.35 * menos), menton: r.menton * (1 - 0.2 * mas), cuello: r.cuello * (1 + 0.34 * mas + 0.26 * m - 0.09 * menos) } : r;
}

/** Quien juega, de pie y con lo que lleva puesto. `fisico`: lo entrenado, que cambia el cuerpo elegido. */
export function vestir(t: Atuendo, a: Aspecto, traje?: Pick<Traje, 'armar' | 'talle' | 'postura' | 'abierto'>, fisico?: Niveles): Persona {
  const cejas = { finas: 0.6, normales: 1, gruesas: 1.55 }[a.cejas], cuerpo = talleDe(a, fisico), { miembros, musculo = 0 } = cuerpo, ancho = cuerpo.hombros / DE_QUIEN_JUEGA[a.cuerpo].hombros;
  // Un traje ya tiene hechos los brazos: del cuerpo de abajo sólo se nota un poco el torso.
  const talle = traje?.talle ? (fisico ? { ...esculpir(traje.talle, fisico, 0.45), miembros: traje.talle.miembros, manos: traje.talle.manos } : traje.talle) : cuerpo;
  const p: Omit<Personaje, 'pinta'> = { id: 'yo', nombre: '', bioma: '', ropa: t.torso.color, piel: PIELES[a.piel]!, pelo: PELOS[a.pelo]!, ojos: OJOS[a.ojos]!.color, cejas, talle, cara: traje && !traje.abierto ? null : caraDe(a, cejas, cuerpo), ...(a.marca === 'ninguna' ? {} : { marca: a.marca }), llama: '#ffd9a0', voz: 300, techo: '', misiones: [], despedida: [] };
  const yo = new Persona({ ...p, pinta: traje?.armar ?? ((): Ropa => {
    const s = deArriba(t.torso), { id, dibujo } = s, viaje = id === 'camisa', sin = id === 'musculosa', baja = corta(t.piernas.id), gorro = corta(t.cabeza.id), d = corta(t.detalle.id), tapa = !['sin-gorro', 'corona', 'vincha', 'flores'].includes(gorro), detalle = t.detalle.color;
    const abajo = pedido(t.piernas), gruesa = s.afuera > 0.015 ? 0.006 : 0, entero = !!s.piernas, calzado = corta(t.pies.id) as Calzado;
    // Lo que no dice otra cosa es de lo mismo que el abrigo; lo de abajo y el gorro, no.
    const de = (l: G[]) => l.map((g) => completar(g, s.tela ?? 'algodon')), torso = viaje ? camisa(t.torso.color, dibujo) : sin ? musculosa(t.torso.color, p.piel, miembros, musculo, dibujo, ancho) : de([conRuedo(s.ropa[0]!), ...s.ropa.slice(1)]);
    // Con un vestido no hace falta otra pollera.
    const otra = entero && id !== 'tapado' ? '' : baja, c = t.piernas.color, larga = otra === 'larga';
    const falta = otra === 'pollera' || larga ? [estampa(en(larga ? falda(0.15, 0.265, 0.72, 12) : falda(0.146, 0.245, 0.46, 13), [0, 0.95, 0]), sobre((_x, y) => (larga ? (y < 0.27 ? mas(c, 0.7) : Math.abs(y - 0.34) < 0.014 ? mas(c, 1.4) : c) : y < 0.52 ? mas(c, 0.75) : c), c, abajo, 'pollera', FALDA), 0.05)] : [];
    const [libre, codo] = mangas(miembros, s.manga, s.puno, { corta: s.corta || sin ? p.piel : undefined, sin, gruesa, musculo, dibujo: s.manga === t.torso.color ? dibujo : undefined });
    if (viaje || sin) for (const g of s.ropa) g.dispose();
    const pollera = entero || falta.length > 0, encima = ({ 'panuelo-cuello': 'panuelo', delantal: 'delantal', herramientas: 'herramientas', bolso: 'bolso', collar: 'collar', chal: 'chal' } as const)[d];
    return {
      tela: s.tela, manga: s.manga, puno: s.puno,
      cabeza: [...cabellera(a, tapa), ...sombrero(gorro, t.cabeza.color), ...(d.startsWith('anteojos') ? lentes(detalle, d === 'anteojos-sol') : [])],
      ropa: [
        completar(s.abajo ? cadera(s.abajo) : cadera(c, abajo), 'algodon'), ...torso, ...(sin ? [] : hombros(miembros, s.manga, gruesa, s.manga === t.torso.color ? dibujo : undefined, ancho).map((g) => completar(g, viaje ? 'lino' : s.tela ?? 'algodon'))), ...(viaje && !['mochila', 'bolso', 'herramientas', 'delantal', 'chal'].includes(d) ? equipo() : []),
        ...(d === 'bufanda' ? bufanda(detalle) : viaje && ['sin-detalle', 'anteojos', 'anteojos-sol', 'mochila', 'bolso', 'herramientas', 'delantal'].includes(d) ? panuelo(t.torso.color === '#d3a03a' ? '#b23a34' : PANUELO) : []), ...(d === 'corbata' ? corbata(detalle, s.afuera + (viaje ? 0.012 : 0)) : []),
        ...(d === 'mono' ? mono(detalle, pecho(0, 1.36, s.afuera + (viaje ? 0.012 : 0))) : []), ...(d === 'mochila' ? mochila(detalle, s.afuera) : []), ...(encima ? accesorio(encima, detalle, s.afuera + (viaje ? 0.012 : 0), pollera && !s.abajo) : []),
      ],
      piernas: [...(s.piernas ?? []), ...falta, ...piernas(s.abajo ? 'pantalon' : id === 'vestido' ? 'vestido' : baja, s.abajo ?? c, p.piel, calzado, t.pies.color, s.abajo ? undefined : abajo, t.pies.otro).map((g) => completar(g, 'algodon'))],
      brazos: [libre, codo],
    };
  }) });
  if (traje) yo.llevarFarol(false);
  return yo;
}
/** Lo que engrosa o afina los brazos al jugar, respecto del cuerpo elegido. */
export const gruesoDe = (a: Aspecto, f?: Niveles): number => { const { miembros, musculo = 0 } = talleDe(a, f); return (miembros / DE_QUIEN_JUEGA[a.cuerpo].miembros) * (1 + 0.06 * musculo); };
/** Lo que se ve en los brazos al jugar. */
export function telaDe(t: Atuendo, a: Aspecto, fisico?: Niveles): Tela & { piel: Color } {
  const s = deArriba(t.torso), { id } = s;
  for (const g of [...s.ropa, ...(s.piernas ?? [])]) g.dispose();
  const manga: Tono = id === 'rayas' ? (_x, _y, z) => ((z * 9) % 1 < 0.5 ? s.manga : t.torso.otro ?? CLARA) : s.manga === t.torso.color ? enBrazo(s.manga, s.dibujo) : s.manga;
  return { manga, puno: s.puno, costura: s.costura ?? s.puno, corta: !!s.corta || id === 'musculosa', tela: s.tela ?? 'algodon', piel: PIELES[a.piel]!, grueso: gruesoDe(a, fisico) };
}
