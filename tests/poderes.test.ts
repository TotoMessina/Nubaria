import { describe, expect, it } from 'vitest';
import { Jugador } from '../src/motor/jugador';
import { Mundo } from '../src/motor/mundo';
import { crearRegistro } from '../src/motor/registro';
import type { Juego } from '../src/motor/juego';
import type { Golpeable, Vec3 } from '../src/motor/tipos';
import { Andante } from '../src/paquetes/criaturas/andante';
import { CULTURAS } from '../src/paquetes/ciudades';
import { dominiosDe } from '../src/paquetes/cosido/dominios';
import { paquetes } from '../src/paquetes';
import { Balanceo, buscar } from '../src/paquetes/poderes/hilo';
import { ANDANADA, Armazon, enLinea, PLACAS } from '../src/paquetes/poderes/armazon';
import { Baluarte, BASTION, deFrente } from '../src/paquetes/poderes/baluarte';
import { DURAN, Iman, TORMENTA } from '../src/paquetes/poderes/iman';
import { blanco, cadena, Centella } from '../src/paquetes/poderes/centella';
import { Coloso, FURIA } from '../src/paquetes/poderes/coloso';
import { ATA, Hilandera } from '../src/paquetes/poderes/hilandera';
import { apoyo, ATADO, RED, TIRONEA } from '../src/paquetes/poderes/red';
import { ORIGENES } from '../src/paquetes/poderes/origen';
import { cargar, descansar, FICHAS, gastar, type Guardado, leer, LLENO, nivel, nuevo, pasar, puede, type Rol, ROLES, tope, usar } from '../src/paquetes/poderes/reglas';
import type { Ayuda, Poder } from '../src/paquetes/poderes/rol';

const r = crearRegistro(paquetes);
/** Un piso largo en y = 10, y vigas atravesadas a 15 metros de alto cada 12. */
const armar = (vigas = true) => {
  const m = new Mundo(r), j = new Jugador(), b = new Balanceo();
  let golpe = 0;
  for (let x = 0; x < 150; x++) for (let z = 60; z < 90; z++) m.poner(x, 10, z, 1);
  if (vigas) for (let x = 20; x < 150; x += 12) for (let z = 60; z < 90; z++) m.poner(x, 26, z, 1);
  j.pos = [12.5, 11, 75.5]; j.yaw = Math.PI / 2;
  j.alPisar = (_, c) => { golpe = Math.max(golpe, c); };
  const correr = (seg: number, dt = 1 / 60, avance = 1, cada: () => void = () => {}) => { for (let k = 0; k < seg / dt; k++) { j.mover(m, r, { lateral: 0, avance, salta: false, corre: false }, dt); b.actualizar(m, j, { avance, lateral: 0 }, dt); cada(); } };
  return { m, j, b, correr, golpe: () => golpe };
};
const plano = (v: Vec3) => Math.hypot(v[0], v[2]);

