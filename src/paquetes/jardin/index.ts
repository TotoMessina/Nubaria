import { celda, codigo } from '../../motor/guardado';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { ContextoGeneracion, Paquete, Vec3 } from '../../motor/tipos';
import { lugar } from '../archipielago/decoracion';
import { Cultivo, esFertil, idEtapa, idFruto, idSemilla, plaga } from './cultivo';
import { desentierra, esLabrada, Labranza, MOJADA, SECA } from './labranza';
import { azada, frasco, semillas } from './modelos';
import { sale } from '../../motor/dotes';
import { comer, plantas, type DefPlanta } from './plantas';

const COSECHA = 2, COSECHA_LABRADA = 3;
/** Una de cada tantas veces, romper pasto deja semillas de trigo. */
const EN_EL_PASTO = 10;
/** Lo que da una planta madura cada vez. */
export const rinde = (p: DefPlanta): number => (p.labrada ? COSECHA_LABRADA : COSECHA);
/** La etapa a la que vuelve después de cosecharla. */
export const vuelveA = (p: DefPlanta): 1 | 2 => (p.labrada ? 1 : 2);
const nombrar = (id: string) => plantas.find((p) => p.id === id)!.nombre;
const pista = (p: DefPlanta) => (p.cruza ? `Dejá un hueco de tierra labrada con riego entre ${p.cruza.map(nombrar).join(' y ')}, bien maduras.` : PISTAS[p.id] ?? 'Crece silvestre en alguna isla.');
/** A qué velocidad hay que caer para arruinar la tierra labrada: un salto alcanza, un escalón no. */
const PISOTON = 6;

