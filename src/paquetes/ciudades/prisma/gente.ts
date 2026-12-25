import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Vega', 'Alnair', 'Celeste', 'Duna', 'Nadira', 'Selene', 'Zafira', 'Aurora', 'Mira', 'Cénit', 'Estela', 'Amira', 'Leda', 'Noche', 'Azul', 'Venus', 'Mediana', 'Capela', 'Danae', 'Luz'],
  el: ['Altair', 'Rigel', 'Cosme', 'Nadir', 'Orión', 'Siroco', 'Tadeo', 'Zahír', 'Eclipso', 'Médano', 'Deneb', 'Arcturo', 'Galileo', 'Omar', 'Plinio', 'Simún', 'Solano', 'Tauro', 'Elio', 'Cometa'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', ella: true, oficio: 'la dirección del observatorio', puesto: 'corazon', dice: ['El cielo no se equivoca. Nosotros sí, pero con muchísimos decimales.', 'Avisamos. Que quede claro. Nosotros avisamos.', 'Son las sombra y cuarto.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Te lo dejo a mitad de precio, según un cálculo que no pienso explicarte.', 'El vidrio viaja mal y se vende bien. Como mi hermano.', 'Los astros dicen que hoy comprás algo.'] },
  { id: 'calculista', oficio: 'los números', puesto: 'calculo', dice: ['Dos más dos es cuatro, salvo los martes, que hay viento.', 'Rehíce la cuenta de la bruma once veces. Siempre da bien. Eso es lo que me preocupa.', 'No me interrumpas, que llevo setecientos doce. Bueno. Uno, dos...'] },
  { id: 'tabernera', ella: true, oficio: 'La Media Luna', puesto: 'barra', dice: ['Té frío, té caliente o té olvidado. Ése sale solo.', 'Acá todos brindan por haber tenido razón. Es un brindis triste.', 'Los astrónomos comen a la una de la mañana. Cobro recargo.'] },
  { id: 'velador', ella: true, oficio: 'mirar de noche', ronda: ['mira', 'terraza', 'corazon'], vela: true, dice: ['Duermo de día, como las estrellas.', 'Si ves una luz que se mueve, no pidas nada: es Tadeo con el farol.', 'La bruma sube medio dedo por año. Lo mido cada noche.'] },
  { id: 'vidriero', oficio: 'el vidrio', puesto: 'horno', dice: ['La arena se acuerda de que fue piedra. El vidrio, de que fue arena.', 'No se sopla fuerte: se sopla largo.', 'Cada lente que hago ve un poquito más lejos que yo.'] },
  { id: 'pulidora', ella: true, oficio: 'las lentes', puesto: 'pulido', dice: ['Tres semanas para pulirla y un segundo para dejarle el dedo marcado.', 'Los espejos de la sala giran suave. Los engraso yo, aunque nadie los use.', 'Si te ves más linda en éste, está mal pulido.'] },
  { id: 'cartero', oficio: 'el correo', ronda: ['corazon', 'puerta', 'taberna'], dice: ['Llevo cartas a todos lados. Al norte, ninguna. Ni una en toda mi vida. Raro, ¿no?', 'Mi abuelo también era cartero. Decía que el peor trabajo es esperar una carta que nadie te da.', '¿Tenés algo para mandar? Lo que sea. Una lista del mercado.'] },
  { id: 'maestro', oficio: 'la escuela', puesto: 'escuela', dice: ['Primero enseño a mirar, después a contar y recién al final a hablar.', 'Pregunta de hoy: si todos sabían, ¿quién dijo algo?', 'Los chicos hacen las cuentas más rápido. No tienen miedo de que den mal.'] },
  { id: 'jardinera', ella: true, oficio: 'las terrazas', ronda: ['terraza', 'corazon'], dice: ['Una palmera tarda veinte años. Por suerte acá sobra quien haga la cuenta.', 'El agua sube con bomba y baja sola. Como todo.', 'En la terraza de arriba el aire huele a sal. La bruma, digo yo.'] },
  { id: 'velador', oficio: 'mirar de noche', ronda: ['terraza', 'mira', 'puerta'], vela: true, dice: ['Anoto todo lo que brilla. Ayer anoté a un gato.', 'Antes se veían cinco faros desde acá arriba. Los tengo dibujados.', 'Lo mejor de la noche es que nadie te pregunta la hora.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['terraza', 'corazon'], dice: ['¡Desde la cascada se ve hasta el revés de las nubes!', 'Jugamos a hacer rebotar el sol con los espejos. El que encandila al maestro, gana.', 'La puerta rosa no abre porque le falta luz. Me lo dijo la puerta.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['corazon', 'taberna'], dice: ['De grande voy a ser cometa.', 'Mi estrella es ésa. No, ésa. La que se corrió.', 'Metí una carta en el buzón para la isla de la nieve. El cartero lloró.'] },
  { id: 'cartografa', ella: true, oficio: 'los mapas', puesto: 'mapas', dice: ['Este mapa tiene noventa años. Mirá cuánta isla había abajo.', 'Pinto de gris lo que tapó la bruma. Cada vez compro más gris.', 'Un mapa es una carta para alguien que se va a perder.'] },
  { id: 'vecino', oficio: 'los relojes', ronda: ['taberna', 'corazon'], dice: ['El de sol no anda de noche y el de arena no anda si te olvidás. El perfecto sería una suegra.', 'Mi reloj atrasa un minuto por año. Lo quiero igual.', 'A esta ciudad le sobra puntualidad y le falta gente a quien esperar.'] },
  { id: 'vecina', ella: true, oficio: 'los azulejos', ronda: ['corazon', 'terraza', 'taberna'], dice: ['Cada azulejo lleva una falla puesta a propósito. Bueno, casi siempre a propósito.', 'El turquesa sale con hongo molido. No preguntes cómo lo supimos.', 'De chica conté todas las estrellas del techo de la sala. Están apagadas, por eso fue fácil.'] },
];