describe('el balanceo', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) it(`encadenando hilos se viaja mucho más rápido que corriendo, sin tocar el piso (a ${Math.round(1 / dt)} cuadros)`, () => {
    const { m, j, b, correr } = armar(); let t = 0, piso = 0, hilos = 0, max = 0;
    while (j.pos[0] < 120 && t < 20) {
      if (!b.agarre && j.vel[1] <= 0) { const a = buscar(m, j); if (a?.clase === 'cuelga') { b.lanzar(m, j, a); hilos++; } }
      correr(dt, dt); t += dt;
      if (b.agarre && j.pos[0] > b.agarre.punto[0] + 3 && j.vel[1] > 2) b.soltar(j);
      if (j.enSuelo && t > 0.8) piso++;
      max = Math.max(max, plano(j.vel));
    }
    expect(107 / t).toBeGreaterThan(8.5); expect(piso).toBe(0); expect(hilos).toBeGreaterThan(3); expect(max).toBeLessThan(23);
  });
  it('colgado, el hilo nunca se estira y quedarse quieto termina en calma', () => {
    const { m, j, b, correr } = armar(); b.lanzar(m, j, buscar(m, j)!);
    const p = b.agarre!.punto, largo = () => Math.hypot(j.pos[0] - p[0], j.pos[1] + 1 - p[1], j.pos[2] - p[2]);
    let mayor = 0; correr(2, 1 / 60, 1, () => { mayor = Math.max(mayor, largo() - b.largo); }); expect(mayor).toBeLessThan(0.05);
    correr(40, 1 / 60, 0); expect(b.agarre).toBeTruthy(); expect(j.pos[1]).toBeGreaterThan(11.5);
  });
  it('sin nada alto cerca no hay de dónde colgarse', () => { const { m, j } = armar(false); expect(buscar(m, j)).toBeNull(); });
  it('hacia algo bajo y lejano da un tirón que llega sin quedar colgado', () => {
    const { m, j, b, correr } = armar(false);
    for (let y = 11; y < 14; y++) for (let z = 73; z < 78; z++) m.poner(30, y, z, 1);
    correr(0.2, 1 / 60, 0);
    const a = buscar(m, j)!; expect(a.clase).toBe('tira');
    b.lanzar(m, j, a); expect(b.agarre).toBeNull();
    correr(1.6, 1 / 60, 0); expect(j.pos[0]).toBeGreaterThan(26);
  });
  it('contra una pared, trepa por el hilo hasta arriba', () => {
    const { m, j, b, correr } = armar(false);
    for (let y = 11; y < 30; y++) for (let z = 60; z < 90; z++) m.poner(18, y, z, 1);
    correr(0.2, 1 / 60, 0); j.pitch = 1.1;
    const a = buscar(m, j)!; expect(a.clase).toBe('cuelga'); b.lanzar(m, j, a);
    let alto = 0; correr(5, 1 / 60, 1, () => { alto = Math.max(alto, j.pos[1]); });
    expect(alto).toBeGreaterThan(a.punto[1] - 3);
    expect(j.cabe(m, j.pos)).toBe(true);
  });
  it('soltarse conserva el envión y saltar sale más alto', () => {
    const salir = (salta: boolean) => { const { m, j, b, correr } = armar(); b.lanzar(m, j, buscar(m, j)!); correr(1.8); const v = plano(j.vel); b.soltar(j, salta); const sube = j.vel[1]; correr(0.4, 1 / 60, 0); return { v, sube, queda: plano(j.vel), suelto: j.suelto }; };
    const a = salir(false), c = salir(true);
    expect(a.v).toBeGreaterThan(8); expect(a.queda).toBeGreaterThan(a.v * 0.9); expect(a.suelto).toBe('aire'); expect(c.sube).toBeGreaterThanOrEqual(7);
  });
  it('si pican el bloque de donde cuelga, cae y se olvida del envión al pisar', () => {
    const { m, j, b, correr } = armar(); b.lanzar(m, j, buscar(m, j)!); correr(1);
    m.poner(...b.agarre!.celda, 0); correr(1 / 60); expect(b.agarre).toBeNull();
    correr(4, 1 / 60, 0); expect(j.enSuelo).toBe(true); expect(j.suelto).toBe(''); expect(plano(j.vel)).toBeLessThan(0.5);
  });
});

