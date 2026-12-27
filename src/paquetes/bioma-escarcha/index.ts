import type { ContextoGeneracion, Isla, Paquete } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';
import { lanza } from './herramienta';

/** Isla helada: lagunas que resbalan y agujas de hielo inclinadas por el viento. */
export default {
  id: 'bioma-escarcha',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    r.bloque({ id: 'escarcha:nieve', nombre: 'Nieve', detalle: 'Amortigua las caídas. Se puede sembrar encima', amortigua: 0.4, arriba: '#eaeff5', lado: '#dfe6ee', textura: 'nieve', dureza: 0.25 });
    r.bloque({ id: 'escarcha:hielo', nombre: 'Hielo', detalle: 'Resbala: cuidado cerca de los bordes', pisada: 'cristal', arriba: '#8fb6cb', lado: '#83acc3', textura: 'hielo', dureza: 0.5, brillo: 0.08, agarre: 0.07 });
    r.bloque({ id: 'escarcha:farol', nombre: 'Farol de hielo', detalle: 'Alumbra con luz azul', pisada: 'cristal', arriba: '#cfe6f5', lado: '#bcdcf0', textura: 'farol', dureza: 0.4, brillo: 0.9, luz: { color: [0.4, 0.68, 1], radio: 9 } });
    r.recetaSiHay({ da: 'escarcha:farol', cantidad: 2, pide: { 'escarcha:hielo': 2, 'maquinas:carbon': 1 } });
    lanza(r);
    r.bioma({
      id: 'escarcha', nombre: 'Isla Escarcha', aire: '#ffffff', grados: 1,
      precipitacion: { nombre: 'Nevada', color: '#ffffff', caida: 2.2, tamano: 0.13 },
      suelo: { cima: 'escarcha:nieve', relleno: 'escarcha:nieve', fondo: 'base:pizarra' }, decorar,
    });
  },
} satisfies Paquete;

function decorar(ctx: ContextoGeneracion, I: Isla): void {
  const { azar, mundo, num } = ctx, hielo = num('escarcha:hielo'), nieve = num('escarcha:nieve');
  // Lagunas: el hielo reemplaza la capa de arriba siguiendo el relieve.
  for (let k = 0; k < 1 + I.r / 6; k++) {
    const p = lugar(ctx, I, 0, 0.7), radio = 2 + azar() * I.r * 0.2;
    if (!p) continue;
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
      const x = p.x + dx, z = p.z + dz, y = mundo.cima(x, z);
      if (Math.hypot(dx, dz * 1.3) <= radio && mundo.get(x, y, z) === nieve) mundo.poner(x, y, z, hielo);
    }
  }
  const viento = azar() * Math.PI * 2;
  for (let k = 0; k < I.r * 0.6; k++) {
    const p = lugar(ctx, I, 4, 0.75), alto = 3 + Math.floor(azar() * (I.r > 10 ? 7 : 4));
    if (!p) continue;
    for (let i = 0; i <= alto; i++) {
      const radio = (1 - i / alto) * (alto > 5 ? 1.7 : 1.1), cx = p.x + Math.cos(viento) * i * 0.35, cz = p.z + Math.sin(viento) * i * 0.35;
      for (let z = Math.floor(cz - 2); z <= cz + 2; z++) for (let x = Math.floor(cx - 2); x <= cx + 2; x++)
        if (Math.hypot(x - cx, z - cz) <= Math.max(0.71, radio)) mundo.poner(x, p.y + i, z, hielo);
    }
  }
}
