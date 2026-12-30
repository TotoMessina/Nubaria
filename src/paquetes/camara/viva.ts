import type { Juego } from '../../motor/juego';
import type { Vec3 } from '../../motor/tipos';

/** Lo que otros paquetes necesitan del cuerpo que se ve de afuera, en `juego.datos.camara`. */
export interface CamaraViva { /** La punta de lo que lleva en la mano, o null si se mira desde los ojos. */ punta(): Vec3 | null }
export const camaraDe = (j: Juego): CamaraViva | undefined => j.datos.camara as CamaraViva | undefined;