describe('la energía y los roles', () => {
  const con = (rol: Rol, titulo: string): Guardado => { const g = nuevo(); g.roles[rol].titulo = titulo; pasar(g, rol); return g; };
  it('la prueba termina una sola vez, y con el poder prestado no hay niveles ni máximo', () => {
    for (const rol of ROLES) {
      const g = nuevo(), meta = FICHAS[rol].prueba; expect(puede(g)).toBe(false); expect(usar(g, 5)).toBeNull();
      pasar(g, rol); expect(puede(g)).toBe(false); g.roles[rol].prueba = 0; expect([puede(g), g.puesto]).toEqual([true, false]);
      expect(usar(g, meta - 1)).toBeNull(); expect(usar(g, 5)).toBe('prueba'); expect(usar(g, 5)).toBeNull(); expect(g.roles[rol].prueba).toBe(meta);
      expect(cargar(g, 999)).toBe(false); expect([g.maximo, g.roles[rol].uso]).toEqual([0, 0]);
    }
  });
  it('con el uso sube de nivel sólo el rol activo, y entra más energía', () => {
    const g = con('hilo', 'Hilván'), [a, b] = FICHAS.hilo.niveles; g.roles.coloso.titulo = 'Mole';
    expect(usar(g, a - 1)).toBeNull(); expect(usar(g, 1)).toBe('nivel'); expect([nivel(g), tope(g), nivel(g, 'coloso')]).toEqual([2, 130, 1]);
    expect(usar(g, b)).toBe('nivel'); expect(nivel(g)).toBe(3); g.energia = 160;
    pasar(g, 'coloso'); expect([g.puesto, g.energia, nivel(g)]).toEqual([true, 100, 1]);
  });
  it('el máximo se llena una vez y se pierde al cambiar de rol', () => {
    const g = con('coloso', 'Mole'); g.roles.centella.titulo = 'Centella';
    expect(cargar(g, LLENO - 1)).toBe(false); expect(cargar(g, 50)).toBe(true); expect(cargar(g, 50)).toBe(false); expect(g.maximo).toBe(LLENO);
    pasar(g, 'coloso'); expect(g.maximo).toBe(LLENO); pasar(g, 'centella'); expect(g.maximo).toBe(0);
  });
  it('se gasta sólo si alcanza, y vuelve más rápido en el piso', () => {
    const g = nuevo(); expect(gastar(g, 95)).toBe(true); expect(gastar(g, 8)).toBe(false); expect(g.energia).toBe(5);
    descansar(g, 1, false); const aire = g.energia; descansar(g, 1, true); expect(g.energia - aire).toBeGreaterThan(aire - 5); descansar(g, 99, true); expect(g.energia).toBe(100);
  });
  it('se guarda y se lee igual, y lo roto vuelve a cero', () => {
    const g = con('centella', 'Centella'); g.energia = 12.5; g.maximo = 40; g.roles.centella.uso = 2500; g.roles.coloso.prueba = 3;
    expect(leer(JSON.parse(JSON.stringify(g)))).toEqual(g);
    for (const x of [null, 5, [], {}, { activo: 'rey', puesto: true, energia: 'x', roles: { hilo: { titulo: 'Rey', uso: NaN } } }, { roles: 7 }, { roles: { hilo: null } }]) { const l = leer(x); expect([l.activo, l.puesto, puede(l)]).toEqual([null, false, false]); expect(l.energia).toBeLessThanOrEqual(100); }
  });
  it('lee lo guardado cuando sólo se podía hilar', () => {
    const g = leer({ prueba: null, titulo: 'Hilandera', puesto: true, energia: 90, metros: 2000 });
    expect([g.activo, g.puesto, g.energia, g.roles.hilo.titulo, g.roles.hilo.uso, nivel(g)]).toEqual(['hilo', true, 90, 'Hilandera', 2000, 2]);
    expect(leer({ prueba: 30, titulo: null, puesto: false, energia: 50, metros: 0 }).roles.hilo.prueba).toBe(30);
  });
});

const bicho = (centro: Vec3, mas: Partial<Golpeable> = {}): Golpeable & { golpes: { dano: number; dir: Vec3; congela: number }[] } => { const golpes: { dano: number; dir: Vec3; congela: number }[] = []; return { golpes, radio: 0.6, hostil: true, centro: () => centro, alGolpear: (_, dir, g) => { golpes.push({ dano: g.dano, dir, congela: g.congela }); }, ...mas }; };
/** Un juego de mentira con lo justo para usar un poder, con los pies en el piso. */
const jugar = (hacer: (a: Ayuda) => Poder, vivos: Golpeable[] = [], energia = 1e9) => {
  const { m, j: yo } = armar(false), g = { energia, usado: 0, cargado: 0 };
  const j = { mundo: m, registro: r, jugador: yo, golpeables: new Set(vivos), entrada: { avance: 0, lateral: 0, agacha: false, corre: false }, caidos: { lista: new Set() }, salud: { curar() {} }, eventos: { emitir() {} }, render: { particulas: { estallar() {} }, cuerpo: { golpear() {}, sacudir() {} } } } as unknown as Juego;
  const p = hacer({ gastar: (n) => { if (g.energia < n) return false; g.energia -= n; return true; }, usar: (n) => { g.usado += n; }, cargar: (n) => { g.cargado += n; }, avisar() {}, agotar: () => { g.energia = 0; }, nivel: 1, probando: true });
  let antes = false;
  const correr = (seg: number, pide: boolean, cada: () => void = () => {}, dt = 1 / 60) => { for (let k = 0; k < Math.round(seg / dt); k++) { yo.mover(m, r, { lateral: 0, avance: 0, salta: false, corre: false }, dt); p.actualizar(j, dt, { pide, baja: pide && !antes, sube: !pide && antes, salta: false, libre: true }); antes = pide; cada(); } };
  correr(0.3, false);
  return { m, yo, j, p, g, correr };
};

