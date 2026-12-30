import type { BufferGeometry, Object3D } from 'three';
import type { DefCanal } from './canales';
import type { Impacto } from './fisica';
import type { DefForma } from './formas';
import type { Juego } from './juego';
import type { Nivel } from './liquidos';
import type { Mundo, Zona } from './mundo';
import type { Registro } from './registro';

export type Vec3 = [number, number, number];
export type Color = `#${string}`;

/** Materiales con textura y relieve. Para sumar uno: agregalo acá y en render/texturas.ts. */
export const TEXTURAS = ['liso', 'hierba', 'tierra', 'roca', 'corteza', 'anillos', 'hojas', 'tablas', 'ladrillo', 'nieve', 'hielo', 'arena', 'arenisca', 'cristal', 'seta', 'laminas', 'farol', 'lana', 'surcos', 'mineral'] as const;
export type Textura = (typeof TEXTURAS)[number];

export type Pisada = 'blanda' | 'dura' | 'madera' | 'cristal';

export interface Golpe { dano: number; /** 1 es lo normal. */ empuje: number; /** Segundos. */ congela: number; /** Viene de un hechizo. */ magia?: true }

export interface Herramienta {
  /** Cómo se ve en la mano: parada, con el mango en el origen y la punta hacia arriba. */
  modelo(): BufferGeometry;
  gesto?: 'golpe' | 'estocada';
  /** Cuántas veces más rápido pica cada tipo de material. */
  pica?: Partial<Record<Pisada, number>>;
  golpe?: Partial<Golpe>;
  /** Segundos entre un golpe y otro: lo pesado tarda más. Sin esto, lo de siempre. */
  cadencia?: number;
  /** Daño de más si se pega al galope. */
  galope?: number;
  /** Metros a los que llega a pegar. */
  alcance?: number;
  /** Metros alrededor de la criatura golpeada en los que también pega. */
  barrido?: number;
  /** Qué bloques puede sacar: ver `pide` en DefBloque. Sin esto, ninguno de los que piden pico. */
  nivel?: number;
  /** Golpes o bloques que aguanta antes de romperse. Sin esto no se gasta, y alcanza con tener una. */
  usos?: number;
  /** Después de romper un bloque con ella. */
  alRomper?(juego: Juego, pos: Vec3, bloque: Bloque): void;
}

