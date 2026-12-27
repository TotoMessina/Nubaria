import { sonar } from '../../motor/sonido';
import type { ContextoGeneracion, Isla, Paquete } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';
import { resonador } from './herramienta';

const ESCALA = [0, 2, 4, 7, 9], NOTA_BASE = 262;

/** Isla de cristales: cada uno suena según la altura a la que está. */
export default {
  id: 'bioma-prisma',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    r.bloque({ id: 'prisma:arena', nombre: 'Arena rosa', detalle: 'Se puede sembrar encima', arriba: '#cfa893', lado: '#c49c87', textura: 'arena', dureza: 0.3 });
    r.bloque({ id: 'prisma:arenisca', nombre: 'Arenisca', detalle: 'Piedra de arena, para construir', pisada: 'dura', pide: 1, arriba: '#b4836c', lado: '#a97a64', textura: 'arenisca', dureza: 0.7 });
    r.bloque({
      id: 'prisma:cristal', nombre: 'Cuarzo rosa', detalle: 'Clic derecho: suena. Cuanto más alto está, más aguda es la nota', pisada: 'cristal', pide: 2, arriba: '#c9a0c6', lado: '#b98bb8', textura: 'cristal', dureza: 0.6, brillo: 0.35,
      alUsar(j, pos) {
        const grado = pos[1] % 10, tono = NOTA_BASE * 2 ** ((ESCALA[grado % 5]! + 12 * Math.floor(grado / 5)) / 12);
        sonar({ tono, dura: 1.1, volumen: 0.12 });
        sonar({ tono: tono * 2, dura: 0.6, volumen: 0.04 });
        j.render.particulas.estallar(pos, j.registro.def(j.registro.num('prisma:cristal')), 5);
        return true;
      },
    });
    r.bloque({ id: 'prisma:nucleo', nombre: 'Cuarzo luminoso', detalle: 'Alumbra con luz rosa', pisada: 'cristal', pide: 2, arriba: '#ecc3dd', lado: '#e2b0d0', textura: 'cristal', dureza: 0.6, brillo: 0.85, luz: { color: [0.95, 0.4, 0.8], radio: 9 } });
    r.recetaSiHay({ da: 'prisma:nucleo', cantidad: 1, pide: { 'prisma:cristal': 2, 'horizonte:oro': 1 } });
    resonador(r);
    r.bioma({
      id: 'prisma', nombre: 'Isla Prisma', aire: '#ffb0e6', grados: 27,
      precipitacion: { nombre: 'Lluvia de brillos', color: '#ffc4ef', caida: 3.2, tamano: 0.08 },
      suelo: { cima: 'prisma:arena', relleno: 'prisma:arenisca', fondo: 'prisma:arenisca' }, decorar,
    });
  },
} satisfies Paquete;

/** Ramilletes de columnas: una alta en el medio y otras más bajas alrededor. */
function decorar(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo, num } = ctx, cristal = num('prisma:cristal'), nucleo = num('prisma:nucleo'), grande = I.r > 10;
  for (let k = 0; k < I.r * 0.4; k++) {
    const p = lugar(ctx, I, 4, 0.72), alto = 4 + Math.floor(azar() * (grande ? 8 : 4)), radio = grande ? 2 : 1;
    if (!p) continue;
    for (let dz = -radio; dz <= radio; dz++) for (let dx = -radio; dx <= radio; dx++) {
      const d = Math.abs(dx) + Math.abs(dz), h = Math.round(alto * (1 - d * 0.3) * (0.7 + azar() * 0.4));
      const base = mundo.cima(p.x + dx, p.z + dz);
      if (d > radio || base < p.y - 3 || base > p.y + 2) continue;
      for (let y = base + 1; y <= p.y + h; y++) mundo.poner(p.x + dx, y, p.z + dz, cristal);
    }
    mundo.poner(p.x, p.y + 1, p.z, nucleo);
    mundo.poner(p.x, mundo.cima(p.x, p.z), p.z, nucleo);
  }
}
