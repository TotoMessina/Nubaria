import { describe, expect, it } from 'vitest';
import { NIVELES, precioCon } from '../src/paquetes/fama/reglas';
import { TIPOS } from '../src/paquetes/propiedades/catalogo';
import { ampliar, gana, limpio, nueva, venta, type Mia } from '../src/paquetes/propiedades/cuentas';
import type { Empleado } from '../src/paquetes/propiedades/empleados';
import { cobra, NIVELES as DEL_LOCAL, sueldo, viene, LEJOS } from '../src/paquetes/negocio/reglas';
import { MODELOS } from '../src/paquetes/vehiculos/rodado';

const todos = Object.values(TIPOS).flatMap((c) => Object.values(c)), negocios = todos.filter((t) => t.clase === 'negocio'), casas = todos.filter((t) => t.clase === 'casa');
const gente = (['encargado', 'compras', 'ventas'] as const).map((puesto): Empleado => ({ nombre: 'x', ella: true, semilla: 1, puesto, rasgo: 'puntual', dias: 20 }));
const lleno = (): Mia => ({ ...nueva(), nivel: 3, gente });

describe('la economía', () => {
  it('un negocio a pleno tarda entre 20 y 28 días en devolver lo que se puso', () => {
    for (const t of negocios) {
      const puesto = t.precio + ampliar(t, nueva())! + ampliar(t, { ...nueva(), nivel: 2 })!, dias = puesto / limpio(t, lleno());
      expect(dias, t.nombre).toBeGreaterThan(20);
      expect(dias, t.nombre).toBeLessThan(28);
    }
  });
  it('un alquiler, que no da trabajo, rinde menos que un negocio surtido', () => {
    const peor = Math.min(...negocios.map((t) => gana(t, nueva(), true) / t.precio));
    for (const t of casas) expect(gana(t, { ...nueva(), alquilada: true }) / t.precio, t.nombre).toBeLessThan(peor);
  });
  it('ni con veinte negocios a pleno se compra una avioneta por día', () => {
    const uno = negocios.reduce((s, t) => s + limpio(t, lleno()), 0) / negocios.length;
    expect(uno * 20).toBeLessThan(precioCon(MODELOS.avioneta.precio, NIVELES.length - 1));
  });
  it('un local propio que anda solo deja algo, pero menos que uno que se atiende', () => {
    // Alguien gasta unas 5 monedas a precio de mercado; quien compra bien paga eso mismo por reponer.
    const gasta = 5, [ventas, compras] = (['ventas', 'compras'] as const).map((puesto) => ({ puesto, rasgo: 'puntual' as const }));
    for (let n = 1; n < DEL_LOCAL.length; n++) {
      const pasan = viene(n, 4), solo = pasan * LEJOS * gasta * (cobra(n, 1) - 1) - sueldo(n, ventas!) - (n > 1 ? sueldo(n, compras!) : 0), atendido = pasan * gasta * (cobra(n, 1) - 1);
      expect(solo, `nivel ${n}`).toBeLessThan(atendido);
      expect(atendido, `nivel ${n}`).toBeLessThan(45);
      if (n > 2) expect(solo, `nivel ${n}`).toBeGreaterThan(0);
    }
  });
  it('comprar para vender no da ganancia', () => { for (const t of todos) expect(venta(t, nueva()), t.nombre).toBeLessThan(t.precio); });
});
