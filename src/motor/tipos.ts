import type { BufferGeometry, Object3D } from 'three';
import type { DefCanal } from './canales';
import type { Impacto } from './fisica';
import type { DefForma } from './formas';
import type { Juego } from './juego';
import type { Nivel } from './liquidos';
import type { Mundo } from './mundo';
import type { Registro } from './registro';

export type Vec3 = [number, number, number];
export type Color = `#${string}`;

/** Materiales con textura y relieve. Para sumar uno: agregalo acá y en render/texturas.ts. */
export const TEXTURAS = ['liso', 'hierba', 'tierra', 'roca', 'corteza', 'anillos', 'hojas', 'tablas', 'ladrillo', 'nieve', 'hielo', 'arena', 'arenisca', 'cristal', 'seta', 'laminas', 'farol', 'lana', 'surcos'] as const;
export type Textura = (typeof TEXTURAS)[number];

export type Pisada = 'blanda' | 'dura' | 'madera' | 'cristal';

export interface Golpe { dano: number; /** 1 es lo normal. */ empuje: number; /** Segundos. */ congela: number }

export interface Herramienta {
  /** Cómo se ve en la mano: parada, con el mango en el origen y la punta hacia arriba. */
  modelo(): BufferGeometry;
  gesto?: 'golpe' | 'estocada';
  /** Cuántas veces más rápido pica cada tipo de material. */
  pica?: Partial<Record<Pisada, number>>;
  golpe?: Partial<Golpe>;
  /** Metros a los que llega a pegar. */
  alcance?: number;
  /** Metros alrededor de la criatura golpeada en los que también pega. */
  barrido?: number;
  /** Después de romper un bloque con ella. */
  alRomper?(juego: Juego, pos: Vec3, bloque: Bloque): void;
}

export interface DefBloque {
  /** Único y permanente: es lo que se escribe en las partidas guardadas. */
  id: `${string}:${string}`;
  nombre: string;
  arriba: Color;
  lado?: Color;
  /** De qué está hecho: una textura para todo o [arriba, costados]. El color la tiñe. */
  textura?: Textura | readonly [arriba: Textura, lado: Textura];
  /** Pasto que crece encima u hojas que asoman alrededor. */
  follaje?: 'hierba' | 'hojas';
  /** Segundos para picarlo. Infinity = no se puede. */
  dureza?: number;
  /** Brillo propio, de 0 a 1. */
  brillo?: number;
  /** Luz que echa sobre lo que lo rodea. */
  luz?: { color: Vec3; radio: number };
  /** Fuerza con la que rebota quien le cae encima. */
  rebote?: number;
  /** Parte del golpe que absorbe al caerle encima: 0 nada, 1 todo. */
  amortigua?: number;
  /** Cómo suenan las pisadas. */
  pisada?: Pisada;
  /** Cuánto agarra al caminar: 1 es normal, cerca de 0 resbala. */
  agarre?: number;
  /** false = se junta pero no se coloca (materiales). */
  colocable?: boolean;
  /**
   * Forma propia en lugar de un cubo, con colores por vértice y apoyada en y = 0.
   * Se puede atravesar caminando, salvo que tenga `choca`.
   */
  modelo?(variante?: number): BufferGeometry;
  /** En lugar de un cubo entero: medio bloque, escalera o techo, con la misma textura y choque a medida (ver `motor/formas.ts`). */
  forma?: DefForma;
  /** Lo completa `registro.liquido`: no hace falta escribirlo a mano. */
  liquido?: Nivel;
  /** Lleva agua adentro (ver `motor/canales.ts`). */
  canal?: DefCanal;
  /** Con `modelo`: cuál de sus formas va en cada lugar, según lo que tenga al lado. Un número de 0 a 255 que recibe `modelo`. */
  variante?(mundo: Mundo, pos: Vec3): number;
  /** Con `modelo`: frena el paso como un cubo y cuenta como pared, por ejemplo una ventana. */
  choca?: boolean;
  /** Con `choca`: los que caminan no lo trepan como a un escalón. Quien juega sí puede saltarlo. */
  cerca?: boolean;
  /** Con `modelo`: la parte transparente, con color y opacidad por vértice (ver `render/vidrio.ts`). Si el bloque da luz, brilla. */
  vidrio?(): BufferGeometry;
  /** Hacia dónde mira ese modelo una vez puesto, en radianes. Si no está, cada uno sale girado al azar. */
  giro?(mundo: Mundo, pos: Vec3): number;
  /** Forma en la mano, en el piso y en la mochila de lo que no es un cubo. Mide unos 0,3 y va centrada cerca del origen. */
  miniatura?(): BufferGeometry;
  /** Explicación corta para el taller y la mochila. */
  detalle?: string;
  /** En la mochila va con las herramientas aunque se use con `enMano`, por ejemplo un balde. */
  utensilio?: boolean;
  /** Si está, no se coloca: se usa. Alcanza con tener una. */
  herramienta?: Herramienta;
  /** Qué deja en el piso al romperlo; si no se aclara, se deja a sí mismo. */
  suelta?: Record<string, number>;
  /**
   * Clic derecho con esto en la mano, en lugar de colocarlo. `apuntado` es el bloque en la mira.
   * Devolvé true para gastar uno.
   */
  enMano?(juego: Juego, apuntado: Impacto | null): boolean;
  /** Qué bloque queda al colocarlo, por ejemplo girado hacia donde se mira. Devuelve su número. */
  alColocar?(juego: Juego, apuntado: Impacto): number;
  /** Clic derecho sobre el bloque. Devolvé true si ya hizo algo, para que no se coloque otro. */
  alUsar?(juego: Juego, pos: Vec3): boolean;
}
export type Bloque = DefBloque & Required<Pick<DefBloque, 'lado' | 'dureza' | 'brillo' | 'rebote' | 'agarre' | 'pisada' | 'colocable'>> & { num: number; texturas: readonly [arriba: Textura, lado: Textura] };

