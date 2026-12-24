import type { Vec3 } from '../../motor/tipos';

/** Lo que otros paquetes le suman a una planta según dónde está: riego que no es agua al lado, y techo de vidrio. */
export const ambiente: { riego: (pos: Vec3) => boolean; invernadero: (pos: Vec3) => boolean } = { riego: () => false, invernadero: () => false };
