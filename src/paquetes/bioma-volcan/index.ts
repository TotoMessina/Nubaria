import { hash2 } from '../../motor/azar';
import type { ContextoGeneracion, Isla, Paquete } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';
import { pico } from '../herramientas/modelos';

/** Desde el segundo archipiélago: volcanes chicos con magma y agujas de obsidiana. */
export default {
  id: 'bioma-volcan',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    r.bloque({ id: 'volcan:ceniza', nombre: 'Ceniza', detalle: 'Tierra volcánica. Se puede sembrar encima', arriba: '#625c5a', lado: '#59534f', textura: 'arena', dureza: 0.3, amortigua: 0.2 });
    r.bloque({ id: 'volcan:basalto', nombre: 'Basalto', detalle: 'Piedra oscura y firme', pisada: 'dura', pide: 1, arriba: '#4a4a50', lado: '#434349', textura: 'roca', dureza: 1.2 });
    r.bloque({ id: 'volcan:obsidiana', nombre: 'Obsidiana', detalle: 'Sale al echar agua sobre lava quieta. Con ella se hace el mejor pico', pisada: 'cristal', pide: 3, arriba: '#3a2f4c', lado: '#332a44', textura: 'cristal', dureza: 2.6, brillo: 0.05 });
    r.bloque({ id: 'volcan:magma', nombre: 'Bloque de magma', detalle: 'Roca al rojo. Alumbra', pisada: 'dura', pide: 1, arriba: '#ff8a3c', lado: '#e2632a', textura: 'roca', dureza: 1, brillo: 0.9, luz: { color: [1, 0.45, 0.15], radio: 9 } });
    r.bloque({
      id: 'volcan:pico', nombre: 'Pico de obsidiana', arriba: '#3a2f4c', lado: '#a98f70', detalle: 'Más rápido que el de hierro para piedra, minerales y cristales',
      herramienta: { nivel: 4, pica: { dura: 3.8, cristal: 2.9 }, modelo: () => pico('#4b3d63') },
    });
    r.receta({ da: 'volcan:pico', cantidad: 1, pide: { 'base:tronco': 2, 'volcan:obsidiana': 3 } });
    r.bioma({ id: 'volcan', nombre: 'Tierra de Volcanes', desde: 2, peso: 2, aire: '#ffb27a', grados: 31, precipitacion: { nombre: 'Lluvia de ceniza', color: '#8d8683', caida: 1.8, tamano: 0.12 }, suelo: { cima: 'volcan:ceniza', relleno: 'volcan:ceniza', fondo: 'volcan:basalto' }, decorar });
  },
} satisfies Paquete;

function decorar(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo, num, semilla } = ctx, basalto = num('volcan:basalto'), magma = num('volcan:magma'), obsidiana = num('volcan:obsidiana');
  if (I.r > 13) for (let k = 0; k < 6; k++) {
    const p = lugar(ctx, I, 5, 0.6);
    if (!p) continue;
    // Un cono con el cráter lleno de magma.
    const radio = 6 + Math.floor(azar() * 3), alto = radio;
    for (let dz = -radio; dz <= radio; dz++) for (let dx = -radio; dx <= radio; dx++) {
      const d = Math.hypot(dx, dz) + hash2(p.x + dx, p.z + dz, semilla + 8) * 0.8, x = p.x + dx, z = p.z + dz, piso = mundo.cima(x, z);
      if (d > radio || piso < 0) continue;
      const hasta = p.y + Math.round(d < 2.2 ? alto - 3 : alto - d + 1);
      for (let y = piso + 1; y <= hasta; y++) mundo.poner(x, y, z, d < 2.2 && y === hasta ? magma : basalto);
    }
    break;
  }
  for (let k = 0; k < I.r * 0.35; k++) {
    const p = lugar(ctx, I, 3, 0.78), alto = 2 + Math.floor(azar() * 5), dx = Math.round(azar() * 2 - 1);
    if (!p) continue;
    for (let i = 1; i <= alto; i++) mundo.poner(p.x + (i > alto / 2 ? dx : 0), p.y + i, p.z, obsidiana);
  }
}
