import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, DefBloque, Paquete, Vec3 } from '../../motor/tipos';
import { crecer, type Forma } from './arbol';
import { sinTronco } from './copa';
import { brote, broteChico } from './modelos';

/** Segundos que tarda en caer cada hoja: de ESPERA a ESPERA + DURA, cada una por su lado. */
const ESPERA = 4, DURA = 26;
/** Una de cada tantas deja algo al caer. */
const DEJA = 1 / 3;
/** Una de cada tantas hojas, al caer o al romperla, deja un brote. De un árbol salen unos tres. */
const BROTA = 1 / 13;
/** Segundos que tarda un brote en ser árbol, y cada cuánto vuelve a probar si no tiene lugar. */
const TARDA = 200, HASTA_MAS = 200, REINTENTA = 15;
const ABONO = 'granja:abono';
interface Especie { id: DefBloque['id']; nombre: string; tronco: string; hojas: string; forma: Forma; hoja: Color; madera: Color }
/** Los árboles que se pueden plantar. Para sumar uno alcanza con un renglón. */
const ESPECIES: readonly Especie[] = [
  { id: 'hojarasca:brote', nombre: 'Brote de árbol', tronco: 'base:tronco', hojas: 'base:fronda', forma: 'paraguas', hoja: '#7f9a45', madera: '#8b7762' },
  { id: 'hojarasca:brote-cerezo', nombre: 'Brote de cerezo', tronco: 'cerezos:tronco', hojas: 'cerezos:flores', forma: 'nube', hoja: '#f0a8c2', madera: '#6b4a45' },
  { id: 'hojarasca:brote-baobab', nombre: 'Brote de baobab', tronco: 'sabana:tronco', hojas: 'sabana:hojas', forma: 'paraguas', hoja: '#a3a04a', madera: '#a58468' },
  { id: 'hojarasca:brote-ceibo', nombre: 'Brote de árbol de la selva', tronco: 'selva:tronco', hojas: 'selva:hojas', forma: 'nube', hoja: '#3f8a45', madera: '#6a5540' },
  { id: 'hojarasca:brote-palmera', nombre: 'Brote de palmera', tronco: 'palmares:tronco', hojas: 'palmares:hojas', forma: 'paraguas', hoja: '#6fae4a', madera: '#b09468' },
];
type Celda = [x: number, y: number, z: number, falta: number];
interface Datos { caen: Celda[]; puestas: string[]; /** Brotes plantados. Las primeras partidas no lo tienen. */ crecen?: Celda[] }

/** Lo que otros paquetes pueden hacer con un brote plantado. */
export const arboles: {
  /** Lo hace árbol ya. null si ahí no hay un brote, false si no tiene lugar. */
  crecer: (j: Juego, pos: Vec3) => boolean | null;
  /** Lo que se lleva en la mano se usa sobre el brote: tocarlo no dice cuánto le falta. */
  cede: (j: Juego) => boolean;
} = { crecer: () => null, cede: () => false };