describe('Hilandera: atar y la red', () => {
  /** Alguien que se puede atar, adelante de quien juega. */
  const presa = (pos: Vec3, mas: Partial<Golpeable> = {}) => { const quieto: number[] = []; return Object.assign(bicho(pos, { atrapar: (s: number) => { quieto.push(s); }, ...mas }), { quieto }); };
  const nueva = (l: Golpeable[], energia?: number) => { const x = jugar((a) => new Hilandera(a, () => null), l, energia); x.yo.pitch = 0; return x; };
  it('un toque ata a lo que se apunta, sin moverse del lugar, y otro lo tironea', () => {
    const a = presa([20.5, 12.6, 75.5]), x = nueva([a]), de = [...x.yo.pos]; x.correr(0.05, true); x.correr(0.4, false);
    expect(a.quieto).toEqual([ATADO[0]]); expect(a.golpes[0]!.congela).toBe(ATADO[0]); expect(x.g.cargado).toBe(8); expect(x.yo.pos[0]).toBeCloseTo(de[0]!); expect(x.p.ocupado).toBe(false);
    x.correr(0.05, true); expect(a.golpes.length).toBe(2); expect(a.golpes[1]!.dano).toBe(TIRONEA); expect(a.golpes[1]!.dir[0]).toBeLessThan(-0.9);
    x.correr(ATADO[0], false); x.correr(0.05, true); expect(a.quieto.length).toBe(2);
  });
  it('no toca a quien no ataca, ni ata sin energía, y quien zafa dura menos', () => {
    const o = presa([20.5, 12.6, 75.5], { hostil: false }), x = nueva([o]); x.correr(0.05, true); expect(o.golpes.length).toBe(0);
    const p = presa([20.5, 12.6, 75.5]), y = nueva([p], ATA - 1); y.correr(0.05, true); expect(p.golpes.length).toBe(0);
    const z = presa([20.5, 12.6, 75.5], { zafa: 1.2 }), w = nueva([z]); w.correr(0.05, true); expect(z.quieto).toEqual([1.2]);
  });
  it('la red ata a todos los de cerca y a quien entra después, una vez a cada uno, y se deshace', () => {
    const l = [presa([18, 12, 75.5]), presa([12, 12, 66])], lejos = presa([60, 12, 75.5]), x = nueva([...l, lejos]); expect(x.p.maximo!(x.j)).toBe(true); expect(x.p.furia).toBeCloseTo(RED.cae + RED.dura);
    x.correr(RED.cae - 0.1, false); expect(l[0]!.golpes.length).toBe(0); x.correr(1, false); expect(l.map((q) => q.golpes.length)).toEqual([1, 1]); expect(l[0]!.quieto[0]).toBeGreaterThan(RED.dura - 0.2); expect(lejos.golpes.length).toBe(0);
    const tarde = presa([14, 12, 80]); x.j.golpeables.add(tarde); x.correr(3, false); expect(tarde.golpes.length).toBe(1); expect(tarde.quieto[0]).toBeLessThan(RED.dura); x.correr(RED.dura, false); expect(x.p.furia).toBe(0); expect(l[0]!.golpes.length).toBe(1);
    x.j.golpeables.clear(); expect(x.p.maximo!(x.j)).toBe(false);
  });
  it('el tirón trae a un monstruo atado sin soltarlo, y no se lo lleva por delante', () => {
    const { m } = armar(false), c = new Andante([20.5, 11, 75.5], 0.3, 1.8), a = presa([0, 0, 0], { centro: () => [c.pos[0], c.pos[1] + 1, c.pos[2]], atrapar: (s) => { c.preso = Math.max(c.preso, s); }, arrastrar: (x, z) => c.arrastrar(x, z) }), x = nueva([a]);
    const anda = (seg: number) => { for (let k = 0; k < seg * 60; k++) c.andar(m, 0, 0, 0, 1 / 60, true); };
    x.correr(0.05, true); x.correr(0.4, false); anda(0.4); expect(c.pos[0]).toBeCloseTo(20.5); x.correr(0.05, true); anda(1.2);
    expect(c.pos[0]).toBeLessThan(17); expect(c.pos[0]).toBeGreaterThan(14); expect(c.preso).toBeGreaterThan(1);
  });
  it('la red se apoya en el terreno y no se cae al vacío', () => {
    const { m } = armar(false); expect(apoyo(m, 12.5, 11, 75.5)).toBe(11); m.poner(20, 11, 75, 1); expect(apoyo(m, 20.5, 11, 75.5)).toBe(12); expect(apoyo(m, 12.5, 11, 20.5)).toBe(11);
  });
});

