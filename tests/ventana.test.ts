import { beforeEach, describe, expect, it } from 'vitest';
import { Eventos } from '../src/motor/eventos';
import { Inventario } from '../src/motor/inventario';
import type { Juego } from '../src/motor/juego';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { clicEn, mandarA, traerDe, type Ventana } from '../src/motor/ventana';
import { paquetes } from '../src/paquetes';
import { acomodar, CASILLAS, faenasDe, LUGAR, total, trabajar, vacio, type Estado, type Orden } from '../src/paquetes/maquinas/faenas';
import type { Clase, Tipo } from '../src/paquetes/maquinas/clases';
import { Taller, type Puesta } from '../src/paquetes/maquinas/taller';
import { abrir } from '../src/paquetes/maquinas/ventana';

const r = crearRegistro(paquetes), num = (id: string) => r.num(id), POS: Vec3 = [1, 2, 3];
const T = 'base:tronco', M = 'base:tabla', C = 'maquinas:carbon', H = 'maquinas:hierro', L = 'maquinas:lingote-hierro', PICO = 'maquinas:pico';
let inv: Inventario, e: Estado, v: Ventana, puesta: Puesta | undefined, piso: number[];
function usar(tipo: Tipo): void {
  const eventos = new Eventos(); piso = [];
  eventos.on('inventario:lleno', (x) => piso.push(x.num, x.cantidad));
  inv = new Inventario(r, eventos); e = vacio();
  puesta = { tipo, rumbo: 0, on: false, pos: POS, red: null, activa: false, fase: 0, ritmo: 0, espera: 0 };
  const t = { en: () => puesta, estadoEn: () => e, estado: () => e, faenasDe: () => faenasDe(tipo, (id) => r.existe(id)), debajo: () => null } as unknown as Taller;
  abrir({ registro: r, inventario: inv, abrirVentana: (x: Ventana) => { v = x; } } as unknown as Juego, t, puesta, () => {});
}
const donde = (clase: string, id?: string) => v.huecos().findIndex((c) => c.clase === clase && (id ? c.num === num(id) : !c.num));
const todo = (id: string) => inv.cuentaDe(id) + (inv.mano.num === num(id) ? inv.mano.k : 0) + (e.entra[id] ?? 0) + (e.sale[id] ?? 0) + (e.fuego?.[id] ?? 0);

