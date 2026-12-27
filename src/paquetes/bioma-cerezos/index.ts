import { hash2 } from '../../motor/azar';
import type { ContextoGeneracion, Isla, Paquete } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';

/** Sólo en otros archipiélagos: cerezos en flor sobre un pasto lleno de pétalos. */
export default {
  id: 'bioma-cerezos',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    r.bloque({ id: 'cerezos:pasto', nombre: 'Pasto con pétalos', detalle: 'El suelo de los cerezos. Se puede sembrar encima', arriba: '#a58a5e', lado: '#7d6047', textura: ['hierba', 'tierra'], follaje: 'hierba', dureza: 0.45 });
    r.bloque({ id: 'cerezos:tronco', nombre: 'Tronco de cerezo', detalle: 'De cada uno salen 2 tablas rosadas', pisada: 'madera', arriba: '#d9a08e', lado: '#6b4a45', textura: ['anillos', 'corteza'], dureza: 0.8 });
    r.bloque({ id: 'cerezos:flores', nombre: 'Flores de cerezo', detalle: 'Caer sobre flores duele menos', amortigua: 0.6, arriba: '#f6b9cf', lado: '#eba6c0', textura: 'hojas', follaje: 'hojas', dureza: 0.2 });
    r.bloque({ id: 'cerezos:tabla', nombre: 'Tabla de cerezo', detalle: 'Madera rosada para construir', pisada: 'madera', arriba: '#d99a8b', lado: '#d08f80', textura: 'tablas' });
    r.receta({ da: 'cerezos:tabla', cantidad: 2, pide: { 'cerezos:tronco': 1 } });
    r.receta({ da: 'base:tabla', cantidad: 1, pide: { 'cerezos:tabla': 1 } });
    r.receta({ da: 'base:nubita', cantidad: 2, pide: { 'cerezos:flores': 3 } });
    r.bioma({ id: 'cerezos', nombre: 'Valle de los Cerezos', desde: 1, peso: 2, aire: '#ffc4d8', grados: 18, suelo: { cima: 'cerezos:pasto', relleno: 'base:arcilla', fondo: 'base:pizarra' }, decorar });
  },
} satisfies Paquete;

function decorar(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo, num, semilla } = ctx, tronco = num('cerezos:tronco'), flores = num('cerezos:flores');
  for (let k = 0; k < I.r * 0.55; k++) {
    const p = lugar(ctx, I, 4, 0.8), alto = 4 + Math.floor(azar() * 4), copa = 2.4 + azar() * 1.6, a = azar() * Math.PI * 2;
    if (!p) continue;
    // El tronco se tuerce hacia un lado, y la copa es una nube con ramas que cuelgan.
    let x = p.x, z = p.z;
    for (let i = 1; i <= alto; i++) {
      mundo.poner(x, p.y + i, z, tronco);
      if (i === alto - 2) { x += Math.round(Math.cos(a)); z += Math.round(Math.sin(a)); mundo.poner(x, p.y + i, z, tronco); }
    }
    const y = p.y + alto + 1;
    for (let dy = -2; dy <= 2; dy++) for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dy * 1.7, dz), cuelga = dy === -2 && Math.abs(Math.hypot(dx, dz) - copa) < 0.6 && hash2(x + dx, z + dz, semilla + 3) > 0.55;
      if ((d <= copa || cuelga) && !mundo.get(x + dx, y + dy, z + dz)) mundo.poner(x + dx, y + dy, z + dz, flores);
    }
  }
}