describe('Coloso', () => {
  const alto = (seg: number): number => { const x = jugar((a) => new Coloso(a, () => null)); let y = 0; x.correr(seg, true); x.correr(1.6, false, () => { y = Math.max(y, x.yo.pos[1] - 11); }); return y; };
  it('cuanto más se carga, más alto salta', () => { const [a, b] = [alto(0.1), alto(1)]; expect(a).toBeGreaterThan(2); expect(b).toBeGreaterThan(7.5); expect(b).toBeLessThan(11); });
  it('tirarse golpea a lo que ataca cerca, lo aleja, y no toca al resto', () => {
    const malo = bicho([14.5, 11.8, 75.5]), oveja = bicho([13.5, 11.8, 75.5], { hostil: false }), lejos = bicho([40, 11.8, 75.5]), x = jugar((a) => new Coloso(a, () => null), [malo, oveja, lejos]);
    x.yo.pos = [12.5, 20, 75.5]; x.correr(0.1, false); x.correr(0.02, true); expect(x.yo.poder.caida).toBe(0); expect(x.yo.vel[1]).toBeLessThan(-25);
    x.correr(1, true);
    expect(x.yo.enSuelo).toBe(true); expect(malo.golpes.length).toBe(1); expect(malo.golpes[0]!.dir[0]).toBeGreaterThan(0.9); expect(malo.golpes[0]!.dano).toBeGreaterThanOrEqual(5);
    expect([oveja.golpes.length, lejos.golpes.length, x.g.usado]).toEqual([0, 0, 1]); expect(x.g.cargado).toBe(14); expect(x.p.ocupado).toBe(false);
  });
  it('sin energía no salta ni se tira', () => {
    const x = jugar((a) => new Coloso(a, () => null), [], 5); x.correr(1, true); x.correr(0.2, false); expect(x.yo.pos[1]).toBeCloseTo(11, 1);
    x.yo.pos[1] = 20; x.correr(0.05, false); x.correr(0.05, true); expect(x.yo.vel[1]).toBeGreaterThan(-10); expect(x.p.ocupado).toBe(false);
  });
  it('la furia dura un rato y deja usar todo sin gastar', () => {
    const x = jugar((a) => new Coloso(a, () => null), [], 0); expect(x.p.maximo!(x.j)).toBe(true); expect(x.p.furia).toBe(FURIA);
    x.correr(1, true); x.correr(0.3, false); expect(x.yo.pos[1]).toBeGreaterThan(14); x.correr(FURIA, false); expect(x.p.furia).toBe(0);
  });
});

