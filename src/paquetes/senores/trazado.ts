import type { Mundo } from '../../motor/mundo';
import type { ContextoGeneracion, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import type { Cual } from '../cosido/dominios';
import { alcanzar } from '../pueblo/caminos';
import { HILO, type Cosido } from '../cosido/tejido';

/** Un paso une la casa con el faro de un dominio. `mira` es hacia dónde da cada arco. */
export interface Paso { dominio: Cual; faro: Vec3; casa: Vec3; miraCasa: Vec3; alla: Vec3 }
export interface Trazado { /** Dónde se para cada señor que no vive en una ciudad. */ sedes: Partial<Record<Cual, Vec3>>; pasos: Paso[] }
/** Medio lado de una sede, y a cuánto queda de lo demás. */
const LADO = 4, LEJOS = 130, DE_CIUDAD = 52, DE_FARO = 22, DE_GENTE = 14;

/** Si ahí hay suelo seco sin nada hecho encima, parejo hasta `desnivel`. Devuelve la altura del piso más alto. */
function parejo(m: Mundo, suelos: ReadonlySet<number>, x: number, z: number, r: number, desnivel: number): number | null {
  let alto = -1, bajo = Infinity;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
    if (!m.dentro(x + a, 1, z + b)) return null;
    const y = m.cima(x + a, z + b);
    if (y < 1 || m.liquido(x + a, y + 1, z + b) || !suelos.has(m.get(x + a, y, z + b))) return null;
    alto = Math.max(alto, y); bajo = Math.min(bajo, y);
    if (alto - bajo > desnivel) return null;
  }
  return alto;
}
/** Lo mismo, pero vale debajo de un árbol: alcanza con tres bloques de aire. Se busca cerca de la altura `y0`. */
function bajoTecho(m: Mundo, suelos: ReadonlySet<number>, x: number, y0: number, z: number, r: number, desnivel: number): number | null {
  const piso = (a: number, b: number): number => { for (let y = y0 + 6; y >= y0 - 6; y--) if (suelos.has(m.get(a, y, b)) && [1, 2, 3].every((h) => !m.solido(a, y + h, b) && !m.liquido(a, y + h, b))) return y; return -1; };
  let alto = -1, bajo = Infinity;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
    const y = m.dentro(x + a, 1, z + b) ? piso(x + a, z + b) : -1;
    if (y < 1) return null;
    alto = Math.max(alto, y); bajo = Math.min(bajo, y);
    if (alto - bajo > desnivel) return null;
  }
  return alto;
}
/** Desde un punto hacia afuera, el primero que sirve. */
function buscar<T>(x: number, z: number, de: number, hasta: number, cada: number, sirve: (x: number, z: number) => T | null): T | null {
  for (let d = de; d <= hasta; d += cada) for (let k = 0, n = Math.max(1, Math.round((d * 6.3) / cada)); k < n; k++) { const a = (k / n) * Math.PI * 2 + d, v = sirve(Math.round(x + Math.cos(a) * d), Math.round(z + Math.sin(a) * d)); if (v !== null) return v; }
  return null;
}

