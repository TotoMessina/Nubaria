import type { Persona } from '../../motor/tipos';
import type { Accion, Resultado } from './reglas';

/** Lo que contesta cada quien. */
const FRASES: Readonly<Record<Accion, Readonly<Record<Resultado, readonly string[]>>>> = {
  chiste: {
    encanta: ['¡Pará, que me duele la panza de reír!', 'Ese no lo conocía. ¡Se lo cuento a todos!', '¡Otro, contame otro!'],
    bien: ['Je. Está bueno.', 'Me sacaste una sonrisa, y mirá que hoy costaba.', 'Malísimo. Por eso me gusta.'],
    mal: ['No lo entendí.', 'Ese ya me lo contaste.', 'Hoy no estoy para chistes.'],
  },
  elogio: {
    encanta: ['¿En serio lo decís? Me alegraste el día.', 'Nadie me había dicho algo así.', 'Lo voy a recordar cuando me levante cruzado.'],
    bien: ['Gracias. Vos tampoco estás nada mal.', 'Bueno, uno hace lo que puede.', 'Me da un poco de vergüenza, pero gracias.'],
    mal: ['¿Y eso a qué viene? ¿Qué querés pedirme?', 'No hace falta que exageres.', 'Mmm. No sé si te creo.'],
  },
  escuchar: {
    encanta: ['Gracias por preguntar. Me hacía falta hablar con alguien.', 'Contártelo ya me saca un peso de encima.', 'Con vos se puede hablar de verdad.'],
    bien: ['Ahí andamos. Hoy el cielo ayuda.', 'Bien, tirando. ¿Y vos?', 'Con un poco de sueño, pero bien.'],
    mal: ['Prefiero no hablar de eso.', 'Bien. Nada más que contar.', 'Otro día, ¿sí?'],
  },
  jugar: {
    encanta: ['¡Te gané! Bueno, casi. ¡La revancha!', 'Hacía años que no me divertía así.', '¡Trampa! ¡Eso fue trampa! Hagámoslo de nuevo.'],
    bien: ['Piedra, papel… ¡Siempre sacás lo mismo!', 'Estuvo bueno. Me quedé sin aire.', 'Empatamos. Dejémoslo ahí.'],
    mal: ['Ahora no, tengo la cabeza en otra cosa.', 'Ya jugamos bastante por hoy.', 'No me gusta perder.'],
  },
  abrazo: {
    encanta: ['Quedate un ratito más así.', 'Justo lo que necesitaba.', '¡Qué abrazo! Me acomodaste los huesos.'],
    bien: ['Qué lindo. Gracias.', 'Bueno, bueno. Yo también te quiero.', 'Abrazás fuerte, eh.'],
    mal: ['Eh… no soy mucho de abrazos.', 'Mejor nos damos la mano.', 'Ahora no, perdoname.'],
  },
  coqueteo: {
    encanta: ['Si me seguís mirando así, me voy a olvidar de lo que iba a decir.', '¿Siempre sos así, o es sólo conmigo?', 'Me ardió la cara hasta las orejas.'],
    bien: ['Qué cosas decís.', 'Ja. Ya veo por dónde venís.', 'Puede ser que hoy me haya peinado por si pasabas.'],
    mal: ['Eso sonó mejor en tu cabeza.', 'Prefiero que seamos amigos, por ahora.', '¿Eso te funciona con alguien?'],
  },
  beso: {
    encanta: ['Podría parar el viento y ni me enteraba.', 'Otro. El último. Bueno, el penúltimo.', 'Con esto me alcanza para todo el día.'],
    bien: ['Así da gusto que vuelvas.', 'Ahora sí, buen día.', 'Tenés gusto a arándano.'],
    mal: ['Ahora no, que nos miran.', 'Primero hablemos.', 'Hoy no tengo ganas, no te enojes.'],
  },
  discutir: {
    encanta: ['¡Al fin alguien que me discute en serio! Eso lo respeto.', 'Tenés razón, y me cuesta decirlo.', 'Buena pelea. Sin rencores.'],
    bien: ['Pensá lo que quieras. Yo sé lo que vi.', 'No me grites, que te escucho perfecto.', 'Así no se puede hablar.'],
    mal: ['¡Andate! No quiero verte por hoy.', 'Eso me dolió. Te pasaste.', '¿Quién te creés que sos?'],
  },
};
const PENAS = { hambre: 'Anoche nos fuimos a dormir sin comer. Eso me tiene mal.', techo: 'No tengo dónde dormir. ¿Cómo voy a estar?', pelea: 'Me peleé con alguien y le doy vueltas todo el día.', celos: 'Me enteré de tus cosas con otra gente, y me pone mal.' } as const;
const NINOS: readonly string[] = ['¡Otra vez! ¡Otra vez!', '¡Sos lo más!', 'Cuando sea grande quiero ser como vos.'], NINOS_NO: readonly string[] = ['¡Eso es aburrido!', 'No quiero.', 'Me voy a jugar a otro lado.'];

export function respuesta(a: Accion, r: Resultado, p: Persona, sucio: number, azar: () => number = Math.random): string {
  const una = (l: readonly string[]) => l[Math.floor(azar() * l.length)]!;
  if (r === 'mal' && sucio > 0.4 && azar() < 0.7) return '¿Hace cuánto que no te bañás? Se siente desde acá.';
  if (a === 'escuchar' && p.pena && r !== 'mal') return `${PENAS[p.pena]} Gracias por escucharme.`;
  if (p.nino) return una(r === 'mal' ? NINOS_NO : NINOS);
  return una(FRASES[a][r]);
}
