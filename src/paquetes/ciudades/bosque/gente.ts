import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Nara', 'Selva', 'Olmeda', 'Tilia', 'Hiedra', 'Alisa', 'Malva', 'Retama', 'Brisa', 'Yara', 'Salvia', 'Melisa', 'Nogalia', 'Clemátide', 'Ruda', 'Acacia', 'Jara', 'Menta', 'Lavanda', 'Amapola'],
  el: ['Fresno', 'Aliso', 'Roble', 'Enebro', 'Tomillo', 'Lauro', 'Cedro', 'Abedul', 'Tejo', 'Almendro', 'Quebracho', 'Sauce', 'Ceibo', 'Musgo', 'Arce', 'Romero', 'Boj', 'Helecho', 'Espino', 'Saúco'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'el cuidado del Abuelo', puesto: 'corazon', dice: ['Al Abuelo se lo saluda al llegar y al irse. No contesta, pero se nota.', 'De este lado todavía da hojas. Del otro hace años que cruje.', 'Pisá tranquilo. Estos tablados aguantaron tormentas peores que vos.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Todo lo que ves subió por esa escalera. En mi espalda.', 'Acá no se vende madera de árbol sano. Preguntá de nuevo y no se vende nada.', 'Un buen trato es como una buena rama: se dobla y no se parte.'] },
  { id: 'lector', oficio: 'la lectura de los años', puesto: 'anillos', dice: ['Un anillo por año. El ancho dice cuánto bebió; el color, qué cosa.', 'La gente se olvida. La madera, no.', 'Tengo rodajas de árboles que cayeron antes de que hubiera puentes.'] },
  { id: 'tabernera', ella: true, oficio: 'La Bellota Tibia', puesto: 'barra', dice: ['Hidromiel, pan de bellota y nada de saltar sobre las tablas.', 'Si el piso se mueve, es el viento. Casi siempre.', 'A la tarde se llena. Los que viven más lejos traen soga y se quedan a dormir.'] },
  { id: 'boticaria', ella: true, oficio: 'la botica', puesto: 'hierbas', dice: ['Para la tos, corteza de sauce. Para la pena, también, pero más.', 'Le puse emplastos al Abuelo en cada nudo. No es la corteza lo que le duele.', 'No toques las macetas de la izquierda. Ni las huelas.'] },
  { id: 'tallador', oficio: 'el taller de arcos', puesto: 'talla', dice: ['Un arco se escucha antes de tallarlo. Golpeás la rama y te dice.', 'Las campanillas de la entrada las hizo mi abuelo. Cada una tiene su voz.', 'Trabajo sólo con lo que el viento tira. Alcanza y sobra.'] },
  { id: 'guardia', oficio: 'la guardia de las copas', ronda: ['puerta', 'nudo', 'corazon'], vela: true, dice: ['Desde arriba se ve venir a cualquiera. Desde abajo, a nadie.', 'De noche camino descalzo, para oír las tablas.', 'Si se corta un puente, se silba tres veces.'] },
  { id: 'guardia', oficio: 'la guardia de las copas', ronda: ['consejo', 'taberna', 'corazon'], vela: true, dice: ['Las flores se prenden solas al caer el sol. Yo nomás las cuento.', 'Nunca se cayó nadie. Bueno, uno. Cayó sobre hojas.', 'Me gusta el turno de la noche: es cuando más habla el árbol.'] },
  { id: 'tejedora', ella: true, oficio: 'las sogas', puesto: 'telar', dice: ['Tres hebras de corteza, una de lana. Con eso cuelga una ciudad.', 'Cada puente se cambia cada siete años. Cada nudo lo reviso yo.', 'El verde sale de la ortiga. Sí, pica. Sí, siempre.'] },
  { id: 'jardinero', oficio: 'el vivero', puesto: 'vivero', dice: ['Acá crían los que mañana van a sostener las casas.', 'Planté doscientas bellotas del Abuelo. No prendió ninguna.', 'Un árbol joven necesita sombra, agua y que no lo apuren.'] },
  { id: 'apicultora', ella: true, oficio: 'los panales', puesto: 'panal', dice: ['Si zumban agudo, hay flores. Si zumban grave, hay visitas.', 'La cera sella todo: barriles, techos y promesas.', 'Este año las abejas no quisieron las flores del Abuelo. Eso no me gusta.'] },
  { id: 'vigia', oficio: 'el mirador', puesto: 'mirador', dice: ['Mi trabajo es mirar lejos y gritar poco.', 'En los días claros se ve la muralla del norte. Y el humo de su plaza.', 'Las cosas de abajo se ven chiquitas. Las preocupaciones también.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'consejo', 'nudo'], dice: ['¡Yo cruzo el puente largo con los ojos cerrados! Casi.', 'Abajo de la escalera hay una puerta de raíces. A mí me contó mi primo.', '¿Te sabés la canción de las campanillas? Yo la mitad.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['taberna', 'corazon', 'puerta'], dice: ['Colecciono hojas secas. Tengo un montón, y cada año más.', 'De grande voy a ser pájaro.', 'Si tirás una bellota desde el mirador, tarda cuatro segundos.'] },
  { id: 'puentera', ella: true, oficio: 'los puentes', ronda: ['consejo', 'nudo', 'corazon'], dice: ['Un puente no une dos casas. Une a los que viven adentro.', 'No mires abajo. O mirá, que es lindo.', 'Medio paso y descanso, medio paso y descanso. Así se sube todo.'] },
  { id: 'vecino', oficio: 'los techos', ronda: ['taberna', 'consejo', 'corazon'], dice: ['Techo en punta, para que las hojas sigan de largo.', 'Antes barríamos hojas en otoño. Ahora, todo el año.', 'Nací en este tablado. En ése de ahí, no; en el de atrás.'] },
  { id: 'vecina', ella: true, oficio: 'las conservas', ronda: ['taberna', 'corazon', 'consejo'], dice: ['Arándanos, bellotas y paciencia. Dura todo el invierno.', 'En La Ronda habla el que tiene la palabra, y la palabra va dando la vuelta.', 'Cuando era chica, la sombra del Abuelo llegaba hasta la otra orilla.'] },
];