export interface DefReceta { da: string; cantidad: number; pide: Record<string, number> }

export interface Isla { x: number; y: number; z: number; r: number; tipo: string; /** Lo asigna la etapa "biomas". */ bioma?: DefBioma }

export interface DefBioma {
  id: string;
  nombre: string;
  /** Ids de los bloques que forman la isla, de arriba hacia abajo. */
  suelo: { cima: string; relleno: string; fondo: string };
  /** Color de las motas que flotan en el aire. */
  aire: Color;
  /** Qué cae cuando llueve; si no se aclara, lluvia común. */
  precipitacion?: { nombre: string; color: Color; /** m/s */ caida: number; tamano: number };
  /** Cuántas islas le tocan respecto de los demás (1 si no se aclara). */
  peso?: number;
  /** Pone cosas sobre una isla. ctx.azar es propio de esa isla. */
  decorar(ctx: ContextoGeneracion, isla: Isla): void;
}

export interface ContextoGeneracion {
  mundo: Mundo;
  semilla: number;
  /** Azar propio de la etapa: sumar otra etapa no cambia el resultado de esta. */
  azar: () => number;
  num: (id: string) => number;
  islas: Isla[];
  /** Al hacer el borde, las islas del centro, que ya están terminadas. */
  vecinas: readonly Isla[];
  biomas: readonly DefBioma[];
  /** Lo que una etapa quiera dejarle al juego (queda en juego.datos). */
  datos: Record<string, unknown>;
}
export interface EtapaGeneracion {
  id: string;
  orden: number;
  /** El mundo se hace en dos vueltas: el centro y el borde. Sin esto, sólo corre en el centro. Las listas que deje en `datos` se suman. */
  borde?: 'tambien' | 'solo';
  generar(ctx: ContextoGeneracion): void;
}

/** Lógica que corre durante la partida. */
export interface Sistema {
  id: string;
  /** Cada vez que se carga un mundo. */
  iniciar?(juego: Juego): void;
  /** Cada cuadro, sólo mientras se juega. */
  actualizar?(juego: Juego, dt: number): void;
  /** Datos propios para la partida guardada (tienen que poder pasarse a JSON). */
  guardar?(juego: Juego): unknown;
  /** Se llama antes de iniciar, sólo si había datos guardados. */
  cargar?(juego: Juego, datos: unknown): void;
}

/** Botones del menú que sólo aparecen en modo creativo. */
export interface Mando {
  id: string;
  rotulo: string;
  opciones: { nombre: string; elegida(juego: Juego): boolean; elegir(juego: Juego): void }[];
}

/** Si `valor` da un texto vacío, no se muestra. */
export interface Contador { id: string; etiqueta: string; color: Color; valor(juego: Juego): string | number }

export interface Paquete {
  id: string;
  /** Paquetes que tienen que instalarse antes. */
  requiere?: string[];
  instalar(registro: Registro): void;
}

