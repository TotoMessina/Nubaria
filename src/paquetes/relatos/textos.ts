import type { Con } from './reglas';

export interface Relato {
  titulo: string;
  /** Cómo la ofrece Retal. */
  retal: string;
  /** Con qué se le pregunta a quien manda ahí, y lo que contesta. */
  pregunta: string;
  cuenta: readonly string[];
  acepta: string;
  /** Lo que va en las notas, un renglón por paso, del 1 al 4. */
  pasos: readonly [string, string, string, string];
  /** Lo que se dice al terminar, antes de la hebra. */
  cierra: readonly string[];
}
/** En las tres queda un hilo negro que nadie sabe de quién es. */
export const RELATOS: Readonly<Record<Con, Relato>> = {
  corona: {
    titulo: 'El estandarte de las tres hermanas',
    retal: 'La Corona tiene un estandarte en pedazos y tres versiones de quién tuvo la culpa. Hay que escuchar a todos.',
    pregunta: 'Preguntar por el primer estandarte',
    cuenta: ['«Lo bordaron tres hermanas que no se hablaban: Alda la corona, Berta la espada, Clara la espiga. El día que lo bajaron para lavarlo se lo repartieron, y nadie se acuerda de cómo iba.»', '«Los tres paños están acá, en la ciudad, y quien tiene cada uno jura que su versión es la buena. Escuchalos, juntalos y decime en qué orden van. Un reino no puede tener la bandera al revés.»'],
    acepta: 'Voy a escuchar las tres versiones',
    pasos: ['Escuchá a quienes guardan los paños', 'Decile a la reina en qué orden van los paños', 'Izá el estandarte en lo alto, entre ráfaga y ráfaga', 'Contale a la reina que ya está arriba'],
    cierra: ['«Lo vi desde el trono. Hacía tres reinas que no se veía entero.»', '«Una cosa más. Los paños no se soltaron solos: alguien los descosió con cuidado, y dejó un hilo negro en la costura. Acá no hay hilo negro.»'],
  },
  canon: {
    titulo: 'El tren que nunca llegó',
    retal: 'En Cañón Rojo esperan un tren desde antes de que hubiera pueblo. Alguien tendría que ir a ver por qué tarda.',
    pregunta: 'Preguntar por el tren',
    cuenta: ['«El primer tren salió hace muchísimo. El guarda se paró en el andén con su gorra, y ahí se quedó, esperando. Nunca llegó, y nunca avisaron.»', '«Pero esta semana el telégrafo empezó a sonar solo, siempre lo mismo. Si es lo que creo, hay que prender la máquina de la plaza: con su silbato encuentran la estación hasta en la bruma.»'],
    acepta: 'Voy a oír ese mensaje',
    pasos: ['Descifrá el mensaje del telégrafo', 'Encontrá las piezas de la locomotora', 'Sostené la presión de la caldera en la plaza', 'Contale a la jefa de estación lo del tren'],
    cierra: ['«Vino. Tarde, vacío y de humo, pero vino. Voy a tener que corregir el horario.»', '«Así que tenía el freno atado con un hilo negro. Acá usamos alambre. Alguien no quería que llegara a ningún lado.»'],
  },
  tinta: {
    titulo: 'Había una vez',
    retal: 'A Doña Viñeta se le escapó el principio de un cuento. Se metió en un dibujo, y hay que ir a buscarlo adentro.',
    pregunta: 'Preguntar por el cuento sin principio',
    cuenta: ['«Tengo un cuento buenísimo y no lo puedo contar. Se le fueron las tres primeras palabras: había, una, vez. Se escaparon adentro del dibujo, cada una a un cuadrito.»', '«Yo no entro, porque ya soy un dibujo y me quedaría a vivir. Vos tenés el tamaño justo. Eso sí, hace falta tinta fresca para abrir la hoja.»'],
    acepta: 'Voy a buscar la tinta',
    pasos: ['Conseguí un frasco de tinta fresca', 'Entrá en el dibujo y juntá las tres palabras', 'Entrá en el dibujo y juntá las tres palabras', 'Contale a Doña Viñeta cómo sigue el cuento'],
    cierra: ['«Queda perfecto. Mal, pero perfecto.»', '«¿Y la goma? Yo no dibujé ninguna goma. Mirá, dejó un hilo negro en el margen. Alguien quería que esto no empezara nunca.»'],
  },
};

/** Lo que dice cada quien al dar su paño, antes de su versión. */
export const PANOS = ['«¿El paño? Lo tengo, y bien guardado. Llevatelo, pero antes escuchá cómo fue de verdad.»', '«Mi abuela me lo dejó con una advertencia: no discutas con los otros dos. Discuto igual.»', '«Los demás te van a decir cualquier cosa. Yo también, pero la mía es cierta.»'] as const;
export const PIEZAS = [
  { nombre: 'La biela', detalle: 'Cayó del lado de afuera de la muralla', halla: 'Encontraste la biela. Pesa como si todavía empujara.' },
  { nombre: 'La válvula', detalle: 'Quedó tirada entre las rocas', halla: 'Encontraste la válvula. Tiene arena en todos lados, como corresponde.' },
  { nombre: 'El silbato', detalle: 'Está por esta zona: seguí el sonido', halla: 'Encontraste el silbato. Estaba sonando bajito, por las dudas.' },
] as const;
export const VAGON = ['El vagón está vacío. Los asientos, puestos para gente que nunca subió.', 'En el freno hay un hilo negro, atado con muchas vueltas. Lo cortás, y el tren suelta un suspiro largo de vapor.', 'En el último asiento hay una gorra de guarda. Es igual a la que está colgada en la estación.'] as const;
/** Cómo puede seguir el cuento. */
export const FINALES = [
  { texto: 'Había una vez alguien que cosía', dice: '«Alguien que cosía… pedazos de mundos. Mirá vos. ¿De dónde me suena?»' },
  { texto: 'Había una vez una puerta sin pared', dice: '«Y del otro lado, otra puerta. ¡Es una de enredos! Me encanta.»' },
  { texto: 'Había una vez, y todavía hay', dice: '«Todavía hay. Eso es hacer trampa, y es lo más lindo que escuché esta semana.»' },
] as const;
export const GUIA = ['«Sentate, que esto es largo de explicar y corto de hacer. El mundo está cosido con lo que quedó de otros, y quiero encontrar a quien lo cosió. Para llamarla hace falta una hebra de cada dominio.»', '«Una hebra no se compra: te la dan cuando fuiste parte de algo. Hay tres lugares donde ahora mismo hace falta una mano. Empezá por el que quieras, que los otros esperan.»'] as const;
export const HILO_NEGRO = '«¿Hilo negro, en los tres lados? Yo no uso hilo negro, y quien cosió esto tampoco. Guardá bien esas hebras. Hay alguien descosiendo.»';
