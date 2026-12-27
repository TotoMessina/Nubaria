import type { Vec3 } from '../../motor/tipos';

/** Una celda, medida desde el medio de la torre y el suelo. Sin bloque, queda aire. */
export type Celda = [x: number, y: number, z: number, id: string | null];
export const MESA = 'granfaro:mesa', LUZ = 'granfaro:luz', PASARELA = 'granfaro:pasarela';
/** Alto de cada piso, radio de la isla, y dónde están la mesa de obra, la luz y la entrada. */
const PISO = 9;
export const ISLA = 13, LUGAR_MESA: Vec3 = [3, 1, 8], LUGAR_LUZ: Vec3 = [0, 30, 0], ENTRADA: Vec3 = [0, 1, 9], TOPE = 37;
const PIEDRA = 'base:pizarra', LADRILLO = 'base:ladrillo', TRONCO = 'base:tronco', TABLA = 'base:tabla', LAMPARA = 'base:lampara';

const enMuro = (x: number, z: number, r: number) => { const d = Math.hypot(x, z); return d <= r + 0.35 && d > r - 0.75; };
const enDisco = (x: number, z: number, r: number) => Math.hypot(x, z) <= r;
const puerta = (x: number, y: number, z: number) => Math.abs(x) < 2 && z > 4 && y > 0 && y < 4;
/** Los cuatro lados del caracol: de qué celda a qué celda, hacia dónde sube y la esquina donde descansa. */
const LADOS = [
  { de: [-1, 2], paso: [1, 0], rumbo: 1, esquina: [2, 2] }, { de: [2, 1], paso: [0, -1], rumbo: 2, esquina: [2, -2] },
  { de: [1, -2], paso: [-1, 0], rumbo: 3, esquina: [-2, -2] }, { de: [-2, -1], paso: [0, 1], rumbo: 0, esquina: [-2, 2] },
] as const;

class Dibujo {
  private celdas = new Map<string, Celda>();
  constructor(private existe: (id: string) => boolean) {}
  poner(x: number, y: number, z: number, id: string | null, si = PIEDRA): void { this.celdas.set(`${x},${y},${z}`, [x, y, z, id && !this.existe(id) ? si : id]); }
  recorrer(r: number, f: (x: number, z: number) => void): void { for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) f(x, z); }
  /** De abajo hacia arriba. */
  get todo(): Celda[] { return [...this.celdas.values()].sort((a, b) => a[1] - b[1]); }

  /** Un piso entero: muro, columna, tres tramos de escalera y el techo, que es el suelo del que sigue. */
  piso(n: number, radio: number, muro: (y: number) => string, suelo: string, escalera: string, luz: string): void {
    const base = n * PISO, alto = base + PISO;
    this.recorrer(7, (x, z) => {
      for (let y = base + 1; y <= alto; y++) {
        const columna = Math.abs(x) < 2 && Math.abs(z) < 2;
        if (enMuro(x, z, radio)) this.poner(x, y, z, n === 0 && puerta(x, y, z) ? null : muro(y));
        else if (enDisco(x, z, radio)) this.poner(x, y, z, columna ? muro(y) : y === alto ? suelo : null);
      }
    });
    for (let s = n * 3; s < n * 3 + 3; s++) {
      const l = LADOS[s % 4]!, y = s * 3, antes = LADOS[(s + 3) % 4]!.esquina;
      if (y + 3 === alto) this.poner(antes[0], alto, antes[1], null);
      for (let i = 0; i < 3; i++) {
        const x = l.de[0] + l.paso[0] * i, z = l.de[1] + l.paso[1] * i;
        // Donde llega al piso de arriba, el suelo queda abierto para no golpearse la cabeza.
        if (y + 3 === alto) this.poner(x, alto, z, null);
        this.poner(x, y + 1 + i, z, l.rumbo ? `${escalera}-${l.rumbo}` : escalera);
      }
      this.poner(l.esquina[0], y + 3, l.esquina[1], suelo);
    }
    for (const [x, z] of [[1, 0], [-1, 0], [0, -1], ...(n ? [[0, 1]] : [])] as const) this.poner(x * radio, base + 5, z * radio, luz, LAMPARA);
  }
}

