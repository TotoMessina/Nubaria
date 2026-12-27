import type { ContextoGeneracion, Isla, Paquete } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';
import { maza } from './herramienta';

/** Isla de hongos gigantes: los sombreros sirven de trampolín. */
export default {
  id: 'bioma-hongos',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    r.bloque({ id: 'hongos:turba', nombre: 'Tierra negra', detalle: 'Tierra muy fértil. Se puede sembrar encima', arriba: '#4d4033', lado: '#46392e', textura: 'tierra', dureza: 0.4 });
    r.bloque({ id: 'hongos:tallo', nombre: 'Tallo de hongo', detalle: 'El pie de los hongos gigantes. Sirve como madera para construir', pisada: 'madera', arriba: '#d8cab2', lado: '#cdbea5', textura: ['anillos', 'corteza'], dureza: 0.5 });
    r.bloque({ id: 'hongos:sombrero', nombre: 'Sombrero de hongo', detalle: 'Rebota como una cama elástica', arriba: '#a5673a', lado: '#96592f', textura: 'seta', dureza: 0.3, rebote: 0.85 });
    r.bloque({ id: 'hongos:laminilla', nombre: 'Láminas de hongo', detalle: 'Lo verde de abajo del sombrero. Con 3 se hace un hongo luminoso', arriba: '#b9c790', lado: '#a9ba80', textura: 'laminas', dureza: 0.3, brillo: 0.55 });
    r.bloque({ id: 'hongos:espora', nombre: 'Hongo luminoso', detalle: 'Alumbra con luz verde', arriba: '#c9e08e', lado: '#b4d072', textura: 'cristal', dureza: 0.3, brillo: 0.85, luz: { color: [0.5, 0.85, 0.3], radio: 8 } });
    r.receta({ da: 'base:nubita', cantidad: 2, pide: { 'hongos:sombrero': 2 } });
    r.receta({ da: 'hongos:espora', cantidad: 1, pide: { 'hongos:laminilla': 3 } });
    maza(r);
    r.bioma({
      id: 'hongos', nombre: 'Isla de los Hongos', aire: '#c8ff9e', grados: 22,
      precipitacion: { nombre: 'Lluvia de esporas', color: '#c8ff9e', caida: 1.3, tamano: 0.1 },
      suelo: { cima: 'hongos:turba', relleno: 'hongos:turba', fondo: 'base:pizarra' }, decorar,
    });
  },
} satisfies Paquete;

function decorar(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo, num } = ctx;
  const tallo = num('hongos:tallo'), sombrero = num('hongos:sombrero'), laminilla = num('hongos:laminilla'), espora = num('hongos:espora');
  const siVacio = (x: number, y: number, z: number, b: number) => { if (!mundo.get(x, y, z)) mundo.poner(x, y, z, b); };
  for (let k = 0; k < I.r * 0.55; k++) {
    const p = lugar(ctx, I, 4, 0.75), alto = 3 + Math.floor(azar() * (I.r > 10 ? 7 : 4)), radio = 1.6 + alto * 0.28;
    if (!p) continue;
    for (let i = 1; i <= alto; i++) mundo.poner(p.x, p.y + i, p.z, tallo);
    for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
      const d = Math.hypot(dx, dz), x = p.x + dx, z = p.z + dz, y = p.y + alto;
      if (d > radio) continue;
      // Cúpula: alta en el centro, con el borde caído.
      const h = Math.round(Math.sqrt(1 - (d / radio) ** 2) * 1.8);
      for (let i = h > 0 ? 1 : 0; i <= h; i++) siVacio(x, y + i, z, sombrero);
      if (d > 0 && h > 0 && d < radio - 0.8) siVacio(x, y, z, d <= 1 && dx > 0 ? espora : laminilla);
    }
  }
}