/** Lugares del cuerpo donde se lleva el equipo, en el orden en que se guardan. */
export const CUERPO = ['cabeza', 'torso', 'piernas', 'pies', 'escudo'] as const;
export interface Equipo {
  lugar: (typeof CUERPO)[number];
  /** Puntos: cada uno ataja el 4 % de un golpe. Un escudo no suma, frena con clic derecho. */
  defensa: number;
  /** Golpes que aguanta. */
  usos: number;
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
  /**
   * Pico que hace falta para sacarlo: 1 madera, 2 piedra, 3 hierro, 4 diamante. Sin él, los de nivel 1 se rompen
   * despacio y no dejan nada, para que nadie quede encerrado; los demás no se rompen, así lo valioso no se pierde.
   */
  pide?: number;
  /** Segundos para picarlo a mano, antes de `CALMA` (ver motor/picado.ts). Infinity = no se puede. */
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
  /** Cuántos entran en una casilla. Sin esto, 64. */
  monton?: number;
  /**
   * Forma propia en lugar de un cubo, con colores por vértice y apoyada en y = 0.
   * Se puede atravesar caminando, salvo que tenga `choca`.
   */
  modelo?(variante?: number): BufferGeometry;
  /** En lugar de un cubo entero: medio bloque, escalera o techo, con la misma textura y choque a medida (ver `motor/formas.ts`). */
  forma?: DefForma;
  /** Lo completa `registro.liquido`: no hace falta escribirlo a mano. */
  liquido?: Nivel;
  /** Con `modelo`: vive sumergido. Su celda cuenta como llena de ese líquido, y al romperlo queda el líquido. */
  enAgua?: string;
  /** Lleva agua adentro (ver `motor/canales.ts`). */
  canal?: DefCanal;
  /** Con `modelo`: cuál de sus formas va en cada lugar, según lo que tenga al lado. Un número de 0 a 255 que recibe `modelo`. */
  variante?(mundo: Mundo, pos: Vec3): number;
  /** Con `modelo`: frena el paso como un cubo y cuenta como pared, por ejemplo una ventana. */
  choca?: boolean;
  /** Con `choca`: deja pasar la luz del cielo, como un vidrio. */
  claro?: boolean;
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
  /** Se lleva puesto: armadura o escudo. */
  equipo?: Equipo;
  /** Si está, no se coloca: se usa. */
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

/** Entre todo puede pedir hasta 9 cosas, una por casilla. Vale en cualquier orden, salvo que tenga un dibujo (ver `Registro.patron`). */
export interface DefReceta { da: string; cantidad: number; pide: Record<string, number> }
/** Algo que se hace en otro lado: una máquina, el fuego. Es sólo para mostrarlo en el buscador. */
export interface DefProceso {
  /** El bloque donde se hace. */
  en: string;
  /** Cada cosa que va, con todo lo que sirve en su lugar. */
  pide: { ids: string[]; cantidad: number }[];
  da: Record<string, number>;
  nota?: string;
}

export interface Isla { x: number; y: number; z: number; r: number; tipo: string; /** Lo asigna la etapa "biomas". */ bioma?: DefBioma; /** Su tierra ya la hizo otra etapa. */ hecha?: true }

export interface DefBioma {
  id: string;
  nombre: string;
  /** Ids de los bloques que forman la isla, de arriba hacia abajo. */
  suelo: { cima: string; relleno: string; fondo: string };
  /** Color de las motas que flotan en el aire. */
  aire: Color;
  /** Temperatura de un día templado; si no se aclara, 18. */
  grados?: number;
  /** Qué cae cuando llueve; si no se aclara, lluvia común. */
  precipitacion?: { nombre: string; color: Color; /** m/s */ caida: number; tamano: number };
  /** Si está, sólo sale en otros archipiélagos, desde esa distancia a casa. */
  desde?: number;
  /** Si está, sólo sale en los confines: la vuelta de más afuera, en casa y en los demás archipiélagos. */
  confin?: boolean;
  /** Si está, sólo sale en el Mundo Cosido. */
  cosido?: boolean;
  /** Tierra baja: en las islas enormes no levanta montañas. */
  llano?: boolean;
  /** Otros bloques que forman su terreno, además de los de `suelo`. */
  capas?: string[];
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
  /** Las islas de las vueltas anteriores, que ya están terminadas: al hacer el borde, las del centro; al hacer el anillo, todas las demás. */
  vecinas: readonly Isla[];
  /** Dónde van las islas de esta vuelta. Afuera de la zona no se construye: o es de otra vuelta, o todavía no está hecho. */
  zona: Zona;
  /** Lo que dejaron en `datos` las vueltas anteriores. */
  previos: Readonly<Record<string, unknown>>;
  biomas: readonly DefBioma[];
  /** Archipiélagos de distancia hasta casa: 0 es casa. */
  lejos: number;
  /** Es el Mundo Cosido: una sola vuelta, con todo adentro. */
  cosido: boolean;
  /** Lo que una etapa quiera dejarle al juego (queda en juego.datos). */
  datos: Record<string, unknown>;
}
export interface EtapaGeneracion {
  id: string;
  orden: number;
  /** El mundo se hace en dos vueltas: el centro y el borde. Sin esto, sólo corre en el centro. Las listas que deje en `datos` se suman. */
  borde?: 'tambien' | 'solo';
  /** Hay una última vuelta para el anillo de afuera, en casa y en los demás archipiélagos: corren sólo las etapas que lo dicen. 'solo' es una que no corre en ninguna otra. */
  anillo?: 'tambien' | 'solo';
  /** Y después otra, para los confines, que rodean a todo lo demás. Funciona igual que `anillo`. */
  confin?: 'tambien' | 'solo';
  /** Los demás archipiélagos se hacen de una vuelta, con las etapas que llevan `borde`. 'no' la deja afuera; 'solo' es una que no corre en casa. */
  lejos?: 'no' | 'solo';
  /** En el Mundo Cosido corren todas, de una vuelta. 'no' la deja afuera; 'solo' es una que no corre en ningún otro lado. */
  cosido?: 'no' | 'solo';
  /** Lo que deja en `datos` tiene funciones, así que no se puede guardar: al traer la copia de un mundo cosido se hace de nuevo. Tiene que ser rápida, y salir igual con sólo las otras que llevan esto. */
  viva?: true;
  generar(ctx: ContextoGeneracion): void;
}

/**
 * Otro mundo debajo de cada archipiélago, con techo y sin día ni noche. Sólo andan los sistemas de los paquetes `despiertos`:
 * los demás duermen, y al volver siguen como estaban.
 */
export interface DefDimension {
  id: string;
  nombre: string;
  /** Un número propio, desde 1. Se guarda en la partida: no se cambia. */
  capa: number;
  despiertos: readonly string[];
  /** Lo que se usa con la mano y allá no hace nada, además de los bloques de los paquetes que duermen. */
  inutiles: readonly string[];
  /** El agua se evapora al volcarla. */
  seca?: boolean;
  /** La temperatura, siempre la misma; si no se aclara, 18. */
  grados?: number;
  /** Cuánto oscurece cada metro de agua: 1 es lo de siempre, y con menos se ve hasta más abajo. */
  turbia?: number;
  /** Metros que se llegan a ver. */
  visibilidad: number;
  /** Reemplaza al cielo y al sol. */
  luz: Ambiente;
  generar(ctx: Pick<ContextoGeneracion, 'mundo' | 'semilla' | 'azar' | 'num' | 'datos'>): void;
}
/** Colores en luz lineal, no de pantalla. */
export interface Ambiente { sol: Vec3; estrellas: number; dia: number; horizonte: Vec3; cenit: Vec3; colorSol: Vec3; luna: number; exposicion: number }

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
  /**
   * Qué pasa con lo guardado al ir a otro archipiélago. Sin esto, cada uno tiene lo suyo. true: viaja con quien juega.
   * O una función que lo arma con lo que se trae y lo que había quedado allá, si ya se estuvo. `pos` es dónde se llega.
   */
  viaja?: true | ((traido: unknown, alla: unknown, pos: Vec3) => unknown);
}