describe('Centella', () => {
  it('un toque tira un rayo que salta entre los que atacan y pega cada vez menos', () => {
    const l = [bicho([20.5, 12.5, 75.5]), bicho([24.5, 12, 77]), bicho([28, 12, 75.5]), bicho([31, 12, 75.5])], oveja = bicho([22, 12, 75.5], { hostil: false }), x = jugar((a) => new Centella(a, () => null), [...l, oveja]);
    x.correr(0.08, true); x.correr(0.1, false);
    expect(l.map((b) => b.golpes[0]?.dano)).toEqual([6, 4, 2, undefined]); expect(oveja.golpes.length).toBe(0); expect(x.yo.enSuelo).toBe(true); expect(x.g.cargado).toBe(18);
  });
  it('una pared para el rayo', () => {
    const b = bicho([20.5, 12.5, 75.5]), x = jugar((a) => new Centella(a, () => null), [b]);
    expect(blanco(x.m, x.yo, [b])).toBe(b);
    for (let y = 11; y < 15; y++) for (let z = 73; z < 79; z++) x.m.poner(16, y, z, 1);
    expect(blanco(x.m, x.yo, [b])).toBeNull();
  });
  it('la cadena no repite ni se va lejos', () => { const a = bicho([0, 0, 0]), b = bicho([5, 0, 0]), c = bicho([30, 0, 0]); expect(cadena(a, [a, b, c], 5)).toEqual([a, b]); });
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) it(`con la tecla apretada vuela hacia donde mira (a ${Math.round(1 / dt)} cuadros)`, () => {
    const x = jugar((a) => new Centella(a, () => null), []); x.yo.pitch = 0.5; x.correr(3, true, undefined, dt);
    expect(x.yo.pos[1]).toBeGreaterThan(25); expect(x.yo.pos[0]).toBeGreaterThan(38); expect(Math.hypot(...x.yo.vel)).toBeLessThan(16.5); expect(x.p.ocupado).toBe(true);
    x.correr(0.1, false, undefined, dt); expect([x.p.ocupado, x.yo.suelto]).toEqual([false, 'aire']); x.correr(6, false, undefined, dt); expect([x.yo.enSuelo || x.yo.pos[1] < 11, x.yo.suelto]).toEqual([true, '']);
  });
  it('sin energía el vuelo se corta y no vuelve a arrancar sin soltar', () => {
    const x = jugar((a) => new Centella(a, () => null), [], 20); x.yo.pitch = 0.5; x.correr(3, true); expect([x.p.ocupado, x.g.energia]).toEqual([false, 0]);
    x.g.energia = 100; x.correr(0.5, true); expect(x.p.ocupado).toBe(false);
  });
  it('la tormenta alcanza a todos los de cerca, y sin nadie no se gasta', () => {
    const l = [bicho([20, 12, 75.5]), bicho([10, 12, 70])], lejos = bicho([90, 12, 75.5]), x = jugar((a) => new Centella(a, () => null), [...l, lejos]);
    expect(x.p.maximo!(x.j)).toBe(true); x.correr(1.5, false); expect(l.map((b) => b.golpes[0]?.dano)).toEqual([12, 12]); expect(lejos.golpes.length).toBe(0);
    x.j.golpeables.clear(); expect(x.p.maximo!(x.j)).toBe(false);
  });
});

const ADELANTE: Vec3 = [-1, 0, 0], ATRAS: Vec3 = [1, 0, 0];
type Entrada = { avance: number; lateral: number; agacha: boolean; corre: boolean };
const teclas = (j: Juego) => j.entrada as unknown as Entrada;

