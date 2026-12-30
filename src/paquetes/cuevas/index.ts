import { crearAzar } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import { enNucleo, type Luz } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { ENGRANAJE, LATIDO } from '../cofres/botin';
import { cofre } from '../cofres/modelos';
import { ABIERTO } from '../cofres/ruinas';
import { Arana } from './arana';
import { estalactita, estalagmita, FiguraArana, FiguraTriton, ramillete, ramilleteChico } from './dibujo';
import { cavarCuevas, COFRE, CRISTAL, ESTALACTITA, ESTALAGMITA, tapar, type Cueva } from './trazado';
import { Triton } from './triton';

export const FAROL = 'cuevas:farol';
const DANO_ARANA = 2;
/** Segundos hasta que una araña vencida vuelve a su nido, y metros a los que tiene que estar quien juega para que aparezca. */
const VUELVE = 480, APARECE = 22, SE_VA = 34;
/** Metros desde los que se avisa que hay una cueva. */
const SE_NOTA = 9;
const GOTEO = 5;

type Bicho<L, F> = { logica: L; figura: F };
type VivaArana = Bicho<Arana, FiguraArana> & { blanco: Golpeable; clave: string };
type VivoTriton = Bicho<Triton, FiguraTriton> & { luz: Luz };
interface Guardado { /** false en los mundos de antes de que hubiera cuevas. */ hay: boolean; vistos: string[]; vencidas: [nido: string, falta: number][] }

/** Lo que sale del cofre de una cueva. La primera de la lista (la isla de inicio) trae un latido: es la que enseña que vale la pena bajar. */
export function botin(r: Registro, semilla: number, orden: number): [id: string, cantidad: number][] {
  const azar = crearAzar(semilla ^ Math.imul(orden + 71, 0x9e3779b1)), entre = (a: number, b: number) => a + Math.floor(azar() * (b - a + 1));
  const extra: [string, number, number][] = ([['jardin:compota', 1, 2], ['base:lampara', 2, 3], ['base:nubita', 4, 6], ['prisma:cristal', 3, 5]] as [string, number, number][]).filter(([id]) => r.existe(id));
  const [id, a, b] = extra[Math.floor(azar() * extra.length)]!;
  return [[ENGRANAJE, 1], ['base:moneda', entre(12, 20)], [CRISTAL, entre(3, 5)], [id, entre(a, b)], ...(orden === 0 ? [[LATIDO, 1] as [string, number]] : [])];
}

