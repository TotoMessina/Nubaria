import type { Reino } from '../cosido/dominios';
import { visteDe } from '../senores/reglas';

/** Lo que sabe hacer la gente especial de cada reino. */
export type Oficio = 'comun' | 'escudo' | 'tira' | 'veloz' | 'aturde' | 'maza' | 'alienta';
/** `vida` multiplica la de todos; `corre` va en bloques por segundo, `alcance` en metros y `cada` en segundos. */
export interface Saber { vida: number; corre: number; dano: number; cada: number; alcance: number; /** Segundos que deja sin moverse. */ frena?: number }
export const HACE: Readonly<Record<Oficio, Saber>> = {
  comun: { vida: 1, corre: 3.7, dano: 2, cada: 1.5, alcance: 1.75 },
  escudo: { vida: 1.7, corre: 3.2, dano: 1.5, cada: 1.6, alcance: 1.75 },
  tira: { vida: 0.8, corre: 3.5, dano: 1.5, cada: 2.3, alcance: 9 },
  veloz: { vida: 0.85, corre: 5, dano: 1.6, cada: 1.1, alcance: 1.75 },
  aturde: { vida: 1, corre: 3.7, dano: 1.5, cada: 1.7, alcance: 1.75, frena: 0.9 },
  maza: { vida: 1.15, corre: 3.2, dano: 4, cada: 2.4, alcance: 2 },
  alienta: { vida: 1, corre: 3.7, dano: 1.2, cada: 1.5, alcance: 1.75 },
};
/** Metros a los que se siente el aliento, y lo que recupera por segundo quien está cerca. */
export const ALIENTO = { radio: 6, cura: 0.35 } as const;
export interface Tropa { oficio: Oficio; nombre: string; dice: string }
export const TROPA: Readonly<Partial<Record<Reino, Tropa>>> = {
  corona: { oficio: 'escudo', nombre: 'Escuderos de la Reina', dice: 'llevan un escudo acolchado y aguantan mucho' },
  voltaje: { oficio: 'aturde', nombre: 'Chispazos', dice: 'dan un golpe que deja quieto un momento' },
  canon: { oficio: 'tira', nombre: 'Cañoneros de almohadón', dice: 'tiran almohadones de lejos' },
  selva: { oficio: 'alienta', nombre: 'Cantoras del monte', dice: 'cantan, y a su lado todos se reponen' },
  noche: { oficio: 'veloz', nombre: 'Corredores sin sueño', dice: 'corren más que nadie' },
  escarcha: { oficio: 'maza', nombre: 'Mazas de lana', dice: 'pegan lento, pero pegan' },
  palmares: { oficio: 'tira', nombre: 'Honderos del muelle', dice: 'tiran almohadones de lejos' },
  tinta: { oficio: 'veloz', nombre: 'Borroneados', dice: 'corren tanto que se despintan' },
  umbria: { oficio: 'aturde', nombre: 'Bostezadores', dice: 'contagian un bostezo que deja quieto un momento' },
  prisma: { oficio: 'escudo', nombre: 'Portaespejos', dice: 'llevan un escudo que encandila y aguantan mucho' },
  cerezo: { oficio: 'alienta', nombre: 'Abanderadas del té', dice: 'levantan el ánimo, y a su lado todos se reponen' },
  brasa: { oficio: 'maza', nombre: 'Martillos blandos', dice: 'pegan lento, pero pegan' },
};
export const tropaDe = (d: Reino): Tropa | undefined => TROPA[visteDe(d)];
/** Dos de cada lado son de los especiales. */
export const oficioDe = (d: Reino, n: number): Oficio => (n % 3 === 1 ? tropaDe(d)?.oficio ?? 'comun' : 'comun');
