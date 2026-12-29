import { describe, expect, it } from 'vitest';
import { resumen } from '../src/paquetes/mapa/brujula';
import { Fila, lectura } from '../src/ui/avisos';

const LARGO = 'Tila te regala también un estandarte. Donde lo plantes va a ser tu lugar.', OTRO = 'Se hace de noche. Por ahora es tranquila.';
const pasar = (f: Fila, ms: number, quieta = false) => { for (let t = 0; t < ms; t += 100) f.pasar(100, quieta); };

describe('la fila de avisos', () => {
  it('dos largos juntos se leen los dos, uno atrás del otro', () => {
    const f = new Fila(); f.sumar(LARGO, 6000); f.sumar(OTRO, 7000);
    expect(f.actual?.texto).toBe(LARGO);
    pasar(f, lectura(LARGO) - 200); expect(f.actual?.texto).toBe(LARGO);
    pasar(f, 400); expect(f.actual?.texto).toBe(OTRO);
    pasar(f, 7100); expect(f.vacia).toBe(true);
  });
  it('uno solo queda lo que pidió', () => { const f = new Fila(); f.sumar('Listo', 5000); pasar(f, 4800); expect(f.actual).not.toBeNull(); pasar(f, 300); expect(f.vacia).toBe(true); });
  it('el corto sale en el momento, y el largo que tapó vuelve', () => {
    const f = new Fila(); f.sumar(LARGO, 6000); pasar(f, 1000); f.sumar('No te alcanza', 2000);
    expect(f.actual?.texto).toBe('No te alcanza'); pasar(f, 2100); expect(f.actual?.texto).toBe(LARGO);
    const g = new Fila(); g.sumar(LARGO, 6000); pasar(g, 5500); g.sumar('No te alcanza', 2000); pasar(g, 2100); expect(g.vacia).toBe(true);
  });
  it('un corto reemplaza a otro, y repetirlo no lo acumula', () => {
    const f = new Fila(); f.sumar('Uno', 2000); f.sumar('Dos', 2000); f.sumar('Dos', 2000); pasar(f, 2100); expect(f.vacia).toBe(true);
    f.sumar(LARGO, 6000); for (let i = 0; i < 9; i++) f.sumar(OTRO, 6000); pasar(f, 6000); pasar(f, 6100); expect(f.vacia).toBe(true);
  });
  it('con una ventana abierta los largos esperan y los cortos contestan igual', () => {
    const f = new Fila(); f.sumar(LARGO, 6000); pasar(f, 60_000, true); expect(f.actual?.texto).toBe(LARGO);
    f.sumar('No te alcanza', 2000); expect(f.actual?.texto).toBe('No te alcanza'); pasar(f, 2100, true); expect(f.actual).toBeNull(); expect(f.vacia).toBe(false);
    pasar(f, 200); expect(f.actual?.texto).toBe(LARGO);
  });
  it('una avalancha no deja avisos viejos para siempre', () => {
    const f = new Fila(); for (let i = 0; i < 30; i++) f.sumar(`${i} ${LARGO}`, 8000);
    let t = 0; while (!f.vacia && t < 90_000) { f.pasar(100); t += 100; } expect(t).toBeLessThan(35_000);
  });
});

it('lo anotado en el cuaderno entra en un renglón', () => { expect(resumen(['Los bandos'])).toBe('Al cuaderno: Los bandos'); expect(resumen(['Los bandos', 'Tu fama', 'La guardia'])).toBe('Al cuaderno: Los bandos y 2 más'); });
