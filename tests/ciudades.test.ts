import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import { Corriente } from '../src/motor/liquidos';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { crecer } from '../src/paquetes/ciudades';
import { BOSQUE } from '../src/paquetes/ciudades/bosque';
import { BROTE, RAICES, SECA } from '../src/paquetes/ciudades/bosque/bloques';
import { CANCION, Historia as Arbol } from '../src/paquetes/ciudades/bosque/historia';
import { ESCARCHA } from '../src/paquetes/ciudades/escarcha';
import { BRASA, REJA } from '../src/paquetes/ciudades/escarcha/bloques';
import { Historia, LENA, LENOS } from '../src/paquetes/ciudades/escarcha/historia';
import { HONGOS } from '../src/paquetes/ciudades/hongos';
import { CERA, DESPIERTO, DORMIDO } from '../src/paquetes/ciudades/hongos/bloques';
import { Historia as Hondo } from '../src/paquetes/ciudades/hongos/historia';
import { PRISMA } from '../src/paquetes/ciudades/prisma';
import { APAGADO, ARENA, ASTRO, CRISTAL, ESPEJO, ESPEJO_B } from '../src/paquetes/ciudades/prisma/bloques';
import { Historia as Aviso } from '../src/paquetes/ciudades/prisma/historia';
import { recorrer } from '../src/paquetes/ciudades/prisma/rayo';
import { instalar, pisada, quitar } from '../src/paquetes/ciudades/trazado';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { Vida } from '../src/paquetes/ciudades/vida';
import { VOLCAN } from '../src/paquetes/ciudades/volcan';
import { CEREZOS } from '../src/paquetes/ciudades/cerezos';
import { seSale } from '../src/paquetes/cofres/ruinas';
import { Persona } from '../src/paquetes/habitantes/persona';
import { alcanzar } from '../src/paquetes/pueblo/caminos';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';
import type { Vecino } from '../src/paquetes/vecindad/vecino';

// Esta etapa va última: sin ella, el mundo tiene que ser el mismo de antes.
const registro = crearRegistro(paquetes), S = 1, con = generar(registro, S), etapa = registro.etapas.findIndex((e) => e.id === 'ciudades'), [suya] = registro.etapas.splice(etapa, 1), sin = generar(registro, S);
registro.etapas.splice(etapa, 0, suya!);
const m = con.mundo, todas = con.datos.ciudades as Ciudad[], ciudades = todas.filter((c) => c.cultura === 'escarcha'), copas = todas.filter((c) => c.cultura === 'bosque'), setas = todas.filter((c) => c.cultura === 'hongos'), blancas = todas.filter((c) => c.cultura === 'prisma'), pueblos = con.datos.vecindad as Poblado[], num = (id: string) => registro.num(id);
m.indexar();
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'].map(num);
const andar = (c: Ciudad) => { const [x, y, z] = c.centro; return alcanzar(m, [x + (c.cultura === 'escarcha' ? 3 : 0), y, z], 30000, undefined, (a, b, d) => ESTORBAN.includes(m.get(a, b, d))).lugares; };
const alLado = (l: Vec3[], [x, y, z]: Vec3, r = 1) => l.some((p) => Math.abs(p[1] - y) <= 1 && Math.abs(p[0] - x) + Math.abs(p[2] - z) === r);