describe('Armazón', () => {
  const nuevoArmazon = (vivos: Golpeable[] = [], energia?: number) => { const x = jugar((a) => new Armazon(a, () => null, () => null), vivos, energia); return { ...x, p: x.p as Armazon }; };
  it('un toque atraviesa a todos los que ataquen en línea, hasta la pared', () => {
    const l = [bicho([18, 12.5, 75.5]), bicho([24, 12.5, 75.5])], detras = bicho([36, 12.5, 75.5]), costado = bicho([24, 12.5, 80]), oveja = bicho([21, 12.5, 75.5], { hostil: false }), x = nuevoArmazon([...l, detras, costado, oveja]);
    for (let y = 11; y < 16; y++) for (let z = 72; z < 79; z++) x.m.poner(30, y, z, 1);
    expect(enLinea(x.j).van).toEqual(l); x.correr(0.08, true); x.correr(0.1, false);
    expect([...l, detras, costado, oveja].map((b) => b.golpes.length)).toEqual([1, 1, 0, 0, 0]); expect(x.yo.enSuelo).toBe(true);
  });
  for (const dt of [1 / 144, 1 / 60, 1 / 20]) it(`los propulsores suben, van para donde se camina y sostienen la altura (a ${Math.round(1 / dt)} cuadros)`, () => {
    const x = nuevoArmazon(); x.correr(2, true, undefined, dt); const y = x.yo.pos[1]; expect(y).toBeGreaterThan(20); expect(x.yo.pos[0]).toBeCloseTo(12.5, 1);
    Object.assign(teclas(x.j), { avance: 1, agacha: true }); x.correr(1, true, undefined, dt); const alto = x.yo.pos[1]; x.correr(2, true, undefined, dt);
    expect(x.yo.pos[0]).toBeGreaterThan(32); expect(Math.abs(x.yo.pos[1] - alto)).toBeLessThan(0.3); expect(x.p.ocupado).toBe(true);
    x.correr(0.1, false, undefined, dt); expect([x.p.ocupado, x.yo.suelto]).toEqual([false, 'aire']);
  });
  it('sin energía cae y no vuelve a arrancar sin soltar', () => { const x = nuevoArmazon([], 10); x.correr(3, true); expect([x.p.ocupado, x.g.energia]).toEqual([false, 0]); x.g.energia = 100; x.correr(0.5, true); expect(x.p.ocupado).toBe(false); });
  it('las placas paran los primeros golpes y vuelven con calma', () => {
    const x = nuevoArmazon(); expect(x.p.guardia(x.j, 3)).toBe(0); expect(x.p.guardia(x.j, 3)).toBe(3 - (PLACAS - 3)); expect(x.p.guardia(x.j, 2)).toBe(2); expect(x.p.cuenta.hay).toBe(0);
    x.correr(5, false); expect(x.p.cuenta.hay).toBe(0); x.correr(30, false); expect(x.p.cuenta.hay).toBe(PLACAS);
  });
  it('los cohetes se reparten entre los de cerca, y sin nadie no salen', () => {
    const l = [bicho([22, 12, 75.5]), bicho([10, 12, 66])], lejos = bicho([90, 12, 75.5]), x = nuevoArmazon([...l, lejos]); expect(x.p.maximo(x.j)).toBe(true); x.correr(4, false);
    for (const b of l) expect(b.golpes.length).toBe(ANDANADA.cuantos / 2); expect(lejos.golpes.length).toBe(0); x.j.golpeables.clear(); expect(x.p.maximo(x.j)).toBe(false);
  });
});

describe('Baluarte', () => {
  const nuevoBaluarte = (vivos: Golpeable[] = [], energia?: number) => { const x = jugar((a) => new Baluarte(a, () => null, () => null), vivos, energia); return { ...x, p: x.p as Baluarte }; };
  it('el escudo pega una vez a cada uno, vuelve y cuenta para la prueba', () => {
    const l = [bicho([20, 12.5, 75.5]), bicho([24, 12, 77])], oveja = bicho([22, 12, 75.5], { hostil: false }), x = nuevoBaluarte([...l, oveja]);
    x.correr(0.08, true); x.correr(0.05, false); expect(x.p.ocupado).toBe(true); x.correr(2, false);
    expect([...l, oveja].map((b) => b.golpes.length)).toEqual([1, 1, 0]); expect(x.p.ocupado).toBe(false); expect(x.g.usado).toBe(3);
  });
  it('vuelve también si no hay nadie, si el blanco desaparece o a pocos cuadros', () => {
    const x = nuevoBaluarte(); x.correr(0.08, true); x.correr(2.5, false); expect([x.p.ocupado, x.g.usado]).toEqual([false, 1]);
    const b = bicho([30, 12.5, 75.5]), y = nuevoBaluarte([b]); y.correr(0.08, true); y.correr(0.1, false); y.j.golpeables.clear(); y.correr(2, false); expect([y.p.ocupado, b.golpes.length]).toEqual([false, 0]);
    const z = nuevoBaluarte(); z.correr(0.1, true, undefined, 1 / 20); z.correr(3, false, undefined, 1 / 20); expect(z.p.ocupado).toBe(false);
  });
  it('en alto para lo de adelante y no lo de atrás; bajo, nada', () => {
    const x = nuevoBaluarte(); expect(deFrente(x.yo.yaw, ADELANTE)).toBe(true); expect(x.p.guardia(x.j, 4, ADELANTE)).toBe(4); x.correr(0.5, true); expect(x.p.enAlto).toBe(true);
    expect([x.p.guardia(x.j, 4, ADELANTE), x.p.guardia(x.j, 4, ATRAS), x.p.guardia(x.j, 4)]).toEqual([0, 4, 4]); x.g.energia = 5; expect(x.p.guardia(x.j, 4, ADELANTE)).toBe(4);
  });
  it('corriendo con el escudo en alto, embiste a cada uno una vez', () => {
    const b = bicho([20, 11.9, 75.5]), x = nuevoBaluarte([b]); Object.assign(teclas(x.j), { avance: 1, corre: true }); x.correr(1.4, true);
    expect(x.yo.pos[0]).toBeGreaterThan(20); expect(b.golpes.length).toBe(1); expect(b.golpes[0]!.dir[0]).toBeGreaterThan(0.9);
  });
  it('en el bastión no pasa ningún golpe, y se termina', () => { const x = nuevoBaluarte(); expect(x.p.maximo(x.j)).toBe(true); expect(x.p.guardia(x.j, 9, ATRAS)).toBe(0); x.correr(BASTION + 0.1, false); expect(x.p.guardia(x.j, 9, ATRAS)).toBe(9); });
});

