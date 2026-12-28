import type { Color } from '../../motor/tipos';
import type { Tinte } from '../../render/ambiente';

export type Cual = 'costura' | 'corona' | 'voltaje' | 'canon' | 'selva' | 'noche' | 'escarcha' | 'palmares' | 'tinta';
/** Cómo es el suelo. `mesas` y `gradas` suben de golpe; `picos` es cuánto sobresale el filo de las montañas. */
export interface Relieve { loma: number; monte: number; mesas?: number; gradas?: number; picos?: number; /** Agua que lo cruza: medio ancho, en unidades del ruido que la dibuja. */ agua?: number }
export interface Dominio {
  id: Cual;
  nombre: string;
  /** Lugar en la grilla de 3 × 3, de oeste a este y de norte a sur. */
  en: readonly [col: number, fila: number];
  bioma: string;
  /** Otros biomas que tienen un retazo adentro. En La Costura son todos los que se mezclan. */
  otros: readonly string[];
  color: Color;
  /** Lo que se cuenta la primera vez que se pisa. */
  dice: string;
  /** Tiene uno de los cinco faros. */
  faro?: true;
  /** Su ciudad, por el `id` de la cultura. Se le guarda el medio del dominio. */
  ciudad?: string;
  /** Su ciudad busca lugar en el terreno que haya, en vez de tener uno reservado. */
  suelta?: true;
  relieve: Relieve;
  /** Su cielo. Sin esto es el de siempre. */
  cielo?: Partial<Tinte>;
}

/** Los rivales quedan enfrentados y los aliados cerca, para que haya motivos para cruzar. */
export const DOMINIOS: readonly Dominio[] = [
  { id: 'costura', nombre: 'La Costura', en: [1, 1], bioma: 'bosque', otros: ['bosque', 'cerezos', 'prisma', 'hongos'], color: '#d8a24a', dice: 'Pedazos de todos los mundos, cosidos en uno.', relieve: { loma: 4, monte: 0 } },
  { id: 'corona', nombre: 'La Corona', en: [1, 2], bioma: 'bosque', otros: ['cerezos'], color: '#4f8f5c', dice: 'Prados verdes, y gente que todavía jura lealtad.', faro: true, ciudad: 'corona', cielo: { horizonte: [1.12, 1.04, 0.86], cenit: [0.92, 1.02, 1.08], sol: [1.06, 1, 0.86] }, relieve: { loma: 7, monte: 12, agua: 0.02 } },
  { id: 'voltaje', nombre: 'Voltaje', en: [1, 0], bioma: 'voltaje', otros: ['prisma'], color: '#3fd0e0', dice: 'El suelo es de metal y zumba bajo los pies.', ciudad: 'voltaje', cielo: { horizonte: [0.5, 0.62, 0.86], cenit: [0.75, 0.5, 1.05], sol: [0.62, 0.7, 0.98], brillo: [0.055, 0.03, 0.12], estrellas: 0.35 }, relieve: { loma: 0, monte: 0, gradas: 4 } },
  { id: 'canon', nombre: 'Cañón Rojo', en: [0, 2], bioma: 'canon', otros: ['volcan'], color: '#c8703f', dice: 'Mesetas rojas hasta donde alcanza la vista.', faro: true, ciudad: 'vapor', cielo: { horizonte: [2.15, 0.92, 0.38], cenit: [1.5, 1.2, 0.82], sol: [1.14, 0.92, 0.66] }, relieve: { loma: 4, monte: 0, mesas: 9 } },
  { id: 'selva', nombre: 'Selva Honda', en: [0, 1], bioma: 'selva', otros: ['hongos'], color: '#3f7a3a', dice: 'Todo es más grande que vos, y algo respira cerca.', faro: true, ciudad: 'raiz', suelta: true, cielo: { horizonte: [0.72, 1.05, 0.72], cenit: [0.8, 1.1, 0.72], sol: [0.92, 1, 0.8] }, relieve: { loma: 8, monte: 16, agua: 0.024 } },
  { id: 'noche', nombre: 'Noche Larga', en: [0, 0], bioma: 'noche', otros: [], color: '#6d5a9c', dice: 'Árboles sin hojas y riscos afilados. Nadie sale a recibirte.', faro: true, ciudad: 'medianoche', suelta: true, cielo: { horizonte: [0.34, 0.22, 0.4], cenit: [0.36, 0.16, 0.24], sol: [0.42, 0.42, 0.68], brillo: [0.012, 0.004, 0.022], estrellas: 0.7 }, relieve: { loma: 5, monte: 24, picos: 1 } },
  { id: 'escarcha', nombre: 'Escarcha', en: [2, 0], bioma: 'escarcha', otros: [], color: '#a9c9e0', dice: 'Montañas blancas, y un fuego que no se apaga en alguna parte.', faro: true, cielo: { horizonte: [0.98, 1.04, 1.14], cenit: [1.15, 1.06, 1], sol: [0.92, 0.98, 1.08], gris: 0.15 }, relieve: { loma: 6, monte: 25 } },
  { id: 'palmares', nombre: 'Mar de los Palmares', en: [2, 2], bioma: 'palmares', otros: ['sabana'], color: '#4fb4c8', dice: 'Arena blanca y canales de agua clara.', ciudad: 'marea', suelta: true, cielo: { horizonte: [0.86, 1.12, 1.1], cenit: [0.6, 1.2, 1.12], sol: [1.06, 1.02, 0.92] }, relieve: { loma: 3, monte: 0, agua: 0.05 } },
  { id: 'tinta', nombre: 'Tinta', en: [2, 1], bioma: 'tinta', otros: [], color: '#d8d8d8', dice: 'Alguien dibujó este lugar y se olvidó de pintarlo.', ciudad: 'pliego', suelta: true, cielo: { horizonte: [1.12, 1.1, 1.04], cenit: [2.2, 2.14, 2], sol: [0.98, 0.98, 0.98], gris: 1 }, relieve: { loma: 0, monte: 0, gradas: 3 } },
];
export const LADO = 3;
