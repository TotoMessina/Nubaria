import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { adopcion, gusta } from '../fauna/adopcion';
import { Abeja } from '../fauna/aire';
import { FiguraAbeja, FiguraConejo, FiguraGallina, GALLO } from '../fauna/dibujo';
import { CONEJO, DeTierra, GALLINA, type Especie } from '../fauna/suelo';
import { apoyar } from '../fauna/lugares';
import { idSemilla, polen } from '../jardin/cultivo';
import { comer, plantas } from '../jardin/plantas';
import { rumboFrente } from '../muebles/rumbos';
import { rumboPorton, uniones } from './cercas';
import { alimentar, CRECE, esCria, juntar, nuevoManso, pasar, TOPE, VUELAN, type Colmena, type Manso } from './cria';
import { cerca, cercaChica, colmena, colmenaChica, FiguraPollito, frascoMiel, porton, portonChico } from './modelos';

const CERCA = 'corral:cerca', PORTON = 'corral:porton', ABIERTO = 'corral:porton-abierto', COLMENA = 'corral:colmena', MIEL = 'corral:miel', HUEVO = 'fauna:huevo';
/** Metros a los que se ven los animales propios, y a los que dejan de dibujarse. */
const APARECE = 38, OLVIDA = 46;
/** Segundos por huevo de cada gallina, huevos que quedan en el piso como mucho, y segundos entre las veces que cava un conejo. */
const CADA_HUEVO = 110, HUEVOS = 8, CAVA = 120;
/** Abejas de cada colmena, y metros a los que se las ve. */
const ABEJAS = 3, SE_VEN = 24;
/** Ya no se asustan de nadie, y pasean cerca de donde los dejaron. */
const MANSA: Record<Manso['tipo'], Especie> = { gallinas: { ...GALLINA, susto: [0, 0, 0], ronda: 4 }, conejos: { ...CONEJO, susto: [0, 0, 0], ronda: 4 } };

interface Vivo { dato: Manso; logica: DeTierra; figura: FiguraGallina | FiguraConejo | FiguraPollito; blanco: Golpeable; charla: Interactuable }
interface Panal { dato: Colmena; flores: Vec3[]; abejas: { logica: Abeja; figura: FiguraAbeja }[]; charla: Interactuable }
interface Datos { mansos: Manso[]; colmenas: Colmena[]; vistos: string[] }

/** Las semillas que puede desenterrar un conejo: las cruzas hay que lograrlas. */
const SILVESTRES = plantas.filter((p) => !p.cruza);
const lejos = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
const piar = (v = 0.05) => [0, 0.11, 0.2].forEach((demora) => sonar({ tono: 2700 + Math.random() * 500, hasta: 3500, dura: 0.06, volumen: v, demora }));