describe('Imán', () => {
  const nuevoIman = (vivos: Golpeable[] = [], energia?: number) => { const x = jugar((a) => new Iman(a, () => null, () => null), vivos, energia); return { ...x, p: x.p as Iman }; };
  it('junta esquirlas hasta el tope, paran golpes y se van solas', () => {
    const x = nuevoIman(); x.correr(4, true); expect([x.p.esquirlas, x.g.usado]).toEqual([5, 5]); x.correr(0.1, false); expect(x.p.esquirlas).toBe(5);
    expect([x.p.guardia(x.j, 3), x.p.esquirlas]).toEqual([0, 3]); expect([x.p.guardia(x.j, 9), x.p.esquirlas]).toEqual([3, 0]);
    x.correr(1, true); expect(x.p.esquirlas).toBeGreaterThan(1); x.correr(DURAN + 1, false); expect(x.p.esquirlas).toBe(0);
  });
  it('al soltar, van contra quien ataque; con un toque salen aunque no haya nadie', () => {
    const b = bicho([20, 12.5, 75.5]), oveja = bicho([17, 12.5, 75.5], { hostil: false }), x = nuevoIman([b, oveja]); x.correr(3, true); x.correr(2, false); expect([b.golpes.length, oveja.golpes.length, x.p.esquirlas]).toEqual([5, 0, 0]);
    const y = nuevoIman(); y.correr(3, true); y.correr(0.1, false); y.correr(0.08, true); y.correr(3, false); expect([y.p.esquirlas, y.p.ocupado]).toEqual([0, false]);
  });
  it('sin esquirlas, un toque trae lo tirado y a quien ataque', () => {
    const b = bicho([18, 12, 75.5]), x = nuevoIman([b]), c = { num: 1, cantidad: 1, pos: [20, 11.2, 75.5] as Vec3, vel: [0, 0, 0] as Vec3, espera: 5, aparte: true, apoyado: true, gasto: 0 }; x.j.caidos.lista.add(c); x.yo.yaw = 0;
    x.correr(0.08, true); x.correr(0.1, false); expect(b.golpes[0]!.dir[0]).toBeLessThan(-0.9); expect(c.vel[0]).toBeLessThan(-5); expect([c.espera, c.aparte]).toEqual([0, false]);
  });
  it('la tormenta lastima sólo cerca y se termina', () => {
    const b = bicho([15, 12, 75.5]), lejos = bicho([30, 12, 75.5]), x = nuevoIman([b, lejos]); expect(x.p.maximo()).toBe(true); expect(x.p.guardia(x.j, 5)).toBe(2); x.correr(TORMENTA.dura + 0.2, false);
    expect(b.golpes.length).toBeGreaterThanOrEqual(15); expect([lejos.golpes.length, x.p.furia]).toEqual([0, 0]);
  });
});

it('cada poder tiene quién lo dé, en los dos tipos de mundo', () => {
  for (const rol of ROLES) { const o = ORIGENES[rol]; expect(dominiosDe('cosido').map((d) => d.id)).toContain(o.dominio); expect(Object.keys(CULTURAS)).toContain(o.bioma); expect(o.como('V')).toContain('V'); }
});
