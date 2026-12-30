import type { Traje } from '../ropa/viva';
import type { Rol } from './reglas';
import { DE_METAL } from './trajes-metal';
import { DE_TELA } from './trajes-tela';
import { TELAS } from './trajes-manos';

export { HILO } from './trajes-tela';
const FIGURAS = { ...DE_TELA, ...DE_METAL };
/** Los que dejan ver la boca de quien los lleva. */
const ABIERTOS: readonly Rol[] = ['centella', 'baluarte'];
/** Cómo se ve cada rol: de cuerpo entero y en los brazos. */
export const TRAJES = Object.fromEntries((Object.keys(FIGURAS) as Rol[]).map((rol) => [rol, { ...FIGURAS[rol], tela: TELAS[rol], ...(ABIERTOS.includes(rol) ? { abierto: true } : {}) }])) as Readonly<Record<Rol, Pick<Traje, 'armar' | 'tela' | 'talle' | 'postura' | 'abierto'>>>;
