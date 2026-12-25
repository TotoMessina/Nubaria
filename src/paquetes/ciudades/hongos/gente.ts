import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Amanita', 'Trufa', 'Umbra', 'Nisca', 'Perla', 'Boleta', 'Tierna', 'Ocra', 'Lenta', 'Murmura', 'Penumbra', 'Greda', 'Espora', 'Muda', 'Turba', 'Ciruela', 'Alba', 'Silenia', 'Lluvia', 'Mina'],
  el: ['Boleto', 'Níscalo', 'Topo', 'Humus', 'Cepo', 'Rebozo', 'Sordo', 'Barro', 'Hondo', 'Gírgola', 'Grillo', 'Musgoso', 'Pardo', 'Tizón', 'Rocío', 'Terrón', 'Quedo', 'Lampiño', 'Cobre', 'Portobelo'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'la escucha', puesto: 'corazon', dice: ['Shh. Ahora. ¿Lo sentiste? En los pies, no en las orejas.', 'Se escucha mejor descalza y con la boca cerrada.', 'Hay tres silencios distintos. Uno solo es silencio.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Hablá bajito. Acá los precios suben con el volumen.', 'Un barril de los nuestros no gotea ni aunque lo insultes.', 'Me gusta la gente de afuera. Pisa fuerte, pero paga.'] },
  { id: 'escriba', oficio: 'el cuaderno de los ruidos', puesto: 'cuaderno', dice: ['Anotamos cada golpe desde hace noventa años. Se nos acabó el papel dos veces.', 'Raya larga, golpe fuerte. Raya corta, golpe flojo. Mancha, me quedé dormido.', 'Mi abuelo empezó este cuaderno. La primera hoja la arrancó él mismo. Nunca dijo por qué.'] },
  { id: 'tabernera', ella: true, oficio: 'El Sombrero Viejo', puesto: 'barra', dice: ['Sopa de hongos, guiso de hongos o hongos. Hoy hay de todo.', 'Los vasos tiemblan un poquito cada tanto. No es el pulso.', 'A la tarde se canta. Bajito, pero se canta.'] },
  { id: 'tamborero', oficio: 'los tambores', puesto: 'taller', dice: ['El parche se estira de noche, cuando la tierra está quieta.', 'El tambor grande no se toca. Bueno, no se tocaba.', 'Un tambor no hace ruido: hace lugar para el ruido.'] },
  { id: 'farolero', oficio: 'los faroles', ronda: ['puerta', 'oido', 'corazon'], vela: true, dice: ['Prendo cuarenta luces cada noche. Antes, los hongos azules lo hacían solos.', 'Abajo es siempre de noche. Arriba, sólo la mitad.', 'Conozco cada galería por el eco. Probá con los ojos cerrados.'] },
  { id: 'farolero', oficio: 'los faroles', ronda: ['corazon', 'taberna', 'boca'], vela: true, dice: ['De noche el golpe se oye más. Uno se acostumbra. Mentira.', 'Si se apaga un farol abajo, no corras. Contá hasta diez, y ahí corré.', 'Mi turno termina cuando cantan los que se levantan contentos.'] },
  { id: 'criadora', ella: true, oficio: 'el criadero', puesto: 'cultivo', dice: ['Los hongos crecen con sombra, humedad y conversación.', 'Los azules no quieren crecer. Les hablo, les canto, y duermen igual.', 'Ése no se come. Ése tampoco. Ése, una sola vez.'] },
  { id: 'bodeguero', oficio: 'la bodega', puesto: 'bodega', dice: ['Seis meses quieto, en lo oscuro. El barril, digo.', 'Cavamos la bodega donde menos se oye. El vino se asusta.', 'Cada barril tiene nombre. Ése es Ernesto.'] },
  { id: 'tintorera', ella: true, oficio: 'la tintorería', puesto: 'tina', dice: ['Rojo de baya, violeta de cristal molido, y el verde es un secreto.', 'Acá cada familia pinta su sombrero. Así nadie se equivoca de casa a la noche.', 'Tengo las manos violetas desde los nueve años.'] },
  { id: 'destilador', oficio: 'el rocío', puesto: 'alambique', dice: ['Junto el rocío de los sombreros antes de que salga el sol. Es lo más limpio que hay.', 'Una gota para la voz, dos para el sueño. Tres, y mañana no te acordás de mí.', 'El rocío de este año sabe a bruma. Antes no.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['corazon', 'boca', 'tambor'], dice: ['¡En el sombrero rojo se salta más alto! Ya los probé todos.', 'Una vez golpeé la pared de cera y del otro lado me contestaron.', 'El que late es un gigante que tiene hipo. Me lo dijo mi hermano.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['tambor', 'taberna', 'puerta'], dice: ['Le dije a mi hermana que es un gigante con hipo. Se la creyó.', 'Jugamos a las escondidas en las galerías. Todavía no encontramos a Tito.', 'Pum, pum, pum... pum. ¿Ves? Siempre igual.'] },
  { id: 'cavadora', ella: true, oficio: 'las galerías', ronda: ['tambor', 'oido', 'boca'], dice: ['Se cava con cuchara. La pala asusta a la tierra.', 'Cada galería tiene dos salidas. O una salida y una muy buena excusa.', 'Hay una tapia de cera que no puse yo. Y yo puse todas.'] },
  { id: 'vecino', oficio: 'los sombreros', ronda: ['taberna', 'corazon', 'boca'], dice: ['Un buen sombrero dura cincuenta años. La casa, lo que dure el sombrero.', 'Cuando llueve, el pueblo entero suena como un tambor. Es lindo.', 'A mi casa le salió un hongo en el techo. No sé si sacarlo o cobrarle.'] },
  { id: 'vecina', ella: true, oficio: 'las mantas', ronda: ['corazon', 'taberna', 'tambor'], dice: ['Dormimos abajo cuando hace frío y arriba cuando hace miedo.', 'De chica le ponía la oreja al piso para dormirme. Es como un corazón.', 'Vos hablás muy fuerte. No te preocupes, ya se te va a ir.'] },
];
