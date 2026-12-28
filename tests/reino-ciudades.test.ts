import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { fallas, r } from './ayuda-reino';

const con = generar(r, 7), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[];
m.indexar();

describe('el reino en otro mundo', () => {
  it('en todas las ciudades hay lugar para el heraldo, para el rival de espada y para la pasarela', () => { for (const c of ciudades) expect(fallas(m, c), c.cultura).toEqual([]); });
});
