import { rayo } from '../../motor/fisica';
import { Canales } from '../../motor/canales';
import { Corriente, type DefLiquido } from '../../motor/liquidos';
import { crearFondo, sonar } from '../../motor/sonido';
import type { Paquete, Vec3 } from '../../motor/tipos';
import { registrar, enterrar } from './canales';
import { brotar, respetar, type Ojo } from './lagunas';
import './liquidos.css';
import { cambiarPor, chapuzon } from './mano';
import { balde } from './modelos';
import { registrarPozos } from './pozos';

export const AGUA = 'liquidos:agua', LAVA = 'liquidos:lava', BALDE = 'liquidos:balde';
/** Para sumar un líquido alcanza con un renglón acá: usa `alcance` + 2 números de bloque. */
const LIQUIDOS: DefLiquido[] = [
  { id: AGUA, nombre: 'Agua', color: '#2f6f86', alcance: 6, ritmo: 0.22, renace: true, riega: true, suelto: 0.62, opacidad: 0.5 },
  { id: LAVA, nombre: 'Lava', color: '#ff7a22', alcance: 3, ritmo: 0.8, suelto: 0.3, opacidad: 1, quema: 2, brillo: 1, luz: { color: [1, 0.42, 0.12], radio: 7 }, endurece: { con: AGUA, queda: 'base:pizarra', quieta: 'volcan:obsidiana' } },
];
/** Los que se pueden llevar en un balde. */
const lleno = (id: string) => `${BALDE}-${id.split(':')[1]}` as `${string}:${string}`;
const ALCANCE = 5.5;
/** Segundos bajo el agua sin perder vida, desde cuántos se avisa, y cada cuánto se pierde después. */
const AIRE = 16, POCO = 6, AHOGO = 1.2;
const ENTRE_QUEMADURAS = 0.5;
/** Metros a los que se oye correr. */
const SE_OYE = 11;