/** Lo que queda en pie al llegar: el arranque del muro, comido por el tiempo, y la mesa con los planos. `azar` decide qué falta. */
export function ruina(azar: () => number, existe: (id: string) => boolean): Celda[] {
  const d = new Dibujo(existe);
  d.recorrer(7, (x, z) => {
    if (enDisco(x, z, 6.35)) d.poner(x, 0, z, azar() < 0.72 ? PIEDRA : 'base:musgo');
    const alto = enMuro(x, z, 6) ? Math.floor(1 + azar() * 2 + 2.2 * (1 + Math.sin(Math.atan2(z, x) * 2 + 0.8))) : Math.abs(x) < 2 && Math.abs(z) < 2 ? Math.floor(azar() * 4) : enDisco(x, z, 5) && azar() < 0.07 ? 1 : 0;
    for (let y = 1; y <= alto; y++) if (!puerta(x, y, z)) d.poner(x, y, z, y < 3 || azar() < 0.4 ? PIEDRA : LADRILLO);
  });
  // Pedazos de la torre, tirados en el pasto.
  for (const [x, z] of [[-8, 3], [-9, 3], [-8, 4], [7, -6], [8, -6], [-3, -9], [-4, -9]] as const) d.poner(x, 1, z, azar() < 0.5 ? LADRILLO : PIEDRA);
  d.poner(...LUGAR_MESA, MESA);
  d.poner(5, 1, 8, TRONCO); d.poner(5, 2, 8, TRONCO); d.poner(5, 3, 8, LAMPARA);
  return d.todo;
}

/** Lo que se levanta con cada etapa, contando desde cero. */
export function etapa(n: number, existe: (id: string) => boolean): Celda[] {
  const d = new Dibujo(existe), marco = existe('escarcha:hielo') ? 'escarcha:hielo' : TRONCO;
  if (n === 0) {
    d.recorrer(7, (x, z) => { if (enDisco(x, z, 6.35)) d.poner(x, 0, z, PIEDRA); });
    d.piso(0, 6, (y) => (y < 3 || y === PISO ? PIEDRA : LADRILLO), TABLA, 'formas:escalera-piedra', LAMPARA);
  } else if (n === 1) {
    d.piso(1, 5, () => 'prisma:arenisca', TABLA, 'formas:escalera-ladrillo', 'prisma:nucleo');
    for (const s of [-1, 1]) for (const k of [-5, 5]) { d.poner(k, 14, s, 'prisma:cristal', LADRILLO); d.poner(s, 14, k, 'prisma:cristal', LADRILLO); }
  } else if (n === 2) {
    d.piso(2, 4, (y) => (y === 19 || y === 26 ? TRONCO : 'hongos:tallo'), TABLA, 'formas:escalera-madera', 'hongos:espora');
    d.recorrer(7, (x, z) => {
      if (enDisco(x, z, 4.35) || !enDisco(x, z, 6.35)) return;
      d.poner(x, 27, z, PASARELA);
      d.poner(x, 28, z, enMuro(x, z, 6) && Math.hypot(x, z) > 5.35 ? 'corral:cerca' : null, 'formas:losa-madera');
    });
  } else if (n === 3) {
    d.recorrer(4, (x, z) => {
      for (let y = 28; y <= 32; y++) {
        const poste = Math.abs(x) === 3 && Math.abs(z) === 3, salida = z === 0 && Math.abs(x) === 4 && y < 31;
        if (enMuro(x, z, 4)) d.poner(x, y, z, salida ? null : poste || y === 32 ? marco : 'granja:vidrio', marco);
        else if (enDisco(x, z, 4)) d.poner(x, y, z, null);
      }
    });
    for (const [x, z] of [[2, 2], [2, -2], [-2, 2], [-2, -2]] as const) d.poner(x, 32, z, 'escarcha:farol', LAMPARA);
  } else if (n === 4) {
    // Sin alero: lo que sobresale le quita la luz del cielo a todo lo de abajo.
    [4.35, 3.6, 2.5, 1.5].forEach((r, i) => d.recorrer(5, (x, z) => { if (enDisco(x, z, r)) d.poner(x, 33 + i, z, 'cerezos:tabla', TABLA); }));
    d.poner(0, TOPE, 0, 'horizonte:bloque-oro', LAMPARA);
    for (const [x, z] of [[-7, 7], [-7, -7], [7, -6]] as const) {
      for (let y = 5; y <= 7; y++) d.recorrer(2, (a, c) => { if (Math.hypot(a, c, (y - 5) * 1.2) < 2.3) d.poner(x + a, y, z + c, 'cerezos:flores', 'base:fronda'); });
      for (let y = 1; y <= 5; y++) d.poner(x, y, z, 'cerezos:tronco', TRONCO);
    }
  } else {
    d.recorrer(1, (x, z) => { d.poner(x, 28, z, 'volcan:obsidiana'); if (Math.abs(x) + Math.abs(z) === 2) d.poner(x, 29, z, 'volcan:magma', LAMPARA); });
    d.poner(0, 29, 0, 'volcan:obsidiana');
    d.poner(...LUGAR_LUZ, LUZ);
  }
  return d.todo;
}
