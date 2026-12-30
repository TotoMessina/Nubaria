import { aMenosDe, hash2, Ruido } from '../../motor/azar';
import { ALTO, enZona, type Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, DefBioma, Isla } from '../../motor/tipos';
import type { Cual, Dominio } from './dominios';
import { LLANO, Tela, type Punto } from './tela';

export const HILO = 'cosido:hilo';
/** Radio de cada comarca y metros entre una y otra. Son las «islas» donde las demás etapas ponen árboles, cuevas y pueblos. */
const COMARCA = 24, ENTRE = 50;
/** Radio de un dominio, en partes de lo que mide, y el del retazo de otro bioma que lleva adentro. */
const VASTO = 0.44, RETAZO = 68;
/** Lo que medía de lado cada dominio cuando eran nueve, y las veces que se probaba dónde va una comarca. */
const PAÑO = 320, PRUEBAS = 900;
/** Hasta dónde llega el suelo parejo y propio del lugar de una ciudad, y a cuánto queda la comarca más cercana. */
const SOLAR = 31, APARTE = 46;
const CUMBRE = ALTO - 9, ROCA = 13, NIEVE = 20, HONDO = 19;
/** Metros entre puntadas, y cuántas hay por cada una con arco. */
const PUNTADA = 34, CON_ARCO = 2;

/** Lo que se sabe del mundo cosido durante la partida. */
export interface Solar { dominio: Cual; x: number; y: number; z: number }
export interface Cosido { tela: Tela; /** El lugar que se guarda para la ciudad de cada dominio, en su medio. */ solares: Solar[]; /** De qué bioma es el suelo ahí, o undefined si no hay. */ biomaEn(x: number, z: number, p?: Punto): DefBioma | undefined; dominioEn(x: number, z: number): Dominio | undefined }

