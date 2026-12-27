import type { Juego } from '../../motor/juego';
import type { Hueco } from '../../motor/ventana';
import { oficios } from './extension';
import { acomodar, ARDE, BOCA, MONTON, sumar, total, LUGAR, trabaDe } from './faenas';
import type { Puesta, Taller } from './taller';

const cien = (n: number) => `${Math.round(n * 100)} %`;
/** Segundos de fuego que llenan el dibujo de la llama. */
const LLAMA = 45;

/** Cómo anda la fuerza de una pieza, en una frase. */
export function fuerza(p: Puesta): string {
  const r = p.red;
  if (!r || !r.motores.length) return 'No le llega fuerza. Unila con ejes y engranajes a un molino de viento o a una rueda de agua.';
  if (!r.da) return 'Está conectada, pero nada la mueve: el molino necesita lugar libre adelante, y la rueda, agua que corra al lado.';
  return `Fuerza: hay ${Math.round(r.da)} y se usan ${Math.round(r.gasta)}. Todo lo conectado anda al ${cien(r.marcha)}.${r.marcha < 1 ? ' Con otro molino o rueda andaría más rápido.' : ''}`;
}

/** Abre una caja o una máquina arriba de la mochila. `andar` la hace seguir mientras se la mira. */
export function abrir(j: Juego, t: Taller, { pos, tipo }: Puesta, andar: (dt: number) => void): void {
  const r = j.registro, en = `maquinas:${tipo}`, caja = tipo === 'caja', horno = tipo === 'horno';
  // Las piezas se vuelven a armar cuando cambia algo cerca: se busca cada vez.
  const pieza = () => { const q = t.en(pos); return q?.tipo === tipo ? q : undefined; };
  const faenas = pieza() ? t.faenasDe(pieza()!) : [], usa = new Set(faenas.flatMap((f) => Object.keys(f.pide)));
  const adentro = () => t.estadoEn(pos);

  const estado = (): string => {
    const p = pieza(), e = adentro();
    if (!p) return '';
    if (caja) return `Lugar usado: ${total(e.entra)} de ${LUGAR}.`;
    if (p.activa) return 'Una señal la tiene frenada.';
    if (total(e.sale) >= trabaDe(tipo)) return horno && e.mano ? 'Está lleno: sacá lo que ya hizo para que siga.' : `Se trabó: ${oficios[tipo]?.atras ? 'atrás' : 'adelante'} no hay lugar para lo que hace. Sacalo, o poné una cinta, una tolva o una caja.`;
    if (tipo === 'taladro') return t.debajo(p) ? fuerza(p) : 'Tiene que estar apoyado sobre tierra o piedra de la isla.';
    if (oficios[tipo]) return p.red?.marcha ? oficios[tipo]!.falta(j, p) || fuerza(p) : fuerza(p);
    const falta = !faenas.some((f) => Object.entries(f.pide).every(([id, k]) => (e.entra[id] ?? 0) >= k)), arde = e.lena > 0 || total(e.fuego ?? {}) > 0;
    if (horno && !arde) return `${falta ? 'Le falta qué fundir y también' : 'Le falta'} fuego: poné carbón, troncos, tablas u hojas abajo.`;
    if (falta) return Object.keys(e.entra).length ? 'Con eso no alcanza para trabajar: poné más.' : 'No tiene con qué trabajar.';
    if (horno) return `Está fundiendo.${p.red?.marcha ? ' La fuerza aviva el fuego y va más rápido.' : ' Con fuerza iría más rápido.'}`;
    return fuerza(p);
  };

  const lleno = (clase: Hueco['clase'], id: string | undefined, k = 0): Hueco => ({ clase, num: id ? r.num(id) : 0, k: id ? k : 0 });
  /** Lo que se ve, con el nombre de lo que hay en cada casilla. */
  const lugares = (): { clase: Hueco['clase']; id?: string; k: number }[] => {
    const e = adentro();
    if (caja) { acomodar((e.orden ??= []), e.entra); return e.orden.map((c) => ({ clase: 'guarda', id: c?.[0], k: c?.[1] ?? 0 })); }
    const fila = (clase: Hueco['clase'], c: Record<string, number>, n: number) => { const ids = Object.keys(c); return Array.from({ length: Math.max(n, ids.length) }, (_, i) => ({ clase, id: ids[i], k: c[ids[i] ?? ''] ?? 0 })); };
    // Siempre queda una entrada libre para otra cosa que sirva.
    return [...fila('entra', e.entra, Math.min(usa.size, Math.max(2, Object.keys(e.entra).length + 1))), ...(horno ? fila('fuego', e.fuego ?? {}, 1) : []), ...fila('sale', e.sale, 2)];
  };
  const alFuego = (id: string, k: number): number => {
    const f = (adentro().fuego ??= {}), hay = f[id] ?? 0, n = ARDE[id] && total(f) === hay ? Math.min(k, MONTON - hay) : 0;
    if (n) { sumar(f, id, n); adentro().mano = true; }
    return n;
  };
  const aLaBoca = (id: string, k: number): number => {
    const { entra } = adentro(), n = usa.has(id) ? Math.max(0, Math.min(k, BOCA - (entra[id] ?? 0))) : 0;
    if (n) { sumar(entra, id, n); adentro().mano = true; }
    return n;
  };

  j.abrirVentana({
    titulo: r.def(r.num(en)).nombre, ...(faenas.length ? { en } : {}),
    vive: () => !!pieza(), estado, actualizar: andar,
    huecos: () => lugares().map((c) => lleno(c.clase, c.id, c.k)),
    ...(caja ? {} : { avance: () => adentro().avance }), ...(horno ? { fuego: () => Math.min(1, adentro().lena / LLAMA) } : {}),
    poner(i, num, k) {
      const c = lugares()[i], { id } = r.def(num), e = adentro();
      if (!c || !pieza() || c.clase === 'sale') return 0;
      if (c.clase === 'fuego') return alFuego(id, k);
      if (c.clase === 'entra') return aLaBoca(id, k);
      const n = c.id && c.id !== id ? 0 : Math.max(0, Math.min(k, MONTON - c.k, LUGAR - total(e.entra)));
      if (n) { e.orden![i] = [id, c.k + n]; sumar(e.entra, id, n); }
      return n;
    },
    sacar(i, k) {
      const c = lugares()[i], e = adentro(), n = c?.id && pieza() ? Math.min(k, c.k) : 0;
      if (!n) return 0;
      if (c!.clase === 'guarda') e.orden![i] = n < c!.k ? [c!.id!, c!.k - n] : null;
      sumar(c!.clase === 'fuego' ? e.fuego! : c!.clase === 'sale' ? e.sale : e.entra, c!.id!, -n);
      return n;
    },
    recibir(num, k) {
      const { id } = r.def(num), e = adentro();
      if (!pieza()) return 0;
      if (caja) { const n = Math.max(0, Math.min(k, LUGAR - total(e.entra))); if (n) { lugares(); sumar(e.entra, id, n); } return n; }
      // Lo que se funde va arriba; lo que sólo arde, y lo que no entró, al fuego.
      // Un tronco también se hace carbón: si ya hay algo para fundir, primero va de leña.
      const otra = Object.keys(e.entra).some((x) => x !== id), frio = e.lena <= 0 && !total(e.fuego ?? {});
      const arde = horno && usa.has(id) && (otra || (frio && !!e.entra[id])) ? alFuego(id, k) : 0;
      if (arde) return arde;
      const n = aLaBoca(id, k);
      return n + (horno && n < k ? alFuego(id, k - n) : 0);
    },
  });
}