describe('la caja', () => {
  beforeEach(() => usar('caja'));
  it('se ordena como la mochila: levantar, dejar, partir y cambiar', () => {
    inv.sumar(num(T), 40); inv.sumar(num(M), 10);
    inv.clic(0); clicEn(inv, v, 5);
    expect([e.entra[T], v.huecos()[5], inv.mano.num]).toEqual([40, { clase: 'guarda', num: num(T), k: 40 }, 0]);
    clicEn(inv, v, 5, true); clicEn(inv, v, 20);
    expect([v.huecos()[5]!.k, v.huecos()[20]!.k, e.entra[T]]).toEqual([20, 20, 40]);
    inv.clic(1); clicEn(inv, v, 20);
    expect([inv.mano.num, inv.mano.k, v.huecos()[20]!.num]).toEqual([num(T), 20, num(M)]);
    expect([todo(T), todo(M)]).toEqual([40, 10]);
  });
  it('Shift + clic lleva y trae', () => {
    inv.sumar(num(T), 70);
    expect(mandarA(inv, v, 0)).toBe(true); mandarA(inv, v, 1);
    expect([e.entra[T], inv.cuentaDe(T), v.huecos().filter((c) => c.num).map((c) => c.k)]).toEqual([70, 0, [64, 6]]);
    traerDe(inv, v, donde('guarda', T));
    expect([inv.cuentaDe(T), e.entra[T]]).toEqual([64, 6]);
  });
  it('conserva el lugar de cada cosa aunque las cintas pongan y saquen', () => {
    const o: Orden = [null, [T, 30], null, [M, 5]];
    acomodar(o, { [T]: 40, [C]: 3 });
    expect([o[0], o[1], o[3], o.length]).toEqual([[C, 3], [T, 40], null, CASILLAS]);
    acomodar(o, {});
    expect(o.every((c) => !c)).toBe(true);
  });
  it('muestra todo lo de una caja de antes, y nunca pasa de su límite', () => {
    const ids = r.catalogo.slice(0, 60).map((n) => r.def(n).id);
    for (const id of ids) e.entra[id] = 6;
    expect(v.huecos().filter((c) => c.num)).toHaveLength(60);
    expect([v.huecos().length % 9, v.huecos().some((c) => !c.num)]).toEqual([0, true]);
    inv.sumar(num(T), 64);
    mandarA(inv, v, 0);
    expect(total(e.entra)).toBe(LUGAR);
    inv.clic(0); clicEn(inv, v, donde('guarda'));
    expect([total(e.entra), inv.mano.k + inv.cuentaDe(T)]).toEqual([LUGAR, 24]);
  });
  it('una herramienta gastada vuelve gastada, y sale de a una', () => {
    inv.sumar(num(PICO), 1, 50); inv.sumar(num(PICO), 1);
    mandarA(inv, v, 0); mandarA(inv, v, 1);
    expect(e.entra[PICO]).toBe(2);
    const i = donde('guarda', PICO);
    clicEn(inv, v, i);
    expect([inv.mano.k, inv.mano.gasto, e.entra[PICO]]).toEqual([1, 50, 1]);
  });
  it('con la mochila llena no se pierde nada, y si la caja ya no está no hace nada', () => {
    for (const c of inv.casillas) Object.assign(c, { num: num(M), k: 64 });
    e.entra[T] = 5;
    traerDe(inv, v, donde('guarda', T));
    expect([e.entra[T], piso]).toEqual([5, []]);
    const i = donde('guarda', T);
    puesta = undefined;
    clicEn(inv, v, i);
    expect([v.vive(), inv.mano.num, e.entra[T]]).toEqual([false, 0, 5]);
  });
  it('en creativo se puede guardar y no se gasta', () => {
    inv.llenar(); inv.poner(0, num(T));
    expect(mandarA(inv, v, 0)).toBe(true);
    expect([e.entra[T], inv.casillas[0]!.num]).toEqual([64, num(T)]);
  });
});