const suave = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Los dominios como tierras enormes, con sus comarcas, y las islas de los faros. */
export function repartir({ islas, azar, semilla, biomas, datos }: ContextoGeneracion): void {
  const tela = new Tela(semilla), { dominios } = tela, de = (id: string) => biomas.find((b) => b.id === id), vastas: Isla[] = [], retazos: Isla[] = [], faros: Isla[] = [], comarcas: Isla[] = [];
  const casa = islas.find((i) => i.tipo === 'central');
  if (casa) casa.bioma = de('bosque');
  const deTela = (x: number, z: number, d: Dominio, borde: number) => { const p = tela.en(x, z); return p.dominio === d && p.borde > borde; };
  for (const d of dominios) {
    const [x, z] = tela.medio(d), bioma = de(d.bioma) ?? de('bosque')!;
    vastas.push({ x, y: LLANO, z, r: Math.max(...tela.mide(d)) * VASTO, tipo: 'vasta', bioma, hecha: true });
    if (d.id !== 'costura') for (const id of d.otros) {
      const suyo = de(id), a = azar() * Math.PI * 2;
      if (suyo) retazos.push({ x: Math.round(x + Math.cos(a) * 62), y: LLANO, z: Math.round(z + Math.sin(a) * 62), r: RETAZO, tipo: 'vasta', bioma: suyo, hecha: true });
    }
    if (d.faro) {
      // Del lado contrario al retazo, en el bioma propio.
      const retazo = retazos.find((q) => Math.hypot(q.x - x, q.z - z) < 70), a = retazo ? Math.atan2(z - retazo.z, x - retazo.x) : azar() * Math.PI * 2;
      faros.push({ x: Math.round(x + Math.cos(a) * 66), y: LLANO, z: Math.round(z + Math.sin(a) * 66), r: 12, tipo: 'faro', bioma, hecha: true });
    }
  }
  const mezcla = dominios.find((d) => d.id === 'costura')!.otros.flatMap((id) => de(id) ?? []);
  for (const d of dominios) {
    const [x, z] = tela.medio(d), [w, h] = tela.mide(d), suyas: Isla[] = [];
    for (let t = 0, n = Math.max(PRUEBAS, (PRUEBAS * w * h) / PAÑO ** 2); t < n; t++) {
      const i: Isla = { x: Math.round(x + (azar() - 0.5) * w), y: LLANO, z: Math.round(z + (azar() - 0.5) * h), r: COMARCA, tipo: 'comarca', hecha: true };
      if (!deTela(i.x, i.z, d, COMARCA * 0.8) || suyas.some((o) => Math.hypot(o.x - i.x, o.z - i.z) < ENTRE) || faros.some((f) => Math.hypot(f.x - i.x, f.z - i.z) < COMARCA + 14)) continue;
      i.bioma = d.id === 'costura' && mezcla.length ? mezcla[suyas.length % mezcla.length]! : undefined;
      suyas.push(i);
    }
    comarcas.push(...suyas);
  }
  // En el medio de cada dominio con ciudad no va nada más.
  const solares = dominios.filter((d) => d.ciudad && !d.suelta).map((d): Solar => { const [x, z] = tela.medio(d); return { dominio: d.id, x, y: LLANO, z }; }), libre = (c: Isla) => solares.every((s) => Math.hypot(s.x - c.x, s.z - c.z) > APARTE);
  comarcas.splice(0, comarcas.length, ...comarcas.filter(libre));
  const deCostura = comarcas.filter((c) => c.bioma);
  // Lo de cada dominio que no cambia de un punto a otro: su medio, su bioma y los retazos que tiene adentro.
  const bosque = de('bosque'), fichas = new Map(dominios.map((d) => { const [mx, mz] = tela.medio(d); return [d, { mx, mz, bioma: de(d.bioma), solar: !!d.ciudad && !d.suelta, retazos: retazos.filter((q) => Math.hypot(q.x - mx, q.z - mz) < 70) }] as const; }));
  const enX = new Ruido(semilla + 61), enZ = new Ruido(semilla + 62);
  const biomaEn = (x: number, z: number, { dominio, borde } = tela.en(x, z)): DefBioma | undefined => {
    if (casa && aMenosDe(x - casa.x, z - casa.z, casa.r * 1.25)) return casa.bioma;
    if (borde <= 0) return undefined;
    // El límite entre retazos ondula, pero se corta en seco.
    const a = x + (enX.en(x * 0.07, z * 0.07) - 0.5) * 16, b = z + (enZ.en(x * 0.07, z * 0.07) - 0.5) * 16;
    if (dominio.id === 'costura') { let mejor = casa?.bioma, menos = Infinity; for (const c of deCostura) if (aMenosDe(c.x - a, c.z - b, menos)) { menos = Math.hypot(c.x - a, c.z - b); mejor = c.bioma; } return mejor; }
    const f = fichas.get(dominio)!;
    if (f.solar && aMenosDe(f.mx - a, f.mz - b, SOLAR + 6)) return f.bioma;
    for (const q of f.retazos) if (aMenosDe(q.x - a, q.z - b, q.r)) return q.bioma ?? f.bioma ?? bosque;
    return f.bioma ?? bosque;
  };
  for (const c of comarcas) c.bioma ??= biomaEn(c.x, c.z)!;
  // Los pueblos y las ciudades eligen la primera tierra que les sirve: con trece dominios, cada cual tiene la suya.
  const propia = (c: Isla) => { const d = tela.en(c.x, c.z).dominio; return d.bioma === c.bioma!.id && d.id !== 'corona' ? 0 : 1; };
  if (tela.trece) comarcas.sort((a, b) => propia(a) - propia(b));
  // Para saber dónde se está parado gana la primera que lo contenga.
  islas.push(...faros, ...comarcas, ...retazos, ...vastas);
  datos.cosido = { tela, solares, biomaEn, dominioEn: (x, z) => { const p = tela.en(x, z); return p.borde > -4 ? p.dominio : undefined; } } satisfies Cosido;
}