type Pone = (a: number, h: number, b: number, id: string) => void;
const esquinas = [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const, borde = (a: number, b: number) => Math.max(Math.abs(a), Math.abs(b));
/** Cómo es cada sede, para quien no tiene ciudad o no le entró. `h` 0 es el piso; el señor se para en (0, 1, −1) y mira hacia +b. */
const SEDES: Partial<Record<Cual, { usa: readonly string[]; piso(a: number, b: number): string; hacer(p: Pone): void }>> = {
  // Un toldo de retazos sobre una mesa larga.
  costura: {
    usa: ['ciudades:pano-azul', 'ciudades:pano-verde', 'base:nubita', HILO, 'muebles:mesa', 'muebles:farol-mesa', 'vecindad:barril'],
    piso: (a, b) => (borde(a, b) === 4 ? HILO : 'base:tabla'),
    hacer(p) {
      for (const [a, b] of esquinas) for (let h = 1; h <= 4; h++) p(a, h, b, HILO);
      const l = ['ciudades:pano-azul', 'base:nubita', 'ciudades:pano-verde', 'base:nubita'];
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) p(a, Math.abs(a) < 2 ? 6 : 5, b, borde(a, b) === 4 ? HILO : l[(((a + 4) >> 1) + 2 * ((b + 4) >> 1)) % 4]!);
      for (const a of [-2, 2]) for (const b of [-1, 0, 1]) p(a, 1, b, 'muebles:mesa');
      p(-2, 2, 0, 'muebles:farol-mesa'); p(2, 2, 0, 'muebles:farol-mesa'); p(3, 1, -2, 'vecindad:barril');
    },
  },
  // Un claro entre troncos vivos, con un techo de hojas agujereado.
  selva: {
    usa: ['selva:musgosa', 'selva:pasto', 'selva:tronco', 'selva:hojas', 'ciudades:farol-seta'],
    piso: (a, b) => (Math.hypot(a, b) < 3 ? 'selva:musgosa' : 'selva:pasto'),
    hacer(p) {
      const l = [[-4, -2], [-4, 2], [-2, -4], [2, -4], [4, -2], [4, 2]] as const;
      l.forEach(([a, b], i) => { const t = 5 + (i % 3); for (let h = 1; h <= t; h++) p(a, h, b, 'selva:tronco'); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (Math.abs(a + u) <= 4 && Math.abs(b + v) <= 4) p(a + u, t + 1, b + v, 'selva:hojas'); });
      for (let b = -4; b <= 0; b++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b) > 2) p(a, 6, b, 'selva:hojas');
      for (const a of [-2, 2]) p(a, 1, -2, 'ciudades:farol-seta');
      for (const a of [-1, 0, 1]) p(a, 1, -3, 'selva:tronco');
      p(0, 2, -3, 'selva:musgosa');
    },
  },
  // Cuatro agujas negras y un respaldo en punta.
  noche: {
    usa: ['ciudades:ladrillo-negro', 'ciudades:basalto-pulido', 'ciudades:trono', 'escarcha:farol', 'muebles:farol-mesa', 'noche:tronco'],
    piso: (a, b) => ((a + b) % 2 ? 'ciudades:ladrillo-negro' : 'ciudades:basalto-pulido'),
    hacer(p) {
      for (const [a, b] of esquinas) { for (let h = 1; h <= (b < 0 ? 8 : 5); h++) p(a, h, b, 'ciudades:ladrillo-negro'); p(a, (b < 0 ? 8 : 5) + 1, b, 'base:lampara'); }
      for (let a = -2; a <= 2; a++) for (let h = 1; h <= 7 - Math.abs(a) * 2; h++) p(a, h, -4, h === 5 && !a ? 'base:lampara' : 'ciudades:ladrillo-negro');
      p(0, 1, -3, 'ciudades:trono');
      for (const a of [-2, 2]) { p(a, 1, -2, 'noche:tronco'); p(a, 2, -2, 'muebles:farol-mesa'); }
    },
  },
  // Un salón abierto de vigas, con techo a dos aguas y un brasero.
  escarcha: {
    usa: ['ciudades:sillar', 'ciudades:viga', 'ciudades:tablon', 'ciudades:trono', 'vecindad:brasero', 'vecindad:barril', 'ciudades:pano-azul'],
    piso: (a, b) => (borde(a, b) === 4 ? 'ciudades:sillar' : 'ciudades:tablon'),
    hacer(p) {
      for (const a of [-3, 3]) for (const b of [-3, 0, 3]) for (let h = 1; h <= 3; h++) p(a, h, b, 'ciudades:viga');
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) p(a, 8 - Math.abs(a), b, a ? 'ciudades:tablon' : 'ciudades:viga');
      for (let a = -2; a <= 2; a++) for (let h = 1; h <= 7 - Math.abs(a); h++) p(a, h, -4, h < 2 ? 'ciudades:sillar' : Math.abs(a) === 1 && h < 5 ? 'ciudades:pano-azul' : 'ciudades:tablon');
      p(0, 1, -3, 'ciudades:trono'); p(-2, 1, 1, 'vecindad:brasero'); p(2, 1, 1, 'vecindad:brasero'); p(2, 1, -3, 'vecindad:barril');
    },
  },
  // La cubierta de un barco que nunca flotó: mástil, vela y barandas.
  palmares: {
    usa: ['palmares:tronco', 'base:nubita', 'vecindad:barril', 'base:lampara', 'ciudades:tablon'],
    piso: (a, b) => (a % 2 ? 'base:tabla' : borde(a, b) === 4 ? 'palmares:tronco' : 'ciudades:tablon'),
    hacer(p) {
      for (let b = -4; b <= 2; b++) for (const a of [-4, 4]) p(a, 1, b, 'palmares:tronco');
      for (let a = -4; a <= 4; a++) p(a, 1, -4, 'palmares:tronco');
      for (let h = 1; h <= 10; h++) p(0, h, -3, 'palmares:tronco');
      for (let a = -3; a <= 3; a++) { p(a, 9, -2, 'palmares:tronco'); for (let h = 4; h <= 8; h++) p(a, h, -2, h === 6 ? HILO : 'base:nubita'); }
      p(0, 11, -3, 'base:lampara'); for (const a of [-3, 3]) { p(a, 1, -2, 'vecindad:barril'); p(a, 2, -4, 'base:lampara'); }
    },
  },
  // Un cubo dibujado: sólo las aristas, a trazo negro.
  tinta: {
    usa: ['tinta:papel', 'tinta:negra', 'base:lampara'],
    piso: (a, b) => (borde(a, b) === 4 || (borde(a, b) === 2 && (a + b) % 2 === 0) ? 'tinta:negra' : 'tinta:papel'),
    hacer(p) {
      for (const a of [-4, 4]) for (const b of [-4, 4]) for (let h = 1; h <= 6; h++) p(a, h, b, 'tinta:negra');
      for (let k = -4; k <= 4; k++) for (const s of [-4, 4]) { p(k, 7, s, 'tinta:negra'); p(s, 7, k, 'tinta:negra'); }
      // La pared del fondo es una hoja, con una luna sin terminar.
      for (let a = -3; a <= 3; a++) for (let h = 1; h <= 6; h++) { const d = Math.hypot(a, h - 4); p(a, h, -4, Math.abs(d - 2) < 0.55 && a < 2 ? 'tinta:negra' : 'tinta:papel'); }
      for (const a of [-3, 3]) p(a, 1, 1, 'base:lampara');
    },
  },
  // Abajo de un hongo enorme, con otros cuatro haciendo de columnas.
  umbria: {
    usa: ['ciudades:baldosa-turba', 'ciudades:muro-turba', 'hongos:tallo', 'hongos:laminilla', 'ciudades:sombrero-violeta', 'ciudades:sombrero-crema', 'ciudades:farol-seta', 'vecindad:barril'],
    piso: (a, b) => (Math.hypot(a, b) < 3 ? 'ciudades:baldosa-turba' : 'ciudades:muro-turba'),
    hacer(p) {
      for (const [a, b] of esquinas) for (let h = 1; h <= 6; h++) p(a, h, b, 'hongos:tallo');
      for (let a = -1; a <= 1; a++) for (let h = 1; h <= 6; h++) p(a, h, -4, 'hongos:tallo');
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) {
        const d = Math.hypot(a, b), luna = (a * 3 + b * 5 + 40) % 11 === 0 ? 'ciudades:sombrero-crema' : 'ciudades:sombrero-violeta';
        if (d < 5) p(a, 7, b, d < 3.6 ? 'hongos:laminilla' : luna);
        if (d < 4.2) p(a, 8, b, luna); if (d < 3) p(a, 9, b, luna); if (d < 1.6) p(a, 10, b, luna);
      }
      p(0, 1, -3, 'ciudades:sombrero-crema'); for (const a of [-2, 2]) p(a, 1, -2, 'ciudades:farol-seta'); p(3, 1, 0, 'vecindad:barril');
    },
  },
  // Un mirador de cal con cúpula turquesa, abierto a los cuatro lados.
  prisma: {
    usa: ['ciudades:baldosa-rosa', 'ciudades:azulejo', 'ciudades:pared-cal', 'ciudades:cupula-turquesa', 'ciudades:cupula-oro', 'ciudades:farol-estrella', 'ciudades:trono', 'prisma:nucleo'],
    piso: (a, b) => (borde(a, b) === 4 || (Math.abs(a) === Math.abs(b) && a !== 0) ? 'ciudades:azulejo' : 'ciudades:baldosa-rosa'),
    hacer(p) {
      for (const [a, b] of esquinas) for (let h = 1; h <= 4; h++) p(a, h, b, 'ciudades:pared-cal');
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) {
        if (borde(a, b) >= 3) p(a, 5, b, borde(a, b) === 4 ? 'ciudades:azulejo' : 'ciudades:pared-cal');
        for (let h = 6; h <= 10; h++) { const d = Math.hypot(a, b, (h - 6) * 1.05); if (d > 3.3 && d <= 4.3) p(a, h, b, 'ciudades:cupula-turquesa'); }
      }
      p(0, 11, 0, 'ciudades:cupula-oro');
      for (let a = -2; a <= 2; a++) for (let h = 1; h <= 4; h++) p(a, h, -4, h === 3 && !a ? 'prisma:nucleo' : 'ciudades:pared-cal');
      p(0, 1, -3, 'ciudades:trono'); for (const a of [-2, 2]) p(a, 1, -2, 'ciudades:farol-estrella');
    },
  },
  // Una casa de té sin paredes: laca roja, esteras y un biombo de papel al fondo.
  cerezo: {
    usa: ['ciudades:madera-laca', 'ciudades:estera', 'ciudades:pared-papel', 'ciudades:teja-azul', 'ciudades:farol-papel', 'muebles:mesa', 'cerezos:tronco', 'cerezos:flores'],
    piso: (a, b) => (borde(a, b) === 4 ? 'ciudades:madera-laca' : 'ciudades:estera'),
    hacer(p) {
      for (const [a, b] of esquinas) for (let h = 1; h <= 4; h++) p(a, h, b, 'ciudades:madera-laca');
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const k = borde(a, b); p(a, k === 4 ? 5 : k === 3 ? 6 : 7, b, k === 4 && Math.abs(a) === Math.abs(b) ? 'ciudades:madera-laca' : 'ciudades:teja-azul'); if (k === 3) p(a, 5, b, 'ciudades:madera-laca'); if (k === 2) p(a, 6, b, 'ciudades:madera-laca'); }
      for (let a = -2; a <= 2; a++) for (let h = 1; h <= 4; h++) p(a, h, -4, a % 2 ? 'ciudades:pared-papel' : h === 4 ? 'ciudades:madera-laca' : 'ciudades:pared-papel');
      for (const a of [-2, 2]) { p(a, 1, 0, 'muebles:mesa'); p(a, 1, -2, 'ciudades:farol-papel'); }
      p(-3, 1, -4, 'cerezos:tronco'); p(-3, 2, -4, 'cerezos:flores'); p(3, 1, -4, 'cerezos:tronco'); p(3, 2, -4, 'cerezos:flores');
    },
  },
  // Una fragua abierta: columnas negras, techo de cobre y una boca de fuego detrás del yunque.
  brasa: {
    usa: ['ciudades:basalto-pulido', 'ciudades:ladrillo-negro', 'ciudades:chapa-cobre', 'ciudades:viga-hierro', 'ciudades:farol-fragua', 'ciudades:yunque', 'volcan:magma', 'volcan:obsidiana', 'vecindad:barril'],
    piso: (a, b) => (borde(a, b) === 4 || (a + b) % 4 === 0 ? 'ciudades:ladrillo-negro' : 'ciudades:basalto-pulido'),
    hacer(p) {
      for (const [a, b] of esquinas) for (let h = 1; h <= 5; h++) p(a, h, b, h === 5 ? 'ciudades:viga-hierro' : 'ciudades:ladrillo-negro');
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) p(a, 6 + Number(Math.abs(a) < 3) + Number(Math.abs(a) < 1), b, Math.abs(b) === 4 || !a ? 'ciudades:viga-hierro' : 'ciudades:chapa-cobre');
      for (let a = -2; a <= 2; a++) for (let h = 1; h <= 6; h++) p(a, h, -4, h > 1 && h < 4 && Math.abs(a) < 2 ? 'volcan:magma' : h === 4 && !a ? 'volcan:obsidiana' : 'ciudades:ladrillo-negro');
      for (let h = 9; h <= 12; h++) p(0, h, -4, 'ciudades:ladrillo-negro');
      p(2, 1, 0, 'ciudades:yunque'); p(-2, 1, 0, 'vecindad:barril'); for (const a of [-2, 2]) p(a, 1, -2, 'ciudades:farol-fragua');
    },
  },
};

