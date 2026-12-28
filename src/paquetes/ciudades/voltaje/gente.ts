import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Dínama', 'Celda', 'Lumen', 'Óhmica', 'Anoda', 'Fibra', 'Válvula', 'Bobina', 'Pila', 'Matriz', 'Señal', 'Faradia'],
  el: ['Watt-9', 'Fusible', 'Amperio', 'Relé', 'Bit', 'Condensador', 'Pulso', 'Tornillo', 'Vatio', 'Zócalo', 'Diodo', 'Enchufe'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'la voz del Núcleo', puesto: 'consola', dice: ['Bienvenida la visita. Temperatura de la visita: tibia. Curioso.', 'El Núcleo sueña. Nosotros anotamos lo que sueña y lo construimos.', 'Una reina, al sur, quiso saber quién manda acá. Le mandé un diagrama.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Acepto materia orgánica. La miel es materia orgánica excelente.', 'Garantía: hasta que se apague.', 'Calculé el precio justo con doce decimales. Lo redondeé a mi favor.'] },
  { id: 'tabernera', ella: true, oficio: 'El Cortocircuito', puesto: 'barra', dice: ['Tengo aceite liviano, aceite pesado y té para los de carne.', 'No bebemos. Venimos por la compañía.', 'Prohibido hablar de actualizaciones en la barra.'] },
  { id: 'centinela', oficio: 'la vigilancia', ronda: ['puerta', 'corazon', 'patio'], vela: true, dice: ['Identificación recibida. Cara recibida. Podés seguir.', 'No duermo. Me apago un ratito, pero parado.', 'Objeto volador grande al este. Clasificado como: mejor no.'] },
  { id: 'centinela', ella: true, oficio: 'la vigilancia', ronda: ['corazon', 'patio', 'puerta'], vela: true, dice: ['Doy la misma vuelta desde hace once mil noches. Hoy vi un pájaro.', 'Los del castillo limpian su armadura. Nosotros somos la nuestra.', 'Todo en orden. Lo digo cada dos minutos, para que lo sepan.'] },
  { id: 'mecanica', ella: true, oficio: 'los repuestos', puesto: 'repuestos', dice: ['¿Te duele la rodilla? Traé la rodilla.', 'Guardo un tornillo de cada uno. Es lo más parecido a un álbum.', 'El cobre viene del cañón. Sin ellos no andamos, y ellos lo saben.'] },
  { id: 'locutor', oficio: 'la emisora', puesto: 'emisora', dice: ['Estás en el aire. Todos estamos un poco en el aire.', 'De noche transmito para los otros mundos. Contesta uno, en papel.', 'Pronóstico: metal, con momentos de más metal.'] },
  { id: 'jardinera', ella: true, oficio: 'el último jardín', puesto: 'jardin', dice: ['Esto es un árbol. No tiene manual. Igual funciona.', 'Le hablo a las plantas. En su idioma, que es callarse.', 'Traje la tierra del otro lado de la costura, en las manos.'] },
  { id: 'pantalla', oficio: 'los carteles', ronda: ['corazon', 'taberna', 'puerta'], dice: ['El cartel dice «rayo». Los renglones de abajo son poesía.', 'Mi cara cambia según el día. Hoy es un día de cara redonda.', 'Rosa para entrar, celeste para salir. O al revés. Es lindo igual.'] },
  { id: 'chispa', oficio: 'jugar', nino: true, ronda: ['corazon', 'patio', 'taberna'], dice: ['¡Bip! Eso es hola. ¡Bip bip! Eso es mancha.', 'Me armaron el martes. Ya sé contar hasta el jueves.', '¿Vos te cargás comiendo? ¡Qué trabajo!'] },
  { id: 'chispa', ella: true, oficio: 'jugar', nino: true, ronda: ['patio', 'corazon', 'puerta'], dice: ['Corro más rápido que mi sombra. Es que tengo cuatro, por las luces.', 'La jardinera me dejó tocar una hoja. No tenía botón.', 'De grande quiero ser torre.'] },
  { id: 'vecino', oficio: 'los cables', ronda: ['patio', 'taberna', 'corazon'], dice: ['El suelo zumba en re menor. Afiné todo a eso.', 'Si se corta la luz, no te asustes. Si no se corta, tampoco.', 'Hay dos cables rojos. Uno es el que no es.'] },
  { id: 'vecina', ella: true, oficio: 'la limpieza de cristales', ronda: ['corazon', 'puerta', 'taberna'], dice: ['Desde arriba se ven ocho mundos y ninguna manera de ordenarlos.', 'El vidrio de acá se prende solo cuando alguien piensa adentro.', 'Me gusta la lluvia. Es la única que me ayuda.'] },
];
