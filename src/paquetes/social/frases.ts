import { EXAGERA, type Chisme, type Final, type No, type Tema } from './reglas';

/** Cada tema, dicho a quien juega y dicho entre vecinos; después, lo mismo ya exagerado. `{}` es la otra persona. */
const TEMAS: Readonly<Record<Tema, readonly [vos: string, entre: string, vosMas: string, entreMas: string]>> = {
  coqueteo: ['andás a las miraditas con {}', 'anda a las miraditas con {}', 'vos y {} ya eligieron nombre para el barco', 'con {} ya eligieron nombre para el barco'],
  beso: ['te vieron a los besos con {}', 'anda a los besos con {}', 'con {} se casan el mes que viene', 'con {} se casa el mes que viene'],
  cita: ['saliste con {}', 'salió con {}', '{} y vos se escaparon juntos a otra isla', 'con {} se escaparon juntos a otra isla'],
  abrazo: ['con {} se abrazan en plena calle', 'con {} se abraza en plena calle', 'vos y {} lloraron en un abrazo de una hora', 'con {} lloraron en un abrazo de una hora'],
  discutir: ['te agarraste a los gritos con {}', 'se agarró a los gritos con {}', 'le tiraste un balde de agua a {}', 'le tiró un balde de agua a {}'],
  regalar: ['le llevaste un regalo a {}', 'le llevó un regalo a {}', 'le regalaste un cofre lleno a {}', 'le regaló un cofre lleno a {}'],
  comida: ['invitaste a comer a {}', 'invitó a comer a {}', 'le cocinaste nueve platos a {}', 'le cocinó nueve platos a {}'],
  fiesta: ['hiciste flor de fiesta en tu casa', 'hizo flor de fiesta en su casa', 'en tu fiesta bailó hasta el techo', 'en su fiesta bailó hasta el techo'],
  casa: ['tu casa quedó preciosa', 'le quedó preciosa la casa', 'tenés una casa con picaportes de oro', 'tiene una casa con picaportes de oro'],
  cueva: ['bajaste a una cueva y volviste con el tesoro', 'bajó a una cueva y volvió con el tesoro', 'peleaste con veinte arañas a oscuras', 'peleó con veinte arañas a oscuras'],
  faro: ['encendiste un faro', 'encendió un faro', 'prendiste el sol de un soplido', 'prendió el sol de un soplido'],
  cofre: ['encontraste un cofre perdido', 'encontró un cofre perdido', 'encontraste un barco entero lleno de oro', 'encontró un barco entero lleno de oro'],
};
const texto = (c: Pick<Chisme, 'tema' | 'nombre'>, saltos: number, entre: boolean): string => TEMAS[c.tema][(saltos >= EXAGERA ? 2 : 0) + (entre ? 1 : 0)]!.replace('{}', c.nombre || 'alguien');
const una = <T>(l: readonly T[], azar: () => number): T => l[Math.floor(azar() * l.length)]!;
const mayus = (t: string) => t.replace(/^./, (x) => x.toUpperCase());

/** Lo que alguien le dice a quien juega sobre lo que hizo. `de` es el nombre de quien se lo contó. */
export function aVos(c: Chisme, saltos: number, de: string | null, azar: () => number = Math.random): string {
  const t = texto(c, saltos, false);
  if (!saltos) return una([`Lo vi con mis propios ojos: ${t}.`, `${mayus(t)}. No me lo niegues, que yo estaba ahí.`], azar);
  return de ? una([`${de} me contó que ${t}. ¿Es verdad?`, `¿Así que ${t}? Me lo dijo ${de}, no digas que te conté.`], azar) : `Por el pueblo dicen que ${t}.`;
}
/** Lo mismo, de un vecino a otro. */
export const entreVecinos = (c: Chisme, saltos: number, azar: () => number = Math.random): string => una([`¿Supiste? ${mayus(texto(c, saltos, true))}.`, `No sabés la última: ${texto(c, saltos, true)}.`], azar);

export const CELOS = {
  vio: ['¿Y eso qué fue? Estoy acá, por si no te diste cuenta.', '¡Te estoy viendo, eh!', 'Muy lindo. Muy lindo todo. Me voy.'],
  supo: ['Me enteré de lo tuyo con {}. Podrías habérmelo dicho.', 'Así que {}… Mirá vos.'],
  calma: ['Bueno. Capaz que exageré un poco.', 'Está bien. Pero no me hagas enterar por otros.', 'Ya se me pasó. Vení, dame un abrazo.'],
} as const;
export const celoso = (cual: keyof typeof CELOS, por = '', azar: () => number = Math.random): string => una(CELOS[cual], azar).replace('{}', por);

export const NO: Readonly<Record<No, string>> = {
  celos: 'Invitá a tu otra compañía. Yo hoy no tengo ganas.', enojo: 'Hoy no soy buena compañía. Mejor otro día.', corazones: 'Todavía no nos conocemos tanto. Charlemos un poco más primero.',
  chispa: 'Me caés muy bien, pero… ¿una cita? No sabía que me mirabas así.', 'hace-poco': '¡Pero si recién estuvimos! Dejame extrañarte un poco.',
};
export const SI = ['¡Dale, me encanta la idea!', '¡Vamos! Ya mismo salgo.', '¿En serio? ¡Sí!'] as const;
export const COME = { encanta: ['¡Es mi preferido! ¿Quién te contó?', 'No dejé ni las migas. Riquísimo.'], bien: ['Qué rico. Hacía falta algo así.', 'Está muy bueno. Después pasame la receta.'], simple: ['Sencillo, pero la compañía lo mejora.', 'Gracias por compartir lo que tenés.'] } as const;
export const SOBREMESA = ['Así da gusto comer. Sin charla, la comida no sabe a nada.', '¿Viste el cielo hoy? Parecía pintado.', 'La próxima cocino yo. No prometo nada.', 'Tendríamos que hacer esto más seguido.'] as const;
export const CHAU_COMIDA = ['¡Me voy con la panza llena y el corazón contento!', 'Gracias por la comida. Y por la charla.'] as const;
export const HAMBRE = 'Bueno… me voy, que se me hizo tarde. Otra vez será.';
export const FIESTA = ['¡Esto es una fiesta de verdad!', '¡Subí la música!', '¿Quién se anima a bailar arriba de la mesa?', 'Me duelen los pies y no pienso parar.', '¡Que no se termine nunca!', 'Hacía años que no me reía así.'] as const;
export const CITA = ['Contame algo que no le hayas contado a nadie.', 'Con vos camino y no me importa a dónde.', '¿Escuchás el viento? Parece que canta.', 'Me gusta cuando te quedás mirando el cielo.'] as const;
export const ESPERAME = ['¡Esperame!', '¡Ey, no tan rápido!'] as const;
export const FINAL: Readonly<Record<Final, readonly string[]>> = {
  inolvidable: ['No quiero que termine. De esto me voy a acordar siempre.', 'Fue perfecto. Así, tal cual.'], linda: ['La pasé muy bien. ¿Repetimos?', 'Qué lindo rato. Gracias por invitarme.'], floja: ['Bueno… estuvo bien. Nos vemos.', 'Creo que hoy no era el día.'],
};
export const elegir = <T>(l: readonly T[], azar: () => number = Math.random): T => una(l, azar);