/** Al talar un árbol, las hojas que se quedan sin tronco se caen de a poco. Las que se colocan a mano quedan para siempre. A veces dejan un brote, que plantado se hace árbol. */
export default {
  id: 'hojarasca',
  requiere: ['base'],
  instalar(r) {
    let caen = new Map<string, Celda>(), puestas = new Set<string>(), crecen = new Map<string, Celda>(), cargado: Datos | null = null, oyendo = false;
    const esHoja = (n: number) => r.bloques[n]?.follaje === 'hojas', esTronco = (n: number) => r.bloques[n]?.texturas[1] === 'corteza';
    const revisar = (j: Juego, pos: Vec3): void => {
      for (const p of sinTronco(j.mundo, pos, esHoja, esTronco)) {
        const k = p.join();
        if (!puestas.has(k) && !caen.has(k)) caen.set(k, [...p, ESPERA + Math.random() * DURA]);
      }
    };
    const especies = ESPECIES.filter((e) => r.existe(e.tronco) && r.existe(e.hojas)), especieDe = (num: number) => especies.find((e) => r.bloques[num]?.id === e.id);
    const quizasBrote = (j: Juego, num: number, pos: Vec3): boolean => {
      const e = especies.find((x) => r.bloques[num]?.id === x.hojas);
      if (!e || j.creativo || Math.random() >= BROTA) return false;
      j.soltar(e.id, 1, pos);
      return true;
    };
    const libre = (j: Juego) => (p: Vec3): boolean => j.mundo.dentro(...p) && !j.jugador.ocupa(p) && (!j.mundo.get(...p) || esHoja(j.mundo.get(...p)));
    /** Reemplaza el brote por un árbol. Devuelve false, sin cambiar nada, si no hay lugar. */
    const hacerArbol = (j: Juego, pos: Vec3, e: Especie): boolean => {
      const a = j.jugador.ocupa(pos) ? null : crecer(pos, e.forma, libre(j));
      if (!a) return false;
      const { mundo } = j;
      for (const p of a.tronco) { mundo.cambiar(...p, r.num(e.tronco)); puestas.delete(p.join()); }
      for (const p of a.hojas) if (!mundo.get(...p)) { mundo.cambiar(...p, r.num(e.hojas)); puestas.delete(p.join()); }
      crecen.delete(pos.join());
      const punta = a.tronco[a.tronco.length - 1]!;
      j.render.particulas.estallar(punta, r.def(r.num(e.hojas)), 40);
      const cerca = Math.hypot(...pos.map((v, i) => v - j.jugador.pos[i]!)) < 25;
      if (cerca) [196, 262, 330].forEach((tono, i) => sonar({ tono, hasta: tono * 1.2, dura: 0.35, onda: 'triangle', volumen: 0.07, demora: i * 0.08 }));
      return true;
    };
    arboles.crecer = (j, pos) => { const e = especieDe(j.mundo.get(...pos)); return e ? hacerArbol(j, pos, e) : null; };
    for (const e of especies) {
      r.bloque({
        id: e.id, nombre: e.nombre, arriba: e.hoja, lado: e.madera, dureza: 0.1, modelo: () => brote(e.hoja, e.madera), miniatura: () => broteChico(e.hoja, e.madera),
        detalle: 'Se planta en el pasto o la tierra, con lugar libre arriba. Con el tiempo se hace un árbol',
        enMano(j, a) {
          if (!a) return false;
          const pos: Vec3 = [a.pos[0], a.pos[1] + 1, a.pos[2]], suelo = r.def(a.num).id;
          if (a.normal[1] !== 1 || (suelo !== 'base:arcilla' && !r.tierras.some((b) => b.suelo.cima === suelo))) { j.avisar('Los brotes van sobre pasto, tierra, nieve o arena.', 2200); return false; }
          if (!j.mundo.dentro(...pos) || j.mundo.get(...pos)) return false;
          j.ponerBloque(pos, e.id);
          crecen.set(pos.join(), [...pos, TARDA + Math.random() * HASTA_MAS]);
          sonar({ tono: 220, hasta: 320, dura: 0.12, onda: 'triangle' });
          if (!crecer(pos, e.forma, (p) => libre(j)(p) || j.jugador.ocupa(p))) j.avisar('Ahí no tiene lugar para crecer: despejá seis bloques para arriba.', 4000);
          return true;
        },
        alUsar(j, pos) {
          const num = r.existe(ABONO) ? r.num(ABONO) : 0;
          if (j.jugador.agachado || arboles.cede(j)) return false;
          if (num && j.inventario.actual === num && j.inventario.cuenta(num)) {
            if (hacerArbol(j, pos, e)) j.inventario.gastar(num); else j.avisar('No tiene lugar para crecer: despejá seis bloques para arriba.', 3000);
            return true;
          }
          const falta = crecen.get(pos.join())?.[3] ?? 0;
          j.avisar(falta > 60 ? `Le faltan unos ${Math.ceil(falta / 60)} minutos para ser un árbol. Con abono crece al instante.` : falta > REINTENTA ? 'Le falta muy poco para ser un árbol.' : 'Está por crecer. Si tarda, le falta lugar arriba.', 3000);
          return true;
        },
      });
      r.ficha({ id: e.id, capitulo: 'Huerta', nombre: e.nombre, objeto: e.id, detalle: 'Se planta y en unos minutos se hace un árbol, si tiene seis bloques libres para arriba. Con abono crece al instante.', pista: 'Talá un árbol y esperá a que caigan las hojas: algunas dejan un brote.' });
    }
    r.sistema({
      id: 'hojarasca',
      guardar: (): Datos => ({ caen: [...caen.values()], puestas: [...puestas], crecen: [...crecen.values()] }),
      cargar(_, d) { cargado = d as Datos; },
      iniciar(j) {
        caen = new Map(cargado?.caen.map((c) => [c.slice(0, 3).join(), c]));
        puestas = new Set(cargado?.puestas);
        crecen = new Map(cargado?.crecen?.map((c) => [c.slice(0, 3).join(), c]));
        cargado = null;
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:poner', ({ pos, bloque }) => { if (bloque.follaje === 'hojas') puestas.add(pos.join()); });
        j.eventos.on('bloque:romper', ({ pos, bloque }) => {
          // Las puestas a mano no dan brotes: si no, se sacarían sin fin.
          if (bloque.follaje === 'hojas') { if (!puestas.delete(pos.join())) quizasBrote(j, bloque.num, pos); }
          else if (esTronco(bloque.num)) revisar(j, pos);
          else if (especieDe(bloque.num)) crecen.delete(pos.join());
          // Sin suelo, el brote se suelta.
          const arriba: Vec3 = [pos[0], pos[1] + 1, pos[2]], num = j.mundo.get(...arriba);
          if (especieDe(num)) j.romper({ pos: arriba, num }, true);
        });
      },
      actualizar(j, dt) {
        for (const [k, c] of crecen) {
          if ((c[3] -= dt) > 0) continue;
          const pos: Vec3 = [c[0], c[1], c[2]], e = especieDe(j.mundo.get(...pos));
          if (!e) crecen.delete(k); else if (!hacerArbol(j, pos, e)) c[3] = REINTENTA;
        }
        for (const [k, c] of caen) {
          if ((c[3] -= dt) > 0) continue;
          caen.delete(k);
          const pos: Vec3 = [c[0], c[1], c[2]], num = j.mundo.get(...pos);
          // Mientras esperaba pudieron sacarla, o poner un tronco al lado.
          if (!esHoja(num) || puestas.has(k) || !sinTronco(j.mundo, pos, esHoja, esTronco).some((p) => p.join() === k)) continue;
          j.mundo.cambiar(...pos, 0);
          j.render.particulas.estallar(pos, r.def(num), 6);
          if (!quizasBrote(j, num, pos) && !j.creativo && Math.random() < DEJA) j.soltar(r.def(num).id, 1, pos);
        }
      },
    });
  },
} satisfies Paquete;
