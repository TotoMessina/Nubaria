import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/motor/azar';
import { generar } from '../src/motor/generador';
import { crearRegistro } from '../src/motor/registro';
import type { Vec3 } from '../src/motor/tipos';
import { paquetes } from '../src/paquetes';
import { ESCARCHA } from '../src/paquetes/ciudades/escarcha';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { fincasDe, TIPOS } from '../src/paquetes/propiedades/catalogo';
import { amanecer, gana, limpio, type Mia, nueva, seCansa, sueldos, tope } from '../src/paquetes/propiedades/cuentas';
import { AGUANTA, candidatos, contratar, despedir, DESDE, lugarPara, nivelDe, type Puesto } from '../src/paquetes/propiedades/empleados';
import { AGUANTE, Andador, CANSADO, CORRE, escapar, puestosDe } from '../src/paquetes/propiedades/escena';
import { A_LA_VEZ, CALMA, cerrar, cuesta, frena, inventar, manana, PLAZO, QUEJAS } from '../src/paquetes/propiedades/problemas';
import { raton } from '../src/paquetes/propiedades/raton';
import { alcanzar, celdaDe, parable } from '../src/paquetes/pueblo/caminos';

const negocios = Object.values(TIPOS).flatMap((l) => Object.values(l)).filter((t) => t.clase === 'negocio'), t = TIPOS.escarcha!.taberna!, r = crearRegistro(paquetes), existe = (id: string) => r.existe(id);
const con = (nivel: number, ...puestos: Puesto[]): Mia => { const m: Mia = { ...nueva(), nivel }; for (const p of puestos) contratar(m, { ...candidatos('x', m, p, ESCARCHA.nombres)[0]!, rasgo: 'puntual', dias: 0 }); return m; };

describe('empleados', () => {
  it('hay lugar para uno por nivel, y uno solo por puesto', () => {
    const m = con(1, 'ventas', 'compras');
    expect(m.gente).toHaveLength(1);
    m.nivel = 2;
    expect([lugarPara(m, 'ventas'), lugarPara(m, 'compras')]).toEqual([false, true]);
    despedir(m, m.gente![0]!);
    expect(lugarPara(m, 'ventas')).toBe(true);
  });
  it('los que buscan trabajo son tres distintos, los mismos por dos días', () => {
    const m = nueva(), l = candidatos('a', m, 'ventas', ESCARCHA.nombres);
    expect(new Set(l.map((e) => e.nombre)).size).toBe(3);
    expect(new Set(l.map((e) => e.rasgo)).size).toBe(3);
    expect(candidatos('a', { ...m, edad: 1 }, 'ventas', ESCARCHA.nombres)).toEqual(l);
    expect(candidatos('a', { ...m, edad: 2 }, 'ventas', ESCARCHA.nombres)).not.toEqual(l);
  });
  it('en todos los negocios conviene tener gente en ventas y en compras, desde el primer día', () => {
    for (const q of negocios) for (const nivel of [1, 2, 3]) {
      const solo = con(nivel);
      expect(limpio(q, con(nivel, 'compras')), `${q.nombre} compras ${nivel}`).toBeGreaterThan(limpio(q, solo));
      expect(limpio(q, { ...con(nivel, 'ventas'), dias: 1 }), `${q.nombre} ventas ${nivel}`).toBeGreaterThan(limpio(q, { ...solo, dias: 1 }));
      expect(limpio(q, con(nivel, 'encargado')), q.nombre).toBeGreaterThan(0);
    }
  });
  it('el encargado duplica la caja, y con los días se vende más', () => {
    expect(tope(t, con(1, 'encargado'))).toBe(tope(t, con(1)) * 2);
    const m = con(1, 'ventas'), era = gana(t, m);
    for (let i = 0; i < DESDE[2]; i++) amanecer(t, m);
    expect(nivelDe(m.gente![0]!)).toBe(2);
    expect(gana(t, m)).toBeGreaterThan(era);
  });
  it('la caja nunca baja de cero, y quien no cobra varios días se va', () => {
    const q = TIPOS.hongos!.criadero!, m = con(3, 'ventas', 'encargado', 'compras');
    // Un negocio frenado y sin ventas: los sueldos no alcanzan.
    m.problema = { clase: 'ratones', dias: 0, cual: 5 };
    const caro = { ...q, surte: ['base:esquirla', 5] as const };
    for (let i = 0; i < AGUANTA; i++) { expect(seCansa(m)).toBeUndefined(); amanecer(caro, m); expect(m.caja).toBe(0); }
    expect(seCansa(m)?.puesto).toBe('compras');
    expect(m.gente).toHaveLength(2);
  });
  it('una propiedad guardada antes de esto sigue igual', () => {
    const m: Mia = { nivel: 2, caja: 10, dias: 0 };
    expect(limpio(t, m)).toBe(gana(t, m));
    expect(sueldos(t, m)).toBe(0);
    expect(amanecer(t, m)).toBe(gana(t, m));
  });
});

