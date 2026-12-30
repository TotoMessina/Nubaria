import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import { bandosDe } from '../bandos/reglas';
import { fisicoDe } from '../fisico/vivo';
import { famaDe, NIVELES, precioDe } from '../fama/reglas';
import { Tienda } from '../propiedades/locales';
import { telaDe, vestir } from './figura';
import { Pantalla } from './pantalla';
import { alDia, atuendoDe, estiloDe, lindo, nuevo, TENIR, type Adorno, type Guardado } from './prendas';
import { ropaDe, type RopaViva } from './viva';

const MONEDA = 'base:moneda';

/** Ropa para verse bien: se compra en las ciudades, no ocupa lugar en la mochila y va aparte de la armadura. */
export default {
  id: 'ropa',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, pantalla: Pantalla | null = null, version = 0;
    const abrigar = (j: Juego): void => { version++; const s = ropaDe(j)?.traje, { piel, ...t } = s?.puesto ? s.tela() : telaDe(atuendoDe(g), g.aspecto, fisicoDe(j)?.niveles); j.render.abrigar(t, piel); };
    const probador = (j: Juego): Pantalla => {
      const { eventos } = j, listo = (): void => { abrigar(j); eventos.emitir('contadores', undefined); j.guardar(); };
      const pagar = (n: number): boolean => { if (!j.creativo && !j.inventario.gastar(r.num(MONEDA), n)) { j.avisar('No te alcanzan las monedas.', 2000); return false; } [988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.18, volumen: 0.07, demora: i * 0.07 })); return true; };
      const adornar = (id: string, a: Adorno): void => { if (a.otro === undefined && (a.dibujo ?? 'liso') === 'liso') delete g.adornos[id]; else g.adornos[id] = { ...a }; };
      const roce = () => sonar({ tono: 320, hasta: 520, dura: 0.12, onda: 'triangle', volumen: 0.05 });
      return (pantalla ??= new Pantalla(j, {
        leer: () => ({ g, monedas: j.inventario.cuentaDe(MONEDA), nivel: famaDe(j)?.nivel ?? NIVELES.length, fama: [famaDe(j)?.resumen(), bandosDe(j)?.resumen('corona')].filter(Boolean).join(' '), niveles: NIVELES.map((n) => n.nombre), precio: (n) => precioDe(j, n), gratis: j.creativo }),
        comprar(x, color, adorno) { if (x.id in g.tiene || !pagar(precioDe(j, x.precio))) return; g.tiene[x.id] = color; adornar(x.id, adorno); g.puesto[x.lugar] = x.id; listo(); },
        poner(x) { if (!(x.id in g.tiene)) return; g.puesto[x.lugar] = x.id; roce(); listo(); },
        tenir(x, color, adorno) { if (!(x.id in g.tiene) || !pagar(precioDe(j, TENIR))) return; g.tiene[x.id] = color; adornar(x.id, adorno); g.puesto[x.lugar] = x.id; listo(); },
        aspecto(a) { g.aspecto = a; roce(); listo(); },
      }));
    };
    const abrir = (j: Juego, tienda: boolean): void => probador(j).abrir(tienda ? 'tienda' : 'casa');
    const tienda = new Tienda('ropa', { nombre: 'Tienda de ropa', rotulo: 'Ver la ropa', arriba: 'ROPA', abajo: 'Probate y llevá', fondo: '#7a3550', color: '#e08aa8' }, (j) => abrir(j, true));
    r.lugar({ id: 'ropa', lista: () => tienda.lugares() });
    r.ficha({ id: 'ropa', capitulo: 'Viajes', nombre: 'Tu ropa', objeto: 'base:nubita', detalle: 'Se prueba y se compra en las tiendas de las ciudades, donde también se tiñe y se le elige el estampado. No ocupa lugar y no reemplaza a la armadura. La elegante suma fama; alguna abriga o refresca. En casa te cambiás con un ropero o un espejo.', pista: 'Buscá el cartel bordó de una ciudad.' });

    r.sistema({
      id: 'ropa',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = alDia(d as Partial<Guardado>); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        tienda.iniciar(j);
        j.datos.ropa = { get estilo() { return estiloDe(g).puntos; }, lindo: () => lindo(g), puestas: () => Object.values(g.puesto), traje: null, trajes: null, get version() { return version; }, figura: () => { const t = ropaDe(j)?.traje; return vestir(atuendoDe(g), g.aspecto, t?.puesto ? t : undefined, fisicoDe(j)?.niveles); }, abrigar: () => { if (typeof document !== 'undefined') abrigar(j); }, abrir: (t) => abrir(j, t), crear: () => probador(j).abrir('nuevo') } satisfies RopaViva;
        if (typeof document !== 'undefined') { abrigar(j); probador(j); j.conEspejo = true; }
      },
      actualizar(j, dt) { tienda.actualizar(j, dt); },
    });
  },
} satisfies Paquete;
