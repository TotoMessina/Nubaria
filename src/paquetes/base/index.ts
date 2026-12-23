import type { Paquete } from '../../motor/tipos';

/** Materiales y recetas básicas. */
export default {
  id: 'base',
  instalar(r) {
    r.bloque({ id: 'base:musgo', nombre: 'Musgo', arriba: '#66793a', lado: '#7d6047', textura: ['hierba', 'tierra'], follaje: 'hierba', dureza: 0.4 });
    r.bloque({ id: 'base:arcilla', nombre: 'Arcilla', arriba: '#8a6a4e', lado: '#7d6047', textura: 'tierra', dureza: 0.4 });
    r.bloque({ id: 'base:pizarra', nombre: 'Pizarra', pisada: 'dura', arriba: '#77797c', lado: '#6e7073', textura: 'roca', dureza: 0.9 });
    r.bloque({ id: 'base:tronco', nombre: 'Tronco', pisada: 'madera', arriba: '#b8946a', lado: '#8b7762', textura: ['anillos', 'corteza'], dureza: 0.7 });
    r.bloque({ id: 'base:fronda', nombre: 'Fronda', amortigua: 0.6, arriba: '#6c7c36', lado: '#5f6e30', textura: 'hojas', follaje: 'hojas', dureza: 0.2 });
    r.bloque({ id: 'base:tabla', nombre: 'Tabla', pisada: 'madera', arriba: '#a98256', lado: '#a17a4f', textura: 'tablas', });
    r.bloque({ id: 'base:ladrillo', nombre: 'Ladrillo', pisada: 'dura', arriba: '#95503f', lado: '#8d4a3a', textura: 'ladrillo', dureza: 1 });
    r.bloque({ id: 'base:nubita', nombre: 'Nubita', arriba: '#e6e6e4', lado: '#dfe1e3', textura: 'lana', dureza: 0.25, brillo: 0.12, rebote: 0.8 });
    r.bloque({ id: 'base:lampara', nombre: 'Lámpara', pisada: 'cristal', arriba: '#ffc887', lado: '#ffbe78', textura: 'farol', dureza: 0.4, brillo: 0.9, luz: { color: [1, 0.68, 0.3], radio: 9 } });
    r.bloque({ id: 'base:esquirla', nombre: 'Esquirla', pisada: 'cristal', arriba: '#8fd6cb', lado: '#79c4b9', textura: 'cristal', dureza: 0.6, brillo: 0.75, luz: { color: [0.16, 0.42, 0.4], radio: 5 }, colocable: false });

    r.receta({ da: 'base:tabla', cantidad: 4, pide: { 'base:tronco': 2 } });
    r.receta({ da: 'base:ladrillo', cantidad: 3, pide: { 'base:arcilla': 3 } });
    r.receta({ da: 'base:nubita', cantidad: 2, pide: { 'base:fronda': 3 } });
    r.receta({ da: 'base:lampara', cantidad: 2, pide: { 'base:esquirla': 1, 'base:pizarra': 1 } });

    r.contador({ id: 'esquirlas', etiqueta: 'esquirlas', color: '#6fe0cf', valor: (j) => j.inventario.cuentaDe('base:esquirla') });
    r.darAlInicio('base:tabla', 24);
  },
} satisfies Paquete;
