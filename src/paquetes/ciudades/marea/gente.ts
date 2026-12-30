import { vestuario } from '../../senores/ropa';
import type { Rol } from '../tipos';

export const NOMBRES = {
  ella: ['Marina', 'Coralina', 'Estrella', 'Perla', 'Caracola', 'Brisa', 'Isla', 'Nereida', 'Jazmín', 'Sirena', 'Luz', 'Barlovento'],
  el: ['Timoteo', 'Simón', 'Bartolo', 'Neptuno', 'Jonás', 'Benito', 'Ciriaco', 'Martín', 'Pancho', 'Aquiles', 'Ramón', 'Sotavento'],
} as const;

/** Por orden de importancia: si faltan camas, los últimos no están. */
export const ROLES: readonly Rol[] = [
  { id: 'custodia', nombre: 'Capitán Salmuera', oficio: 'quien manda a bordo', puesto: 'timonel', dice: ['Este barco no encalló: estacionó.', 'Navegué los siete mares. Quedaban dos. Los otros están en obra.', 'El loro renunció. Pedía dos días libres.'] },
  { id: 'mercader', oficio: 'los trueques', puesto: 'puesto', dice: ['Todo esto lo trajo la marea. La marea no da factura.', 'Un mapa del tesoro, casi sin usar. El tesoro no se incluye.', 'Compro tabla, papa y silencio. El silencio es para la siesta.'] },
  { id: 'tabernera', ella: true, oficio: 'El Loro Ausente', puesto: 'barra', dice: ['El ron es jugo. El jugo es agua. El agua está buena.', 'Si el piso se mueve, no es el mar. Sentate un rato.', 'Le guardo el banquito al loro. Por si recapacita.'] },
  { id: 'corsaria', ella: true, oficio: 'la guardia de la costa', ronda: ['puerta', 'corazon', 'torre'], vela: true, dice: ['¡Alto! ¿Traés empanadas? Entonces seguí.', 'De noche el agua brilla. No la asustes.', 'Los de Noche Larga cruzan a mirarnos la luz. Pobres.'] },
  { id: 'corsario', oficio: 'la guardia de la costa', ronda: ['torre', 'puerta', 'corazon'], vela: true, dice: ['Abordé una bañera una vez. Fue feroz.', 'Tengo un parche para cada día. Hoy, ninguno: es domingo de los ojos.', 'Tranquilidad en la costa. Demasiada. Voy por otro jugo.'] },
  { id: 'astillero', oficio: 'el astillero', puesto: 'astillero', dice: ['Un barco dado vuelta es una casa. Una casa dada vuelta es un problema.', 'Este bote lo empecé hace nueve años. Le falta la parte que flota.', 'Martillo, clavo, dedo. Siempre en ese orden.'] },
  { id: 'redera', ella: true, oficio: 'las redes', puesto: 'redes', dice: ['Una red es un montón de agujeros bien atados.', 'La soga se la compro a los de la Selva. No se lo cuentes al capitán.', 'Pesqué una bota. Después, la otra. Ahora tengo botas.'] },
  { id: 'perlera', ella: true, oficio: 'las perlas y los corales', puesto: 'perlas', dice: ['Una perla es una molestia con paciencia.', 'El coral rosado quedó seco cuando bajó el mar. Lo cuido por si vuelve.', 'Escuchá este caracol. ¿Oís? Es tu oreja.'] },
  { id: 'vigia', oficio: 'la torre', puesto: 'torre', dice: ['¡Tierra! …Ah, sí. Estamos encima.', 'Desde acá se ve Tinta. Es como mirar una hoja en blanco.', 'Vi una vela. Era una sábana. La saludé igual.'] },
  { id: 'nino', oficio: 'jugar', nino: true, ronda: ['corazon', 'patio', 'taberna'], dice: ['¡Soy el terror de los charcos!', 'Enterré un tesoro. No me acuerdo dónde. ¿Me prestás una pala?', '¡Arrr! ¿Me salió?'] },
  { id: 'vecino', oficio: 'la siesta', ronda: ['patio', 'taberna', 'corazon'], dice: ['Trabajo de descansar. Hoy hice horas extra.', 'La hamaca me extraña cuando me levanto.', 'La marea sube, la marea baja. Yo acompaño acostado.'] },
  { id: 'nina', ella: true, oficio: 'jugar', nino: true, ronda: ['patio', 'corazon', 'puerta'], dice: ['Tengo un cangrejo en el bolsillo. Se llama Ingeniero.', 'Cuando sea grande quiero ser ola.', 'Junto caracoles. Algunos tienen a alguien adentro y los devuelvo.'] },
  { id: 'vecina', ella: true, oficio: 'los cocos', ronda: ['taberna', 'patio', 'corazon'], dice: ['No te pares abajo de esa palmera. De esa tampoco.', 'Con un coco se hacen dos tazas. Con dos cocos, una fiesta.', 'Acá todo se seca al sol. La ropa, el pescado, la gente.'] },
];
export const aspecto = vestuario('palmares', {
  mercader: { ropa: '#e0a83a', otra: '#e0a83a', bajo: '#5a4a38', filo: '#2f8f8a', cabeza: 'panuelo', barba: 0.07 }, tabernera: { ropa: '#e8e0cc', otra: '#e8e0cc', bajo: '#4a3a2e', filo: '#c9463d', cabeza: 'panuelo', falda: true, delantal: '#3f8fa8' },
  corsaria: { ropa: '#e6e0d0', otra: '#3f8fa8', bajo: '#4a3a2e', filo: '#c9463d', cabeza: 'panuelo', rayas: true }, corsario: { ropa: '#e6e0d0', otra: '#b8323a', bajo: '#2c3a4a', filo: '#2c3a4a', cabeza: 'panuelo', rayas: true, barba: 0.08 },
  astillero: { ropa: '#7a9aa0', otra: '#7a9aa0', bajo: '#5a4632', filo: '#c9a86a', cabeza: 'suelto', barba: 0.1, delantal: '#8a6238' }, redera: { ropa: '#5aa898', otra: '#5aa898', bajo: '#4a3a2e', filo: '#f1e6cc', cabeza: 'trenzas', falda: true }, perlera: { ropa: '#f08a86', otra: '#f08a86', bajo: '#5a4a48', filo: '#fff4e4', cabeza: 'suelto', falda: true, capa: '#48a3a2' },
  vigia: { ropa: '#3a5a7a', otra: '#3a5a7a', bajo: '#e6e0d0', filo: '#e0b24a', cabeza: 'tricornio' }, nino: { ropa: '#e6e0d0', otra: '#e07a3a', bajo: '#5a4a38', filo: '#e07a3a', cabeza: 'panuelo', rayas: true }, vecino: { ropa: '#8fc0a0', otra: '#e8e0cc', bajo: '#c9b48a', filo: '#e07a3a', cabeza: 'suelto', barba: 0.06 },
  nina: { ropa: '#f2c84a', otra: '#f2c84a', bajo: '#5a4a38', filo: '#48a3a2', cabeza: 'trenzas', falda: true }, vecina: { ropa: '#e07a5a', otra: '#e07a5a', bajo: '#5a4a38', filo: '#f1e6cc', cabeza: 'panuelo', falda: true },
}, {
  // Otros trajes para los que no tienen un oficio a la vista.
  vecina: [{ ropa: '#5a9ab0', otra: '#5a9ab0', bajo: '#4a4a48', filo: '#f2c84a', cabeza: 'peinado', falda: true, extra: 'collar', tonoExtra: '#fff4e4' }, { ropa: '#e8d8b0', otra: '#e8d8b0', bajo: '#5a4a38', filo: '#c9463d', cabeza: 'peinado', gorro: 'flores', falda: true }, { ropa: '#a86aa0', otra: '#a86aa0', bajo: '#4a3a48', filo: '#d9bd74', cabeza: 'peinado', gorro: 'paja', falda: true, extra: 'bolso', tonoExtra: '#b98f5f' }],
  vecino: [{ ropa: '#e6e0d0', otra: '#5a8ab0', bajo: '#6a5a44', filo: '#5a8ab0', cabeza: 'panuelo', rayas: true }, { ropa: '#d87a5a', otra: '#d87a5a', bajo: '#b8a880', filo: '#d9bd74', cabeza: 'peinado', gorro: 'paja' }, { ropa: '#5a7a6a', otra: '#5a7a6a', bajo: '#4a4236', filo: '#e8e0cc', cabeza: 'peinado', barba: 0.12, extra: 'herramientas' }],
  nina: [{ ropa: '#f08a86', otra: '#f08a86', bajo: '#5a4a48', filo: '#fff4e4', cabeza: 'peinado', falda: true }], nino: [{ ropa: '#5aa898', otra: '#e8e0cc', bajo: '#5a4a38', filo: '#d9bd74', cabeza: 'peinado', gorro: 'paja' }, { ropa: '#e0a83a', otra: '#e0a83a', bajo: '#4a4a48', filo: '#3f8fa8', cabeza: 'peinado' }],
}, { piel: ['#d8a582', '#b9835c', '#8f5f40', '#6d4732', '#c89068'] });