/** Los ruidos con los que se hace el relieve de un dominio. */
type Ondas = Record<'loma' | 'lomita' | 'monte' | 'filo' | 'mesa' | 'canto' | 'grada' | 'cauce', Ruido>;
const ondasDe = ([col, fila]: readonly [number, number], s: number): Ondas => { const k = s + col * 7 + fila * 31, r = (n: number) => new Ruido(k + n); return { loma: r(9), lomita: r(10), monte: r(31), filo: r(32), mesa: r(40), canto: r(41), grada: r(50), cauce: r(60) }; };
/** Cuánto sube el suelo sobre el llano, y si ahí corre agua. */
function relieve(d: Dominio, o: Ondas, x: number, z: number, borde: number): { sube: number; agua: boolean } {
  const { loma, monte, mesas, gradas, picos, agua } = d.relieve, orilla = Math.min(1, borde / 16);
  let sube = (o.loma.en(x * 0.03, z * 0.03) * 0.65 + o.lomita.en(x * 0.09, z * 0.09) * 0.35) * loma * orilla;
  if (monte) {
    const filo = 1 - Math.abs(2 * o.filo.en(x * 0.045, z * 0.045) - 1), forma = picos ? filo ** 2.2 : 0.45 + 0.55 * filo;
    sube += suave((o.monte.en(x * 0.016, z * 0.016) - 0.52) / 0.3) * forma * monte * orilla;
  }
  if (mesas) { const m = o.mesa.en(x * 0.021, z * 0.021) + o.canto.en(x * 0.11, z * 0.11) * 0.06; sube += (suave((m - 0.58) / 0.025) + suave((m - 0.72) / 0.025)) * mesas * suave((borde - 8) / 8); }
  // Escalones de un bloque: se sube caminando.
  if (gradas) sube += Math.floor(o.grada.en(x * 0.022, z * 0.022) * (gradas + 0.99)) * orilla;
  if (!agua) return { sube, agua: false };
  const cauce = Math.abs(o.cauce.en(x * 0.011, z * 0.011) - 0.5), corre = cauce < agua && borde > 9;
  return { sube: sube * suave((cauce - agua) / 0.07), agua: corre };
}

/** 0 adentro de alguno de esos lugares y 1 lejos de todos, con una subida suave de `sube` metros. */
function despejado(l: readonly { x: number; z: number }[], x: number, z: number, radio: number, sube: number): number {
  let k = 1;
  for (const f of l) if (aMenosDe(f.x - x, f.z - z, radio + sube + 1)) k = Math.min(k, suave((Math.hypot(f.x - x, f.z - z) - radio) / sube));
  return k;
}

/** El suelo de todos los dominios. */
export function tejer({ islas, mundo: m, num, semilla: s, zona, datos }: ContextoGeneracion, agua: number | null, nieve: number | null, oro: number | null): void {
  const { tela, biomaEn, solares } = datos.cosido as Cosido, faros = islas.filter((i) => i.tipo === 'faro'), esquirla = num('base:esquirla'), { celdas } = m;
  const suelos = new Map<DefBioma, [cima: number, relleno: number, fondo: number]>(), ondas = new Map(tela.dominios.map((d) => [d, ondasDe(tela.lugar(d), s)])), hondos = new Ruido(s + 4);
  for (let z = zona.desde; z < zona.hasta; z++) for (let x = zona.desde; x < zona.hasta; x++) {
    const p = tela.en(x, z), { dominio: d, borde } = p, b = borde > 0 && biomaEn(x, z, p);
    if (!b) continue;
    let suelo = suelos.get(b);
    if (!suelo) suelos.set(b, (suelo = [num(b.suelo.cima), num(b.suelo.relleno), num(b.suelo.fondo)]));
    const [arriba, relleno, piedra] = suelo, q = relieve(d, ondas.get(d)!, x, z, borde), claro = Math.min(despejado(solares, x, z, SOLAR, 16), despejado(faros, x, z, 9, 14));
    const moja = q.agua && claro > 0.99, cima = moja ? LLANO - 2 : Math.min(CUMBRE, LLANO + Math.round(q.sube * claro)), alto = cima - LLANO + Math.round(hash2(x, z, s + 6) * 2);
    // Las mesas del cañón ya llevan su propia roca, y la nieve sólo cuaja donde hace frío.
    const pelada = alto > ROCA && !d.relieve.mesas, capa = moja ? relleno : pelada && alto > NIEVE && d.id === 'escarcha' && nieve !== null ? nieve : pelada ? piedra : arriba;
    const fondo = Math.max(2, LLANO - 3 - Math.round(HONDO * suave(borde / 26) ** 0.6 + hondos.en(x * 0.25, z * 0.25) * 4 * Math.min(1, borde / 12)));
    const pie = m.indice(x, 0, z);
    for (let y = fondo; y <= cima; y++) {
      const v = hash2(x + y * 57, z - y * 31, s + 2);
      celdas[pie + y] = (y === cima ? capa : y > cima - 3 ? (pelada ? piedra : relleno) : v > 0.988 ? esquirla : oro !== null && v < 0.0016 ? oro : piedra);
    }
    if (moja && agua !== null) for (let y = cima + 1; y <= LLANO; y++) celdas[pie + y] = agua;
  }
}