describe('problemas', () => {
  it('aparecen cada tanto, con días tranquilos en el medio, y sin gente a cargo esperan', () => {
    const azar = crearAzar(5), m = nueva();
    let nuevos = 0, seguidas = 0;
    for (let d = 0; d < 400; d++) {
      const que = manana(t, m, azar, existe, true);
      if (que !== 'nuevo') { seguidas++; continue; }
      if (nuevos++) expect(seguidas).toBeGreaterThanOrEqual(CALMA);
      seguidas = 0;
      if (frena(m)) { expect(manana(t, m, azar, existe, true)).toBeNull(); expect(m.problema).toBeDefined(); }
      cerrar(m, true);
    }
    expect(nuevos).toBeGreaterThan(25);
    expect(nuevos).toBeLessThan(70);
    expect(manana(t, { ...nueva(), calma: 0 }, () => 0, existe, false)).toBeNull();
    expect(A_LA_VEZ).toBeGreaterThan(0);
  });
  it('quien está a cargo lo resuelve al otro día; un pedido se va solo y no frena', () => {
    const m = con(1, 'encargado');
    m.problema = { clase: 'rotura', dias: 0, cosa: ['base:tabla', 9] };
    expect(manana(t, m, () => 0, existe, true)).toBe('resuelto');
    expect(m.problema).toBeUndefined();
    m.problema = { clase: 'pedido', dias: 0, cosa: ['cocina:pan', 6], monto: 50 };
    expect(frena(m)).toBe(false);
    for (let i = 1; i < PLAZO; i++) expect(manana(t, m, () => 0, existe, true)).toBeNull();
    expect(manana(t, m, () => 0, existe, true)).toBe('vencido');
  });
  it('un problema frena a la mitad y nunca deja sin nada', () => {
    const m = nueva(), libre = limpio(t, m);
    m.problema = { clase: 'ratones', dias: 0, cual: 5 };
    expect(limpio(t, m)).toBe(Math.round(libre / 2));
    for (let i = 0; i < 9; i++) amanecer(t, m);
    expect(m.caja).toBeGreaterThan(0);
  });
  it('el ladrón se lleva una parte: alcanzarlo la devuelve toda, y mandar a otro, la mitad', () => {
    for (const [enPersona, parte] of [[true, 1], [false, 0.5]] as const) {
      const m = { ...nueva(), caja: 100, ultimo: 'ratones' as const };
      m.problema = inventar(t, m, () => 0.99, existe);
      expect(m.problema.clase).toBe('ladron');
      const { monto } = m.problema;
      expect(m.caja + monto!).toBe(100);
      expect(cerrar(m, enPersona)).toBe(Math.round(monto! * parte));
    }
  });
  it('con la caja llena, el ladrón no se lleva más de un día y medio de ganancia', () => {
    const m = { ...con(3, 'encargado'), caja: 900, ultimo: 'ratones' as const };
    expect(inventar(t, m, () => 0.99, existe).monto).toBeLessThanOrEqual(gana(t, m, true) * 1.5);
  });
  it('no se repite el mismo dos veces seguidas, y lo que piden existe', () => {
    for (const q of negocios) for (let i = 0; i < 60; i++) {
      const m = { ...nueva(), nivel: 1 + (i % 3), caja: 80, ultimo: 'pedido' as const }, p = inventar(q, m, crearAzar(i), existe);
      expect(p.clase).not.toBe('pedido');
      if (p.cosa) expect(existe(p.cosa[0])).toBe(true);
      expect(cuesta(q, m)).toBeLessThan(gana(q, m, true));
    }
    for (const q of QUEJAS) expect(q.respuestas[q.bien]).toBeDefined();
  });
});