/** Cuevas dentro de las islas grandes: oscuras, con cristales, arañas, un tritón que guía y un cofre al fondo. */
export default {
  id: 'cuevas',
  requiere: ['base', 'archipielago', 'cofres', 'criaturas'],
  instalar(r) {
    let cuevas: Cueva[] = [], hay = true, cargado = false, vistos = new Set<string>(), vencidas = new Map<string, number>();
    let aranas: VivaArana[] = [], triton: (VivoTriton & { cueva: Cueva }) | null = null, espera = 0, gota = GOTEO;
    const llamadores = new Map<string, Interactuable>();
    const cerrado = (j: Juego, c: Cueva) => j.esBloque(c.cofre, COFRE);
    const presentar = (j: Juego, cual: string, texto: string, ms = 6000) => { if (!vistos.has(cual) && j.aconsejar(texto, ms)) vistos.add(cual); };
    const lejos = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

    const abrir = (j: Juego, pos: Vec3): boolean => {
      const orden = cuevas.findIndex((c) => c.cofre.join() === pos.join()), c = cuevas[orden];
      if (!c || !cerrado(j, c)) return true;
      j.ponerBloque(pos, ABIERTO);
      j.interactuables.delete(llamadores.get(pos.join())!);
      botin(r, j.semilla, orden).forEach(([id, k], i, todo) => {
        const a = (i / todo.length) * Math.PI * 2;
        j.caidos.soltar(r.num(id), k, [pos[0] + 0.5, pos[1] + 0.6, pos[2] + 0.5], [Math.cos(a) * 1.7, 3.5 + i * 0.3, Math.sin(a) * 1.7], 1);
      });
      j.render.particulas.estallar(pos, r.def(r.num(CRISTAL)), 36);
      [330, 440, 554, 659, 880].forEach((tono, i) => sonar({ tono, dura: 0.6, volumen: 0.08, demora: 0.1 + i * 0.1 }));
      j.avisar('El tesoro de la cueva. Con las amatistas podés armar faroles.', 4500);
      j.eventos.emitir('experiencia', { puntos: 20 });
      j.eventos.emitir('logro', { que: 'cueva' });
      j.eventos.emitir('contadores', undefined);
      j.guardar();
      return true;
    };

    const roca = { arriba: '#8d8f92', lado: '#77797c', pisada: 'dura', pide: 1, dureza: 0.4, colocable: false, suelta: { 'base:pizarra': 1 } } as const;
    r.bloque({ id: CRISTAL, nombre: 'Amatista', arriba: '#b7a6f2', lado: '#8f7fe0', pisada: 'cristal', pide: 2, dureza: 0.5, brillo: 0.7, luz: { color: [0.26, 0.22, 0.5], radio: 4.5 }, modelo: ramillete, miniatura: ramilleteChico, detalle: 'Crece en las cuevas. Alumbra un poco, también en la mano' });
    r.bloque({ ...roca, id: ESTALACTITA, nombre: 'Estalactita', modelo: estalactita });
    r.bloque({ ...roca, id: ESTALAGMITA, nombre: 'Estalagmita', modelo: estalagmita });
    r.bloque({ id: COFRE, nombre: 'Cofre de la cueva', arriba: '#6b4a34', lado: '#d8b25a', colocable: false, pisada: 'madera', dureza: Infinity, modelo: () => cofre('#6b4a34', '#d8b25a', '#b7a6f2'), luz: { color: [0.6, 0.45, 0.22], radio: 5 }, alUsar: abrir });
    r.bloque({ id: FAROL, nombre: 'Farol de amatista', arriba: '#c4b6ff', lado: '#a796f0', textura: 'farol', pisada: 'cristal', dureza: 0.4, brillo: 0.95, luz: { color: [0.62, 0.55, 1], radio: 13 }, detalle: 'Alumbra más lejos que una lámpara' });
    r.receta({ da: FAROL, cantidad: 1, pide: { [CRISTAL]: 3, 'base:ladrillo': 1 } });

    // Después de todo lo demás: así, tapar las cuevas deja el mundo exactamente como era sin ellas.
    r.etapa({ id: 'cuevas', orden: 95, anillo: 'tambien', confin: 'tambien', borde: 'tambien', generar: cavarCuevas });
    r.contador({ id: 'cuevas', discreto: true, etiqueta: 'cuevas', color: '#b7a6f2', valor: (j) => (cuevas.length ? `${cuevas.filter((c) => !cerrado(j, c)).length}/${cuevas.length}` : '–') });

    const sacarArana = (j: Juego, a: VivaArana) => { j.render.objetos.remove(a.figura.objeto); a.figura.liberar(); j.golpeables.delete(a.blanco); };
    const nuevaArana = (j: Juego, nido: Vec3): VivaArana => {
      const a = new Arana([nido[0] + 0.5, nido[1], nido[2] + 0.5]), clave = nido.join(), figura = new FiguraArana();
      const polvo = (n: number) => { const [x, y, z] = a.centro; j.render.particulas.estallar([x - 0.5, y - 0.4, z - 0.5], { arriba: '#6a533d', lado: '#35291f' }, n); };
      const blanco: Golpeable = {
        nombre: 'Araña de cueva', radio: 0.55, hostil: true, centro: () => a.centro, atrapar: (s) => { a.cuerpo.preso = Math.max(a.cuerpo.preso, s); }, arrastrar: (x, z) => a.cuerpo.arrastrar(x, z), dormir: (s) => a.dormir(s), get dormido() { return a.cuerpo.dormido > 0; },
        alGolpear(juego, d, g) {
          if (!a.vida) return;
          a.golpear(g.dano, d, g.empuje, g.congela);
          polvo(a.vida ? 8 : 26);
          sonar({ tono: 480, hasta: 190, dura: 0.12, onda: 'square', volumen: 0.04 });
          if (a.vida) return;
          sonar({ tono: 620, hasta: 90, dura: 0.45, onda: 'sawtooth', volumen: 0.05 });
          vencidas.set(clave, VUELVE);
          const [x, y, z] = a.centro;
          juego.caidos.soltar(r.num('base:nubita'), 1 + Math.floor(Math.random() * 2), [x, y, z], [0.8, 3, 0]);
          if (Math.random() < 0.35) juego.caidos.soltar(r.num('base:moneda'), 1 + Math.floor(Math.random() * 2), [x, y, z], [-0.8, 3, 0]);
          juego.eventos.emitir('criatura:vencida', { tipo: 'arana' });
        },
      };
      figura.objeto.position.set(...a.cuerpo.pos);
      j.render.objetos.add(figura.objeto);
      j.golpeables.add(blanco);
      return { logica: a, figura, blanco, clave };
    };
    const sacarTriton = (j: Juego) => { if (!triton) return; j.render.objetos.remove(triton.figura.objeto); triton.figura.liberar(); j.render.luces.delete(triton.luz); triton = null; };
    const nuevoTriton = (j: Juego, cueva: Cueva) => {
      // Espera apenas adentro, donde ya hay techo.
      const adentro = cueva.ruta.findIndex((p) => p[1] <= cueva.boca[1] - 4), t = new Triton(cueva.ruta, Math.max(0, adentro)), figura = new FiguraTriton();
      const luz: Luz = { pos: [...t.cuerpo.pos], color: [0.2, 0.6, 0.7], radio: 5 };
      figura.objeto.position.set(...t.cuerpo.pos);
      j.render.objetos.add(figura.objeto);
      j.render.luces.add(luz);
      triton = { logica: t, figura, luz, cueva };
    };

    r.lugar({ id: 'cuevas', lista: (j) => cuevas.map((c) => ({
      id: `cueva:${c.boca.join()}`, nombre: 'Cueva', detalle: cerrado(j, c) ? 'Todavía guarda un cofre' : 'Ya abriste su cofre', pos: c.boca, signo: 'cueva', color: cerrado(j, c) ? '#b7a6f2' : '#a9a9b5', cerca: SE_NOTA + 3,
    })) });
    r.ficha(
      { id: 'arana', capitulo: 'Animales', nombre: 'Araña de cueva', detalle: 'Cuando levanta las patas, salta derecho: correte de costado. Le teme a las lámparas.', pista: 'Vive en la oscuridad, debajo de las islas grandes.', figura: () => new FiguraArana().objeto },
      { id: 'triton', capitulo: 'Animales', nombre: 'Tritón', detalle: 'Brilla y conoce el camino: si lo seguís, te lleva hasta el cofre de la cueva.', pista: 'Espera cerca de la entrada de las cuevas que todavía guardan un cofre.', figura: () => new FiguraTriton().objeto },
    );
    r.sistema({
      id: 'cuevas',
      guardar: (): Guardado => ({ hay, vistos: [...vistos], vencidas: [...vencidas] }),
      cargar(_, datos) {
        const d = datos as Guardado;
        hay = d.hay; vistos = new Set(d.vistos); vencidas = new Map(d.vencidas);
        cargado = true;
      },
      iniciar(j) {
        // En las partidas de antes no se abre el suelo bajo lo que ya se construyó.
        if (!cargado) { hay = j.partidaNueva; vistos = new Set(); vencidas = new Map(); }
        cargado = false;
        cuevas = j.datos.cuevas as Cueva[];
        // Las del borde quedan: ahí antes no había nada.
        if (!hay) { const viejas = cuevas.filter((c) => enNucleo(c.boca[0], c.boca[2])); tapar(j.mundo, viejas); cuevas = cuevas.filter((c) => !viejas.includes(c)); }
        aranas = []; triton = null; espera = 0; gota = GOTEO;
        llamadores.clear();
        for (const c of cuevas) {
          if (!cerrado(j, c)) continue;
          const [x, y, z] = c.cofre, l: Interactuable = { radio: 0.55, rotulo: 'Abrir el cofre de la cueva', centro: () => [x + 0.5, y + 0.4, z + 0.5], alUsar: (juego) => { abrir(juego, c.cofre); } };
          llamadores.set(c.cofre.join(), l);
          j.interactuables.add(l);
        }
      },
      actualizar(j, dt) {
        const { pos } = j.jugador, m = j.mundo;
        for (const [k, t] of vencidas) if (t > dt) vencidas.set(k, t - dt); else vencidas.delete(k);
        if ((espera -= dt) <= 0) {
          espera = 0.5;
          for (const c of cuevas) {
            if (lejos(c.boca, pos) < SE_NOTA) presentar(j, 'boca', 'Sale aire frío de un agujero en el suelo: ahí hay una cueva. Llevá lámparas.');
          }
          // Otros lugares también pueden tener arañas: dejan sus nidos en `datos.nidos`.
          for (const n of [...cuevas.flatMap((c) => c.nidos), ...((j.datos.nidos as Vec3[] | undefined) ?? [])]) if (!vencidas.has(n.join()) && lejos(n, pos) < APARECE && !aranas.some((a) => a.clave === n.join()) && !m.luzFuerte([n[0] + 0.5, n[1], n[2] + 0.5]) && !m.solido(...n)) aranas.push(nuevaArana(j, n));
          const cerca = cuevas.filter((c) => cerrado(j, c) && Math.min(lejos(c.boca, pos), lejos(c.cofre, pos)) < APARECE).sort((a, b) => lejos(a.boca, pos) - lejos(b.boca, pos))[0];
          if (!triton && cerca) nuevoTriton(j, cerca);
          else if (triton && Math.min(lejos(triton.cueva.boca, pos), lejos(triton.cueva.cofre, pos)) > SE_VA) sacarTriton(j);
        }

        const aSalvo = aranas.length > 0 && !!m.luzFuerte(pos);
        aranas = aranas.filter((b) => {
          const a = b.logica;
          if (!a.vida || lejos(a.nido, pos) > SE_VA) { sacarArana(j, b); return false; }
          const s = a.actualizar(m, { pos, aSalvo }, dt);
          b.figura.actualizar(a, dt);
          if (s === 'despierta') {
            if (!vistos.has('arana')) j.avisar('Una araña de cueva. Cuando levanta las patas, corréte de costado: salta derecho. Le teme a las lámparas.', 6000);
            vistos.add('arana');
            [0, 0.07, 0.14, 0.21].forEach((demora) => sonar({ tono: 1900, hasta: 1500, dura: 0.03, onda: 'square', volumen: 0.025, demora }));
          } else if (s === 'avisa') sonar({ tono: 300, hasta: 720, dura: 0.5, onda: 'sawtooth', volumen: 0.035 });
          else if (s === 'golpea') {
            const [x, z] = [Math.sin(a.cuerpo.rumbo), Math.cos(a.cuerpo.rumbo)];
            j.herir(DANO_ARANA, 'Una araña de cueva te picó.', { empuje: [x * 6, 3.5, z * 6] });
          }
          return true;
        });

        if (triton) {
          const t = triton.logica, [x, y, z] = t.cuerpo.pos;
          if (lejos(t.cuerpo.pos, pos) < 9 && j.render.encierro > 0.1) presentar(j, 'triton', 'Un tritón que brilla. Parece que quiere que lo sigas.', 4500);
          if (t.actualizar(m, pos, dt)) [880, 1175].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.05, demora: i * 0.12 }));
          triton.figura.actualizar(t, dt);
          triton.luz.pos = [x, y + 0.3, z];
        }

        // Gotas que caen en la oscuridad.
        if (j.render.encierro > 0.4 && (gota -= dt) <= 0) {
          gota = GOTEO * (0.4 + Math.random());
          const tono = 900 + Math.random() * 700, volumen = 0.012 + Math.random() * 0.02;
          [0, 0.17, 0.34].forEach((demora, i) => sonar({ tono, hasta: tono * 1.5, dura: 0.07, volumen: volumen / (1 + i * 1.6), demora }));
        }
      },
    });
  },
} satisfies Paquete;
