import { describe, expect, it } from 'vitest';
import { generar } from '../src/motor/generador';
import type { Juego } from '../src/motor/juego';
import type { Dialogo } from '../src/motor/tipos';
import type { Ciudad } from '../src/paquetes/ciudades/tipos';
import { pueblosVecinos } from '../src/paquetes/vecindad/extension';
import { claveDe, type Poblado } from '../src/paquetes/vecindad/trazado';
import { armar, fallas, r } from './ayuda-reino';

const con = generar(r, 1), m = con.mundo, ciudades = con.datos.ciudades as Ciudad[];
m.indexar();

describe('el reino en una partida', () => {
  it('el heraldo sale de día, anota y toma juramento; el rango queda guardado', () => {
    const c = ciudades[0]!, t = (con.datos.vecindad as Poblado[]).find((p) => claveDe(p) === c.clave)!;
    pueblosVecinos.lista = () => [{ t: { ...t, centro: c.centro, origen: t.origen ?? t.centro }, corazones: 0 } as never];
    const { j } = armar(m), dado: Record<string, number> = {}, oyen: Record<string, (x: unknown) => void> = {};
    let d: Dialogo | null = null;
    const juego = Object.assign(j, {
      datos: { ciudades: [c] }, hora: 0.1, creativo: false, hablar: (x: Dialogo) => { d = x; }, guardar() {}, esBloque: () => false,
      inventario: { escudo: 1, casillas: [], sumar: (k: number, q: number) => { const id = r.def(k).id; dado[id] = (dado[id] ?? 0) + q; } }, eventos: { emitir() {}, on: (k: string, f: (x: unknown) => void) => { oyen[k] = f; } },
    }) as unknown as Juego;
    j.jugador.pos = [c.centro[0] + 0.5, c.centro[1] + 1, c.centro[2] + 0.5];
    const s = r.sistemas.find((q) => q.id === 'reino')!, elegir = (q: string) => { const o = d!.opciones.find((x) => x.texto.startsWith(q)); o?.accion?.(); return !!o; };
    const heraldo = () => [...j.interactuables].find((i) => i.nombre === 'Heraldo de la Corona');
    s.cargar!(juego, { ganados: { arco: 1 } }); s.iniciar!(juego); s.actualizar!(juego, 0.1);
    heraldo()!.alUsar(juego);
    expect(d!.opciones.find((o) => o.texto.startsWith('Justa'))!.apagada).toBeTruthy();
    expect(elegir('¡Jurar')).toBe(false);
    for (let i = 0; i < 5; i++) oyen['criatura:vencida']!({ tipo: 'errante' });
    heraldo()!.alUsar(juego);
    expect(elegir('¡Jurar')).toBe(true); expect(elegir('Verde')).toBe(true);
    expect(s.guardar!(juego)).toMatchObject({ rango: 1, blason: 2 });
    expect(dado['herreria:lanza']).toBe(1);
    (j as { esNoche: boolean }).esNoche = true; s.actualizar!(juego, 0.1);
    expect(heraldo()).toBeUndefined();
  });
  it('en todas las ciudades hay lugar para el heraldo, para el rival de espada y para la pasarela', () => { for (const c of ciudades) expect(fallas(m, c), c.cultura).toEqual([]); });
});
