import type { Color } from '../../motor/tipos';
import { vestida } from '../senores/ropa';

export const GRIS: Color = '#7d7488';
/** Tela negra sin terminar, y después un abrigo con un pedacito de cada dominio. */
export const SUELTO = vestida('nadie', { ropa: '#26222e', otra: '#1d1a24', bajo: '#17141a', filo: '#efe3c8', cabeza: 'capucha', piel: '#d9cfba', pelo: '#17141a', ojos: '#17141a', capa: '#1d1a24', falda: true }, GRIS);
export const CON_LUGAR = vestida('retazo-cosido', { ropa: '#5f7f8f', otra: '#d8a24a', bajo: '#4a3a42', filo: '#efe3c8', cabeza: 'capucha', piel: '#d9cfba', pelo: '#3a2f38', ojos: '#17141a', capa: '#8a5f8f', retazos: true }, GRIS);