/** Botones del menú que sólo aparecen en modo creativo. */
export interface Mando {
  id: string;
  rotulo: string;
  opciones: { nombre: string; elegida(juego: Juego): boolean; elegir(juego: Juego): void }[];
}

/** Si `valor` da un texto vacío, no se muestra. */
export interface Contador {
  id: string; etiqueta: string; color: Color; valor(juego: Juego): string | number;
  /** No hace falta mirarlo siempre: se asoma cuando cambia y con una ventana abierta. Con una función, cuando cambia lo que ella dice. */
  discreto?: true | ((juego: Juego) => string);
}

export interface Paquete {
  id: string;
  /** Paquetes que tienen que instalarse antes. */
  requiere?: string[];
  instalar(registro: Registro): void;
}

export type Estado = 'menu' | 'juego' | 'taller' | 'mapa' | 'guia' | 'habilidades' | 'deseos' | 'ropero' | 'repaso' | 'caido' | 'dialogo';

/** Lo que hacen las manos: comer lo que se lleva, ofrecerlo o acariciar. */
export type Gesto = 'come' | 'da' | 'acaricia';

/** Alguien o algo que responde al clic derecho. Agregalo a juego.interactuables. */
export interface Interactuable {
  centro(): Vec3;
  radio: number;
  /** Lo que se lee al apuntarle, por ejemplo "Hablar con Tila". */
  rotulo: string;
  /** Qué o quién es, para el cartel de arriba. Sin nombre, el cartel dice lo que hay detrás. */
  readonly nombre?: string;
  /** Cómo se mueven las manos al usarlo. */
  gesto?: Gesto;
  /** Si es una persona: con eso se la puede tratar, además de charlar. */
  readonly persona?: Persona;
  alUsar(juego: Juego): void;
}
/** Lo que hace alguien con el cuerpo cuando le pasa algo. */
export type Reaccion = 'rie' | 'abraza' | 'asiente' | 'niega' | 'enoja' | 'baila';
/** Alguien con carácter y humor. Lo que cambia con el tiempo conviene que sea un `get`. */
export interface Persona {
  /** Siempre el mismo para la misma persona. */
  readonly id: string;
  /** De acá sale el carácter y la voz. */
  readonly semilla: number;
  readonly nino?: boolean;
  /** Es adulto y no está en pareja con nadie más: se le puede coquetear. */
  readonly disponible?: boolean;
  /** Es la pareja de quien juega. */
  readonly pareja?: boolean;
  /** Puntos de amistad, de 0 a 100, si los lleva su paquete. Si no está, los lleva quien maneja el trato. */
  readonly amistad?: number;
  querer?(puntos: number): void;
  /** Algo que hoy lo tiene mal. */
  readonly pena?: 'hambre' | 'techo' | 'pelea' | 'celos' | undefined;
  /** Ahora no se lo puede tratar, por ejemplo porque duerme. */
  readonly ocupado?: boolean;
  regalar?(juego: Juego): void;
  /** Deja lo que hacía. */
  atender?(): void;
  reaccionar?(r: Reaccion): void;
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
  /** El mundo queda quieto durante la charla: con esto, quien habla sigue moviéndose. */
  vive?(dt: number): void;
  /** Si la acción no abre otro diálogo, se vuelve al juego. */
  opciones: {
    texto: string;
    accion?(): void;
    /** Con esto se dibuja como intercambio, en la lista de la izquierda, en vez de como botón. */
    trato?: Trato;
    /** El dibujo del botón, en una rueda. */
    signo?: string;
    /** Por qué no se puede elegir ahora. */
    apagada?: string;
  }[];
  /** Las opciones van en ronda, alrededor de quien habla. */
  rueda?: boolean;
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
  /** Si va en el mapa principal y en el buscador, o sólo en la vista de detalles. Si no está, lo decide `paquetes/mapa/importancia.ts`. */
  importante?: boolean;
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
  /** Sólo está en el Mundo Cosido. */
  cosido?: true;
}