describe('en la ciudad', () => {
  const { mundo: m, datos } = generar(r, 1), ciudades = datos.ciudades as Ciudad[];
  m.indexar();
  const todas = ciudades.flatMap((c) => fincasDe(m, c, existe, () => false).filter((f) => f.tipo.clase === 'negocio').map((f) => ({ c, f })));
  it('en cada negocio entran tres personas paradas en lugares libres', () => {
    expect(todas.length).toBeGreaterThan(10);
    for (const { c, f } of todas) {
      const l = puestosDe(m, f, Object.values(c.lugares).flat()), lugares = [...l.afuera, ...l.adentro];
      for (const p of lugares) expect(parable(m, ...p)).toBe(true);
      const usados: Vec3[] = [];
      for (const p of lugares) if (!usados.some((u) => Math.hypot(u[0] - p[0], u[2] - p[2]) < 1.5)) usados.push(p);
      expect(usados.length, `${c.cultura} ${f.tipo.nombre}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('al ladrón se lo alcanza corriendo, pero no al instante', () => {
    const camino = (de: Vec3, a: Vec3): Vec3[] => { const q = alcanzar(m, de, 6000, (p) => p.join() === a.join()); return q.hallado ? q.ruta(q.hallado).slice(1) : []; };
    const jugar = (semilla: number): number => {
      const { f } = todas[(semilla * 5) % todas.length]!, azar = crearAzar(semilla), [x, y, z] = f.cartel, inicio = celdaDe(m, [x + 0.5, y - 1, z + 0.5])!, medio = (p: Vec3): Vec3 => [p[0] + 0.5, p[1], p[2] + 0.5];
      const lejos = alcanzar(m, inicio, 3000).lugares.filter((p) => { const d = Math.hypot(p[0] - inicio[0], p[2] - inicio[2]); return d > 9 && d < 11; }), ladron = new Andador(medio(inicio)), yo = new Andador(medio(lejos[Math.floor(azar() * lejos.length)] ?? inicio));
      for (let s = 0, piensa = 0, miro = 0; s < 90; s += 0.05) {
        const de = yo.pos, d = Math.hypot(ladron.pos[0] - de[0], ladron.pos[2] - de[2]);
        if (d < 1.4 && Math.abs(ladron.pos[1] - de[1]) < 1.8) return s;
        piensa -= 0.05; miro -= 0.05;
        if (piensa <= 0 && (ladron.ruta.length < 3 || ladron.ruta.some((p, i) => i < 8 && Math.hypot(p[0] + 0.5 - de[0], p[2] + 0.5 - de[2]) < Math.min(2, d - 0.5)))) { piensa = 0.8; ladron.ruta = escapar(m, ladron.pos, de, 2500, (p) => Math.hypot(p[0] - x, p[2] - z) < 48, azar); }
        if (miro <= 0) { miro = 0.3; const a = celdaDe(m, ladron.pos), b = celdaDe(m, de); if (a && b) yo.ruta = camino(b, a); }
        ladron.avanzar(0.05, s > 8 && s % 9 < (s > AGUANTE ? 2.2 : 1.1) ? 2 : s > AGUANTE ? CANSADO : CORRE); yo.avanzar(0.05, 7.2);
      }
      return 90;
    };
    const l = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(jugar).sort((a, b) => a - b), info = l.map((s) => s.toFixed(0)).join(' ');
    expect(l[4], info).toBeGreaterThan(5);
    expect(l[7], info).toBeLessThan(75);
  }, 60000);
  it('el ratón es liviano y chico', () => {
    const g = raton(); g.computeBoundingBox();
    expect(g.getAttribute('position').count / 3).toBeLessThan(2500);
    expect(g.boundingBox!.min.y).toBeGreaterThan(-0.02);
    expect(g.boundingBox!.max.y).toBeLessThan(0.3);
  });
});
