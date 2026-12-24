import type { Clase, Mision } from './reglas';

/** Con qué palabras se cuenta cada clase. `n` es el nombre de quien se perdió o del pueblo que recibe. */
interface Texto { titulo(n: string): string; pide(n: string): string; hacer(n: string): string; contar(n: string): string; opcion(n: string): string }
export const TEXTOS: Record<Clase, Texto> = {
  perdido: {
    titulo: (n) => `Buscar a ${n}`,
    pide: (n) => `${n} salió a juntar leña hace dos días y no volvió. Creemos que está en una isla, pero no sabemos en qué parte. Llevale algo de comer: debe tener hambre.`,
    hacer: (n) => `Encontrar a ${n} y darle de comer`,
    contar: (n) => `¡${n} ya está en casa! Llegó contando que apareciste justo a tiempo. No sabemos cómo agradecerte.`,
    opcion: (n) => `Contar que encontraste a ${n}`,
  },
  paquete: {
    titulo: (n) => `Un paquete para ${n}`,
    pide: (n) => `Tenemos un paquete para la gente de ${n} y ningún barco va para allá. ¿Se lo llevás? Te pagan al recibirlo.`,
    hacer: (n) => `Entregar el paquete en ${n}`,
    contar: () => '¡Llegó! Lo esperábamos hace semanas. Gracias por traerlo hasta acá.',
    opcion: () => 'Entregar el paquete',
  },
  cumbre: {
    titulo: () => 'La flor de la cumbre',
    pide: () => 'En lo más alto de una montaña crece una flor azul que no se marchita. Queremos una para la plaza, pero ya nadie se anima a subir.',
    hacer: () => 'Juntar la flor en la cumbre',
    contar: () => 'Es más linda de lo que contaban. Todo el pueblo va a pasar a verla.',
    opcion: () => 'Entregar la flor de la cumbre',
  },
  cueva: {
    titulo: () => 'El medallón perdido',
    pide: () => 'Mi abuelo perdió su medallón en el fondo de una cueva, escapando de una araña. Lo que marcamos es la entrada. Llevá lámparas.',
    hacer: () => 'Encontrar el medallón en el fondo de la cueva',
    contar: () => '¡Es este! Todavía tiene su nombre grabado. No pensé que lo iba a volver a ver.',
    opcion: () => 'Entregar el medallón',
  },
  explorar: {
    titulo: () => 'Algo raro en la bruma',
    pide: () => 'Cuando aclara se ve una construcción que nadie reconoce, flotando sola. ¿Te acercás a mirar y nos contás qué es? Con cuidado: puede no estar vacía.',
    hacer: () => 'Acercarte a la construcción',
    contar: () => 'Así que era eso. Les vamos a decir a los chicos que no se acerquen. Gracias por ir.',
    opcion: () => 'Contar lo que viste',
  },
  refugio: {
    titulo: () => 'El refugio de la montaña',
    pide: () => 'Arriba en la montaña hay un refugio que hicieron nuestros abuelos. Hace mucho que nadie sube. ¿Te fijás si sigue en pie? Llevá abrigo: en lo alto hace frío.',
    hacer: () => 'Subir hasta el refugio',
    contar: () => '¡Sigue en pie! Entonces el invierno que viene volvemos a subir. Gracias por ir hasta allá.',
    opcion: () => 'Contar cómo está el refugio',
  },
};
/** Lo que se está buscando, para el cartel. */
export const COSA: Partial<Record<Clase, string>> = { cumbre: 'Flor de la cumbre', cueva: 'Medallón perdido' };
export const esCosa = (m: Mision): boolean => !!COSA[m.clase];
