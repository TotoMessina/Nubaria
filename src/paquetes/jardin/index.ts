import { celda, codigo } from '../../motor/guardado';
import { sonar } from '../../motor/sonido';
import type { ContextoGeneracion, Paquete, Vec3 } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';
import { Cultivo, esFertil, idEtapa, idFruto, idSemilla } from './cultivo';
import { frasco, semillas } from './modelos';
import { comer, plantas } from './plantas';

const COSECHA = 2;

/** Dónde buscar cada planta silvestre, para el cuaderno. */
const PISTAS: Record<string, string> = { baya: 'Crece en las islas verdes y en las de los hongos.', nabo: 'Crece donde hay nieve.', soplo: 'Crece sobre todo en las islas de arena rosa.' };

/** Plantas que se siembran, crecen y se cosechan sin arrancarlas. */
export default {
  id: 'jardin',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    for (const p of plantas) {
      const semilla = idSemilla(p), fruto = idFruto(p), comun = { arriba: p.hoja, lado: p.hoja, dureza: 0.15, colocable: false };
      r.bloque({ ...comun, id: idEtapa(p, 1), nombre: `Brote de ${p.nombre}`, modelo: () => p.dibujo(1, p.hoja, p.color), suelta: { [semilla]: 1 } });
      r.bloque({ ...comun, id: idEtapa(p, 2), nombre: `Planta de ${p.nombre}`, modelo: () => p.dibujo(2, p.hoja, p.color), suelta: { [semilla]: 1 } });
      r.bloque({
        ...comun, id: idEtapa(p, 3), nombre: `Planta de ${p.nombre}`, lado: p.color, modelo: () => p.dibujo(3, p.hoja, p.color), suelta: { [fruto]: COSECHA, [semilla]: 1 },
        alUsar(j, pos) {
          j.ponerBloque(pos, idEtapa(p, 2));
          j.inventario.sumar(j.registro.num(fruto), COSECHA);
          j.render.particulas.estallar(pos, { arriba: p.color, lado: p.hoja }, 10);
          sonar({ tono: 560, hasta: 760, dura: 0.12, onda: 'triangle' });
          return true;
        },
      });
      r.bloque({ id: fruto, nombre: p.fruto, arriba: p.color, detalle: p.detalle, miniatura: () => p.miniatura(p.hoja, p.color), enMano: (j) => p.usar(j) });
      r.bloque({
        id: semilla, nombre: `Semilla de ${p.nombre}`, arriba: p.color, lado: p.hoja, detalle: 'Clic derecho sobre pasto, nieve, tierra negra o arena rosa', miniatura: () => semillas(p.hoja, p.color),
        enMano(j, a) {
          if (!a) return false;
          const pos: Vec3 = [a.pos[0], a.pos[1] + 1, a.pos[2]];
          if (a.normal[1] !== 1 || !esFertil(j.registro, a.num)) { j.avisar('Las semillas van sobre pasto, nieve, tierra negra o arena rosa.', 2200); return false; }
          if (!j.mundo.dentro(...pos) || j.mundo.get(...pos)) return false;
          j.ponerBloque(pos, idEtapa(p, 1));
          sonar({ tono: 240, hasta: 340, dura: 0.1, onda: 'triangle' });
          return true;
        },
      });
      r.receta({ da: semilla, cantidad: 2, pide: { [fruto]: 1 } });
      r.ficha({ id: `planta:${p.id}`, capitulo: 'Huerta', nombre: p.fruto, objeto: fruto, detalle: `${p.detalle}. Se siembra y vuelve a dar sin arrancarla.`, pista: PISTAS[p.id] ?? 'Crece silvestre en alguna isla.' });
    }
    r.bloque({ id: 'jardin:compota', nombre: 'Compota', arriba: '#ffb27a', lado: '#b8506a', detalle: 'Se come: llena toda la vida', miniatura: () => frasco('#a8604a', '#e9d3a8'), enMano: (j) => comer(j, j.salud.max) });
    r.receta({ da: 'jardin:compota', cantidad: 1, pide: { 'jardin:baya': 2, 'jardin:nabo': 1 } });
    r.darAlInicio('jardin:semilla-baya', 2);

    r.etapa({ id: 'silvestres', orden: 70, borde: 'tambien', generar: silvestres });

    let cultivo: Cultivo | null = null, guardado: [number, number][] = [], espera = 1, oyendo = false;
    r.sistema({
      id: 'jardin',
      guardar: (j) => [...(cultivo?.avance ?? [])].map(([i, a]) => [codigo(j.mundo, i), a]),
      cargar(_, datos) { guardado = datos as [number, number][]; },
      iniciar(j) {
        cultivo = new Cultivo(j.registro);
        for (const [c, a] of guardado) cultivo.avance.set(celda(j.mundo, c), a);
        guardado = [];
        cultivo.limpiar(j.mundo);
        if (oyendo) return;
        oyendo = true;
        // Sin suelo, la planta se suelta.
        j.eventos.on('bloque:romper', ({ pos: [x, y, z] }) => {
          const num = j.mundo.get(x, y + 1, z);
          if (cultivo!.esPlanta(num)) j.romper({ pos: [x, y + 1, z], num });
        });
      },
      actualizar(j, dt) {
        if ((espera -= dt) > 0) return;
        espera += 1;
        cultivo!.crecer(j, 1);
      },
    });
  },
} satisfies Paquete;

function silvestres(ctx: ContextoGeneracion): void {
  for (const I of ctx.islas) for (const p of plantas) {
    const cuantas = Math.ceil((p.silvestre[I.bioma!.id] ?? 0) * (I.r / 12));
    for (let k = 0, t = 0; k < cuantas && t < 40; t++) {
      const l = lugar(ctx, I, 3, 0.8);
      if (!l || ctx.mundo.get(l.x, l.y + 1, l.z)) continue;
      ctx.mundo.poner(l.x, l.y + 1, l.z, ctx.num(idEtapa(p, 3)));
      k++;
    }
  }
}
