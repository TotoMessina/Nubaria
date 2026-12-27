/** Cómo es la gente de cada tierra: qué ofrece, qué le falta y cómo habla. */
export interface Gente {
  nombres: readonly string[];
  /** Lo que les sobra y lo que buscan. El primero de `quiere` es lo que más les gusta recibir. */
  da: readonly string[];
  quiere: readonly string[];
  /** Lo que sólo se hace ahí. */
  arte: string;
  dice: readonly string[];
  /** No tienen un pueblo común: sólo existen si se funda su ciudad (ver `ciudades`). */
  aparte?: true;
}
export const BANCO = 'vecindad:banco', BRASERO = 'vecindad:brasero', BARRIL = 'vecindad:barril', FUENTE = 'vecindad:fuente';

export const GENTES: Record<string, Gente> = {
  bosque: {
    nombres: ['Villa Nogal', 'Los Robles', 'Arroyo Verde'], arte: BANCO,
    da: ['jardin:soplo', 'base:tronco', 'jardin:nabo', 'base:tabla'], quiere: ['pesca:guiso', 'escarcha:hielo', 'prisma:cristal', 'base:ladrillo', 'pesca:brumina', 'horizonte:oro'],
    dice: ['Los bancos de la plaza los hacemos con ramas caídas. No cortamos un árbol sano.', 'Acá el que apura la madera, la arruina.', 'Mi abuela decía que un pueblo sin sombra no es un pueblo.'],
  },
  escarcha: {
    nombres: ['Puerto Nevado', 'Las Heladas', 'Monte Blanco'], arte: BRASERO,
    da: ['escarcha:hielo', 'maquinas:carbon', 'pesca:brumina', 'base:pizarra'], quiere: ['jardin:compota', 'jardin:baya', 'base:tabla', 'base:nubita', 'base:tronco', 'jardin:nabo'],
    dice: ['Con un brasero en la plaza, hasta la nieve hace compañía.', 'La fruta fresca acá vale más que un diamante. Bueno, casi.', 'El frío no molesta. Molesta comer siempre pescado.'],
  },
  hongos: {
    nombres: ['Las Setas', 'Hondonada', 'Tierra Honda'], arte: BARRIL,
    da: ['hongos:espora', 'base:nubita', 'base:arcilla', 'jardin:nabo'], quiere: ['fauna:tortilla', 'base:lampara', 'pesca:brumina', 'base:pizarra', 'fauna:huevo', 'cuevas:cristal'],
    dice: ['Los barriles los curamos seis meses. Por eso no pierden ni una gota.', 'De noche los hongos alumbran el camino a casa.', 'La gente cree que acá está todo húmedo. Tiene razón.'],
  },
  prisma: {
    nombres: ['Arenas Rosas', 'Las Dunas', 'Médano Alto'], arte: FUENTE,
    da: ['prisma:cristal', 'base:ladrillo', 'cuevas:cristal'], quiere: ['jardin:soplo', 'jardin:baya', 'base:nubita', 'base:tronco', 'fauna:huevo', 'base:tabla'],
    dice: ['En la arena no crece casi nada. Por eso miramos tanto los barcos.', 'La fuente la hicimos entre todos. El agua hubo que juntarla de la lluvia.', 'Al atardecer la isla entera se pone del color de la arena.'],
  },
  volcan: {
    aparte: true, nombres: ['La Fragua', 'Monte Tizón', 'Piedra Roja'], arte: 'ciudades:engranaje',
    da: ['volcan:obsidiana', 'maquinas:lingote-hierro', 'maquinas:lingote-cobre', 'maquinas:chapa'], quiere: ['escarcha:hielo', 'jardin:baya', 'base:tronco', 'jardin:compota', 'maquinas:carbon', 'base:nubita'],
    dice: ['Con hielo te cambio lo que quieras. Acá dura menos que un secreto.', 'La ceniza ensucia, pero da los mejores nabos.', 'Si algo se te rompe, traelo. Si lo rompiste vos, también.'],
  },
  cerezos: {
    aparte: true, nombres: ['Valle Sereno', 'Los Faroles', 'Puente Rosado'], arte: 'ciudades:farol-papel',
    da: ['cerezos:tabla', 'base:nubita', 'jardin:soplo', 'cocina:bizcochuelo'], quiere: ['pesca:farolito', 'escarcha:hielo', 'prisma:cristal', 'maquinas:carbon', 'corral:miel', 'jardin:frutilla'],
    dice: ['Si se te cae un pétalo en la taza, no lo saques. Trae buena letra.', 'Las paredes son de papel. Los secretos, de otra cosa.', 'Decime tu nombre despacio. No es para el libro, es para saludarte.'],
  },
};