describe('las ciudades en el mundo', () => {
  it('hay por lo menos una, con lo que hace falta', () => {
    expect(ciudades.length).toBeGreaterThan(0);
    for (const c of ciudades) {
      expect(c.edificios.length).toBeGreaterThanOrEqual(8);
      expect(c.edificios[0]!.plano).toBe('salon');
      expect(c.camas.length).toBeGreaterThanOrEqual(4);
      expect(pueblos.some((p) => claveDe(p) === c.clave)).toBe(true);
      expect(Object.keys(c.lugares)).toEqual(expect.arrayContaining(['fuego', 'runa', 'reja', 'quinta', 'lente', 'trono']));
    }
  });
  it('se llega caminando a las camas, los puestos y las piedras', () => {
    for (const c of ciudades) {
      const l = andar(c);
      for (const q of [...c.camas, c.puesto, c.muelle, ...['fuego', 'runa', 'yunque', 'barra', 'telar', 'atril', 'secadero', 'mirador', 'trono'].flatMap((k) => c.lugares[k] ?? [])]) expect(alLado(l, q), q.join()).toBe(true);
    }
  });
  it('por la puerta de la muralla se entra y se sale', () => {
    for (const c of ciudades) {
      const l = andar(c), [x, , z] = c.centro, lejos = (p: Vec3) => Math.hypot(p[0] - x, p[2] - z);
      expect(c.puertas.length).toBeGreaterThan(0);
      for (const [a, b, d] of c.puertas) expect(l.some((p) => p[0] === a && p[2] === d && Math.abs(p[1] - b) <= 1), `${a},${b},${d}`).toBe(true);
      expect(l.some((p) => lejos(p) > Math.max(...c.puertas.map(lejos)) + 1)).toBe(true);
    }
  });
  it('a la cripta se entra sólo si se abre la reja', () => {
    const c = ciudades[0]!, quinta = c.lugares.quinta![0]!, [x, y, z] = c.lugares.reja![0]!;
    expect(alLado(andar(c), quinta)).toBe(false);
    for (const k of [0, 1]) { expect(m.get(x, y + k, z)).toBe(num(REJA)); m.poner(x, y + k, z, 0); }
    expect(alLado(andar(c), quinta)).toBe(true);
    for (const k of [0, 1]) m.poner(x, y + k, z, num(REJA));
  });
  it('no techa ninguna cueva ni encierra ningún cofre', () => {
    for (const s of [S, 2, 3, 8]) {
      const { mundo, datos } = s === S ? con : generar(registro, s), cs = datos.ciudades as Ciudad[], tocadas = new Set(cs.flatMap((c) => c.obra.filter(([, b]) => b).map(([i]) => { const [x, , z] = mundo.posicion(i); return mundo.columna(x, z); })));
      // En el 2 hay dos pueblos casi pegados: ninguno le saca bloques al otro.
      for (const c of cs) expect(c.obra.filter(([i, b]) => mundo.celdas[i] !== b).length, `semilla ${s}: ${c.clave}`).toBe(0);
      for (const { ruta: [p] } of datos.cuevas as { ruta: Vec3[] }[]) expect(tocadas.has(mundo.columna(p![0], p![2])), `semilla ${s}: ${p}`).toBe(false);
      for (const { cofre } of datos.ruinas as { cofre: Vec3 }[]) expect(seSale(mundo, [...cofre]), `semilla ${s}: ${cofre}`).toBe(true);
    }
  });
  it('no toca nada ajeno, y al sacarlas queda el mundo de siempre', () => {
    const suyas = new Set(todas.flatMap((c) => c.antes.map(([i]) => i)));
    for (const k of ['ruinas', 'cuevas', 'liquidos', 'leyendas', 'refugios']) for (const { antes } of (con.datos[k] as { antes: [number, number][] }[] | undefined) ?? []) for (const [i] of antes) if (suyas.has(i)) expect.fail(`${k} en ${m.posicion(i)}`);
    const copia = m.celdas.slice();
    for (const c of todas) quitar(m, c);
    let malas = 0;
    for (let i = 0; i < m.celdas.length; i++) if (m.celdas[i] !== sin.mundo.celdas[i]) malas++;
    expect(malas).toBe(0);
    m.celdas.set(copia);
    m.cambios.clear();
    m.indexar();
  });
});

