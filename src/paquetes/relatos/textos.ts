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
/** En todas queda un hilo negro que nadie sabe de quién es. */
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
  voltaje: {
    titulo: 'El sueño repetido',
    retal: 'El Núcleo de Voltaje sueña siempre lo mismo, y la ciudad no puede construir nada nuevo. Alguien con buena memoria le vendría bien.',
    pregunta: 'Preguntar por lo que sueña el Núcleo',
    cuenta: ['«El Núcleo sueña y nosotros construimos lo que sueña. Hace noventa y tres noches que sueña lo mismo. Ya tenemos noventa y tres bancos iguales.»', '«Diagnóstico: quiere decir algo y nadie se lo contesta. Nosotros no podemos: ya sabemos la respuesta, y eso no es escuchar. Hace falta una visita.»'],
    acepta: 'Yo lo escucho',
    pasos: ['Preguntá en el taller cómo se le contesta', 'Repetí las luces del sueño, en el Núcleo', 'Llevá la carga de poste en poste antes de que se apague', 'Contale a la voz del Núcleo qué había al final'],
    cierra: ['«Registro nuevo. Anoche el Núcleo soñó un tobogán. No sabemos qué es un tobogán. Estamos felices.»', '«La primera lámpara no se había quemado: tenía un hilo negro cortándole el paso. No figura en ningún inventario. Eso nos dio una sensación. La estamos clasificando.»'],
  },
  selva: {
    titulo: 'La que teje',
    retal: 'En la Selva Honda vive una tejedora de ocho patas, y dejó de bajar al pueblo. Hay que ir a verla sin asustarla. Y sin que te asuste.',
    pregunta: 'Preguntar por la tejedora',
    cuenta: ['«Hay una araña que teje desde antes que yo. Los puentes, las hamacas, hasta esta manta. Cada luna bajaba a buscar fruta. Hace tres que no baja.»', '«No es mala. Es tímida, y cuando se asusta te manda de vuelta envuelta en hilo, muy prolija. Seguile el rastro y acercate como se acerca la lluvia: despacio, y quedándote.»'],
    acepta: 'Voy a buscarla',
    pasos: ['Preguntá cómo se le sigue el rastro', 'Seguí las telas que dejó entre las ramas', 'Acercate a la tejedora sin que te vea moverte', 'Contale a la Abuela Liana por qué no bajaba'],
    cierra: ['«Así que estaba tejiendo un remiendo. Y nosotros pensando que era por la fruta.»', '«Ese hilo negro que te mostró no es de bicho ni de planta. Las raíces no lo quieren tocar. Donde aparece, la tela se abre, y ella lo sabe desde antes que nadie.»'],
  },
  noche: {
    titulo: 'El vals que quedó por la mitad',
    retal: 'En Noche Larga hay una novia que espera desde hace dos siglos. El novio está cerca, pero no encuentra la puerta.',
    pregunta: 'Preguntar por el baile',
    cuenta: ['«Hace doscientos años di una fiesta. En la mitad del vals, él se acordó del anillo, dijo «ya vuelvo» y salió. La música sigue parada en ese compás.»', '«No estoy enojada. Estoy intrigada. De noche lo oigo caminar allá afuera, dando vueltas. Alguien tendría que traerlo. Con cuidado: es muy vergonzoso desde que se murió.»'],
    acepta: 'Voy a traerlo',
    pasos: ['Preguntá por el novio a quien cuida el camposanto', 'Traé al novio hasta la plaza sin darte vuelta a mirarlo', 'Ensayá el vals con él, un paso por compás', 'Avisale a la Condesa que llegó'],
    cierra: ['«¿Ensayó? ¿Doscientos años tarde, y se puso a ensayar?» La Condesa se ríe, y en toda la casa se prende una vela. «Que suba. Y que se limpie los pies.»', '«Dice que no se perdió: que alguien ató el camino con un hilo negro, y todas las vueltas daban al mismo árbol. En esta casa el negro lo elijo yo, y ese hilo no es mío.»'],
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
/** Lo que cuenta quien ayuda en cada una de las otras historias, al empezar. */
export const TALLER = ['«El sueño son luces. Cuatro colores, siempre en el mismo orden, y cada vez una más. Te las puse alrededor del Núcleo, para que las toques.»', '«Mirá primero, repetí después. Si te equivocás no explota nada. Eso lo arreglamos el martes.»'] as const;
export const BOTICA = ['«¿La tejedora? Deja telas chiquitas entre dos ramas, para no perderse ella. Las huellas de al lado apuntan a la que sigue.»', '«Cuando la veas, esto: mientras teje, está de espaldas y podés avanzar. Si se frena, frená. Si se da vuelta, ni parpadees. Y no corras, que tiene oído en las ocho rodillas.»'] as const;
export const CAMPOSANTO = ['«Ah, el novio. Anda siempre por el mismo árbol, el pobre. Es buen muchacho, pero tiene una maña: si lo mirás cuando te sigue, se muere de vergüenza. Otra vez.»', '«Pedile que venga, date vuelta y caminá. Vas a oír los pasos. Si los oís, está. Si no los oís, esperalo, pero no mires. Los faroles del camino le sirven para no empezar de cero.»'] as const;
/** Lo que pasa cuando por fin se llega. */
export const PRIMERA = ['La primera lámpara de Voltaje es de cobre y está sola, en el medio de la nada. La carga le entra de golpe, y alumbra. Un segundo. Dos.', 'Ahí ves por qué estaba apagada: un hilo negro, finito, atado alrededor del filamento. Lo desatás y se te deshace en los dedos.', 'La lámpara alumbra una vez más, muy fuerte, y el filamento se suelta entero, sin romperse. En la ciudad, todas las luces parpadean juntas. Eso, en Voltaje, es un suspiro.'] as const;
export const TEJEDORA = ['La araña es grande como vos, y tiene los ojos de alguien que durmió poco. No te ata. Levanta una pata, y espera.', 'Atrás de ella hay una tela enorme, tendida sobre un agujero en el aire. Del otro lado no hay selva: hay nada. La remienda de día, y de noche algo la vuelve a cortar.', 'Te muestra lo que encontró en el borde: un hilo negro. Después saca de su propia tela uno claro, y te lo pone en la mano.'] as const;
export const NOVIO = ['Un traje sin nadie adentro, con galera, da vueltas alrededor de un árbol. Se para. Se acomoda el moño.', '«¿Usted va para la casa? Hace un rato que la busco. Doscientos años, me parece. Voy atrás suyo, si no le molesta. Pero no me mire, que estoy impresentable.»'] as const;

export const GUIA = ['«Sentate, que esto es largo de explicar y corto de hacer. El mundo está cosido con lo que quedó de otros, y quiero encontrar a quien lo cosió. Para llamarla hace falta una hebra de cada dominio.»', '«Una hebra no se compra: te la dan cuando fuiste parte de algo. Hay lugares donde ahora mismo hace falta una mano. Te digo tres; empezá por el que quieras, y cuando termines uno te cuento otro.»'] as const;
export const HILO_NEGRO = '«¿Hilo negro, en todos esos lados? Yo no uso hilo negro, y quien cosió esto tampoco. Guardá bien esas hebras. Hay alguien descosiendo.»';