/** Agua y lava que corren, caen, empujan y se llevan en un balde. Las reglas están en `motor/liquidos.ts`. */
export default {
  id: 'liquidos',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    for (const l of LIQUIDOS) r.liquido(l);

    r.bloque({
      id: BALDE, nombre: 'Balde', utensilio: true, arriba: '#a07a4e', lado: '#55585c', pisada: 'madera', miniatura: () => balde(), detalle: 'Clic derecho sobre agua o lava quieta para llenarlo',
      enMano(j) {
        const a = rayo(j.mundo, j.jugador.ojos, j.jugador.mirada, ALCANCE, false, true), l = a && j.mundo.soloLiquido(...a.pos) && j.mundo.liquido(...a.pos);
        if (!a || !l) { j.avisar('Apuntá a una laguna para llenarlo.', 1800); return false; }
        if (l.clase !== 'fuente') { j.avisar('La que corre no alcanza para llenarlo: buscá de dónde sale.', 2400); return false; }
        j.mundo.cambiar(...a.pos, 0);
        cambiarPor(j, lleno(l.def.id));
        chapuzon();
        return true;
      },
    });
    for (const def of LIQUIDOS) {
      const { id, nombre, color } = def;
      r.bloque({
        id: lleno(id), utensilio: true, nombre: `Balde con ${nombre.toLowerCase()}`, arriba: color, lado: '#a07a4e', pisada: 'madera', luz: def.luz, miniatura: () => balde(color),
        detalle: def.riega ? 'Clic derecho para volcarla. Las plantas a menos de 4 bloques del agua crecen el doble de rápido' : 'Clic derecho para volcarla. Quema, y con agua se vuelve piedra; si está quieta, obsidiana',
        enMano(j, a) {
          if (!a) return false;
          const pos = a.pos.map((v, i) => v + a.normal[i]!) as Vec3;
          if (!j.mundo.dentro(...pos) || (j.mundo.get(...pos) && !j.mundo.soloLiquido(...pos))) return false;
          if (j.mundo.liquido(...pos)?.clase === 'fuente') return false;
          if (def.riega && j.dimension?.seca) {
            j.render.particulas.estallar([pos[0], pos[1] + 0.4, pos[2]], { arriba: '#e8e8e8', lado: '#b9bcc0' }, 16);
            sonar({ tono: 2400, hasta: 500, dura: 0.6, onda: 'sawtooth', volumen: 0.03 });
            cambiarPor(j, BALDE);
            j.avisar('Hace tanto calor que el agua se evapora.', 2400);
            return true;
          }
          j.ponerBloque(pos, id);
          cambiarPor(j, BALDE);
          sonar({ tono: 520, hasta: 180, dura: 0.3, onda: 'sine', volumen: 0.1 });
          return true;
        },
      });
    }
    r.receta({ da: BALDE, cantidad: 1, pide: { 'base:tabla': 3, 'base:pizarra': 1 } });
    r.ficha({ id: 'liquidos:balde', capitulo: 'Huerta', nombre: 'Riego', objeto: lleno(AGUA), detalle: 'Las plantas que tienen agua a menos de 4 bloques crecen el doble de rápido. Con dos baldes, uno en cada punta de un pozo de tres, el agua no se acaba.', pista: 'Llená un balde en una laguna.' });

    registrar(r);
    registrarPozos(r, BALDE, lleno(AGUA));

    // Al final, para no caer encima de nada.
    r.etapa({ id: 'liquidos', orden: 99, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar: (ctx) => brotar(ctx, r, AGUA, LAVA) });

    let corriente: Corriente | null = null, canales: Canales | null = null, oyendo = false, sabia = false, aire = AIRE, tope = AIRE, quema = 0, estaba = false, brazada = 0, oido = 0;
    let velo: HTMLElement | undefined, suena: ReturnType<typeof crearFondo> | undefined;
    r.contador({ id: 'aire', etiqueta: 'de aire', color: '#8fd3e8', valor: (j) => (aire < tope && !j.creativo ? `${Math.max(0, Math.ceil(aire))} s` : '') });
    r.sistema({
      id: 'liquidos',
      guardar: () => ({ hay: true }),
      cargar() { sabia = true; },
      iniciar(j) {
        const m = j.mundo;
        if (!j.partidaNueva && !sabia) j.datos.liquidos = respetar(m, (j.datos.liquidos as Ojo[] | undefined) ?? []);
        sabia = false;
        corriente = new Corriente(m, r.liquidos, (id) => r.num(id), (x, y, z, b) => {
          // La lava que se apaga echa humo.
          if (b && m.liquido(x, y, z) && !r.niveles[b]) {
            const [px, py, pz] = j.jugador.pos;
            if (Math.hypot(x - px, y - py, z - pz) < 14) { sonar({ tono: 2400, hasta: 500, dura: 0.4, onda: 'sawtooth', volumen: 0.02 }); j.render.particulas.estallar([x, y + 0.6, z], { arriba: '#e8e8e8', lado: '#b9bcc0' }, 8); }
          }
          m.cambiar(x, y, z, b);
        });
        canales = new Canales(m);
        canales.asentar();
        corriente.despertar();
        aire = AIRE; estaba = false; quema = 0;
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:poner', ({ pos, bloque }) => { if (bloque.canal) enterrar(j, pos, bloque.id); });
      },
      actualizar(j, dt) {
        canales!.actualizar(dt);
        corriente!.actualizar(dt);
        const yo = j.jugador, moja = yo.mojado, def = moja?.def, bajo = yo.sumergido;
        if (!velo) { velo = document.createElement('div'); velo.id = 'velo'; document.querySelector('canvas')!.after(velo); }
        velo.className = bajo ? (def!.quema ? 'lava' : 'agua') : '';

        /* Entrar, salir y nadar se oyen. */
        const dentro = !!moja && moja.hondo > 0.35, [x, y, z] = yo.pos, rapido = Math.hypot(...yo.vel);
        if (dentro !== estaba) {
          const fuerza = Math.min(1, rapido / 12);
          if (fuerza > 0.15) sonar({ tono: dentro ? 620 : 420, hasta: dentro ? 130 : 700, dura: 0.18 + fuerza * 0.3, volumen: 0.05 + fuerza * 0.09 });
          if (dentro) j.render.particulas.estallar([x - 0.5, y + Math.min(1, moja.hondo), z - 0.5], { arriba: def!.quema ? '#ffb060' : '#dff1f6', lado: def!.color }, 4 + Math.round(fuerza * 26));
          estaba = dentro;
        }
        if (dentro && (brazada -= rapido * dt) < 0) { brazada = 2.2; sonar({ tono: 300 + Math.random() * 160, hasta: 160, dura: 0.16, volumen: 0.035 }); }

        /* Quemarse y quedarse sin aire. */
        quema -= dt;
        if (def?.quema && yo.efectos.lava && quema <= 0) { quema = ENTRE_QUEMADURAS; j.herir(def.quema, 'Te quemaste con la lava.', { siempre: true }); if (j.estado !== 'juego') { velo.className = ''; return; } }
        const antes = Math.ceil(aire);
        tope = AIRE + yo.buceo.aire;
        if (bajo && !j.creativo && !yo.burbujas) {
          aire = Math.min(tope, aire) - dt * yo.efectos.aire * yo.presion;
          if (antes > POCO && Math.ceil(aire) <= POCO) j.avisar('Te queda poco aire. Salí a respirar.', 2500);
          if (aire <= -AHOGO) { aire = 0; j.herir(1, 'Te quedaste sin aire.', { siempre: true }); if (j.estado !== 'juego') velo.className = ''; }
        } else aire = Math.min(tope, Math.max(0, aire) + (dt * tope) / 3);
        if (Math.ceil(aire) !== antes) j.eventos.emitir('contadores', undefined);

        if ((oido -= dt) > 0) return;
        oido = 0.4;
        let cerca = SE_OYE;
        for (const [i, num] of j.mundo.liquidos) {
          if (r.niveles[num]!.clase === 'fuente') continue;
          const [a, b, c] = j.mundo.posicion(i);
          cerca = Math.min(cerca, Math.hypot(a + 0.5 - x, b + 0.5 - y - 1, c + 0.5 - z));
        }
        suena ??= crearFondo('bandpass');
        suena((1 - cerca / SE_OYE) ** 2 * 0.09, bajo ? 260 : 900);
      },
    });
  },
} satisfies Paquete;