/** Alto del suelo: lo más alto que sea sólido. */
const piso = (m: Mundo, x: number, z: number): number => m.cima(x, z);
/** Un hilo grueso de una orilla a la otra, a ras del suelo, para cruzar caminando. Devuelve las dos puntas, o null si no llegó a las dos. */
export function coser(ctx: Pick<ContextoGeneracion, 'mundo' | 'num' | 'zona'>, x: number, z: number, dx: number, dz: number, largo: number): [a: readonly [number, number, number], b: readonly [number, number, number]] | null {
  const { mundo: m, num, zona } = ctx, hilo = num(HILO), en = (t: number) => [Math.round(x + dx * t), Math.round(z + dz * t)] as const;
  const punta = (s: number) => { for (let t = 0; t <= largo; t++) { const [a, b] = en(t * s); if (enZona(zona, a, b) && piso(m, a, b) >= 0) return t; } return -1; };
  const atras = punta(-1), adelante = punta(1);
  if (atras < 0 || adelante < 0) return null;
  const de = -atras - 2, a = adelante + 2, [x0, z0] = en(de), [x1, z1] = en(a), y0 = piso(m, x0, z0), y1 = piso(m, x1, z1);
  if (y0 < 0 || y1 < 0 || Math.abs(y1 - y0) > (a - de) * 0.8) return null;
  for (let t = de; t <= a; t += 0.5) for (const w of [-1, 0, 1]) {
    const px = Math.round(x + dx * t - dz * w), pz = Math.round(z + dz * t + dx * w), y = Math.round(y0 + ((y1 - y0) * (t - de)) / (a - de));
    if (!enZona(zona, px, pz)) continue;
    // Se hunde en la tela: reemplaza el pasto en vez de quedar encima.
    m.poner(px, y, pz, hilo);
    for (let h = 1; h <= 3; h++) if (m.solido(px, y + h, pz)) m.poner(px, y + h, pz, 0);
  }
  return [[x0, y0, z0], [x1, y1, z1]];
}
/** La puntada que pasa por encima: un arco de una orilla a la otra. */
function arco({ mundo: m, num }: ContextoGeneracion, [x0, y0, z0]: readonly [number, number, number], [x1, y1, z1]: readonly [number, number, number], corre: number, celdas: number[]): void {
  const hilo = num(HILO), l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l, alto = 6 + l * 0.35;
  for (let t = 0; t <= 1; t += 0.02) {
    const x = x0 + (x1 - x0) * t + nx * corre * (t * 2 - 1), z = z0 + (z1 - z0) * t + nz * corre * (t * 2 - 1), y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * alto);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) for (let h = 0; h < 2; h++) if (!m.get(Math.round(x) + a, y + h, Math.round(z) + b) && m.dentro(Math.round(x) + a, y + h, Math.round(z) + b)) { m.poner(Math.round(x) + a, y + h, Math.round(z) + b, hilo); celdas.push(m.indice(Math.round(x) + a, y + h, Math.round(z) + b)); }
  }
}

/** Une los dominios entre sí y la casa con La Costura. */
export function puntadas(ctx: ContextoGeneracion): void {
  const { datos, islas } = ctx, { tela } = datos.cosido as Cosido, hechas: { x: number; y: number; z: number }[] = [], arcos: number[] = [];
  tela.costuras(PUNTADA).forEach(({ x, z, dx, dz }, i) => {
    if (tela.rasgones.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 5)) return;
    const p = coser(ctx, x, z, dx, dz, 9);
    if (!p) return;
    hechas.push({ x, y: Math.round((p[0][1] + p[1][1]) / 2), z });
    if (i % CON_ARCO === 0) arco(ctx, ...p, 7, arcos);
  });
  const casa = islas.find((i) => i.tipo === 'central');
  if (casa) for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4, dx = Math.cos(a), dz = Math.sin(a), medio = (casa.r + tela.casa.r) / 2 + 1, p = coser(ctx, casa.x + dx * medio, casa.z + dz * medio, dx, dz, 16);
    if (p) { hechas.push({ x: Math.round(casa.x + dx * medio), y: p[0][1], z: Math.round(casa.z + dz * medio) }); arco(ctx, ...p, 5, arcos); }
  }
  datos.puntadas = hechas;
  // Los del cielo se pueden soltar al final (ver `costurera/arcos.ts`).
  datos.arcos = arcos;
}
