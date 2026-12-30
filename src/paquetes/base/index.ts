import type { Paquete } from '../../motor/tipos';
import { pieza, tallada, torno, unir } from '../../render/piezas';

/** Gema tallada: corona chata arriba y punta abajo. */
const diamante = () => unir(pieza(tallada(torno([[0, -0.15], [0.17, 0.05], [0.11, 0.13], [0, 0.13]], 8), 0.002), '#7ff0e4', [0, 0, 0]));

/** Tres monedas, una apoyada en las otras. */
const monedas = () => { const canto = [[0, -0.018], [0.13, -0.018], [0.14, 0], [0.13, 0.018], [0.105, 0.018], [0.1, 0.009], [0, 0.009]] as [number, number][];
  return unir(pieza(torno(canto, 26), '#e3b23c', [-0.05, -0.1, 0]), pieza(torno(canto, 26), '#efc353', [0.04, -0.06, 0.02]), pieza(torno(canto, 26), '#f7d46a', [0.05, 0.06, 0.03], [1, 1, 1], [1.15, 0, -0.25])); };

/** Materiales y recetas básicas. */
export default {
  id: 'base',
  instalar(r) {
    r.bloque({ id: 'base:musgo', nombre: 'Pasto', detalle: 'El suelo del bosque. Se puede sembrar encima', arriba: '#66793a', lado: '#7d6047', textura: ['hierba', 'tierra'], follaje: 'hierba', dureza: 0.4 });
    r.bloque({ id: 'base:arcilla', nombre: 'Tierra', detalle: 'Cocida se vuelve ladrillo', arriba: '#8a6a4e', lado: '#7d6047', textura: 'tierra', dureza: 0.4 });
    r.bloque({ id: 'base:pizarra', nombre: 'Piedra', detalle: 'Para herramientas y lámparas. Se saca rápido con un pico', pisada: 'dura', pide: 1, arriba: '#77797c', lado: '#6e7073', textura: 'roca', dureza: 0.9 });
    r.bloque({ id: 'base:tronco', nombre: 'Tronco', detalle: 'Madera de los árboles. De cada uno salen 2 tablas', pisada: 'madera', arriba: '#b8946a', lado: '#8b7762', textura: ['anillos', 'corteza'], dureza: 0.7 });
    r.bloque({ id: 'base:fronda', nombre: 'Hojas', detalle: 'Caer sobre hojas duele menos. Sirven para hacer lana', amortigua: 0.6, arriba: '#6c7c36', lado: '#5f6e30', textura: 'hojas', follaje: 'hojas', dureza: 0.2 });
    r.bloque({ id: 'base:tabla', nombre: 'Tabla de madera', detalle: 'Para construir y hacer muebles', pisada: 'madera', arriba: '#a98256', lado: '#a17a4f', textura: 'tablas', });
    r.bloque({ id: 'base:ladrillo', nombre: 'Ladrillo', detalle: 'Pared firme, de tierra cocida', pisada: 'dura', pide: 1, arriba: '#95503f', lado: '#8d4a3a', textura: 'ladrillo', dureza: 1 });
    r.bloque({ id: 'base:nubita', nombre: 'Lana', detalle: 'Rebota: si caés encima no te lastimás', arriba: '#e6e6e4', lado: '#dfe1e3', textura: 'lana', dureza: 0.25, brillo: 0.12, rebote: 0.8 });
    r.bloque({ id: 'base:lampara', nombre: 'Lámpara', detalle: 'Alumbra y espanta a los murciélagos y las arañas', pisada: 'cristal', arriba: '#ffc887', lado: '#ffbe78', textura: 'farol', dureza: 0.4, brillo: 0.9, luz: { color: [1, 0.68, 0.3], radio: 9 } });
    r.bloque({ id: 'base:esquirla', nombre: 'Diamante', detalle: 'Muy raro: está en lo más hondo de las islas y en los grandes tesoros. Para el mejor equipo', pisada: 'cristal', pide: 3, arriba: '#8fd6cb', lado: '#79c4b9', textura: 'cristal', dureza: 1.6, brillo: 0.75, luz: { color: [0.16, 0.42, 0.4], radio: 5 }, colocable: false, miniatura: diamante });
    r.bloque({ id: 'base:moneda', nombre: 'Moneda de oro', detalle: 'Con esto se paga en todos lados, y se encienden los faros', arriba: '#f0c65a', lado: '#c9962f', colocable: false, monton: 999, miniatura: monedas });

    r.receta({ da: 'base:tabla', cantidad: 2, pide: { 'base:tronco': 1 } });
    r.receta({ da: 'base:ladrillo', cantidad: 1, pide: { 'base:arcilla': 1 } });
    r.receta({ da: 'base:nubita', cantidad: 2, pide: { 'base:fronda': 3 } });
    r.recetaSiHay({ da: 'base:lampara', cantidad: 2, pide: { 'maquinas:carbon': 1, 'base:pizarra': 1 } });

    r.contador({ id: 'monedas', discreto: true, etiqueta: 'monedas', color: '#f0c65a', valor: (j) => j.inventario.cuentaDe('base:moneda') });
    r.darAlInicio('base:tabla', 24);
  },
} satisfies Paquete;
