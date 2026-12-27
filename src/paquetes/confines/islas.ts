import { hash2, ruido } from '../../motor/azar';
import type { ContextoGeneracion, DefBioma, Isla } from '../../motor/tipos';
import { rodear } from '../archipielago/terreno';
import { comarcas } from '../horizonte/continentes';

/** Tierras enormes: dos de cada bioma, a la misma distancia una de otra. Y las islas de entre medio. */
export const TIERRAS = 8;
const GRANDES = 10, CHICAS = 44;
/** Metros libres hasta lo de adentro: un barco de una partida de antes pudo quedar justo del otro lado. */
const SEPARA = 14;
/** Cuánto se corren las tierras hacia afuera desde el medio de los confines. */
const CORRE = 6;

export function repartir(ctx: ContextoGeneracion): void {
  const { islas, azar, zona: { desde, hasta, hueco } } = ctx;
  const medio = (hueco!.desde - desde) / 2 - CORRE, lado = hasta - desde - 2 * medio, corre = azar(), vastas: Isla[] = [];
  for (let k = 0; k < TIERRAS; k++) {
    const t = ((k + corre) / TIERRAS) * 4, a = (t % 1) * lado, [x, z] = ([[a, 0], [lado, a], [lado - a, lado], [0, lado - a]] as const)[Math.floor(t) % 4]!;
    vastas.push({ x: Math.round(desde + medio + x), y: 23 + Math.floor(azar() * 4), z: Math.round(desde + medio + z), r: 38 + azar() * 3, tipo: 'vasta' });
  }
  islas.push(...comarcas(vastas, azar), ...vastas);
  rodear(ctx, GRANDES, CHICAS, SEPARA);
}

/** Cada tierra enorme es de un solo bioma, con sus comarcas. Las demás islas salen de un mazo. */
export function asignar({ islas, biomas, azar }: ContextoGeneracion): void {
  const mezclar = (): DefBioma[] => { const l = [...biomas]; for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [l[i], l[k]] = [l[k]!, l[i]!]; } return l; };
  const orden = mezclar(), vastas = islas.filter((I) => I.tipo === 'vasta');
  vastas.forEach((V, i) => { V.bioma = orden[i % orden.length]!; });
  let mazo: DefBioma[] = [];
  for (const I of islas) {
    if (I.tipo === 'vasta') continue;
    if (I.tipo === 'comarca') { I.bioma = vastas.reduce((a, b) => (Math.hypot(b.x - I.x, b.z - I.z) < Math.hypot(a.x - I.x, a.z - I.z) ? b : a)).bioma!; continue; }
    if (!mazo.length) mazo = mezclar();
    I.bioma = mazo.shift()!;
  }
}

export const FRANJAS = ['canon:terracota', 'canon:clara', 'canon:terracota', 'canon:oscura', 'canon:terracota', 'canon:clara', 'canon:oscura'] as const;
/** De qué color es la roca del cañón a cada altura. Las franjas apenas ondulan, como el fondo de un mar viejo. */
export const franja = (x: number, y: number, z: number, s: number): string => FRANJAS[Math.floor((y + ruido(x * 0.03, z * 0.03, s + 71) * 5) / 1.6) % FRANJAS.length]!;

/** Pinta en franjas la roca que asoma en las tierras del cañón. Lo más hondo sigue siendo piedra, con sus minerales. */
export function pintar({ islas, mundo: m, num, semilla: s }: ContextoGeneracion): void {
  const roca = new Set(['canon:terracota', 'base:pizarra'].map(num)), pinta = new Map(FRANJAS.map((id) => [id, num(id)]));
  for (const I of islas) {
    if (I.bioma!.id !== 'canon' || I.tipo === 'comarca') continue;
    const R = Math.ceil(I.r * 1.2);
    for (let z = I.z - R; z <= I.z + R; z++) for (let x = I.x - R; x <= I.x + R; x++) for (let y = m.cima(x, z); y > I.y - 9 - hash2(x, z, s) * 2; y--)
      if (roca.has(m.get(x, y, z))) m.poner(x, y, z, pinta.get(franja(x, y, z, s) as (typeof FRANJAS)[number])!);
  }
}
