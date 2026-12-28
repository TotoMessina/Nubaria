import type { Rol } from './reglas';

/** De quién viene cada poder y cómo se cuenta. `dominio` es en el Mundo Cosido; `bioma`, el pueblo que lo tiene en las islas. */
export interface Origen {
  dominio: string; bioma: string;
  pregunta: string; cuenta: string; reto: string; acepta: string;
  /** Cómo se usa, con la tecla. */
  como(tecla: string): string;
  sigue: string; sobre: string;
  /** Al terminar la prueba. */
  quien: string; gana: string;
}
export const ORIGENES: Readonly<Record<Rol, Origen>> = {
  hilo: {
    dominio: 'costura', bioma: 'bosque',
    pregunta: '¿Por qué se mueve ese ovillo?',
    cuenta: '«Porque está buscando manos. Es hilo del bueno, del que sostiene cosas mucho más pesadas que vos. A mí ya me soltó dos veces.»',
    reto: '«Llevalo prestado. Si te balanceás 120 metros y no te suelta, se queda con vos.»',
    acepta: 'Llevarme el ovillo',
    como: (t) => `Con la tecla ${t} apretada, el hilo se agarra de lo que haya arriba. Al soltarla, salís volando.`,
    sigue: 'Buscá árboles o edificios altos.', sobre: 'Sobre el ovillo…',
    quien: 'El ovillo', gana: 'El ovillo se queda quieto por primera vez. Después se desarma, te envuelve los brazos y se cose solo: tenés un traje.',
  },
  coloso: {
    dominio: 'selva', bioma: 'volcan',
    pregunta: '¿Esa piedra está latiendo?',
    cuenta: '«Late desde antes que yo. La levantaron tres, y a los tres les pesó. No es la piedra lo que pesa: es lo que te deja hacer.»',
    reto: '«Llevala en el pecho. Tirate ocho veces contra el piso, desde bien alto, y que el piso se entere. Si aguantás, te acepta.»',
    acepta: 'Llevarme la piedra',
    como: (t) => `En el piso, mantené ${t} y soltala: es un salto enorme hacia donde mirás. En el aire, ${t} de nuevo: te tirás contra el piso.`,
    sigue: 'Saltá alto y tirate contra el piso.', sobre: 'Sobre la piedra…',
    quien: 'La piedra que late', gana: 'La piedra late al mismo tiempo que vos. Se abre, te cubre los hombros y el pecho, y no pesa nada: tenés un traje.',
  },
  centella: {
    dominio: 'escarcha', bioma: 'escarcha',
    pregunta: '¿Qué es esa vara que zumba?',
    cuenta: '«Un pararrayos. Le cayeron cien rayos y no soltó ninguno: los tiene adentro. Acá nadie la toca con las manos mojadas.»',
    reto: '«Si querés, llevala. Volá doscientos metros con ella. Los rayos no se quedan con quien tiene miedo a la altura.»',
    acepta: 'Llevarme la vara',
    como: (t) => `Un toque de ${t} tira un rayo a lo que apuntes, si ataca. Con ${t} apretada, volás hacia donde mirás.`,
    sigue: 'Mirá para arriba y volá.', sobre: 'Sobre la vara…',
    quien: 'La vara', gana: 'La vara se queda sin zumbido: lo tenés vos. Se deshace en chispas, y cada chispa es una puntada. Tenés un traje.',
  },
  armazon: {
    dominio: 'voltaje', bioma: 'prisma',
    pregunta: '¿Quién vive en esa armadura?',
    cuenta: '«Nadie, que sepamos. Se prende sola a la noche y da una vuelta. Le arreglamos los propulsores y desde entonces busca con quién salir.»',
    reto: '«Metete adentro. Volá ciento cincuenta metros y traela entera. Si te devuelve al piso de a poco, es que le caíste bien.»',
    acepta: 'Meterme en la armadura',
    como: (t) => `Un toque de ${t} tira un haz que atraviesa a todo lo que ataque en línea. Con ${t} apretada subís, y con las teclas de caminar vas para donde quieras. Las placas paran los primeros golpes y se arreglan solas.`,
    sigue: 'Subí y pasealo un rato.', sobre: 'Sobre la armadura…',
    quien: 'La armadura', gana: 'La armadura hace un ruidito que nadie le había oído. Se achica hasta tu medida, placa por placa: tenés un traje.',
  },
  baluarte: {
    dominio: 'corona', bioma: 'cerezos',
    pregunta: '¿De quién era ese escudo?',
    cuenta: '«De alguien que no quiso que le hicieran una estatua. Pidió que lo colgáramos bajo, para que cualquiera pudiera alcanzarlo. Todavía nadie se animó.»',
    reto: '«Tiralo ocho veces. No importa a qué. Un escudo así vuelve sólo a la mano de quien va a ponerse adelante de otros.»',
    acepta: 'Descolgar el escudo',
    como: (t) => `Un toque de ${t} tira el escudo: rebota entre los que ataquen y vuelve. Con ${t} apretada lo tenés en alto y para lo que venga de adelante; si además corrés, embestís.`,
    sigue: 'Tiralo y esperá que vuelva.', sobre: 'Sobre el escudo…',
    quien: 'El escudo', gana: 'El escudo volvió las ocho veces. La última trajo algo más, doblado con cuidado: tenés un traje.',
  },
  iman: {
    dominio: 'canon', bioma: 'hongos',
    pregunta: '¿Por qué se me van las monedas para ahí?',
    cuenta: '«Por la herradura. La sacamos de abajo de todo, y desde entonces no se pierde un clavo en leguas. Tampoco se encuentra una cuchara.»',
    reto: '«Llevátela, y nos hacés un favor. Juntá quince esquirlas del aire. Si te giran alrededor sin rozarte, te conocen.»',
    acepta: 'Llevarme la herradura',
    como: (t) => `Mantené ${t} y se juntan esquirlas que te giran alrededor y paran golpes. Un toque las lanza. Sin esquirlas, un toque atrae lo que esté tirado y a quien te ataque.`,
    sigue: 'Juntá esquirlas, lanzalas y juntá más.', sobre: 'Sobre la herradura…',
    quien: 'La herradura', gana: 'Las esquirlas ya no giran: esperan. Se acomodan una al lado de la otra, sin un hueco, y encajan: tenés un traje.',
  },
};
