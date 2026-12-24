import type { Vec3 } from '../../motor/tipos';

/** Lo que otros paquetes le suman a una planta según dónde está: riego que no es agua al lado, techo de vidrio y época del año. */
export const ambiente: { riego: (pos: Vec3) => boolean; invernadero: (pos: Vec3) => boolean; /** Por cuánto se multiplica su velocidad. Adentro de un invernadero no cuenta. */ estacion: (planta: string, conAgua: boolean) => number } = { riego: () => false, invernadero: () => false, estacion: () => 1 };