describe('en una partida empezada', () => {
  const c = ciudades[0]!, planta = (n: number) => registro.def(n).id.startsWith('jardin:'), hecha = c.obra.find(([, b]) => b)!;
  it('haber pasado no molesta, y los pozos se tapan', () => {
    m.cambiar(...m.posicion(hecha[0]), 0);
    expect(pisada(m, c, planta)).toBe(false);
    instalar(m, c);
    expect(m.celdas[hecha[0]]).toBe(hecha[1]);
    expect(m.cambios.size).toBe(0);
  });
  it('si alguien construyó, la ciudad no aparece', () => {
    m.cambiar(...m.posicion(hecha[0]), num('base:ladrillo'));
    expect(pisada(m, c, planta)).toBe(true);
    m.cambiar(...m.posicion(hecha[0]), hecha[1]);
    m.cambios.clear();
  });
  it('el pueblo crece sin perder con qué se lo reconoce', () => {
    const t = structuredClone(pueblos.find((p) => claveDe(p) === c.clave)!), antes = claveDe(t);
    crecer(t, c, [num(REJA)]);
    expect(claveDe(t)).toBe(antes);
    expect(t.centro).toEqual(c.centro);
    expect(t.obra.some(([, b]) => b === num(REJA))).toBe(false);
    crecer(t, c, [num(REJA)]);
    expect(claveDe(t)).toBe(antes);
  });
});

describe('su gente', () => {
  it('cada uno tiene nombre, lugar y ropa propia', () => {
    const c = ciudades[0]!, vida = new Vida({ registro, mundo: m, semilla: S } as unknown as Juego, c, ESCARCHA, 0, () => ({}));
    expect(vida.gente.length).toBeGreaterThanOrEqual(8);
    expect(new Set(vida.gente.map((h) => h.nombre)).size).toBe(vida.gente.length);
    const camas = vida.gente.map((h) => h.p.datos.cama).filter(Boolean).map(String);
    expect(new Set(camas).size).toBe(camas.length);
    for (const h of vida.gente) expect(m.solido(...(h.p.cuerpo.pos.map(Math.floor) as Vec3)), h.rol.id).toBe(false);
  });
  it('todos los trajes se pueden dibujar', () => {
    for (const cultura of [ESCARCHA, BOSQUE, HONGOS, PRISMA, VOLCAN, CEREZOS]) for (const rol of new Map(cultura.roles.map((x) => [x.id, x])).values()) {
      let puntos = 0;
      new Persona(cultura.aspecto(rol, 77)).objeto.traverse((o) => { const p = (o as unknown as { geometry?: { getAttribute(k: string): { array: ArrayLike<number> } } }).geometry?.getAttribute('position'); if (p) { puntos += p.array.length / 3; for (let i = 0; i < p.array.length; i += 7) if (Number.isNaN(p.array[i]!)) expect.fail(rol.id); } });
      expect(puntos).toBeGreaterThan(1000);
    }
  });
});

