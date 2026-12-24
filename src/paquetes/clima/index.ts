import { ANCHO } from '../../motor/mundo';
import { crearFondo } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { biomaActual } from '../archipielago/biomas';
import { climas } from './climas';
import { Precipitacion } from './precipitacion';
import { Pronostico } from './pronostico';
import { elegirBlanco, PARARRAYOS, Rayo } from './rayo';

interface Guardado { actual: string; queda: number; rumbo: number }

export default {
  id: 'clima',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    let pron = new Pronostico(), cae = new Precipitacion(), rayos: Rayo[] = [], espera = 4, seg = 0, oyendo = false, cargado = false, refresco = 0;
    const sonidoLluvia = crearFondo('highpass'), sonidoViento = crearFondo('bandpass');
    const callar = () => { sonidoLluvia(0, 1800); sonidoViento(0, 300); };

    r.bloque({ id: PARARRAYOS, nombre: 'Pararrayos', detalle: 'Los rayos caen en él y no en tu casa', arriba: '#c9b27a', lado: '#7b828c', textura: 'liso', pisada: 'dura', dureza: 0.6, brillo: 0.3, luz: { color: [0.5, 0.45, 0.25], radio: 3 } });
    r.receta({ da: PARARRAYOS, cantidad: 1, pide: { 'base:ladrillo': 2, 'base:esquirla': 2 } });
    r.contador({
      id: 'clima', etiqueta: '', color: '#cfe6f5',
      valor: (j) => (pron.actual === 'lluvia' && biomaActual(j)?.precipitacion?.nombre) || pron.def.nombre,
    });

    r.sistema({
      id: 'clima',
      guardar: (): Guardado => ({ actual: pron.actual, queda: pron.queda, rumbo: pron.rumbo }),
      cargar(_, datos) {
        const d = datos as Guardado;
        pron = new Pronostico();
        if (climas[d.actual]) { pron.cambiar(d.actual, d.queda); pron.rumbo = d.rumbo; }
        cargado = true;
      },
      iniciar(j) {
        if (!cargado) pron = new Pronostico();
        cargado = false;
        rayos = []; espera = 4;
        j.jugador.viento = [0, 0, 0];
        cae = new Precipitacion();
        j.render.objetos.add(cae.objeto);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('estado', (e) => { if (e !== 'juego') callar(); });
      },
      actualizar(j, dt) {
        seg += dt;
        if (pron.avanzar(dt)) { j.avisar(pron.def.aviso, 4500); espera = 4; }
        const { ahora, def } = pron, { tiempo } = j.render, bioma = biomaActual(j), [x, y, z] = j.jugador.pos;

        const rafaga = ahora.viento * (0.75 + 0.25 * Math.sin(seg * 0.9) * Math.sin(seg * 0.37));
        const viento: Vec3 = [Math.cos(pron.rumbo) * rafaga, 0, Math.sin(pron.rumbo) * rafaga];
        j.jugador.viento = viento;
        j.lluvia = ahora.lluvia;
        tiempo.nubes = ahora.nubes;
        tiempo.alcance = ahora.alcance;
        tiempo.destello = Math.max(0, tiempo.destello - dt * 4);
        cae.actualizar(j, dt, seg, ahora.lluvia < 0.02 ? 0 : ahora.lluvia, viento, bioma?.precipitacion);

        const a = Math.floor(x), c = Math.floor(z), techado = j.mundo.dentro(a, 0, c) && y < j.mundo.techo[a + ANCHO * c]!;
        const callada = bioma?.precipitacion ? 0.25 : 1; // la nieve y las esporas casi no suenan
        sonidoLluvia(ahora.lluvia * 0.07 * callada * (techado ? 0.4 : 1), techado ? 900 : 2200);
        sonidoViento(Math.min(0.16, rafaga * 0.022) * (techado ? 0.5 : 1), 220 + rafaga * 55);

        if (def.rayos && (espera -= dt) <= 0) {
          espera = def.rayos * (0.5 + Math.random());
          const blanco = elegirBlanco(j.mundo, j.registro.num(PARARRAYOS), j.jugador.pos, Math.random);
          if (blanco) { const n = new Rayo(blanco); rayos.push(n); j.render.objetos.add(n.objeto); }
        }
        rayos = rayos.filter((n) => n.actualizar(j, dt) || (j.render.objetos.remove(n.objeto), false));
        if ((refresco -= dt) <= 0) { refresco = 0.5; j.eventos.emitir('contadores', undefined); }
      },
    });
  },
} satisfies Paquete;
