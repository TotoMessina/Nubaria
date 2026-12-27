import { hash2, ruido } from '../../motor/azar';
import { ALTO, CENTRO, type Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, DefBioma, Isla } from '../../motor/tipos';

export const ORO = 'horizonte:oro';
const AIRE = 5;
/** Radio de las comarcas, y metros entre una y otra. */
const COMARCA = 20, ENTRE = 27;
/** Altura del llano sobre el nivel del agua, de las montañas, y lo más alto que llegan. */
const LOMA = 7, MONTE = 24, CUMBRE = ALTO - 9;
/** Desde estas alturas asoma la roca y hay nieve. */
const ROCA = 12, NIEVE = 19;
/** Medio ancho del río y de su valle, en unidades del ruido que lo dibuja, y radio de isla desde el que hay uno. */
const RIO = 0.028, VALLE = 0.12, CON_RIO = 40;
const HONDO = 20;
/** Cuántas tierras grandes hay en el anillo. */
export const TIERRAS = 6;

/**
 * Las islas de otro archipiélago. Las `vastas` son las enormes. Adentro llevan `comarcas`, que no agregan tierra:
 * cada una tiene su bioma, y para las etapas que siguen es una isla más donde poner árboles, ruinas, cuevas o un pueblo.
 */
export function repartir({ islas, azar, zona: { desde, hasta } }: ContextoGeneracion): void {
  const vastas: Isla[] = [], otras: Isla[] = [], entre = (a: number, b: number) => a + azar() * (b - a);
  const altura = () => 23 + Math.floor(azar() * 5);
  const lejos = (i: Isla, l: Isla[]) => l.every((o) => Math.hypot(o.x - i.x, o.z - i.z) > (o.r + i.r) * 1.14 + 4);
  const forma = azar(), giro = azar() * Math.PI * 2;
  const vasta = (x: number, z: number, r: number) => vastas.push({ x: Math.round(CENTRO + x), y: altura(), z: Math.round(CENTRO + z), r, tipo: 'vasta' });
  if (forma < 0.45) vasta(entre(-22, 22), entre(-22, 22), entre(66, 82)); // un continente
  else if (forma < 0.75) for (const s of [-1, 1]) vasta(Math.cos(giro) * 72 * s, Math.sin(giro) * 72 * s, entre(48, 56)); // dos tierras enfrentadas
  else { const n = 5; for (let k = 0; k < n; k++) { const a = giro + (k / n) * Math.PI * 2; vasta(Math.cos(a) * 98, Math.sin(a) * 98, entre(34, 41)); } } // un anillo
  const poner = (cuantas: number, chica: number, varia: number, tipo: string) => {
    for (let t = 0, n = 0; t < 3000 && n < cuantas; t++) {
      const r = chica + azar() * varia, borde = Math.ceil(r * 1.2) + AIRE, en = () => Math.round(desde + borde + azar() * (hasta - desde - 2 * borde));
      const i: Isla = { x: en(), y: 24 + Math.floor(azar() * 15), z: en(), r, tipo };
      if (lejos(i, vastas) && lejos(i, otras)) { otras.push(i); n++; }
    }
  };
  poner(5, 16, 8, 'grande');
  poner(26, 6, 6, 'islote');
  islas.push(...comarcas(vastas, azar), ...vastas, ...otras);
}

/** Tierras altas a lo largo del anillo, con montañas y dos o tres comarcas cada una. */
export function tierras({ islas, azar, zona: { desde, hasta, hueco } }: ContextoGeneracion): void {
  const medio = (hueco!.desde - desde) / 2, lado = hasta - desde - 2 * medio, corre = azar(), vastas: Isla[] = [];
  for (let k = 0; k < TIERRAS; k++) {
    // Se da la vuelta por el medio del anillo, con las tierras a la misma distancia una de otra.
    const t = ((k + corre) / TIERRAS) * 4, a = (t % 1) * lado, [x, z] = ([[a, 0], [lado, a], [lado - a, lado], [0, lado - a]] as const)[Math.floor(t) % 4]!;
    vastas.push({ x: Math.round(desde + medio + x), y: 23 + Math.floor(azar() * 5), z: Math.round(desde + medio + z), r: 32 + azar() * 3, tipo: 'vasta' });
  }
  islas.push(...comarcas(vastas, azar), ...vastas);
}

/** Van antes que las tierras en la lista de islas: para saber dónde se está parado, gana la primera que lo contenga. */
export function comarcas(vastas: readonly Isla[], azar: () => number): Isla[] {
  const todas: Isla[] = [];
  for (const V of vastas) for (let t = 0, puestas: Isla[] = []; t < 60; t++) {
    const a = azar() * Math.PI * 2, d = Math.sqrt(azar()) * (V.r - COMARCA * 0.9), i: Isla = { x: Math.round(V.x + Math.cos(a) * d), y: V.y, z: Math.round(V.z + Math.sin(a) * d), r: COMARCA, tipo: 'comarca' };
    if (puestas.every((o) => Math.hypot(o.x - i.x, o.z - i.z) > ENTRE)) { puestas.push(i); todas.push(i); }
  }
  return todas;
}

