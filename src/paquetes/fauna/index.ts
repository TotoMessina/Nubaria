import type { Juego } from '../../motor/juego';
import { enAnillo, enNucleo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Isla, Paquete, Vec3 } from '../../motor/tipos';
import { idSemilla, plaga } from '../jardin/cultivo';
import { comer, plantas } from '../jardin/plantas';
import { adopcion, gusta } from './adopcion';
import { Abeja, Gaviota } from './aire';
import { aperturaDe, CERRADO } from '../comienzo/apertura-reglas';
import { FiguraAbeja, FiguraConejo, FiguraGallina, FiguraGaviota, FiguraNido, GALLO, huevo, tortilla } from './dibujo';
import { apoyar, claro, hogares, type Hogar } from './lugares';
import { CONEJO, DeTierra, GALLINA } from './suelo';

/** Metros a los que aparecen los animales de tierra, y a los que dejan de existir. */
const APARECE = 42, OLVIDA = 56;
const GALLINAS = 4, CONEJOS = 2, GAVIOTAS = 5, ABEJAS = 5;
/** Metros a la redonda en los que las abejas buscan plantas. */
const JARDIN = 14;
/** Segundos por huevo con las gallinas cerca, cuánto adelanta darles semillas, y cuántos entran en el nido. */
const CADA_HUEVO = 75, CONVITE = 40, NIDO = 3;
/** Segundos hasta que un conejo vuelve a tener ganas de cavar. */
const CAVA = 120;
/** Segundos hasta que vienen otros conejos si te quedaste con todos los de un lugar. */
const VUELVEN = 240;
/** Metros desde los que un conejo ve un cultivo, a los que lo alcanza, y mordidas por segundo cuando está al lado. */
const HUELE = 14, MUERDE = 1, HAMBRE = 0.12;

/** Las semillas que puede desenterrar un conejo: las cruzas hay que lograrlas. */
const SILVESTRES = plantas.filter((p) => !p.cruza);
const lejos = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
/** Un sonido que se oye menos cuanto más lejos está; `demora` va en segundos. */
const oir = (d: number, volumen: number, notas: [tono: number, hasta: number, dura: number, demora: number, onda?: OscillatorType][]) => {
  const v = volumen / (1 + d / 6);
  if (v > 0.003) for (const [tono, hasta, dura, demora, onda = 'triangle'] of notas) sonar({ tono, hasta, dura, demora, onda, volumen: v });
};
const cloquear = (d: number) => { const t = 520 + Math.random() * 90; oir(d, 0.05, [[t, t * 0.7, 0.07, 0, 'sawtooth'], [t * 1.05, t * 0.7, 0.06, 0.16, 'sawtooth'], ...(Math.random() < 0.4 ? [[t, t * 1.5, 0.22, 0.32, 'sawtooth'] as [number, number, number, number, OscillatorType]] : [])]); };
const cacarear = (d: number) => oir(d, 0.08, [0, 1, 2, 3, 4].map((i) => [780 + (i % 2) * 160, 520, 0.09, i * 0.1, 'sawtooth']));
const quiquiriqui = (d: number) => oir(d, 0.22, [[520, 700, 0.16, 0, 'sawtooth'], [760, 880, 0.14, 0.2, 'sawtooth'], [900, 1080, 0.2, 0.38, 'sawtooth'], [1080, 620, 0.75, 0.6, 'sawtooth']]);
const graznar = (d: number) => oir(d, 0.13, [0, 1, 2].map((i) => [1500 - i * 70, 860 - i * 30, 0.26, i * 0.34]));

interface Animal { logica: DeTierra; figura: FiguraGallina | FiguraConejo; blanco: Golpeable; charla: Interactuable; cavo: number }
interface Grupo { hogar: Hogar; animales: Animal[]; nido: FiguraNido | null; charla: Interactuable | null; pos: Vec3 }
/** Los hogares se guardan para que no se muden si se construye alrededor. */
interface Guardado { huevos: Record<string, number>; vistos: string[]; casas: Hogar[] }

