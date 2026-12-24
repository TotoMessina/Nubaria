import { expect, it } from 'vitest';
import { calidadDe } from '../src/render/render';

it('se respeta el nivel de gráficos guardado, y si no hay o no existe se usa el alto', () => {
  expect(['alta', 'media', 'liviana', null, '', 'toString'].map(calidadDe)).toEqual(['alta', 'media', 'liviana', 'alta', 'alta', 'alta']);
});