describe('la historia del fuego', () => {
  const jugar = (final: string) => {
    const c = structuredClone(ciudades[0]!), bolsa: Record<string, number> = { [LENA]: LENOS + 2 };
    let dialogo: { parrafos: string[]; opciones: { texto: string; accion?(): void }[] } | null = null, amistad = 0;
    const j = {
      registro, mundo: m, avisar() {}, guardar() {}, hablar(d: typeof dialogo) { dialogo = d; }, eventos: { emitir() {} }, render: { particulas: { estallar() {} } }, esBloque: ([x, y, z]: Vec3, id: string) => m.get(x, y, z) === num(id),
      inventario: { cuentaDe: (id: string) => bolsa[id] ?? 0, gastar: (n: number, k: number) => { bolsa[registro.def(n).id]! -= k; return true; }, sumar: (n: number, k: number) => { const { id } = registro.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    } as unknown as Juego;
    const vida = { ciudad: c, fiesta: 0, quien: (id: string) => ({ nombre: id }) } as unknown as Vida, vecino = { t: { nombre: 'Puerto Nevado' }, querer: (_: Juego, n: number) => { amistad += n; } } as unknown as Vecino;
    const h = new Historia(() => ({ ciudad: c, vecino, vida }));
    h.juego = j; h.g.capital = c.clave;
    const hablar = (rol: string) => h.propio(vecino, vida)(j, { rol: { id: rol }, nombre: rol, cara: 1 } as never), elegir = (texto: string) => { const o = dialogo!.opciones.find((x) => x.texto === texto); expect(o, texto).toBeTruthy(); o!.accion?.(); };
    hablar('custodia').opciones![0]!.accion!(); elegir('Yo los traigo');
    expect(h.g.paso).toBe(1);
    h.fuego(j, c);
    expect([h.g.paso, bolsa[LENA]]).toEqual([2, 2]);
    for (const p of c.lugares.runa!) h.piedra(j, c, p);
    expect(h.g.paso).toBe(3);
    hablar('cronista').opciones![0]!.accion!(); elegir('Voy a hablarle');
    expect(h.renglon(j)[0]!.detalle).toContain('llave');
    hablar('custodia').opciones![0]!.accion!(); elegir('Voy a bajar');
    expect(j.esBloque(c.lugares.reja![0]!, REJA)).toBe(false);
    h.piedra(j, c, c.lugares.quinta![0]!);
    expect(h.g.paso).toBe(6);
    hablar('custodia').opciones![0]!.accion!(); elegir(final);
    expect([h.g.paso, bolsa[BRASA], h.renglon(j).length]).toEqual([7, 3, 0]);
    expect(amistad).toBeGreaterThan(0);
    const [x, y, z] = c.lugares.reja![0]!;
    for (const k of [0, 1]) m.poner(x, y + k, z, num(REJA));
    return { g: h.g, vida };
  };
  it('se puede contar la verdad', () => { const { g, vida } = jugar('Contarle la verdad a todos'); expect(g.final).toBe('contar'); expect(vida.fiesta).toBeGreaterThan(0); });
  it('o guardar el secreto', () => { const { g, vida } = jugar('Que quede entre nosotros'); expect(g.final).toBe('guardar'); expect(vida.fiesta).toBe(0); });
});

describe('las ciudades de las copas', () => {
  const PISOS = ['base:tabla', 'ciudades:tablilla', 'formas:losa-madera'].map(num);
  it('hay una, con sus casas en el aire y lo que pide la historia', () => {
    expect(copas.length).toBeGreaterThan(0);
    for (const c of copas) {
      expect(c.edificios.length).toBeGreaterThanOrEqual(7);
      expect(c.edificios[0]!.plano).toBe('abuelo');
      expect(Object.keys(c.lugares)).toEqual(expect.arrayContaining(['nudo', 'campanilla', 'raices', 'corte', 'corazon', 'semilla', 'mirador']));
      expect(c.lugares.campanilla).toHaveLength(4);
      for (const e of c.edificios.slice(1)) expect(e.pos[1] - c.edificios[0]!.pos[1], e.plano).toBeGreaterThanOrEqual(5);
    }
    expect(copas.some((c) => c.lugares.anillos)).toBe(true);
  });
  it('se llega caminando a todos lados, y del suelo a lo más alto', () => {
    for (const c of copas) {
      const l = andar(c), { corte, campanilla, ...resto } = c.lugares;
      for (const [k, q] of [...[...c.camas, c.puesto, c.muelle].map((p) => ['', p] as const), ...Object.entries(resto).flatMap(([k, v]) => v.map((p) => [k, p] as const))]) expect(alLado(l, q), `${k} ${q}`).toBe(true);
      expect(l.some((p) => String(p) === String(c.puertas[0]))).toBe(true);
      for (const [x, y, z] of campanilla!) expect(l.some((p) => p[0] === x && p[2] === z && y - p[1] <= 4 && y > p[1] + 1), 'campanilla').toBe(true);
      expect(alLado(l, corte![0]!)).toBe(false);
    }
  });
  it('nadie se cae: cada borde de un piso alto tiene baranda', () => {
    for (const c of copas) {
      const l = andar(c), base = c.centro[1] - 5;
      let huecos = 0;
      for (const [x, y, z] of l) if (y > base && PISOS.includes(m.get(x, y - 1, z))) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (![-3, -2, -1, 0].some((k) => m.solido(x + a, y + k, z + b))) huecos++;
      expect(huecos, c.clave).toBe(0);
    }
  });
  it('su gente vive ahí', () => {
    for (const c of copas) {
      const vida = new Vida({ registro, mundo: m, semilla: S } as unknown as Juego, c, BOSQUE, 0, () => ({}));
      expect(vida.gente.length).toBeGreaterThanOrEqual(6);
      expect(vida.quien('custodia')).toBeTruthy();
      expect(new Set(vida.gente.map((h) => h.nombre)).size).toBe(vida.gente.length);
      for (const h of vida.gente) expect(m.solido(...(h.p.cuerpo.pos.map(Math.floor) as Vec3)), h.rol.id).toBe(false);
    }
  });
  for (const [final, texto] of [['injerto', 'Injertar la raíz'], ['semilla', 'Plantar la semilla']] as const) it(`la historia del árbol termina con: ${texto}`, () => {
    const c = copas.find((x) => x.lugares.anillos)!, bolsa: Record<string, number> = {}, copia = m.celdas.slice();
    let dialogo: { opciones: { texto: string; accion?(): void }[] } | null = null;
    const j = {
      registro, mundo: m, semilla: S, avisar() {}, guardar() {}, hablar(d: typeof dialogo) { dialogo = d; }, eventos: { emitir() {} }, render: { particulas: { estallar() {} } }, esBloque: ([x, y, z]: Vec3, id: string) => m.get(x, y, z) === num(id),
      inventario: { sumar: (n: number, k: number) => { const { id } = registro.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    } as unknown as Juego;
    const vida = { ciudad: c, fiesta: 0, quien: (id: string) => ({ nombre: id }) } as unknown as Vida, vecino = { t: { nombre: 'Los Robles' }, querer() {} } as unknown as Vecino, h = new Arbol(() => ({ ciudad: c, vecino, vida }));
    h.g.capital = c.clave;
    const hablar = (rol: string) => h.propio(vecino, vida)(j, { rol: { id: rol }, nombre: rol, cara: 1 } as never).opciones![0]!.accion!(), elegir = (x: string) => { const o = dialogo!.opciones.find((q) => q.texto === x); expect(o, x).toBeTruthy(); o!.accion?.(); };
    hablar('custodia'); elegir('Yo las junto');
    for (const p of c.lugares.nudo!) { h.nudo(j, c, p); h.nudo(j, c, p); }
    expect(h.g.paso).toBe(2);
    hablar('lector'); elegir('Voy a tocarlas');
    // Las cuatro voces son distintas, y sólo un orden abre.
    const voces = c.lugares.campanilla!, de = (v: number) => voces[voces.findIndex((_, i) => h.voz(j, c, i) === v)]!;
    expect(new Set(voces.map((_, i) => h.voz(j, c, i))).size).toBe(4);
    for (const v of [0, 1, 2, 3]) h.campanilla(j, c, de(v));
    expect([h.g.paso, j.esBloque(c.lugares.raices![0]!, RAICES)]).toEqual([3, true]);
    for (const v of CANCION) h.campanilla(j, c, de(v));
    expect([h.g.paso, j.esBloque(c.lugares.raices![0]!, RAICES)]).toEqual([4, false]);
    expect(alLado(andar(c), c.lugares.corte![0]!)).toBe(true);
    h.corte(j, c);
    const secas = () => c.obra.filter(([i, b]) => b === num(SECA) && m.celdas[i] === b).length, habia = secas();
    expect(habia).toBeGreaterThan(50);
    hablar('custodia'); elegir(texto);
    expect([h.g.paso, h.g.final, h.renglon().length]).toEqual([6, final, 0]);
    expect(bolsa[BROTE]).toBeGreaterThan(0);
    expect(secas()).toBe(final === 'injerto' ? 0 : habia);
    expect(j.esBloque(c.lugares.semilla![0]!, BROTE)).toBe(final === 'semilla');
    m.celdas.set(copia); m.cambios.clear(); m.indexar();
  });
});

describe('las ciudades de los hongos', () => {
  it('hay una, con casas arriba y cuartos abajo', () => {
    expect(setas.length).toBeGreaterThan(0);
    for (const c of setas) {
      const [madre, ...resto] = c.edificios, abajo = resto.filter((e) => e.pos[1] <= madre!.pos[1] - 8);
      expect(madre!.plano).toBe('madre');
      expect(resto.length - abajo.length).toBeGreaterThanOrEqual(3);
      expect(abajo.length).toBeGreaterThanOrEqual(1);
      expect(Object.keys(c.lugares)).toEqual(expect.arrayContaining(['oido', 'tambor', 'cera', 'soplo', 'corazon']));
      expect(c.lugares.oido).toHaveLength(4);
    }
    expect(setas.some((c) => c.lugares.cuaderno)).toBe(true);
  });
  it('se llega caminando a todos lados, menos detrás de la cera', () => {
    for (const c of setas) {
      const l = andar(c), { soplo, ...resto } = c.lugares;
      for (const [k, q] of [...[...c.camas, c.puesto, c.muelle].map((p) => ['', p] as const), ...Object.entries(resto).flatMap(([k, v]) => v.map((p) => [k, p] as const))]) expect(alLado(l, q), `${k} ${q}`).toBe(true);
      expect(l.some((p) => String(p) === String(c.puertas[0]))).toBe(true);
      expect(alLado(l, soplo![0]!)).toBe(false);
    }
  });
  it('lo de abajo tiene techo y no se cae al vacío', () => {
    for (const c of setas) {
      const y0 = c.edificios[0]!.pos[1] - 8;
      for (const e of c.edificios.filter((q) => q.pos[1] === y0)) { const [x, , z] = e.pos; let k = y0 + 1; while (k < y0 + 7 && !m.cubo(x, k, z)) k++; expect(k, e.plano).toBeLessThan(y0 + 6); }
      const l = andar(c).filter((p) => p[1] === y0 + 1);
      expect(l.length).toBeGreaterThan(60);
      expect(l.filter(([x, y, z]) => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([a, b]) => ![-3, -2, -1, 0].some((k) => m.solido(x + a, y + k, z + b)))).length).toBe(0);
    }
  });
  it('su gente vive ahí', () => {
    for (const c of setas) {
      const vida = new Vida({ registro, mundo: m, semilla: S } as unknown as Juego, c, HONGOS, 0, () => ({}));
      expect(vida.gente.length).toBeGreaterThanOrEqual(6);
      expect(vida.quien('custodia')).toBeTruthy();
      expect(new Set(vida.gente.map((h) => h.nombre)).size).toBe(vida.gente.length);
      for (const h of vida.gente) expect(m.solido(...(h.p.cuerpo.pos.map(Math.floor) as Vec3)), h.rol.id).toBe(false);
    }
  });
  for (const [final, texto] of [['abrir', 'Sacar la cera'], ['contestar', 'Contestarle cada noche']] as const) it(`la historia de lo que late termina con: ${texto}`, () => {
    const c = setas.find((x) => x.lugares.cuaderno)!, bolsa: Record<string, number> = {}, copia = m.celdas.slice();
    let dialogo: { opciones: { texto: string; accion?(): void }[] } | null = null, reloj = 100;
    const j = {
      registro, mundo: m, semilla: S, avisar() {}, guardar() {}, hablar(d: typeof dialogo) { dialogo = d; }, eventos: { emitir() {} }, esBloque: ([x, y, z]: Vec3, id: string) => m.get(x, y, z) === num(id),
      inventario: { sumar: (n: number, k: number) => { const { id } = registro.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    } as unknown as Juego;
    const vida = { ciudad: c, fiesta: 0, quien: (id: string) => ({ nombre: id }) } as unknown as Vida, vecino = { t: { nombre: 'Tierra Honda' }, querer() {} } as unknown as Vecino, h = new Hondo(() => ({ ciudad: c, vecino, vida }), () => reloj);
    h.g.capital = c.clave;
    const hablar = (rol: string) => h.propio(vecino, vida)(j, { rol: { id: rol }, nombre: rol, cara: 1 } as never).opciones![0]!.accion!(), elegir = (x: string) => { const o = dialogo!.opciones.find((q) => q.texto === x); expect(o, x).toBeTruthy(); o!.accion?.(); };
    const golpear = (...silencios: number[]) => { reloj += 20; h.tambor(j, c); for (const s of silencios) { reloj += s; h.tambor(j, c); } };
    golpear(0.4, 0.4, 1.6);
    expect(h.g.paso).toBe(0);
    hablar('custodia'); elegir('Yo escucho');
    for (const p of c.lugares.oido!) { h.trompeta(j, c, p); h.trompeta(j, c, p); }
    expect(h.g.paso).toBe(2);
    hablar('escriba'); elegir('Voy a contestarle');
    // Sin la pausa, o todo despacio, no es lo mismo.
    golpear(0.4, 0.4, 0.4, 0.4); golpear(1.6, 1.6, 1.6);
    expect([h.g.paso, j.esBloque(c.lugares.cera![0]!, CERA)]).toEqual([3, true]);
    golpear(0.5, 0.5, 1.5);
    expect([h.g.paso, j.esBloque(c.lugares.cera![0]!, CERA)]).toEqual([4, false]);
    expect(alLado(andar(c), c.lugares.soplo![0]!)).toBe(true);
    h.soplo(j, c);
    const duermen = () => c.obra.filter(([i, b]) => b === num(DORMIDO) && m.celdas[i] === b).length, habia = duermen();
    expect(habia).toBeGreaterThan(8);
    hablar('custodia'); elegir(texto);
    expect([h.g.paso, h.g.final, h.renglon().length]).toEqual([6, final, 0]);
    expect(bolsa[DESPIERTO]).toBeGreaterThan(0);
    expect(duermen()).toBe(final === 'abrir' ? 0 : habia);
    m.celdas.set(copia); m.cambios.clear(); m.indexar();
  });
});

describe('las ciudades de prisma', () => {
  const rayo = (c: Ciudad) => recorrer(m, c.lugares.lampara![0]!, c.lugares.lampara![1]!, [num(ESPEJO), num(ESPEJO_B)]);
  it('hay una, con sus salas, casas alrededor y las cuatro miras', () => {
    expect(blancas.length).toBeGreaterThan(0);
    for (const c of blancas) {
      expect(c.edificios.map((e) => e.plano)).toEqual(expect.arrayContaining(['observatorio', 'taller-lentes', 'escuela', 'dormitorio', 'mapas', 'taberna']));
      expect(c.lugares.mira).toHaveLength(4);
      expect(c.lugares.espejo).toHaveLength(5);
      expect(c.camas.length).toBeGreaterThanOrEqual(10);
    }
  });
  it('se llega caminando a todos lados, menos detrás del cristal', () => {
    for (const c of blancas) {
      const l = andar(c), { cartas, ...resto } = c.lugares;
      for (const [k, q] of [...[...c.camas, c.puesto, c.muelle].map((p) => ['', p] as const), ...Object.entries(resto).flatMap(([k, v]) => v.map((p) => [k, p] as const))]) expect(alLado(l, q), `${k} ${q}`).toBe(true);
      expect(l.some((p) => String(p) === String(c.puertas[0]))).toBe(true);
      expect(alLado(l, cartas![0]!)).toBe(false);
    }
  });
  it('el agua de la cascada y los canales ya está quieta donde tiene que estar', () => {
    for (const c of blancas) {
      const mio = new Set([...c.antes, ...c.obra].map(([i]) => i)), agua = [...mio].filter((i) => m.liquido(...m.posicion(i))), antes = m.celdas.slice();
      expect(agua.length).toBeGreaterThan(40);
      const corriente = new Corriente(m, registro.liquidos, num, (x, y, z, b) => m.poner(x, y, z, b));
      for (const i of agua) corriente.avisar(...m.posicion(i));
      corriente.asentar();
      const cambio = [...antes.keys()].filter((i) => antes[i] !== m.celdas[i]);
      m.celdas.set(antes); m.indexar();
      expect(cambio.map((i) => m.posicion(i).join())).toEqual([]);
    }
  });
  it('su gente vive ahí', () => {
    for (const c of blancas) {
      const vida = new Vida({ registro, mundo: m, semilla: S } as unknown as Juego, c, PRISMA, 0, () => ({}));
      expect(vida.gente.length).toBeGreaterThanOrEqual(9);
      for (const rol of ['custodia', 'calculista']) expect(vida.quien(rol), rol).toBeTruthy();
      expect(new Set(vida.gente.map((h) => h.nombre)).size).toBe(vida.gente.length);
      for (const h of vida.gente) expect(m.solido(...(h.p.cuerpo.pos.map(Math.floor) as Vec3)), h.rol.id).toBe(false);
    }
  });
  for (const [final, texto] of [['cartas', 'Mandar las cartas'], ['calcular', 'Enseñar a calcular']] as const) it(`la historia del aviso termina con: ${texto}`, () => {
    const c = blancas[0]!, bolsa: Record<string, number> = {}, copia = m.celdas.slice();
    let dialogo: { opciones: { texto: string; accion?(): void }[] } | null = null;
    const j = {
      registro, mundo: m, semilla: S, avisar() {}, guardar() {}, hablar(d: typeof dialogo) { dialogo = d; }, eventos: { emitir() {} }, render: { objetos: { add() {}, remove() {} } }, esBloque: ([x, y, z]: Vec3, id: string) => m.get(x, y, z) === num(id),
      inventario: { sumar: (n: number, k: number) => { const { id } = registro.def(n); bolsa[id] = (bolsa[id] ?? 0) + k; } },
    } as unknown as Juego;
    const vida = { ciudad: c, fiesta: 0, quien: (id: string) => ({ nombre: id }) } as unknown as Vida, vecino = { t: { nombre: 'Las Dunas' }, querer() {} } as unknown as Vecino, h = new Aviso(() => ({ ciudad: c, vecino, vida }));
    h.g.capital = c.clave;
    const hablar = (rol: string) => h.propio(vecino, vida)(j, { rol: { id: rol }, nombre: rol, cara: 1 } as never).opciones![0]!.accion!(), elegir = (x: string) => { const o = dialogo!.opciones.find((q) => q.texto === x); expect(o, x).toBeTruthy(); o!.accion?.(); };
    const espejos = c.lugares.espejo!, girar = (p: Vec3) => h.espejo(j, c, p);
    // Aunque se acierte antes de tiempo, sin la lámpara no pasa nada.
    for (const p of espejos) girar(p);
    expect([h.g.paso, j.esBloque(c.lugares.cristal![0]!, CRISTAL)]).toEqual([0, true]);
    for (const p of espejos) girar(p);
    hablar('custodia'); elegir('Yo miro');
    for (const p of c.lugares.mira!) { h.mira(j, c, p); h.mira(j, c, p); }
    expect(h.g.paso).toBe(2);
    hablar('calculista'); elegir('Vamos a ver qué hay');
    expect(h.g.paso).toBe(3);
    // Cada espejo bien puesto lleva la luz hasta el siguiente; con el último llega a la puerta.
    espejos.forEach((p, i) => {
      expect([h.g.paso, j.esBloque(c.lugares.cristal![0]!, CRISTAL)]).toEqual([3, true]);
      girar(p);
      expect(rayo(c).puntos.map(String)).toEqual(expect.arrayContaining(espejos.slice(0, i + 1).map(String)));
    });
    expect([h.g.paso, j.esBloque(c.lugares.cristal![0]!, CRISTAL)]).toEqual([4, false]);
    expect(alLado(andar(c), c.lugares.cartas![0]!)).toBe(true);
    h.cartas(j, c);
    const apagados = () => c.obra.filter(([i, b]) => b === num(APAGADO) && m.celdas[i] === b).length, habia = apagados();
    expect(habia).toBe(7);
    hablar('custodia'); elegir(texto);
    expect([h.g.paso, h.g.final, h.renglon().length]).toEqual([6, final, 0]);
    expect(bolsa[ASTRO]).toBeGreaterThan(0);
    expect(bolsa[ARENA] ?? 0).toBe(final === 'calcular' ? 2 : 0);
    expect(apagados()).toBe(final === 'cartas' ? 0 : habia);
    m.celdas.set(copia); m.cambios.clear(); m.indexar();
  });
});