/** Animales propios: cercas para guardarlos, crías, huevos y miel. */
export default {
  id: 'corral',
  requiere: ['base', 'fauna', 'jardin'],
  instalar(r) {
    const madera = { arriba: '#9a7148', lado: '#6d4a2e', pisada: 'madera', dureza: 0.4 } as const;
    const abrir = (id: string, tono: number) => (j: Juego, pos: Vec3): boolean => {
      if (j.jugador.agachado || (id === PORTON && j.jugador.ocupa(pos))) return false;
      j.ponerBloque(pos, id);
      sonar({ tono, hasta: tono * 0.7, dura: 0.16, onda: 'triangle', volumen: 0.1 });
      return true;
    };
    r.bloque({ id: CERCA, nombre: 'Cerca', ...madera, choca: true, cerca: true, modelo: cerca, variante: (m, p) => uniones(m, p, r.num(ABIERTO)), giro: () => 0, miniatura: cercaChica, detalle: 'Se une sola con la de al lado. Los animales no la pueden trepar' });
    r.bloque({ id: PORTON, nombre: 'Portón', ...madera, choca: true, cerca: true, modelo: () => porton(false), giro: rumboPorton, miniatura: portonChico, detalle: 'Clic derecho para abrirlo y cerrarlo', alUsar: abrir(ABIERTO, 260) });
    r.bloque({ id: ABIERTO, nombre: 'Portón abierto', ...madera, colocable: false, modelo: () => porton(true), giro: rumboPorton, miniatura: portonChico, suelta: { [PORTON]: 1 }, alUsar: abrir(PORTON, 200) });
    r.bloque({
      id: COLMENA, nombre: 'Colmena', arriba: '#d8bd82', lado: '#8d9a9c', pisada: 'madera', dureza: 0.6, choca: true, modelo: colmena, giro: rumboFrente, miniatura: colmenaChica, detalle: 'Cerca de plantas crecidas junta miel, y las hace crecer más rápido',
      alUsar(j) {
        if (j.jugador.agachado) return false;
        j.avisar(`Todavía no hay miel. Las abejas salen de día, sin lluvia, y necesitan plantas del jardín a menos de ${VUELAN} bloques.`, 4500);
        return true;
      },
    });
    r.bloque({ id: MIEL, nombre: 'Miel', arriba: '#f0b63c', lado: '#d98a17', detalle: 'Se come: cura dos corazones. También va a la sartén', miniatura: frascoMiel, enMano: (j) => comer(j, 4) });
    r.receta({ da: CERCA, cantidad: 4, pide: { 'base:tabla': 2, 'base:tronco': 1 } });
    r.receta({ da: PORTON, cantidad: 1, pide: { 'base:tabla': 3 } });
    r.receta({ da: COLMENA, cantidad: 1, pide: { 'base:tabla': 6, 'base:nubita': 1, 'jardin:soplo': 2 } });

    let mansos: Manso[] = [], vivos = new Map<Manso, Vivo>(), panales = new Map<string, Panal>(), vistos = new Set<string>(), guardado: Datos | null = null, revisar = 0, oyendo = false;
    const enMano = (j: Juego) => { const n = j.inventario.actual; return j.inventario.cuenta(n) > 0 ? r.def(n).id : ''; };
    const contar = (j: Juego, cual: string, texto: string) => { if (!vistos.has(cual)) { vistos.add(cual); j.avisar(texto, 7000); return true; } return false; };
    const corazones = (j: Juego, [x, y, z]: Vec3, n = 6) => j.render.particulas.estallar([x - 0.5, y - 0.1, z - 0.5], { arriba: '#ff9f9a', lado: '#ffd9cf' }, n);
    const nombre = (a: Manso) => (a.tipo === 'gallinas' ? (esCria(a) ? 'pollito' : a.variante === GALLO ? 'gallo' : 'gallina') : esCria(a) ? 'conejito' : 'conejo');
    const al = (a: Manso) => (nombre(a) === 'gallina' ? 'a la gallina' : `al ${nombre(a)}`);

    const darDeComer = (j: Juego, a: Manso): void => {
      const c = alimentar(a, mansos), el = nombre(a) === 'gallina' ? 'La gallina' : `El ${nombre(a)}`;
      if (c.que === 'lleno') return j.avisar(a.busca ? `${el} ya comió. Dale también a otro que esté cerca.` : `${el} no tiene hambre por ahora.`, 2500);
      if (c.que === 'tope') return j.avisar(`No entran más: ya tenés ${TOPE}.`, 2500);
      j.inventario.gastar(j.inventario.actual);
      corazones(j, a.pos);
      if (c.que === 'nace') {
        mansos.push(c.cria);
        j.eventos.emitir('experiencia', { puntos: 4 });
        corazones(j, c.cria.pos, 12);
        piar();
        [659, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.06, demora: i * 0.1 }));
        j.avisar(a.tipo === 'gallinas' ? '¡Nació un pollito! Si le das semillas crece más rápido.' : '¡Nació un conejito! Si le das de comer crece más rápido.', 4000);
        return;
      }
      if (c.que === 'busca' && !contar(j, 'pareja', `${el} comió contento. Dale de comer a otro que esté cerca y van a tener cría.`)) sonar({ tono: 620, hasta: 780, dura: 0.1, onda: 'triangle', volumen: 0.05 });
    };
    const mostrar = (j: Juego, a: Manso, rumbo?: number): void => {
      const logica = new DeTierra(MANSA[a.tipo], a.pos, a.casa), gallina = a.tipo === 'gallinas', cria = esCria(a);
      if (rumbo !== undefined) logica.cuerpo.rumbo = rumbo;
      const figura = !gallina ? new FiguraConejo(a.variante) : cria ? new FiguraPollito() : new FiguraGallina(a.variante);
      const come = () => gusta[a.tipo](enMano(j));
      const v: Vivo = {
        dato: a, logica, figura,
        blanco: { get nombre() { const n = nombre(a); return n[0]!.toUpperCase() + n.slice(1); }, radio: 0.4, centro: () => logica.centro, alGolpear: (juego) => logica.asustar(juego.jugador.pos) },
        charla: {
          centro: () => logica.centro,
          get radio() { return !gallina || come() ? 0.42 : 0; },
          get rotulo() { return `${come() ? 'Darle de comer' : 'Acariciar'} ${al(a)}`; },
          get gesto() { return come() ? 'da' : 'acaricia'; },
          alUsar(juego) {
            if (!come()) { corazones(juego, a.pos); return sonar({ tono: 900, hasta: 1100, dura: 0.08, volumen: 0.03 }); }
            const antes = juego.inventario.cuenta(juego.inventario.actual);
            darDeComer(juego, a);
            // Un conejo contento, de paso, escarba.
            if (gallina || esCria(a) || a.da || juego.inventario.cuenta(juego.inventario.actual) === antes) return;
            a.da = CAVA;
            const p = SILVESTRES[Math.floor(Math.random() * SILVESTRES.length)]!, [x, y, z] = a.pos;
            juego.render.particulas.estallar([x - 0.5, y - 0.3, z - 0.5], { arriba: '#7a5a3c', lado: '#5b412b' }, 16);
            juego.caidos.soltar(r.num(idSemilla(p)), 2, [x, y + 0.3, z], [0, 3, 0]);
          },
        },
      };
      vivos.set(a, v);
      j.render.objetos.add(figura.objeto);
      j.golpeables.add(v.blanco);
      j.interactuables.add(v.charla);
    };
    const esconder = (j: Juego, v: Vivo): void => {
      j.render.objetos.remove(v.figura.objeto);
      j.golpeables.delete(v.blanco);
      j.interactuables.delete(v.charla);
      vivos.delete(v.dato);
    };

    const nuevoPanal = (j: Juego, dato: Colmena): Panal => {
      const [x, y, z] = dato.pos, p: Panal = {
        dato, flores: [], abejas: [],
        charla: {
          centro: () => [x + 0.5, y + 0.5, z + 0.5],
          get radio() { return dato.miel && !j.jugador.agachado ? 0.72 : 0; },
          get rotulo() { return dato.miel === 1 ? 'Juntar un frasco de miel' : `Juntar ${dato.miel} frascos de miel`; },
          alUsar(juego) {
            juego.inventario.sumar(r.num(MIEL), dato.miel);
            dato.miel = 0;
            sonar({ tono: 420, hasta: 620, dura: 0.16, onda: 'triangle' });
          },
        },
      };
      panales.set(dato.pos.join(), p);
      j.interactuables.add(p.charla);
      return p;
    };
    const sacarPanal = (j: Juego, p: Panal): void => {
      for (const a of p.abejas) j.render.objetos.remove(a.figura.objeto);
      j.interactuables.delete(p.charla);
      panales.delete(p.dato.pos.join());
    };

    /** Una vez por segundo: qué animales se ven, dónde hay colmenas y qué flores tienen. */
    const mirarAlrededor = (j: Juego): void => {
      for (const a of mansos) {
        const d = lejos(a.pos, j.jugador.pos), v = vivos.get(a);
        if (!v && d < APARECE) mostrar(j, a); else if (v && d > OLVIDA) esconder(j, v);
      }
      const flores: Vec3[] = [], num = r.num(COLMENA), hay = new Set<string>();
      for (const [i, n] of j.mundo.sueltos) {
        if (n === num) {
          const pos = j.mundo.posicion(i), k = pos.join();
          hay.add(k);
          if (!panales.has(k)) nuevoPanal(j, { pos, miel: 0, avance: 0 });
        } else if (/^jardin:.+-[23]$/.test(r.def(n).id)) flores.push(j.mundo.posicion(i));
      }
      const vuelan = !j.esNoche && j.lluvia < 0.25;
      for (const [k, p] of panales) {
        if (!hay.has(k)) { sacarPanal(j, p); continue; }
        const { pos } = p.dato, [x, y, z] = pos;
        p.flores = vuelan ? flores.filter((f) => lejos(f, pos) < VUELAN) : [];
        const quiero = p.flores.length && lejos(pos, j.jugador.pos) < SE_VEN ? ABEJAS : 0;
        if (p.abejas.filter((a) => !a.figura.seVa).length < quiero) {
          const g = r.def(num).giro!(j.mundo, pos), a = { logica: new Abeja([x + 0.5 + Math.sin(g) * 0.5, y + 0.35, z + 0.5 + Math.cos(g) * 0.5]), figura: new FiguraAbeja() };
          j.render.objetos.add(a.figura.objeto);
          p.abejas.push(a);
        } else if (!quiero) for (const a of p.abejas) a.figura.seVa = true;
      }
    };

    /** Un lugar por grupo de animales, y las colmenas. */
    r.lugar({ id: 'corral', lista: () => {
      const corrales: Manso[][] = [];
      for (const a of mansos) { const c = corrales.find(([b]) => lejos(a.casa, b!.casa) < 16); if (c) c.push(a); else corrales.push([a]); }
      return [
        ...corrales.map((c, i) => {
          const g = c.filter((a) => a.tipo === 'gallinas').length, k = c.length - g, varios = (n: number, uno: string) => (n ? [`${n} ${uno}${n > 1 ? 's' : ''}`] : []);
          return { id: `corral:${i}`, nombre: 'Tus animales', detalle: [...varios(g, 'gallina'), ...varios(k, 'conejo')].join(' y '), pos: c[0]!.casa, signo: 'corral', color: '#8fd06a', propio: true } as const;
        }),
        ...[...panales.values()].map(({ dato }) => ({ id: `colmena:${dato.pos.join()}`, nombre: 'Colmena', detalle: dato.miel ? `Tiene ${dato.miel} ${dato.miel > 1 ? 'frascos' : 'frasco'} de miel` : 'Todavía sin miel', pos: dato.pos, signo: 'punto', color: '#f0b63c', propio: true } as const)),
      ];
    } });
    r.sistema({
      id: 'corral',
      guardar: (): Datos => ({ mansos: mansos.map((a) => ({ ...a, pos: [...a.pos], casa: [...a.casa] })), colmenas: [...panales.values()].map((p) => ({ ...p.dato })), vistos: [...vistos] }),
      cargar(_, d) { guardado = d as Datos; },
      viaja: (d, alla) => ({ mansos: [], colmenas: [], ...(alla as Datos | undefined), vistos: (d as Datos).vistos }),
      iniciar(j) {
        mansos = guardado?.mansos ?? [];
        vistos = new Set(guardado?.vistos);
        vivos = new Map();
        panales = new Map();
        for (const c of guardado?.colmenas ?? []) nuevoPanal(j, c);
        guardado = null;
        revisar = 0;
        polen.hay = (pos) => [...panales.values()].some((p) => lejos(p.dato.pos, pos) < VUELAN);
        adopcion.recibir = (juego, { tipo, variante, pos, rumbo }) => {
          if (mansos.filter((a) => a.tipo === tipo).length >= TOPE) return false;
          const a = nuevoManso(tipo, variante, pos);
          mansos.push(a);
          mostrar(juego, a, rumbo);
          vivos.get(a)!.figura.aparecer();
          const c = alimentar(a, mansos);
          if (c.que === 'nace') { mansos.push(c.cria); corazones(juego, c.cria.pos, 12); piar(); }
          const texto = `${nombre(a) === 'gallina' ? 'Esta gallina ya es tuya' : `Este ${nombre(a)} ya es tuyo`}`;
          if (c.que === 'nace') juego.avisar(`${texto}, ¡y nació ${tipo === 'gallinas' ? 'un pollito' : 'un conejito'}!`, 4500);
          else if (!contar(juego, 'propio', `${texto}: te sigue si le mostrás comida y se queda donde lo dejes. Si le das de comer a otro que esté cerca, van a tener cría.`)) juego.avisar(`${texto}.`, 2500);
          return true;
        };
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:romper', ({ pos, bloque }) => {
          const p = bloque.id === COLMENA && panales.get(pos.join());
          if (!p) return;
          if (p.dato.miel) j.soltar(MIEL, p.dato.miel, pos);
          sacarPanal(j, p);
        });
      },
      actualizar(j, dt) {
        if ((revisar -= dt) <= 0) { revisar = 1; mirarAlrededor(j); }
        const { pos, agachado, vel } = j.jugador, id = enMano(j), rapidez = Math.hypot(vel[0], vel[2]), noche = j.esNoche;
        for (const a of mansos) {
          const crecio = pasar(a, dt);
          let v = vivos.get(a);
          if (!v) continue;
          const l = v.logica;
          if (crecio) {
            const { rumbo } = l.cuerpo;
            esconder(j, v);
            mostrar(j, a, rumbo);
            v = vivos.get(a)!;
            v.figura.aparecer();
            corazones(j, a.pos);
          }
          const { cuerpo } = v.logica;
          v.logica.actualizar(j.mundo, { pos, agachado, rapidez, convida: gusta[a.tipo](id) }, noche, dt);
          // Se cayó: vuelve a donde lo habían dejado.
          if (cuerpo.pos[1] < -10) { const p = apoyar(j.mundo, a.casa) ?? j.jugador.pos; for (const e of [0, 1, 2] as const) { cuerpo.pos[e] = p[e]; cuerpo.vel[e] = 0; } }
          for (const e of [0, 1, 2] as const) a.pos[e] = cuerpo.pos[e];
          // Su lugar es el último al que lo llevaron.
          if (v.logica.animo === 'sigue') for (const e of [0, 1, 2] as const) a.casa[e] = a.pos[e];
          v.figura.tam = esCria(a) ? (a.tipo === 'gallinas' ? 1 : 0.5) + 0.25 * (a.edad / CRECE) : 1;
          v.figura.actualizar(v.logica, dt);
          if (a.busca && Math.random() < dt * 1.2) corazones(j, a.pos, 2);
          if (a.tipo !== 'gallinas' || esCria(a) || a.variante === GALLO || noche || a.da) continue;
          a.da = CADA_HUEVO * (0.8 + Math.random() * 0.4);
          let hay = 0;
          for (const c of j.caidos.lista) if (c.num === r.num(HUEVO) && lejos(c.pos, a.pos) < 10) hay += c.cantidad;
          if (hay < HUEVOS) { j.caidos.soltar(r.num(HUEVO), 1, [a.pos[0], a.pos[1] + 0.15, a.pos[2]]); sonar({ tono: 560, hasta: 400, dura: 0.08, onda: 'sawtooth', volumen: 0.04 / (1 + lejos(a.pos, pos) / 6) }); }
        }
        for (const p of panales.values()) {
          juntar(p.dato, p.flores.length, dt);
          const [x, y, z] = p.dato.pos, metas: Vec3[] = p.flores.length ? [...p.flores, [x, y - 0.1, z]] : [];
          p.abejas = p.abejas.filter((a) => {
            a.logica.actualizar(metas, dt);
            a.figura.actualizar(a.logica, dt);
            if (a.figura.termino) { j.render.objetos.remove(a.figura.objeto); return false; }
            return true;
          });
        }
      },
    });
  },
} satisfies Paquete;