describe('las máquinas', () => {
  it('el horno acepta lo que funde arriba y lo que arde abajo', () => {
    usar('horno');
    inv.sumar(num(H), 40); inv.sumar(num(C), 3); inv.sumar(num('base:musgo'), 1);
    for (const i of [0, 1, 2]) mandarA(inv, v, i);
    expect([e.entra, e.fuego, inv.cuentaDe(H), inv.cuentaDe('base:musgo')]).toEqual([{ [H]: 32 }, { [C]: 3 }, 8, 1]);
    clicEn(inv, v, donde('fuego', C));
    expect([inv.mano.k, total(e.fuego!)]).toEqual([3, 0]);
    clicEn(inv, v, donde('entra'));
    expect([inv.mano.k, e.entra[C]]).toEqual([3, undefined]);
  });
  it('con algo para fundir, los troncos van de leña; solos, se hacen carbón', () => {
    usar('horno');
    inv.sumar(num(H), 3); inv.sumar(num(T), 5);
    for (const i of [0, 1]) mandarA(inv, v, i);
    expect([e.entra, e.fuego, inv.cuentaDe(T)]).toEqual([{ [H]: 3 }, { [T]: 5 }, 0]);
    expect(v.estado()).toMatch(/^Está fundiendo/);
    usar('horno');
    inv.sumar(num(T), 5); mandarA(inv, v, 0);
    inv.sumar(num(T), 4); mandarA(inv, v, 0);
    expect([e.entra, e.fuego]).toEqual([{ [T]: 5 }, { [T]: 4 }]);
  });
  it('se abre con mineral, carbón o herramientas en la mano, pero no con otra máquina', () => {
    const sis = r.sistemas.find((x) => x.id === 'maquinas')!, m = new Mundo(r), horno = num('maquinas:horno');
    m.indexar(); m.cambiar(...POS, horno);
    let abierta = false, mano = 0;
    const j = { registro: r, mundo: m, caidos: { lista: new Set() }, render: { objetos: { add() {} } }, jugador: { pos: [9, 9, 9], viento: [0, 0, 0], agachado: false }, inventario: { get actual() { return mano; }, cuenta: (k: number) => Number(!!k) }, abrirVentana: () => { abierta = true; } } as unknown as Juego;
    sis.iniciar!(j);
    const taller = (id: string | null) => { mano = id ? num(id) : 0; abierta = false; r.def(horno).alUsar!(j, POS); return abierta; };
    try { sis.actualizar!(j, 0.01); } catch { /* sin pantalla no se dibuja; las piezas ya se leyeron */ }
    expect([null, H, C, L, PICO, T].map(taller)).toEqual(Array(6).fill(true));
    expect([taller('maquinas:horno'), taller('maquinas:sierra')]).toEqual([false, false]);
  });
  it('cargado a mano guarda lo hecho; alimentado por otra pieza, lo suelta adelante', () => {
    const m = new Mundo(r), clases = new Map<number, Clase>([[num('maquinas:horno'), { tipo: 'horno', rumbo: 0, on: false }]]), cae: string[] = [];
    m.indexar(); m.cambiar(...POS, num('maquinas:horno'));
    const j = { registro: r, mundo: m, caidos: { lista: new Set(), soltar: (k: number) => cae.push(r.def(k).id) }, jugador: { pos: [9, 9, 9], viento: [0, 0, 0] } } as unknown as Juego;
    const t = new Taller(j, clases), pasar = () => { for (let k = 0; k < 80; k++) t.actualizar(0.1); };
    pasar();
    Object.assign(t.estadoEn(POS), { entra: { [H]: 1 }, lena: 40, mano: true });
    pasar();
    expect([t.estadoEn(POS).sale, cae]).toEqual([{ [L]: 1 }, []]);
    // Se guarda y se abre igual, y después una tolva o una cinta lo empieza a cargar.
    const u = new Taller(j, clases, JSON.parse(JSON.stringify(t.guardar())));
    u.actualizar(0.1);
    expect(u.estadoEn(POS).mano).toBe(true);
    expect(u.entregar(POS, H, 1)).toBe(1);
    for (let k = 0; k < 80; k++) u.actualizar(0.1);
    expect([u.estadoEn(POS).sale, cae]).toEqual([{}, [L, L]]);
  });
  it('quema de a uno, sólo mientras trabaja', () => {
    usar('horno');
    const f = faenasDe('horno', () => true);
    e.fuego = { [C]: 2 };
    trabajar(e, f, 1, 1, true);
    expect([e.fuego[C], e.lena]).toEqual([2, 0]);
    e.entra[H] = 2;
    for (let i = 0; i < 7; i++) trabajar(e, f, 1, 1, true);
    expect([e.sale[L], e.fuego[C], e.lena]).toEqual([1, 1, 38]);
    for (let i = 0; i < 20; i++) trabajar(e, f, 1, 1, true);
    expect([e.sale[L], e.fuego[C], e.lena > 30]).toEqual([2, 1, true]);
  });
  it('de lo hecho sólo se saca, y se junta con lo que se lleva', () => {
    usar('sierra');
    e.sale[M] = 6; inv.sumar(num(M), 4); inv.clic(0);
    clicEn(inv, v, donde('sale', M));
    expect([inv.mano.k, total(e.sale)]).toEqual([10, 0]);
    clicEn(inv, v, donde('sale'));
    expect([inv.mano.k, total(e.sale)]).toEqual([10, 0]);
  });
  it('todas dicen cómo andan', () => {
    for (const t of ['horno', 'sierra', 'prensa', 'taladro', 'cosechadora', 'ordenadora', 'esquiladora', 'caja'] as const) { usar(t); expect(v.estado(), t).toBeTruthy(); expect(v.huecos().length, t).toBeGreaterThan(0); }
  });
});