const suave = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Llanos, montañas y ríos. `agua` es null si no está el paquete de líquidos: entonces quedan valles secos. */
export function levantar({ islas, mundo, num, semilla: s, lejos }: ContextoGeneracion, agua: number | null, nieve: number | null): void {
  const esquirla = num('base:esquirla'), oro = num(ORO), rica = 0.0022 * Math.min(5, lejos);
  const comarcas = islas.filter((i) => i.tipo === 'comarca');
  for (const V of islas) {
    if (V.tipo !== 'vasta') continue;
    const suyas = comarcas.filter((c) => Math.hypot(c.x - V.x, c.z - V.z) < V.r), R = Math.ceil(V.r * 1.2), sube = V.bioma!.llano ? MONTE * 0.2 : MONTE;
    /** El bioma de la comarca más cercana, con un límite ondulado. */
    const tierra = (x: number, z: number): DefBioma => {
      const a = x + (ruido(x * 0.09, z * 0.09, s + 61) - 0.5) * 14, b = z + (ruido(x * 0.09, z * 0.09, s + 62) - 0.5) * 14;
      let mejor = V, menos = Infinity;
      for (const c of suyas) { const d = Math.hypot(c.x - a, c.z - b); if (d < menos) { menos = d; mejor = c; } }
      return mejor.bioma!;
    };
    for (let z = V.z - R; z <= V.z + R; z++) for (let x = V.x - R; x <= V.x + R; x++) {
      const costa = 0.8 + 0.28 * ruido(x * 0.045, z * 0.045, s) + 0.12 * ruido(x * 0.17, z * 0.17, s + 1), e = 1 - Math.hypot(x - V.x, z - V.z) / (V.r * costa);
      if (e <= 0) continue;
      const orilla = Math.min(1, e * 3.5);
      const loma = (ruido(x * 0.035, z * 0.035, s + 9) * 0.65 + ruido(x * 0.1, z * 0.1, s + 10) * 0.35) * LOMA * orilla;
      const filo = 1 - Math.abs(2 * ruido(x * 0.05, z * 0.05, s + 32) - 1), monte = suave((ruido(x * 0.02, z * 0.02, s + 31) - 0.5) / 0.35) * (0.45 + 0.55 * filo) * sube * orilla;
      const cauce = V.r >= CON_RIO ? Math.abs(ruido(x * 0.014, z * 0.014, s + 50) - 0.5) : 1;
      // Nada queda más bajo que el nivel del agua, así el río no se derrama.
      let cima = Math.min(CUMBRE, V.y + Math.round((loma + monte) * suave((cauce - RIO) / VALLE)));
      const rio = cauce < RIO && e > 0.1;
      if (rio) cima = V.y - (cauce < RIO * 0.55 ? 2 : 1);
      const fondo = Math.max(2, V.y - 2 - Math.round(Math.min(HONDO, V.r * 0.5) * Math.min(1, e * 2.4) ** 0.75 + ruido(x * 0.3, z * 0.3, s + 4) * 4 * Math.min(1, e * 3)));
      const { cima: arriba, relleno, fondo: hondo } = tierra(x, z).suelo, piedra = num(hondo), alto = cima - V.y + Math.round(hash2(x, z, s + 6) * 2);
      const capa = rio ? piedra : alto > NIEVE && nieve !== null ? nieve : alto > ROCA ? piedra : num(arriba), debajo = rio || alto > ROCA ? piedra : num(relleno);
      for (let y = fondo; y <= cima; y++) {
        const v = hash2(x + y * 57, z - y * 31, s + 2);
        mundo.poner(x, y, z, y === cima ? capa : y > cima - 3 ? debajo : v > 0.988 ? esquirla : v < rica ? oro : piedra);
      }
      if (rio && agua !== null) for (let y = cima + 1; y <= V.y; y++) mundo.poner(x, y, z, agua);
    }
  }
  // En las demás islas también hay algo de oro.
  for (const I of islas) if (I.tipo === 'grande' || I.tipo === 'islote') vetas(mundo, I, num(I.bioma!.suelo.fondo), oro, rica, s);
}

function vetas(m: Mundo, I: Isla, piedra: number, oro: number, rica: number, s: number): void {
  const R = Math.ceil(I.r * 1.2);
  for (let z = I.z - R; z <= I.z + R; z++) for (let x = I.x - R; x <= I.x + R; x++) for (let y = Math.max(0, I.y - 30); y < I.y; y++)
    if (m.get(x, y, z) === piedra && hash2(x + y * 57, z - y * 31, s + 2) < rica) m.poner(x, y, z, oro);
}