/** Dónde buscar cada planta silvestre, para el cuaderno. */
const PISTAS: Record<string, string> = { baya: 'Crece en las islas verdes y en las de los hongos.', nabo: 'Crece donde hay nieve.', soplo: 'Crece sobre todo en las islas de arena rosa.', trigo: 'Labrá el pasto con una azada, o rompelo: a veces deja semillas.', papa: 'Se la encuentra al labrar, sobre todo en la tierra negra de los hongos, y en los cofres.' };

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
        ...comun, id: idEtapa(p, 3), nombre: `Planta de ${p.nombre}`, lado: p.color, modelo: () => p.dibujo(3, p.hoja, p.color), suelta: { [fruto]: rinde(p), [semilla]: p.labrada ? 2 : 1 },
        alUsar(j, pos) {
          j.ponerBloque(pos, idEtapa(p, vuelveA(p)));
          j.inventario.sumar(j.registro.num(fruto), rinde(p) + Number(sale(j.dotes.cosecha)));
          // De lo labrado sobra para sembrar otra.
          if (p.labrada) j.inventario.sumar(j.registro.num(semilla), 1);
          j.render.particulas.estallar(pos, { arriba: p.color, lado: p.hoja }, 10);
          sonar({ tono: 560, hasta: 760, dura: 0.12, onda: 'triangle' });
          j.eventos.emitir('experiencia', { puntos: 1 });
          j.eventos.emitir('logro', { que: 'cosechar', cosa: fruto });
          return true;
        },
      });
      r.bloque({ id: fruto, nombre: p.fruto, arriba: p.color, detalle: p.detalle, miniatura: () => p.miniatura(p.hoja, p.color), enMano: (j) => p.usar(j) });
      r.bloque({
        id: semilla, nombre: `Semilla de ${p.nombre}`, arriba: p.color, lado: p.hoja, detalle: p.labrada ? 'Va en tierra labrada con la azada, a menos de 4 bloques del agua' : 'Clic derecho sobre pasto, nieve, tierra negra, arena rosa o tierra labrada', miniatura: () => (p.semilla ?? semillas)(p.hoja, p.color),
        enMano(j, a) {
          if (!a) return false;
          const pos: Vec3 = [a.pos[0], a.pos[1] + 1, a.pos[2]];
          if (p.labrada && !esLabrada(j.registro.def(a.num).id)) { j.avisar(`Primero labrá la tierra con una azada, cerca del agua: ahí crece la semilla de ${p.nombre}.`, 3000); return false; }
          if (a.normal[1] !== 1 || !esFertil(j.registro, a.num)) { j.avisar('Las semillas van sobre pasto, nieve, tierra negra o arena rosa.', 2200); return false; }
          if (!j.mundo.dentro(...pos) || j.mundo.get(...pos)) return false;
          j.ponerBloque(pos, idEtapa(p, 1));
          sonar({ tono: 240, hasta: 340, dura: 0.1, onda: 'triangle' });
          return true;
        },
      });
      r.receta({ da: semilla, cantidad: 2, pide: { [fruto]: 1 } });
      r.ficha({ id: `planta:${p.id}`, capitulo: 'Huerta', nombre: p.fruto, objeto: fruto, detalle: `${p.detalle}. ${p.labrada ? 'Va en tierra labrada y con agua cerca; seca, casi no crece.' : 'Se siembra y vuelve a dar sin arrancarla.'}`, pista: pista(p) });
    }
    r.bloque({ id: 'jardin:compota', nombre: 'Compota', arriba: '#ffb27a', lado: '#b8506a', detalle: 'Se come: llena toda la vida', miniatura: () => frasco('#a8604a', '#e9d3a8'), enMano: (j) => comer(j, j.salud.max) });
    r.receta({ da: 'jardin:compota', cantidad: 1, pide: { 'jardin:baya': 2, 'jardin:nabo': 1 } });
    r.darAlInicio('jardin:semilla-baya', 2);

    const tierra = { textura: ['surcos', 'tierra'], lado: '#7d6047', dureza: 0.4, colocable: false, suelta: { 'base:arcilla': 1 } } as const;
    r.bloque({ ...tierra, id: SECA, nombre: 'Tierra labrada', arriba: '#7c5c40', detalle: 'Le falta agua' });
    r.bloque({ ...tierra, id: MOJADA, nombre: 'Tierra labrada con riego', arriba: '#55392a', detalle: 'Tiene agua cerca' });
    r.bloque({
      id: 'jardin:azada', nombre: 'Azada', arriba: '#6e7073', lado: '#a98f70', detalle: 'Clic derecho sobre el suelo para labrarlo',
      herramienta: { modelo: azada, pica: { blanda: 1.6 } },
      enMano(j, a) {
        if (!a) return false;
        const [x, y, z] = a.pos, id = j.registro.def(a.num).id, bioma = j.registro.tierras.find((b) => b.suelo.cima === id)?.id;
        if (esLabrada(id)) return false;
        if (j.mundo.get(x, y + 1, z) || !labranza!.sePuede(a.pos)) { j.avisar('Se labra el suelo que no tiene nada encima.', 1800); return false; }
        labranza!.labrar(a.pos);
        j.render.particulas.estallar([x, y + 0.6, z], { arriba: '#7a5a3c', lado: '#5b412b' }, 12);
        [0, 0.09].forEach((demora) => sonar({ tono: 170, hasta: 70, dura: 0.12, onda: 'triangle', volumen: 0.12, demora }));
        const p = desentierra(plantas, bioma, ++labradas, Math.random);
        if (p) j.soltar(idSemilla(p), 2, [x, y + 1, z]);
        if (labradas === 1) j.avisar('Salieron semillas de trigo. Con agua a menos de 4 bloques, la tierra se oscurece y todo crece mejor.', 6000);
        return false;
      },
    });
    r.receta({ da: 'jardin:azada', cantidad: 1, pide: { 'base:tronco': 2, 'base:pizarra': 2 } });

    r.etapa({ id: 'silvestres', orden: 70, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar: silvestres });

    let cultivo: Cultivo | null = null, guardado: [number, number][] = [], espera = 1, oyendo = false, labranza: Labranza | null = null, labradas = 0, caia = 0, piso = false;
    let cargada: { labradas: number; avisos: string[] } | null = null;
    const avisos = new Set<string>();
    /** Caer de un salto sobre lo labrado arruina la tierra y lo que había plantado. */
    const pisar = (j: Juego): void => {
      const { pos: [px, py, pz], enSuelo, vel } = j.jugador, cayo = enSuelo && !piso && caia > PISOTON;
      piso = enSuelo;
      caia = enSuelo ? 0 : -vel[1];
      if (!cayo) return;
      const pos: Vec3 = [Math.floor(px), Math.floor(py - 0.1), Math.floor(pz)], arriba: Vec3 = [pos[0], pos[1] + 1, pos[2]];
      if (!esLabrada(j.registro.bloques[j.mundo.get(...pos)]?.id)) return;
      const q = cultivo!.que(j.mundo.get(...arriba));
      if (q) { j.ponerBloque(arriba, null); if (!j.creativo) j.soltar(idSemilla(q.planta), 1, arriba); }
      labranza!.perder(pos);
      j.render.particulas.estallar(arriba, { arriba: '#7a5a3c', lado: q?.planta.hoja ?? '#5b412b' }, 14);
      if (!avisos.has('pisar')) { avisos.add('pisar'); j.avisar('Al saltar encima se arruina la tierra labrada. Caminando no pasa nada.', 4500); }
    };
    // Aparte del jardín, que es de cada archipiélago: esto va con quien juega.
    r.sistema({ id: 'labranza', viaja: true, guardar: () => ({ labradas, avisos: [...avisos] }), cargar(_, d) { cargada = d as typeof cargada; }, iniciar() { labradas = cargada?.labradas ?? 0; avisos.clear(); cargada?.avisos.forEach((a) => avisos.add(a)); cargada = null; } });
    r.sistema({
      id: 'jardin',
      guardar: (j) => [...(cultivo?.avance ?? [])].map(([i, a]) => [codigo(j.mundo, i), a]),
      cargar(_, datos) { guardado = datos as [number, number][]; },
      iniciar(j) {
        cultivo = new Cultivo(j.registro);
        for (const [c, a] of guardado) cultivo.avance.set(celda(j.mundo, c), a);
        guardado = [];
        cultivo.limpiar(j.mundo);
        labranza = new Labranza(j.mundo, j.registro);
        caia = 0;
        plaga.comestibles = () => [...j.mundo.sueltos].flatMap(([i, num]) => { const q = cultivo!.que(num), [x, y, z] = j.mundo.posicion(i); return q && q.etapa > 1 && esLabrada(j.registro.bloques[j.mundo.get(x, y - 1, z)]?.id) ? [[x, y, z] as Vec3] : []; });
        plaga.comer = (pos) => {
          const q = cultivo!.que(j.mundo.get(...pos));
          if (!q || q.etapa === 1) return;
          j.ponerBloque(pos, idEtapa(q.planta, 1));
          j.render.particulas.estallar(pos, { arriba: q.planta.hoja, lado: q.planta.color }, 8);
          if (!avisos.has('conejo')) { avisos.add('conejo'); j.avisar('Un conejo te está comiendo los cultivos. Con una cerca alrededor no puede entrar.', 6000); }
        };
        if (oyendo) return;
        oyendo = true;
        // Sin suelo, la planta se suelta.
        j.eventos.on('bloque:romper', ({ pos: [x, y, z], bloque }) => {
          if (bloque.follaje === 'hierba' && !j.creativo && Math.random() < 1 / EN_EL_PASTO) j.soltar('jardin:semilla-trigo', 1, [x, y, z]);
          const num = j.mundo.get(x, y + 1, z);
          if (cultivo!.esPlanta(num)) j.romper({ pos: [x, y + 1, z], num });
        });
      },
      actualizar(j, dt) {
        pisar(j);
        if ((espera -= dt) > 0) return;
        espera += 1;
        cultivo!.crecer(j, 1);
        labranza!.pasar(j.lluvia, 1);
        const nueva = cultivo!.cruzar(j.mundo, labranza!.celdas, 1, Math.random);
        if (!nueva) return;
        const { planta: { id, nombre, cruza, color, hoja }, pos } = nueva;
        j.render.particulas.estallar(pos, { arriba: color, lado: hoja }, 16);
        if (avisos.has(`cruza-${id}`)) return;
        avisos.add(`cruza-${id}`);
        [659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.07, demora: i * 0.1 }));
        j.avisar(`¡Una planta nueva! De ${cruza!.map(nombrar).join(' y ')} nació un brote de ${nombre}.`, 6000);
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
