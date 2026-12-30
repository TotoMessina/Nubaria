import * as copias from './copia';
import { deCorrido, hacer } from './generador';
import type { Forma } from './mundo';
import type { Registro } from './registro';

/**
 * Prepara de fondo el próximo mundo nuevo, mientras se juega en otro. Queda guardado entre las copias, y al empezar de cero sólo hay que
 * levantarlo. Lo hace un hilo aparte que corre este mismo programa, sacado de la propia página: así no hay que cargar ningún otro archivo.
 * Si algo falla no pasa nada: el mundo se hace en el momento, como siempre.
 */
interface Pedido { semilla: number; forma: Forma }
const CLAVE = 'nubaria-proximo', FORMA: Forma = 'tapiz';
/** Segundos de juego que pasan antes de ponerse a trabajar, para no molestar mientras se arma lo que se ve. */
const ESPERA = 25;
/** Con menos núcleos o menos memoria, el otro hilo le sacaría cuadros al juego. */
const NUCLEOS = 4, MEMORIA = 4;

const pedido = (globalThis as { TALLER?: Pedido }).TALLER;
/** Este hilo no es el del juego: sólo hace el mundo que le pidieron. */
export const enTaller = !!pedido;
/** Lo que corre en el otro hilo. */
export async function trabajar(registro: Registro): Promise<void> {
  const { semilla, forma } = pedido!;
  await copias.dejar(registro, semilla, forma, 0, deCorrido(hacer(registro, semilla, forma)));
  postMessage('listo');
}

/** En el otro hilo no hay página. Alcanza con que lo que se arma al empezar no se queje. */
const SIN_PAGINA = `const nada=()=>new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>'':k==='length'?0:k===Symbol.iterator?function*(){}:nada(),apply:()=>nada(),construct:()=>nada(),set:()=>true});
self.window=self;self.document=nada();self.localStorage={getItem:()=>null,setItem(){},removeItem(){}};`;

let obrero: Worker | null = null;
const anotado = (): Pedido & { version?: string } | null => { try { return JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Pedido | null; } catch { return null; } };

/** La semilla del mundo que ya está preparado, si hay uno. Se usa una sola vez. */
export function proximo(): number | null {
  obrero?.terminate();
  obrero = null;
  const p = anotado();
  localStorage.removeItem(CLAVE);
  return p && copias.VERSION && p.version === copias.VERSION && Number.isInteger(p.semilla) ? p.semilla : null;
}

/** Deja andando el que prepara el próximo mundo. Hay que llamarlo una vez, cuando ya se puede jugar. */
export function abrirTaller(): void {
  const { hardwareConcurrency: nucleos, deviceMemory: memoria = MEMORIA } = navigator as Navigator & { deviceMemory?: number };
  const programa = document.querySelector('script[type=module]:not([src])')?.textContent;
  if (!copias.VERSION || !programa || nucleos < NUCLEOS || memoria < MEMORIA) return;
  setInterval(() => {
    if (obrero || document.hidden || anotado()?.version === copias.VERSION) return;
    // Desde un archivo abierto con doble clic no se admiten hilos de tipo módulo: el programa, que ya viene en una sola pieza, va adentro de una función.
    const p: Pedido = { semilla: Math.floor(Math.random() * 1e9), forma: FORMA }, url = URL.createObjectURL(new Blob([`'use strict';${SIN_PAGINA}self.TALLER=${JSON.stringify(p)};\n(async()=>{`, programa, '\n})().catch((e)=>setTimeout(()=>{throw e}));'], { type: 'text/javascript' }));
    const este = (obrero = new Worker(url)), terminar = () => { este.terminate(); URL.revokeObjectURL(url); };
    este.onmessage = async () => {
      terminar();
      // Puede que el otro hilo guarde en otro lado, si la página se abrió con doble clic: sólo sirve si desde acá se ve.
      const esta = await copias.hay(p.semilla, p.forma, 0);
      if (obrero !== este) return;
      if (esta) { localStorage.setItem(CLAVE, JSON.stringify({ ...p, version: copias.VERSION })); obrero = null; }
    };
    // Si falló, `obrero` queda puesto y no se vuelve a intentar hasta la próxima vez que se abra el juego.
    este.onerror = (e) => { terminar(); console.warn('No se pudo preparar el próximo mundo.', e.message); };
  }, ESPERA * 1000);
}
