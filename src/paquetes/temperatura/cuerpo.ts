/** Lo que decide cuántos grados hay donde está parado quien juega. */
export interface Aire {
  /** Grados del lugar un día templado, y lo que suman la época y el clima. */
  base: number;
  epoca: number;
  clima: number;
  /** Hora del día, de 0 a 1: 0,25 es el mediodía. */
  hora: number;
  /** De 0 a 1: cuánto llueve o nieva. Y el viento, en m/s. */
  cae: number;
  viento: number;
  /** Metros sobre el llano de una montaña. */
  alto: number;
  /** Tiene un techo cerca; no le da el sol; está muy abajo de la tierra. */
  techo: boolean;
  sombra: boolean;
  hondo: boolean;
  lava: boolean;
  corre: boolean;
  /** Está mojado, aunque ya haya salido del agua. */
  mojado: boolean;
}
/** Con menos hace frío y con más hace calor. */
export const FRIO = 8, CALOR = 31;
/** Grados a los que se está siempre bajo tierra, y a los que tiende una casa. */
const CUEVA = 15, CASA = 19;
/** Desde qué altura refresca, cuánto por metro, y hasta dónde. */
const SUBE = 8, POR_METRO = 2, CUMBRE = 26;

export function grados(a: Aire): number {
  const sol = Math.sin(a.hora * Math.PI * 2);
  let t = a.base + a.epoca;
  if (a.hondo) t = CUEVA + (t - CUEVA) * 0.25;
  else {
    t += a.clima + sol * (sol > 0 ? 4 : 7) - Math.max(0, Math.min(CUMBRE, a.alto) - SUBE) * POR_METRO;
    if (a.techo) t = CASA + (t - CASA) * 0.45;
    else t += (a.sombra ? 0 : Math.max(0, sol) * 3 * (1 - a.cae)) - a.cae * 4 - a.viento * 0.4;
  }
  return t + (a.lava ? 12 : 0) + (a.corre ? 3 : 0) - (a.mojado ? 4 : 0);
}

/** Lo que ayuda a quien lo siente. */
export interface Ayuda {
  /** Hay fuego cerca, o lleva un farol cálido. */
  fuego: boolean;
  /** Está en el agua, o tiene hielo al lado. */
  refresca: boolean;
  /** De 0 a 1: cuánto frena la ropa. Con ropa equivocada `ligero` es menor que 0. */
  abrigo: number;
  ligero: number;
  /** Tomó algo caliente o fresco hace poco. */
  tibio: boolean;
  fresco: boolean;
}
/** Segundos hasta el límite apenas se sale de lo templado, y con `EXTREMO` grados de más. */
const LENTO = 160, RAPIDO = 45, EXTREMO = 20;
/** Segundos en reponerse del todo: junto al fuego, en el agua, en un lugar templado y solo por moverse. */
const FUEGO = 9, AGUA = 10, TEMPLADO = 25, SOLO = 300;
/** Cuánto llega a sentirse después de tomar algo. */
const BEBIDA = 0.3;
/** Segundos entre cada daño, y la vida que siempre deja, en medios corazones. */
export const DUELE = 5, DEJA = 2;

/** Cuánto cambia por segundo lo que siente el cuerpo: para abajo es frío, para arriba, calor. */
export function cambia(nivel: number, t: number, a: Ayuda): number {
  const falta = FRIO - t, sobra = t - CALOR, exceso = Math.max(falta, sobra);
  const ritmo = exceso > 0 ? Math.min(1, exceso / 2) / (LENTO + (RAPIDO - LENTO) * Math.min(1, exceso / EXTREMO)) : 0;
  if (nivel < 0 && a.fuego) return 1 / FUEGO;
  if (nivel > 0 && a.refresca) return -1 / AGUA;
  if (falta > 0) return nivel > 0 ? -1 / AGUA : a.fuego ? 0 : -ritmo * (1 - a.abrigo) * (a.tibio ? BEBIDA : 1) + 1 / SOLO;
  if (sobra > 0) return nivel < 0 ? 1 / FUEGO : a.refresca ? 0 : ritmo * (1 - a.ligero) * (a.fresco ? BEBIDA : 1) - 1 / SOLO;
  return nivel < 0 ? 1 / TEMPLADO : -1 / TEMPLADO;
}

export type Pasa = 'tirita' | 'congela' | 'suda' | 'quema' | null;
export class Cuerpo {
  /** De -1, congelado, a 1, insolado. En 0 está bien. */
  nivel = 0;
  private reloj = 0;
  /** Avisa cuando empieza a sentirse mucho y cada vez que hay que sacar vida. */
  actualizar(t: number, a: Ayuda, dt: number): Pasa {
    const antes = this.nivel, va = cambia(antes, t, a) * dt;
    // Reponerse nunca pasa de largo: del frío no se salta al calor.
    this.nivel = antes ? (Math.sign(antes + va) === -Math.sign(antes) ? 0 : Math.max(-1, Math.min(1, antes + va))) : t < FRIO ? Math.min(0, va) : t > CALOR ? Math.max(0, va) : 0;
    const fuerza = Math.abs(this.nivel), frio = this.nivel < 0;
    if (fuerza < 1) { this.reloj = 0; return Math.abs(antes) < 0.5 && fuerza >= 0.5 ? (frio ? 'tirita' : 'suda') : null; }
    if ((this.reloj -= dt) > 0) return null;
    this.reloj = DUELE;
    return frio ? 'congela' : 'quema';
  }
  /** Lo que se camina y se pica: pasada la mitad, cada vez menos. */
  get temple(): number { return 1 - 0.35 * Math.max(0, (Math.abs(this.nivel) - 0.5) / 0.5); }
}

/** Cuánto frío frena cada prenda. */
export const ABRIGA: Readonly<Record<string, number>> = { 'altura:gorro': 0.25, 'altura:abrigo': 0.4, 'altura:botas': 0.2, 'mar:casco': 0.15, 'mar:tanque': 0.2, 'mar:aletas': 0.1, 'ropa:gorro': 0.12, 'ropa:bufanda': 0.08, 'ropa:buzo': 0.2, 'ropa:campera': 0.15, 'ropa:tapado': 0.25, 'ropa:chal': 0.1, 'ropa:canguro': 0.16, 'ropa:guardas': 0.2, 'ropa:cardigan': 0.14, 'ropa:poncho': 0.2 };
/** Cuánto calor frena cada una. */
export const REFRESCA: Readonly<Record<string, number>> = { 'temperatura:sombrero': 0.35, 'temperatura:camisa': 0.3, 'temperatura:sandalias': 0.15, 'ropa:sombrero': 0.12, 'ropa:remera': 0.12, 'ropa:rayas': 0.12, 'ropa:corto': 0.08, 'ropa:paja': 0.18, 'ropa:musculosa': 0.15, 'ropa:chomba': 0.08, 'ropa:vestido': 0.1, 'ropa:pescador': 0.05, 'ropa:babucha': 0.06, 'ropa:sandalias': 0.08 };
/** La armadura, al sol, se calienta. */
const METAL = 0.08;
export function ropa(puesto: readonly string[]): Pick<Ayuda, 'abrigo' | 'ligero'> {
  let abrigo = 0, ligero = 0;
  for (const id of puesto) {
    abrigo += ABRIGA[id] ?? 0;
    ligero += REFRESCA[id] ?? (ABRIGA[id] ? -ABRIGA[id]! * 0.8 : id.startsWith('supervivencia:') && !id.endsWith('escudo') ? -METAL : 0);
  }
  return { abrigo: Math.min(0.9, abrigo), ligero: Math.min(0.9, ligero) };
}