/** Algo vivo a lo que se le puede pegar. Agregalo a juego.golpeables. */
export interface Golpeable {
  centro(): Vec3;
  radio: number;
  /** Qué es, para el cartel de arriba. */
  readonly nombre?: string;
  /** Ataca a quien juega: quien lo acompaña puede salirle al cruce. */
  readonly hostil?: boolean;
  /** `direccion` apunta desde quien juega hacia la criatura. */
  alGolpear(juego: Juego, direccion: Vec3, golpe: Golpe): void;
  /** Lo deja clavado en el lugar esos segundos: no camina, pero puede atacar. Sólo lo tienen los que van por el piso. */
  atrapar?(segundos: number): void;
  /** Lo corre esos metros por el piso aunque esté atrapado. */
  arrastrar?(x: number, z: number): void;
  /** Quien se suelta rápido: segundos que dura atado, como mucho. */
  readonly zafa?: number;
  /** Lo duerme esos segundos, o hasta que le peguen. Sin esto, no duerme. */
  dormir?(segundos: number): void;
  readonly dormido?: boolean;
  /** No es algo vivo: un bote, una vagoneta. */
  readonly cosa?: true;
}

export interface MapaEventos {
  aviso: { texto: string; ms: number };
  inventario: undefined;
  /** No entró en la mochila. */
  'inventario:lleno': { num: number; cantidad: number; gasto: number };
  /** Cayó el jefe de una estructura. */
  'jefe:vencido': { id: string };
  /** Cambió algo que muestra un contador. */
  contadores: undefined;
  estado: Estado;
  'mundo:listo': undefined;
  /** `perdido`: se rompió sin la herramienta que pide y no dejó nada. */
  'bloque:romper': { pos: Vec3; bloque: Bloque; perdido?: boolean };
  'bloque:poner': { pos: Vec3; bloque: Bloque };
  /** Se comió, se tomó o se gastó algo de la mano. */
  'objeto:usar': { bloque: Bloque };
  /** Se comió algo que cura esos medios corazones. */
  'jugador:come': { puntos: number };
  /** Durmió toda la noche. */
  'jugador:durmio': undefined;
  /** Se habló con alguien o se usó algo de `juego.interactuables`. */
  'interactuable:usar': { quien: Interactuable };
  /** Pasó algo que le hace bien, o mal, a lo que necesita quien juega. `fuente` es para que lo mismo muy seguido rinda menos. */
  necesidad: { cual: string; puntos: number; fuente?: string };
  /** Se hizo algo de todos los días, por ejemplo `cocinar` un plato (`cosa`) o hacer reír a alguien (`quien`). Lo escuchan los deseos. */
  logro: { que: string; cosa?: string; quien?: string };
  /** Quien juega trató a alguien con la rueda. `id` es el de la persona, único entre archipiélagos. */
  trato: { accion: string; quien: Interactuable; id: string; resultado: 'encanta' | 'bien' | 'mal' };
  /** Está tocando música: `pos` es dónde. */
  musica: { pos: Vec3 };
  salud: undefined;
  /** Navegando, se llegó al final del archipiélago. `hacia` es para qué lado: x y z, de −1 a 1. */
  borde: { hacia: [number, number] };
  dialogo: Dialogo;
  'criatura:vencida': { tipo: string };
  /** Se aprendió algo: suma hacia el nivel siguiente. */
  experiencia: { puntos: number };
  /** Ya se sumó a `juego.experiencia`. */
  aprendido: undefined;
  /** Algo difícil o raro que se logró, por ejemplo "criaturas:albor". Lo escuchan las misiones. */
  hazana: { id: string };
  /** Algo que hace más conocido a quien juega. `por` es el motivo; con `unica`, vale una sola vez en la vida. */
  fama: { por: string; puntos: number; unica?: string };
  'jugador:herido': { dano: number; causa: string };
  'jugador:caido': { causa: string };
  'jugador:reaparece': undefined;
}
