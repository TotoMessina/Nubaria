import type { Caracter } from '../trato/reglas';
import { consejo, mejor, peor, type Cuentas, type Nota, type Parte } from './reglas';

/** Lo primero que se dice al entrar, según el nivel de la casa. */
const ENTRA: readonly (readonly string[])[] = [
  ['Bueno… techo tenés.', '¿Acá vivís? Digo, qué práctico todo.'],
  ['Sencilla, pero se está bien.', 'Va tomando forma tu casa.', 'Me gusta, tiene lo justo.'],
  ['¡Qué linda te quedó!', 'Da gusto entrar acá.', 'Se nota que le ponés cariño.'],
  ['¡Pero qué hermosura de casa!', 'Me quedaría a vivir acá.', 'La mía parece un gallinero al lado de esta.'],
  ['No tengo palabras. Es de ensueño.', '¡En todo el cielo no hay una casa así!', 'Voy a venir todos los días, te aviso.'],
];
const PROPIAS: Partial<Record<Caracter, readonly (readonly string[])[]>> = {
  grunon: [['Un chiflete, esto.'], ['He visto peores.', 'Mientras no se llueva…'], ['No está mal. Y eso que no regalo elogios.'], ['Está bien. Muy bien. No me hagas repetirlo.'], ['No le encuentro ningún defecto. Me fastidia un poco.']],
  timido: [['Permiso… ¿acá es?'], ['Es… acogedora.'], ['Qué linda. Me siento en paz acá.'], ['Es hermosa. ¿Puedo quedarme un ratito?'], ['Nunca estuve en un lugar así. Gracias por abrirme.']],
};
const GUSTA: Record<Parte, readonly string[]> = {
  tamano: ['¡Cuánto lugar! Acá se puede bailar.', 'Entra el pueblo entero.'],
  luz: ['Qué bien entra la luz.', 'Se ve todo clarito, da alegría.'],
  muebles: ['No te falta nada, tenés de todo.', 'Con estos muebles da ganas de quedarse.'],
  adornos: ['Cada cosita que mirás es linda.', 'Tenés muy buen gusto para los adornos.'],
};
/** Lo que se comenta después, mirando algo de la casa. */
const DE_ALGO: Record<string, readonly string[]> = {
  mesa: ['Linda mesa. Un día podríamos comer todos juntos.'], fuego: ['Qué lindo el fuego. Me quedaría mirándolo toda la tarde.'], libros: ['¿Me prestás un libro? Te lo devuelvo. Creo.'],
  sillon: ['Ese sillón me está llamando.'], tina: ['¡Tenés tina! Yo me baño con un balde.'], musica: ['¿Tocás algo? Me encantaría escuchar.'], juegos: ['Un día te desafío a una partida.'],
  cofre: ['No pregunto qué guardás ahí. Pero me muero por saber.'], alfombra: ['Me limpié los pies antes de pisar la alfombra, eh.'], cuadro: ['¿Quién pintó ese cuadro? Tiene algo.'],
  planta: ['La planta está contenta. Se le nota.'], farol: ['Qué cálidos son esos faroles.'], silla: ['Qué cómoda la silla. Me vino bien sentarme.'], lavamanos: ['¡Hasta para lavarse las manos hay!'],
};
const CHAU: readonly string[] = ['Bueno, me voy yendo. ¡Gracias por todo!', 'Se me hizo tarde. ¡Qué lindo rato!', 'Me voy, pero vuelvo.', 'La próxima vez venís vos a la mía.'];
const de = <T>(l: readonly T[], azar: () => number): T => l[Math.floor(azar() * l.length)]!;

export function alEntrar(n: Nota, c: Caracter, azar: () => number = Math.random): string {
  const propia = PROPIAS[c]?.[n.nivel];
  return `${de(propia && azar() < 0.7 ? propia : ENTRA[n.nivel]!, azar)} ${n.partes[mejor(n)] >= 12 && c !== 'timido' ? de(GUSTA[mejor(n)], azar) : ''}`.trim();
}
/** Un comentario sobre algo que hay, o sobre lo que falta. */
export function alMirar(c: Cuentas, n: Nota, existe: (id: string) => boolean, azar: () => number = Math.random): string {
  const algo = [...c.muebles, ...c.adornos].filter((x) => DE_ALGO[x]), falta = consejo(c, n, existe);
  if (falta && (!algo.length || (n.partes[peor(n)] < 12 && azar() < 0.6))) return `¿Sabés qué le vendría bien? ${falta.replace(/^./, (x) => x.toUpperCase())}.`;
  return algo.length ? de(DE_ALGO[de(algo, azar)]!, azar) : 'Se está muy bien acá.';
}
export const alIrse = (azar: () => number = Math.random): string => de(CHAU, azar);