export type Estado = 'menu' | 'juego' | 'taller' | 'mapa' | 'caido' | 'dialogo';

/** Lo que hacen las manos: comer lo que se lleva, ofrecerlo o acariciar. */
export type Gesto = 'come' | 'da' | 'acaricia';

/** Alguien o algo que responde al clic derecho. Agregalo a juego.interactuables. */
export interface Interactuable {
  centro(): Vec3;
  radio: number;
  /** Lo que se lee al apuntarle, por ejemplo "Hablar con Tila". */
  rotulo: string;
  /** Cómo se mueven las manos al usarlo. */
  gesto?: Gesto;
  alUsar(juego: Juego): void;
}

/** Una casilla de un intercambio: un objeto (`id`) o algo que no se lleva encima, dibujado con un signo. */
export interface Pieza {
  id?: string;
  signo?: string;
  color?: Color;
  /** Cómo se llama, si no es un objeto. */
  que?: string;
  cantidad: number;
  /** Cuánto hay ya de lo que se pide. */
  hay?: number;
}
/** Un renglón de la lista de intercambios: lo que se entrega y lo que se recibe. */
export interface Trato { pide: Pieza[]; da: Pieza[]; detalle?: string }

export interface Dialogo {
  nombre: string;
  color: Color;
  parrafos: string[];
  /** Si la acción no abre otro diálogo, se vuelve al juego. */
  opciones: {
    texto: string;
    accion?(): void;
    /** Con esto se dibuja como intercambio, en la lista de la izquierda, en vez de como botón. */
    trato?: Trato;
  }[];
  /** A qué se dedica; va al lado del nombre. */
  oficio?: string;
  /** Barra bajo el nombre. `parte` va de 0 a 1. */
  avance?: { texto: string; parte: number };
  /** Intercambios que se ven pero todavía no se pueden hacer. */
  tratos?: Trato[];
}

/** Renglones que se ven bajo los corazones, por ejemplo las misiones en curso. */
export interface Nota { id: string; renglones(juego: Juego): { titulo: string; detalle: string; listo: boolean }[] }

/** Un lugar que se puede ver en el mapa. */
export interface Lugar {
  /** Único y siempre el mismo: con él se recuerda que ya se lo encontró. */
  id: string;
  nombre: string;
  detalle?: string;
  pos: Readonly<Vec3>;
  /** Uno de los dibujos de `paquetes/mapa/signos.ts`. */
  signo: string;
  color: Color;
  /** Metros a los que hay que acercarse para encontrarlo. Si no está, alcanza con explorar la zona. */
  cerca?: number;
  /** De quien juega: se ve siempre. */
  propio?: boolean;
}
/** Los lugares que aporta un paquete, como están en este momento. */
export interface DefLugares { id: string; lista(juego: Juego): Lugar[] }

/** Una página del cuaderno. Se descubre al ver el animal (`figura`) o al tener el objeto (`objeto`). */
export interface Ficha {
  /** Si es un animal, tiene que coincidir con el `name` de su figura en `render.objetos`. */
  id: string;
  capitulo: string;
  nombre: string;
  detalle: string;
  /** Cómo encontrarlo, mientras no se lo conoce. */
  pista: string;
  objeto?: string;
  figura?(): Object3D;
  /** Metros a los que se lo reconoce. */
  lejos?: number;
}

/** Algo vivo a lo que se le puede pegar. Agregalo a juego.golpeables. */
export interface Golpeable {
  centro(): Vec3;
  radio: number;
  /** `direccion` apunta desde quien juega hacia la criatura. */
  alGolpear(juego: Juego, direccion: Vec3, golpe: Golpe): void;
}

export interface MapaEventos {
  aviso: { texto: string; ms: number };
  inventario: undefined;
  /** Cambió algo que muestra un contador. */
  contadores: undefined;
  estado: Estado;
  'mundo:listo': undefined;
  'bloque:romper': { pos: Vec3; bloque: Bloque };
  'bloque:poner': { pos: Vec3; bloque: Bloque };
  salud: undefined;
  dialogo: Dialogo;
  'criatura:vencida': { tipo: string };
  /** Algo difícil o raro que se logró, por ejemplo "criaturas:albor". Lo escuchan las misiones. */
  hazana: { id: string };
  'jugador:herido': { dano: number; causa: string };
  'jugador:caido': { causa: string };
  'jugador:reaparece': undefined;
}