/** Los animales de todos los días: gallinas, conejos, gaviotas y abejas. Sólo existen los que están cerca. */
export default {
  id: 'fauna',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    r.bloque({ id: 'fauna:huevo', nombre: 'Huevo', arriba: '#dcb48c', detalle: 'Se come: cura un corazón', miniatura: () => huevo(3.4), enMano: (j) => comer(j, 2) });
    r.bloque({ id: 'fauna:tortilla', nombre: 'Tortilla', arriba: '#e0b04e', detalle: 'Se come: cura cinco corazones', miniatura: tortilla, enMano: (j) => comer(j, 10) });
    r.receta({ da: 'fauna:tortilla', cantidad: 1, pide: { 'fauna:huevo': 4 } });

    let casas: Hogar[] = [], grupos = new Map<string, Grupo>(), gaviotas: { logica: Gaviota; figura: FiguraGaviota; blanco: Golpeable }[] = [], abejas: { logica: Abeja; figura: FiguraAbeja }[] = [];
    let huevos: Record<string, number> = {}, puesta = 0, vistos = new Set<string>(), cargado = false, revisar = 0, eraNoche = false, flores: Vec3[] = [], voz = 5;

    const enMano = (j: Juego) => { const n = j.inventario.actual; return j.inventario.cuenta(n) > 0 ? r.def(n).id : ''; };
    /** Lugares que se quedaron sin animales, y cuánto falta para que vuelva a haber. */
    const vacios = new Map<string, number>();
    const presentar = (j: Juego, cual: string, texto: string) => { if (!vistos.has(cual) && j.aconsejar(texto, 6000)) vistos.add(cual); };
    const corazones = (j: Juego, [x, y, z]: Vec3) => j.render.particulas.estallar([x - 0.5, y - 0.1, z - 0.5], { arriba: '#ff9f9a', lado: '#ffd9cf' }, 10);
    const dist = (j: Juego, p: readonly number[]) => lejos(p, j.jugador.pos);

    const nuevoAnimal = (j: Juego, h: Hogar, i: number): Animal => {
      const gallina = h.tipo === 'gallinas', a = i * 2.4 + 0.5, d = 1.2 + i * 0.35;
      const cerca = apoyar(j.mundo, [h.pos[0] + Math.cos(a) * d, h.pos[1], h.pos[2] + Math.sin(a) * d]);
      const logica = new DeTierra(gallina ? GALLINA : CONEJO, cerca && Math.abs(cerca[1] - h.pos[1]) < 3 ? cerca : h.pos, h.pos);
      const variante = gallina ? (i ? (i - 1) % GALLO : GALLO) : h.bioma === 'escarcha' ? 1 : i % 2 ? 2 : 0, figura = gallina ? new FiguraGallina(variante) : new FiguraConejo(variante);
      const animal: Animal = {
        logica, figura, cavo: 0,
        // No se los puede lastimar: salen corriendo.
        blanco: { nombre: !gallina ? 'Conejo' : variante === GALLO ? 'Gallo' : 'Gallina', radio: 0.4, centro: () => logica.centro, alGolpear(juego) { logica.asustar(juego.jugador.pos); if (gallina) cacarear(1); } },
        charla: {
          centro: () => logica.centro,
          get radio() { return logica.animo !== 'huye' && (!gallina || gusta.gallinas(enMano(j))) ? 0.45 : 0; },
          get rotulo() { return gallina ? 'Darle de comer' : gusta.conejos(enMano(j)) ? 'Convidarle al conejo' : 'Acariciar al conejo'; },
          get gesto() { return gallina || gusta.conejos(enMano(j)) ? 'da' : 'acaricia'; },
          alUsar(juego) {
            corazones(juego, logica.centro);
            // El que come de tu mano se queda con vos. En un gallinero siempre queda alguna.
            const g = grupos.get(h.id)!;
            if (gusta[h.tipo](enMano(juego)) && g.animales.length > (gallina ? 1 : 0) && adopcion.recibir?.(juego, { tipo: h.tipo, variante, pos: [...logica.cuerpo.pos], rumbo: logica.cuerpo.rumbo })) {
              juego.inventario.gastar(juego.inventario.actual);
              sacarAnimal(juego, animal);
              g.animales = g.animales.filter((a) => a !== animal);
              if (!g.animales.length) vacios.set(h.id, VUELVEN);
              return;
            }
            if (gallina) {
              juego.inventario.gastar(juego.inventario.actual);
              puesta += CONVITE;
              return cloquear(1);
            }
            sonar({ tono: 900, hasta: 1100, dura: 0.08, volumen: 0.03 });
            if (!gusta.conejos(enMano(juego))) return;
            juego.inventario.gastar(juego.inventario.actual);
            if (animal.cavo > 0) return juego.avisar('El conejo come contento. Ya cavó hace un rato.', 2500);
            animal.cavo = CAVA;
            const p = SILVESTRES[Math.floor(Math.random() * SILVESTRES.length)]!, [x, y, z] = logica.cuerpo.pos;
            juego.render.particulas.estallar([x - 0.5, y - 0.3, z - 0.5], { arriba: '#7a5a3c', lado: '#5b412b' }, 16);
            juego.caidos.soltar(r.num(idSemilla(p)), 3, [x, y + 0.3, z], [0, 3, 0]);
            juego.avisar(`El conejo escarbó y desenterró semillas de ${p.nombre}.`, 3500);
          },
        },
      };
      j.render.objetos.add(figura.objeto);
      j.golpeables.add(animal.blanco);
      j.interactuables.add(animal.charla);
      return animal;
    };
    const nuevoGrupo = (j: Juego, h: Hogar): Grupo => {
      const g: Grupo = { hogar: h, animales: [], nido: null, charla: null, pos: h.pos };
      if (h.tipo === 'gallinas') {
        const nido = (g.nido = new FiguraNido());
        g.charla = {
          nombre: 'Nido',
          centro: () => [g.pos[0], g.pos[1] + 0.12, g.pos[2]],
          get radio() { return huevos[h.id] ? 0.45 : 0; },
          get rotulo() { const n = huevos[h.id]!; return n === 1 ? 'Juntar un huevo' : `Juntar ${n} huevos`; },
          alUsar(juego) {
            juego.inventario.sumar(r.num('fauna:huevo'), huevos[h.id]!);
            huevos[h.id] = 0;
            nido.mostrar(0);
            sonar({ tono: 500, hasta: 720, dura: 0.12, onda: 'triangle' });
          },
        };
        huevos[h.id] ??= 1;
        nido.mostrar(huevos[h.id]!);
        j.render.objetos.add(nido.objeto);
        j.interactuables.add(g.charla);
      }
      for (let i = 0; i < (h.tipo === 'gallinas' ? GALLINAS : CONEJOS); i++) g.animales.push(nuevoAnimal(j, h, i));
      return g;
    };
    const sacarAnimal = (j: Juego, a: Animal) => { j.render.objetos.remove(a.figura.objeto); j.golpeables.delete(a.blanco); j.interactuables.delete(a.charla); };
    const sacarGrupo = (j: Juego, g: Grupo) => {
      for (const a of g.animales) sacarAnimal(j, a);
      if (g.nido) j.render.objetos.remove(g.nido.objeto);
      if (g.charla) j.interactuables.delete(g.charla);
    };
    const islaCerca = (j: Juego): Isla | undefined => [...j.islas].sort((a, b) => Math.hypot(a.x - j.jugador.pos[0], a.z - j.jugador.pos[2]) - Math.hypot(b.x - j.jugador.pos[0], b.z - j.jugador.pos[2]))[0];
    const nuevaGaviota = (j: Juego, I: Isla) => {
      const a = Math.random() * Math.PI * 2, d = I.r + 45, alto = I.y + 15 + Math.random() * 8;
      const logica = new Gaviota([I.x + Math.cos(a) * d, alto + 4, I.z + Math.sin(a) * d], [I.x, alto, I.z], I.r * 0.8 + 6 + Math.random() * 8, () => (I.bioma ? claro(j.mundo, r, I, Math.random, 0.95) : null));
      const figura = new FiguraGaviota(), blanco: Golpeable = { nombre: 'Gaviota', radio: 0.5, centro: () => [...logica.pos], alGolpear: () => { logica.espantar(); graznar(1); } };
      j.render.objetos.add(figura.objeto);
      j.golpeables.add(blanco);
      gaviotas.push({ logica, figura, blanco });
    };

    /** Dos veces por segundo: quién aparece, quién se va y dónde hay flores. */
    const mirarAlrededor = (j: Juego) => {
      const noche = j.esNoche, [px, py, pz] = j.jugador.pos;
      for (const h of casas) {
        const g = grupos.get(h.id), d = dist(j, h.pos);
        const falta = (vacios.get(h.id) ?? 0) - 0.5;
        if (falta > 0) { vacios.set(h.id, falta); continue; }
        if (!g && d < APARECE && !(noche && h.tipo === 'conejos')) grupos.set(h.id, nuevoGrupo(j, h));
        else if (g && d > OLVIDA) { sacarGrupo(j, g); grupos.delete(h.id); }
        else if (g?.nido) {
          const p = apoyar(j.mundo, h.pos);
          g.nido.objeto.visible = !!p;
          if (p) { g.pos = p; g.nido.objeto.position.set(...p); }
        }
      }
      const I = islaCerca(j);
      if (I && !noche && gaviotas.filter((g) => !g.figura.seVa).length < GAVIOTAS && Math.random() < 0.3) nuevaGaviota(j, I);
      for (const g of gaviotas) if (noche || dist(j, g.logica.pos) > 130) g.figura.seVa = true;

      const rico = noche ? [] : plaga.comestibles();
      for (const g of grupos.values()) if (g.hogar.tipo === 'conejos') for (const { logica: l } of g.animales) {
        const [cerca] = rico.filter((p) => Math.abs(p[1] - l.cuerpo.pos[1]) < 3).map((p) => ({ pos: [p[0] + 0.5, p[1], p[2] + 0.5] as Vec3, d: lejos([p[0] + 0.5, p[1], p[2] + 0.5], l.cuerpo.pos) })).filter((c) => c.d < HUELE).sort((a, b) => a.d - b.d);
        l.antojo = cerca?.pos ?? null;
      }

      flores = [];
      if (!noche && j.lluvia < 0.25) for (const [i, num] of j.mundo.sueltos) {
        const p = j.mundo.posicion(i);
        if (Math.abs(p[0] - px) < JARDIN && Math.abs(p[2] - pz) < JARDIN && Math.abs(p[1] - py) < 8 && /^jardin:.+-[23]$/.test(r.def(num).id)) flores.push(p);
      }
      const quiero = Math.min(ABEJAS, flores.length * 2);
      if (abejas.filter((a) => !a.figura.seVa).length < quiero) {
        const [x, y, z] = flores[Math.floor(Math.random() * flores.length)]!, logica = new Abeja([x + 0.5, y + 1.6, z + 0.5]), figura = new FiguraAbeja();
        j.render.objetos.add(figura.objeto);
        abejas.push({ logica, figura });
      }
      for (const a of abejas) if (!flores.length || dist(j, a.logica.pos) > JARDIN * 2) a.figura.seVa = true;
    };

    r.lugar({ id: 'fauna', lista: () => casas.filter((h) => !vacios.has(h.id)).map((h) => ({
      id: `hogar:${h.id}`, nombre: h.tipo === 'gallinas' ? 'Gallinero' : 'Madriguera de conejos', detalle: 'Animales silvestres', pos: h.pos, signo: 'animal', color: h.tipo === 'gallinas' ? '#f0a35a' : '#d9c7ae', cerca: 14,
    })) });
    r.ficha(
      { id: 'gallina', capitulo: 'Animales', nombre: 'Gallina', detalle: 'Deja huevos en el nido. Si come semillas de tu mano, se queda con vos.', pista: 'Vive en las islas verdes, alrededor de un nido.', figura: () => new FiguraGallina(0).objeto },
      { id: 'conejo', capitulo: 'Animales', nombre: 'Conejo', detalle: 'Se asusta si corrés: acercate agachado. Come zanahorias y arándanos, y desentierra semillas.', pista: 'Sale de día y se escapa de quien corre. Probá ir despacio.', figura: () => new FiguraConejo(0).objeto },
      { id: 'gaviota', capitulo: 'Animales', nombre: 'Gaviota', detalle: 'Da vueltas sobre las islas durante el día.', pista: 'De día, mirá hacia arriba.', figura: () => new FiguraGaviota().objeto, lejos: 26 },
      { id: 'abeja', capitulo: 'Animales', nombre: 'Abeja', detalle: 'Va de planta en planta. Con una colmena cerca, junta miel y ayuda a que todo crezca más rápido.', pista: 'Cultivá un jardín y esperá un día sin lluvia.', figura: () => new FiguraAbeja().objeto, lejos: 7 },
    );
    r.sistema({
      id: 'fauna',
      guardar: (): Guardado => ({ huevos, vistos: [...vistos], casas }),
      viaja: (d, alla) => ({ huevos: {}, casas: [], ...(alla as Guardado | undefined), vistos: (d as Guardado).vistos }),
      cargar(_, datos) { const d = datos as Partial<Guardado>; huevos = { ...d.huevos }; vistos = new Set(d.vistos); casas = d.casas ?? []; cargado = true; },
      iniciar(j) {
        if (!cargado) { huevos = {}; vistos = new Set(); casas = []; }
        cargado = false;
        if (!casas.length) casas = hogares(j.mundo, r, j.islas, j.semilla);
        // Una partida de antes de que hubiera islas en el borde.
        else if (casas.every((h) => enNucleo(h.pos[0], h.pos[2]))) casas = [...casas, ...hogares(j.mundo, r, j.islas, j.semilla).filter((h) => !enNucleo(h.pos[0], h.pos[2]))];
        // Y una de antes de que hubiera anillo.
        else if (!casas.some((h) => enAnillo(h.pos[0], h.pos[2]))) casas = [...casas, ...hogares(j.mundo, r, j.islas, j.semilla).filter((h) => enAnillo(h.pos[0], h.pos[2]))];
        vacios.clear();
        grupos = new Map(); gaviotas = []; abejas = []; flores = [];
        puesta = 0; revisar = 0; voz = 5; eraNoche = j.esNoche;
      },
      actualizar(j, dt) {
        const { pos, agachado, vel } = j.jugador, noche = j.esNoche, id = enMano(j), rapidez = Math.hypot(vel[0], vel[2]);
        if ((revisar -= dt) <= 0) { revisar = 0.5; mirarAlrededor(j); }

        const amanece = eraNoche && !noche;
        eraNoche = noche;
        let gallinas = 0, cercana = Infinity;
        for (const g of grupos.values()) {
          const visita = { pos, agachado, rapidez, convida: gusta[g.hogar.tipo](id) }, esGallinero = g.hogar.tipo === 'gallinas';
          if (esGallinero) {
            gallinas++;
            const d = dist(j, g.pos);
            cercana = Math.min(cercana, d);
            if (amanece) quiquiriqui(d);
            if (d < 9) presentar(j, 'gallinas', 'Un gallinero. Las gallinas dejan huevos en el nido; con semillas en la mano te siguen, y si les das, ponen más rápido.');
          }
          g.animales = g.animales.filter((a) => {
            const { logica: l, figura: f } = a;
            a.cavo = Math.max(0, a.cavo - dt);
            if (l.actualizar(j.mundo, visita, noche, dt) === 'asusta' && esGallinero) cacarear(dist(j, l.cuerpo.pos));
            if (l.antojo && l.animo !== 'huye' && lejos(l.antojo, l.cuerpo.pos) < MUERDE && Math.random() < dt * HAMBRE) { plaga.comer(l.antojo.map(Math.floor) as Vec3); l.antojo = null; }
            // Los conejos pasan la noche en la madriguera.
            if (l.cuerpo.pos[1] < -14 || (noche && !esGallinero)) f.seVa = true;
            f.actualizar(l, dt);
            if (f.termino) { sacarAnimal(j, a); return false; }
            return true;
          });
          if (!g.animales.length) { sacarGrupo(j, g); grupos.delete(g.hogar.id); }
          else if (!esGallinero && (aperturaDe(j)?.paso ?? CERRADO) >= CERRADO && dist(j, g.animales[0]!.logica.cuerpo.pos) < 12) presentar(j, 'conejos', 'Hay conejos. Si te ven de pie se escapan: agachate, o acercate con una zanahoria o un arándano en la mano.');
        }
        if (gallinas && !noche && (puesta += dt) >= CADA_HUEVO) {
          puesta = 0;
          for (const g of grupos.values()) if (g.nido) { huevos[g.hogar.id] = Math.min(NIDO, (huevos[g.hogar.id] ?? 0) + 1); g.nido.mostrar(huevos[g.hogar.id]!); }
        }
        if (!noche && (voz -= dt) <= 0) {
          voz = 5 + Math.random() * 9;
          if (cercana < 16 && Math.random() < 0.6) cloquear(cercana);
          else if (gaviotas.length) graznar(dist(j, gaviotas[Math.floor(Math.random() * gaviotas.length)]!.logica.pos));
        }
        gaviotas = gaviotas.filter((g) => {
          if (g.logica.actualizar(pos, dt) === 'asusta') graznar(dist(j, g.logica.pos));
          g.figura.actualizar(g.logica, dt);
          if (g.figura.termino) { j.render.objetos.remove(g.figura.objeto); j.golpeables.delete(g.blanco); return false; }
          return true;
        });
        abejas = abejas.filter((a) => {
          a.logica.actualizar(flores, dt);
          a.figura.actualizar(a.logica, dt);
          if (a.figura.termino) { j.render.objetos.remove(a.figura.objeto); return false; }
          return true;
        });
      },
    });
  },
} satisfies Paquete;