/** Los lugares a los que hay que poder ir caminando desde una sede para darla por unida al resto. */
const UNIDA = 9000;
/** Levanta las sedes de los señores que no tienen ciudad y elige dónde van los pasos. */
export function trazar(ctx: ContextoGeneracion): void {
  const { mundo: m, num, datos, islas, biomas } = ctx, c = datos.cosido as Cosido | undefined;
  if (!c) return;
  const { casa } = c.tela, ciudades = (datos.ciudades as Ciudad[] | undefined) ?? [], faros = (datos.faros as Vec3[] | undefined) ?? [], gente = Object.values((datos.habitantes as Record<string, Vec3> | undefined) ?? {}), r: Trazado = { sedes: {}, pasos: [] };
  const lejos = (l: readonly Readonly<Vec3>[], x: number, z: number, d: number) => l.every((p) => Math.hypot(p[0] - x, p[2] - z) > d), suelo = (id: string) => { const b = biomas.find((q) => q.id === id); return b ? [num(b.suelo.cima), num(b.suelo.relleno)] : []; };
  for (const d of c.tela.dominios) {
    const s = SEDES[d.id];
    if (!s || ciudades.some((q) => q.cultura === d.ciudad)) continue;
    const suelos = new Set([d.bioma, ...d.otros].flatMap(suelo)), [mx, mz] = c.tela.medio(d);
    // En los mundos de trece, además, que no quede en una punta separada por el agua. En los de nueve, moverla cambiaría partidas empezadas.
    const unida = (p: Vec3) => alcanzar(m, p, UNIDA).lugares.length >= UNIDA;
    const va = (desnivel: number, junto = c.tela.trece) => buscar(mx, mz, d.id === 'costura' ? casa.r + 14 : 0, LEJOS, 4, (x, z) => {
      const p = c.tela.en(x, z);
      if (p.dominio !== d || p.borde < 14 || !lejos(ciudades.map((q) => q.centro), x, z, DE_CIUDAD) || !lejos(faros, x, z, DE_FARO) || !lejos(gente, x, z, DE_GENTE)) return null;
      const y = parejo(m, suelos, x, z, LADO + 1, desnivel);
      return y === null || (junto && !unida([x, y + 1, z])) ? null : ([x, y, z] as Vec3);
    });
    const l = va(1) ?? va(2) ?? va(4) ?? (c.tela.trece ? va(4, false) : null);
    if (!l) continue;
    const [x, y, z] = l, pone: Pone = (a, h, b, id) => { if (m.dentro(x + a, y + h, z + b)) m.poner(x + a, y + h, z + b, num(id)); };
    for (let b = -LADO; b <= LADO; b++) for (let a = -LADO; a <= LADO; a++) {
      for (let h = 1; h <= 12; h++) if (m.dentro(x + a, y + h, z + b)) m.poner(x + a, y + h, z + b, 0);
      pone(a, 0, b, s.piso(a, b));
      for (let h = -1; h >= -5 && !m.solido(x + a, y + h, z + b); h--) pone(a, h, b, s.piso(a, b));
    }
    s.hacer(pone);
    // Un escalón de cada lado, por si el suelo queda más abajo.
    for (let b = -LADO - 1; b <= LADO + 1; b++) for (let a = -LADO - 1; a <= LADO + 1; a++) if (borde(a, b) === LADO + 1 && m.cima(x + a, z + b) < y - 1) pone(a, m.cima(x + a, z + b) + 1 - y, b, s.piso(a, b));
    r.sedes[d.id] = [x, y + 1, z - 1];
  }
  const central = islas.find((i) => i.tipo === 'central'), libres = new Set([...suelo('bosque'), num('base:tabla')]);
  if (central) faros.forEach((f, i) => {
    const dominio = c.dominioEn(f[0], f[2])?.id;
    if (!dominio) return;
    // En la casa, repartidos en ronda; allá, al lado del faro.
    const a = (i / faros.length) * Math.PI * 2 + 1.03, cx = central.x + Math.cos(a) * (central.r - 5), cz = central.z + Math.sin(a) * (central.r - 5);
    const pie = (y0: number, x0: number, z0: number, hasta: number, suelos: ReadonlySet<number>, vale: (p: Vec3) => boolean): Vec3 | null => { for (const [q, desnivel] of [[1, 0], [1, 1], [0, 0]] as const) { const v = buscar(x0, z0, 0, hasta, 1, (x, z) => { const y = bajoTecho(m, suelos, x, y0, z, q, desnivel); return y !== null && vale([x, y + 1, z]) ? ([x, y + 1, z] as Vec3) : null; }); if (v) return v; } return null; };
    // Primero en su lugar; si está ocupado, donde entre.
    const otros = r.pasos.map((q) => q.casa), libre = (hasta: number, entre: number) => pie(central.y, cx, cz, hasta, libres, (p) => lejos(otros, p[0], p[2], entre) && lejos(gente, p[0], p[2], 4) && Math.hypot(p[0] - central.x, p[2] - central.z) > 6), enCasa = libre(9, 5) ?? libre(central.r * 2, 4), suyo = c.tela.dominios.find((d) => d.id === dominio)!, propio = new Set([...suyo.otros, suyo.bioma].flatMap(suelo));
    const alla = pie(f[1] - 1, f[0], f[2], 24, propio, (p) => Math.hypot(p[0] - f[0], p[2] - f[2]) > 4 && Math.abs(p[1] - f[1]) < 6);
    if (enCasa && alla) r.pasos.push({ dominio, faro: f, casa: enCasa, miraCasa: [central.x, enCasa[1], central.z], alla });
  });
  datos.senores = r;
}
/** Lo que necesita una sede, para no levantar nada si falta un paquete. */
export const USA: readonly string[] = [...new Set(Object.values(SEDES).flatMap((s) => s.usa))];
