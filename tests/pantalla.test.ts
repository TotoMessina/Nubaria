import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Entrada } from '../src/motor/entrada';
import type { Juego } from '../src/motor/juego';
import { Pantalla, PROPIAS } from '../src/motor/pantalla';

type Oye = (e: unknown) => void;
let datos: Record<string, string>, doc: { fullscreenElement: unknown; pointerLockElement: unknown; oye: Record<string, Oye[]>; [k: string]: unknown }, ventana: Record<string, Oye[]>, trabadas: string[][], deja: boolean;
const emitir = (l: Oye[] | undefined, e: unknown = {}) => { for (const f of l ?? []) f(e); };
const armar = (conTeclado = true) => {
  datos = {}; ventana = {}; trabadas = []; deja = true;
  doc = { fullscreenElement: null, pointerLockElement: null, fullscreenEnabled: true, oye: {}, addEventListener: (q: string, f: Oye) => { (doc.oye[q] ??= []).push(f); }, exitPointerLock: () => { doc.pointerLockElement = null; }, exitFullscreen: async () => { salir(); }, documentElement: { requestFullscreen: async () => { if (!deja) throw Error('no'); doc.fullscreenElement = {}; emitir(doc.oye.fullscreenchange); } } };
  vi.stubGlobal('localStorage', { getItem: (k: string) => datos[k] ?? null, setItem: (k: string, v: string) => { datos[k] = v; } });
  vi.stubGlobal('document', doc); vi.stubGlobal('HTMLInputElement', class {});
  vi.stubGlobal('navigator', conTeclado ? { keyboard: { lock: async (t: string[]) => { trabadas.push(t); } } } : {});
  vi.stubGlobal('addEventListener', (q: string, f: Oye) => { (ventana[q] ??= []).push(f); });
};
const salir = () => { doc.fullscreenElement = null; emitir(doc.oye.fullscreenchange); };
const espera = () => new Promise((r) => setTimeout(r, 0));
/** La entrada con un juego de mentira que sólo cambia de estado. */
const jugar = () => {
  const oye: Record<string, Oye> = {}, dichos: string[] = [];
  const j = { estado: 'menu', eventos: { on: (q: string, f: Oye) => { oye[q] = f; } }, avisar: (t: string) => { dichos.push(t); }, ir: (e: string) => { j.estado = e; oye.estado!(e); } };
  const e = new Entrada(j as unknown as Juego, { addEventListener() {}, requestPointerLock: async () => { doc.pointerLockElement = {}; } } as unknown as HTMLCanvasElement);
  const tecla = (code: string, mas = {}) => { const x = { code, ctrlKey: false, altKey: false, repeat: false, timeStamp: 1e4, target: null, frenada: false, preventDefault() { x.frenada = true; }, ...mas }; emitir(ventana.keydown, x); return x; };
  return { j, e, dichos, tecla };
};
beforeEach(() => armar());
afterEach(() => vi.unstubAllGlobals());

describe('la pantalla completa', () => {
  it('al jugar entra sola y se queda con Ctrl+W y con Escape', async () => {
    const x = jugar(); x.j.ir('juego'); await espera();
    expect(x.e.pantalla.segura).toBe(true); expect(trabadas.length).toBe(1); for (const t of ['KeyW', 'KeyT', 'KeyN', 'Digit1', 'Escape']) expect(trabadas[0]).toContain(t);
    x.tecla('ControlLeft', { ctrlKey: true }); expect(x.dichos).toEqual([]); expect(x.e.corre).toBe(true);
    const cierre = { frenada: false, preventDefault() { cierre.frenada = true; } }; emitir(ventana.beforeunload, cierre); expect(cierre.frenada).toBe(false);
  });
  it('frena Ctrl+W en cualquier pantalla del juego', async () => {
    const x = jugar(); for (const e of ['juego', 'dialogo', 'taller', 'mapa', 'menu']) { x.j.estado = e; expect(x.tecla('KeyW', { ctrlKey: true }).frenada, e).toBe(true); }
  });
  it('si se sale, pausa; y al continuar vuelve a entrar', async () => {
    const x = jugar(); x.j.ir('juego'); await espera(); salir(); expect(x.j.estado).toBe('menu'); expect(x.e.pantalla.segura).toBe(false);
    x.j.ir('juego'); await espera(); expect(x.e.pantalla.segura).toBe(true); expect(trabadas.length).toBe(2);
  });
  it('el botón la apaga y se acuerda', async () => {
    const x = jugar(); x.j.ir('juego'); await espera(); x.j.ir('menu'); await x.e.pantalla.alternar(); expect(x.e.pantalla.completa).toBe(false);
    x.j.ir('juego'); await espera(); expect(x.e.pantalla.completa).toBe(false); expect(new Pantalla(() => {}).sola.activo).toBe(false);
    x.tecla('ControlLeft', { ctrlKey: true }); x.tecla('ControlLeft', { ctrlKey: true }); expect(x.dichos.length).toBe(1); expect(x.dichos[0]).toContain('Pantalla completa');
  });
  it('sin permiso o en un navegador que no presta las teclas, se juega en la ventana y avisa', async () => {
    deja = false; const x = jugar(); x.j.ir('juego'); await espera(); expect(x.j.estado).toBe('juego'); expect(x.e.pantalla.cambia).toBe(false);
    armar(false); const y = jugar(); y.j.ir('juego'); await espera(); expect(y.e.pantalla.completa).toBe(false); y.tecla('ControlLeft', { ctrlKey: true }); expect(y.dichos[0]).toContain('no deja');
    const cierre = { frenada: false, preventDefault() { cierre.frenada = true; } }; emitir(ventana.beforeunload, cierre); expect(cierre.frenada).toBe(true);
  });
  it('si el navegador no contesta, el juego no se queda esperando, y si contesta tarde igual se queda con las teclas', async () => {
    vi.useFakeTimers(); const x = jugar(); (doc.documentElement as { requestFullscreen: unknown }).requestFullscreen = () => new Promise(() => {}); x.j.ir('juego'); expect(x.e.pantalla.cambia).toBe(true);
    await vi.advanceTimersByTimeAsync(2500); expect(x.e.pantalla.cambia).toBe(false); vi.useRealTimers();
    doc.fullscreenElement = {}; emitir(doc.oye.fullscreenchange); await espera(); expect(x.e.pantalla.segura).toBe(true);
  });
  it('se queda con todas las letras y los números', () => { expect(PROPIAS.length).toBe(37); });
});
