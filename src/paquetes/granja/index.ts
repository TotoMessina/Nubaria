import type { Juego } from '../../motor/juego';
import { enAnillo, enConfin } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Golpeable, Interactuable, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import { apoyar } from '../fauna/lugares';
import { DeTierra } from '../fauna/suelo';
import { rinde, vuelveA } from '../jardin';
import { ambiente } from '../jardin/ambiente';
import { idEtapa, idFruto } from '../jardin/cultivo';
import { comer, plantas, type DefPlanta } from '../jardin/plantas';
import { frente } from '../maquinas/clases';
import { colocar, enchufes, oficios, type Oficio } from '../maquinas/extension';
import { FiguraRes } from './figuras';
import { aporta, bajoVidrio, conAgua, echar, GUARDA, HACE, LLEGAN, LLENO, MOJA, moja, type Compost } from './huerta';
import * as M from './modelos';
import { alimentar, COLORES, come, comeAlguna, CRECE, CUERPOS, esCria, estrellas, juntar, LECHE, lista, manadas, pasar, pastar, TOPE, type Especie, type Res } from './reses';

const VIDRIO = 'granja:vidrio', ABONO = 'granja:abono', COMPOSTERA = 'granja:compostera', LISTA = 'granja:compostera-lista', COMEDERO = 'granja:comedero', SERVIDO = 'granja:comedero-lleno', ASPERSOR = 'granja:aspersor', TIJERA = 'granja:tijera', BALDE = 'liquidos:balde';
/** Metros a los que se ven los animales, y a los que dejan de dibujarse. */
const APARECE = 40, OLVIDA = 48;
/** Segundos entre revisadas de los invernaderos, del riego y de los comederos. */
const REVISA = 8, RIEGA = 2, PASTA = 1;
/** Largo y medio ancho de lo que cosecha la cosechadora, y metros a los que llegan las otras. */
const LARGO = 5, ANCHO = 2, LLEGA = 5;
/** Lo que se pone en el comedero por vez. */
const PUNADO = 8;

const UNA: Record<Especie, { una: string; cria: string; de: string }> = {
  vacas: { una: 'la vaca', cria: 'el ternero', de: 'leche' }, ovejas: { una: 'la oveja', cria: 'el cordero', de: 'lana' }, cabras: { una: 'la cabra', cria: 'el cabrito', de: 'leche' },
};
interface Viva { dato: Res; logica: DeTierra; figura: FiguraRes; blanco: Golpeable; charla: Interactuable }
interface Datos { reses?: Res[]; /** Falta en partidas de antes de que hubiera anillo. */ anillo?: boolean; /** Ni confines. */ confin?: boolean; compost: [pos: string, Compost][]; comida: [pos: string, Record<string, number>][]; vistos: string[] }

const lejos = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
const mayuscula = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const a = (s: string) => `a ${s}`.replace('a el ', 'al ');
const total = (c: Record<string, number>) => Object.values(c).reduce((s, k) => s + k, 0);
function voz(e: Especie, cria: boolean, d: number): void {
  const volumen = 0.09 / (1 + d / 5), k = cria ? 1.6 : 1;
  if (volumen < 0.006) return;
  if (e === 'vacas') { sonar({ tono: 135 * k, hasta: 165 * k, dura: 0.35, onda: 'sawtooth', volumen }); sonar({ tono: 165 * k, hasta: 105 * k, dura: 0.7, onda: 'sawtooth', volumen, demora: 0.3 }); return; }
  const tono = (e === 'ovejas' ? 330 : 440) * k;
  for (let i = 0; i < 6; i++) sonar({ tono: tono * (i % 2 ? 1.08 : 1), hasta: tono * 0.95, dura: 0.09, onda: 'sawtooth', volumen: volumen * (1 - i * 0.12), demora: i * 0.085 });
}

/** Vacas, ovejas y cabras con crías que heredan, invernaderos, aspersores, abono y las máquinas del campo. */
export default {
  id: 'granja',
  requiere: ['base', 'archipielago', 'fauna', 'jardin', 'liquidos', 'maquinas'],
  instalar(r) {
    let reses: Res[] = [], vivas = new Map<Res, Viva>(), compost = new Map<string, Compost>(), comida = new Map<string, Record<string, number>>(), vistos = new Set<string>(), guardado: Datos | null = null;
    let dentro = new Set<number>(), regadores: Vec3[] = [], revisa = 0, riega = 0, pasta = 0, mira = 0, gota = 0, canta = 6, oyendo = false, juego: Juego | null = null;
    const etapas = new Map<number, { p: DefPlanta; e: 1 | 2 | 3 }>(), frutos = new Set(plantas.map(idFruto) as string[]);
    for (const p of plantas) for (const e of [1, 2, 3] as const) etapas.set(r.num(idEtapa(p, e)), { p, e });
    const enMano = (j: Juego) => { const n = j.inventario.actual; return j.inventario.cuenta(n) > 0 ? r.def(n).id : ''; };
    const nombre = (id: string) => r.def(r.num(id)).nombre.toLowerCase();
    const contar = (j: Juego, cual: string, texto: string) => { if (vistos.has(cual)) return false; vistos.add(cual); j.avisar(texto, 7500); return true; };
    const corazones = (j: Juego, [x, y, z]: Vec3, n = 8) => j.render.particulas.estallar([x - 0.5, y + 0.3, z - 0.5], { arriba: '#ff9f9a', lado: '#ffd9cf' }, n);

    /* ---- Lo que dan los animales ---- */
    r.bloque({ id: LECHE, nombre: 'Leche', arriba: '#f7f4ea', detalle: 'Se toma: cura dos corazones. En la prensa se hace queso', miniatura: M.jarra, enMano: (j) => comer(j, 4) });
    r.bloque({ id: 'granja:queso', nombre: 'Queso', arriba: '#f0c24f', detalle: 'Se come: cura cuatro corazones. También va a la sartén', miniatura: M.queso, enMano: (j) => comer(j, 8) });
    for (const [id, color, arriba, lado] of [['gris', 'gris', '#96969a', '#8b8b90'], ['marron', 'marrón', '#80604a', '#745541'], ['negra', 'negra', '#35343a', '#2c2b31'], ['rosa', 'rosa', '#e7a0b2', '#dc92a6']] as const)
      r.bloque({ id: `granja:lana-${id}`, nombre: `Lana ${color}`, detalle: 'De una oveja de ese color. Rebota como la blanca', arriba, lado, textura: 'lana', dureza: 0.25, rebote: 0.8 });
    r.bloque({ id: TIJERA, nombre: 'Tijera de esquilar', arriba: '#c3cbd2', lado: '#a8452f', detalle: 'Clic derecho sobre una oveja con lana', herramienta: { modelo: M.tijera } });
    r.receta({ da: TIJERA, cantidad: 1, pide: { 'maquinas:lingote-hierro': 2 } });

    /* ---- La huerta ---- */
    r.bloque({ id: VIDRIO, nombre: 'Vidrio', arriba: '#cfe4e8', lado: '#cfe4e8', pisada: 'cristal', dureza: 0.3, choca: true, claro: true, modelo: M.marco, vidrio: M.vidrio, giro: () => 0, miniatura: M.chicas.marco, detalle: 'Un lugar cerrado con techo de vidrio es un invernadero: ahí todo crece más rápido, también de noche' });
    r.bloque({
      id: ABONO, nombre: 'Abono', arriba: '#6b4a2f', lado: '#b89a68', miniatura: M.abono, detalle: 'Clic derecho sobre una planta: crece una etapa de golpe',
      enMano(j, ap) {
        const q = ap && etapas.get(ap.num);
        if (!q || q.e === 3) { j.avisar('El abono va sobre una planta que todavía está creciendo.', 2200); return false; }
        j.ponerBloque(ap.pos, idEtapa(q.p, q.e === 1 ? 2 : 3));
        j.render.particulas.estallar(ap.pos, { arriba: '#8fd06a', lado: '#d8f0b0' }, 14);
        sonar({ tono: 520, hasta: 900, dura: 0.18, onda: 'triangle', volumen: 0.08 });
        return true;
      },
    });
    const madera = { arriba: '#9a7148', lado: '#6d4a2e', pisada: 'madera', dureza: 0.5, choca: true } as const;
    const clave = (pos: Vec3) => pos.join();
    const compostDe = (pos: Vec3): Compost => { const k = clave(pos); let c = compost.get(k); if (!c) compost.set(k, (c = { puntos: 0, abono: 0 })); return c; };
    const comidaDe = (pos: Vec3) => { const k = clave(pos); let c = comida.get(k); if (!c) comida.set(k, (c = {})); return c; };
    /** El bloque muestra si tiene algo. */
    const ver = (pos: Vec3, si: string, no: string, hay: boolean) => { const id = hay ? si : no; if (juego && !juego.esBloque(pos, id)) juego.ponerBloque(pos, id); };
    const compostar = (pos: Vec3, id: string, k: number): number => { const c = compostDe(pos), n = echar(c, aporta(id, (x) => frutos.has(x)), k); ver(pos, LISTA, COMPOSTERA, c.abono > 0); return n; };
    const servir = (pos: Vec3, id: string, k: number): number => { const c = comidaDe(pos), n = comeAlguna(id) ? Math.max(0, Math.min(k, LLENO - total(c))) : 0; if (n) c[id] = (c[id] ?? 0) + n; ver(pos, SERVIDO, COMEDERO, total(c) > 0); return n; };
    const sacarComida = (pos: Vec3, id: string): void => { const c = comidaDe(pos); if ((c[id] = (c[id] ?? 0) - 1) <= 0) delete c[id]; ver(pos, SERVIDO, COMEDERO, total(c) > 0); };

    const usarCompostera: DefBloque['alUsar'] = (j, pos) => {
      if (j.jugador.agachado) return false;
      const c = compostDe(pos), id = enMano(j);
      if (aporta(id, (x) => frutos.has(x)) && c.abono < GUARDA) {
        const n = compostar(pos, id, 1);
        if (n) j.inventario.gastar(j.inventario.actual, n);
        j.render.particulas.estallar([pos[0], pos[1] + 0.6, pos[2]], { arriba: '#7da04a', lado: '#6b4a2f' }, 6);
        sonar({ tono: 220, hasta: 130, dura: 0.1, onda: 'triangle', volumen: 0.1 });
      } else if (c.abono) {
        j.inventario.sumar(r.num(ABONO), c.abono);
        c.abono = 0;
        ver(pos, LISTA, COMPOSTERA, false);
        sonar({ tono: 420, hasta: 620, dura: 0.14, onda: 'triangle' });
      } else j.avisar(`Echale hojas, semillas o frutos. Va ${Math.round((c.puntos / HACE) * 100)} % del próximo abono.`, 3000);
      return true;
    };
    r.bloque({ id: COMPOSTERA, nombre: 'Compostera', ...madera, modelo: () => M.compostera(false), giro: () => 0, miniatura: M.chicas.compostera, detalle: 'Hojas, semillas y frutos se vuelven abono. Una cinta o una tolva la pueden cargar', alUsar: usarCompostera });
    r.bloque({ id: LISTA, nombre: 'Compostera con abono', ...madera, colocable: false, modelo: () => M.compostera(true), giro: () => 0, miniatura: M.chicas.compostera, suelta: { [COMPOSTERA]: 1 }, alUsar: usarCompostera });
    const usarComedero: DefBloque['alUsar'] = (j, pos) => {
      if (j.jugador.agachado) return false;
      const id = enMano(j), c = comidaDe(pos);
      if (comeAlguna(id)) {
        const n = servir(pos, id, Math.min(PUNADO, j.inventario.cuenta(j.inventario.actual)));
        if (n) { j.inventario.gastar(j.inventario.actual, n); sonar({ tono: 300, hasta: 180, dura: 0.12, onda: 'triangle', volumen: 0.1 }); } else j.avisar('El comedero está lleno.', 1800);
      } else j.avisar(total(c) ? `Hay ${Object.entries(c).map(([x, k]) => `${k} × ${nombre(x)}`).join(', ')}.` : 'Está vacío. A las vacas les gusta el trigo y el maíz; a las ovejas, el trigo y la zanahoria; las cabras comen casi de todo.', 5000);
      return true;
    };
    r.bloque({ id: COMEDERO, nombre: 'Comedero', ...madera, cerca: true, modelo: () => M.comedero(false), giro: () => 0, miniatura: M.chicas.comedero, detalle: 'Tus animales comen solos: dan el doble de rápido y las crías crecen antes', alUsar: usarComedero });
    r.bloque({ id: SERVIDO, nombre: 'Comedero lleno', ...madera, cerca: true, colocable: false, modelo: () => M.comedero(true), giro: () => 0, miniatura: M.chicas.comedero, suelta: { [COMEDERO]: 1 }, alUsar: usarComedero });
    r.bloque({ id: ASPERSOR, nombre: 'Aspersor', arriba: '#c9784a', lado: '#85878b', pisada: 'dura', dureza: 0.4, modelo: M.aspersor, giro: () => 0, miniatura: M.chicas.aspersor, detalle: `Riega hasta ${MOJA} bloques para cada lado. Necesita agua o un canal al lado o debajo`,
      alUsar(j, pos) { if (j.jugador.agachado) return false; j.avisar(conAgua(j.mundo, pos) ? `Está regando ${MOJA} bloques para cada lado.` : 'No le llega agua: ponelo al lado o encima de un canal o de agua.', 3500); return true; } });
    for (const id of [COMPOSTERA, LISTA]) enchufes.set(id, { meter: compostar, hay: (pos) => (compostDe(pos).abono ? [ABONO] : []), sacar(pos) { const c = compostDe(pos); c.abono--; ver(pos, LISTA, COMPOSTERA, c.abono > 0); } });
    // Del comedero las tolvas no sacan: es para los animales.
    for (const id of [COMEDERO, SERVIDO]) enchufes.set(id, { meter: servir, hay: () => [], sacar() {} });

    r.receta({ da: COMPOSTERA, cantidad: 1, pide: { 'base:tabla': 7 } });
    r.receta({ da: COMEDERO, cantidad: 1, pide: { 'base:tabla': 4, 'base:tronco': 1 } });
    r.receta({ da: ASPERSOR, cantidad: 1, pide: { 'maquinas:lingote-cobre': 2, 'base:pizarra': 1 } });

    /* ---- Máquinas del campo ---- */
    const maquina = { arriba: '#9aa3ab', lado: '#3c3e44', pisada: 'dura', dureza: 0.8, maquina: true } as const;
    colocar.pieza('cosechadora', { ...maquina, nombre: 'Cosechadora', detalle: `Cosecha las plantas maduras que tiene adelante, hasta ${LARGO} bloques, y suelta los frutos por atrás`, modelo: M.cosechadora, miniatura: M.chicas.cosechadora });
    colocar.pieza('ordenadora', { ...maquina, nombre: 'Ordeñadora', detalle: `Ordeña a las vacas y cabras que estén a menos de ${LLEGA} bloques`, modelo: M.ordenadora, miniatura: M.chicas.ordenadora });
    colocar.pieza('esquiladora', { ...maquina, nombre: 'Esquiladora', detalle: `Esquila a las ovejas que estén a menos de ${LLEGA} bloques`, modelo: M.esquiladora, miniatura: M.chicas.esquiladora });
    r.receta({ da: 'maquinas:cosechadora', cantidad: 1, pide: { 'maquinas:chapa': 3, 'maquinas:engranaje': 2, 'jardin:azada': 1 } });
    r.receta({ da: 'maquinas:ordenadora', cantidad: 1, pide: { 'maquinas:chapa': 2, 'maquinas:lingote-cobre': 2, [BALDE]: 1 } });
    r.receta({ da: 'maquinas:esquiladora', cantidad: 1, pide: { 'maquinas:chapa': 2, 'maquinas:engranaje': 1, [TIJERA]: 1 } });
    const maduras = (j: Juego, pos: Vec3, rumbo: number): { pos: Vec3; p: DefPlanta }[] => {
      const [fx, , fz] = frente(rumbo), salen: { pos: Vec3; p: DefPlanta }[] = [];
      for (let d = 1; d <= LARGO; d++) for (let w = -ANCHO; w <= ANCHO; w++) for (let y = -1; y <= 1; y++) {
        const q: Vec3 = [pos[0] + fx * d + fz * w, pos[1] + y, pos[2] + fz * d + fx * w], e = etapas.get(j.mundo.get(...q));
        if (e?.e === 3) salen.push({ pos: q, p: e.p });
      }
      return salen;
    };
    oficios.cosechadora = {
      tarda: 1.5, atras: true,
      falta: (j, p) => (maduras(j, p.pos, p.rumbo).length ? '' : 'Está esperando: no hay plantas maduras adelante.'),
      hacer(j, p) {
        const [q] = maduras(j, p.pos, p.rumbo);
        if (!q) return null;
        j.ponerBloque(q.pos, idEtapa(q.p, vuelveA(q.p)));
        if (lejos(q.pos, j.jugador.pos) < 24) j.render.particulas.estallar(q.pos, { arriba: q.p.color, lado: q.p.hoja }, 6);
        return { [idFruto(q.p)]: rinde(q.p) };
      },
    };
    const ordenar = (que: readonly Especie[], ninguna: string, quienes: string): Oficio => {
      const cerca = (pos: Vec3) => reses.filter((x) => que.includes(x.especie) && lejos(x.pos, [pos[0] + 0.5, pos[1], pos[2] + 0.5]) < LLEGA);
      return {
        tarda: 3,
        falta: (_, p) => { const l = cerca(p.pos); return !l.length ? `No hay ${ninguna} cerca. Dejalas en un corral alrededor de la máquina.` : l.some(lista) ? '' : `Está esperando: ${quienes} todavía no están listas. Bien comidas tardan la mitad.`; },
        hacer(_, p) { const x = cerca(p.pos).find(lista), da = x && juntar(x); return da ? { [da[0]]: da[1] } : null; },
      };
    };
    oficios.ordenadora = ordenar(['vacas', 'cabras'], 'vacas ni cabras', 'las vacas y las cabras');
    oficios.esquiladora = ordenar(['ovejas'], 'ovejas', 'las ovejas');

    /* ---- Animales ---- */
    const quien = (x: Res) => (esCria(x) ? UNA[x.especie].cria : UNA[x.especie].una);
    const contarDe = (x: Res) => `${mayuscula(x.especie.slice(0, -1))} ${COLORES[x.especie][x.color]}. Rinde ${estrellas(x.rinde)}. ${esCria(x) ? `Le falta crecer: ${Math.ceil((CRECE - x.edad) / 60)} min.` : x.falta > 0 ? `Vuelve a dar ${UNA[x.especie].de} en ${Math.ceil(x.falta / (x.contenta > 0 ? 2 : 1) / 60)} min.` : `Ya se la puede ${x.especie === 'ovejas' ? 'esquilar' : 'ordeñar'}.`}`;
    /** Lo que se le haría con lo que hay en la mano. */
    const accion = (j: Juego, x: Res): 'come' | 'junta' | 'mira' => { const id = enMano(j); return come[x.especie](id) ? 'come' : !esCria(x) && id === (x.especie === 'ovejas' ? TIJERA : BALDE) ? 'junta' : 'mira'; };
    const darDeComer = (j: Juego, x: Res): void => {
      const c = alimentar(x, reses), el = mayuscula(quien(x));
      if (c.que === 'llena') return j.avisar(x.busca > 0 ? `${el} ya comió. Dale también a otra que esté cerca.` : `${el} no tiene hambre por ahora.`, 2500);
      if (c.que === 'tope') return j.avisar(`No entran más ${x.especie}: ya tenés ${TOPE}.`, 2500);
      j.inventario.gastar(j.inventario.actual);
      corazones(j, x.pos);
      voz(x.especie, esCria(x), 1);
      if (c.que === 'propia') { if (!contar(j, 'propia', `${el} ya es tuya: te sigue si le mostrás comida y se queda donde la dejes. Dale de comer a otra que esté cerca y van a tener cría.`)) j.avisar(`${el} ya es tuya.`, 2500); }
      if (c.que !== 'nace') return;
      reses.push(c.cria);
      j.eventos.emitir('experiencia', { puntos: 5 });
      corazones(j, c.cria.pos, 14);
      [659, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.06, demora: i * 0.1 }));
      const rara = c.cria.color === COLORES[x.especie].length - 1 && x.color !== c.cria.color;
      j.avisar(rara ? `¡Nació ${UNA[x.especie].cria} de un color que no se ve nunca!` : `¡Nació ${UNA[x.especie].cria}! Rinde ${estrellas(c.cria.rinde)}.`, 5000);
      contar(j, 'cria', 'Las crías heredan el color y lo que rinden sus padres, y a veces salen mejores. Elegí bien a quiénes juntás.');
    };
    const mostrar = (j: Juego, x: Res, rumbo?: number): void => {
      const logica = new DeTierra(CUERPOS[x.especie], x.pos, x.casa), figura = new FiguraRes(x.especie, x.color);
      if (rumbo !== undefined) logica.cuerpo.rumbo = rumbo;
      const v: Viva = {
        dato: x, logica, figura,
        blanco: { get nombre() { return mayuscula(quien(x).replace(/^(el|la) /, '')); }, radio: 0.55, centro: () => logica.centro, alGolpear(q) { logica.asustar(q.jugador.pos); voz(x.especie, esCria(x), 1); } },
        charla: {
          centro: () => logica.centro,
          get radio() { return j.jugador.agachado ? 0 : esCria(x) ? 0.4 : 0.6; },
          get rotulo() { const que = accion(j, x); return que === 'come' ? `Darle de comer ${a(quien(x))}` : que === 'junta' ? `${x.especie === 'ovejas' ? 'Esquilar' : 'Ordeñar'} ${a(quien(x))}` : `Acariciar ${a(quien(x))}`; },
          get gesto() { return accion(j, x) === 'mira' ? 'acaricia' : 'da'; },
          alUsar(q) {
            const que = accion(q, x);
            if (que === 'come') return darDeComer(q, x);
            if (que === 'mira') { corazones(q, x.pos, 4); voz(x.especie, esCria(x), 2); return q.avisar(contarDe(x), 4500); }
            const da = juntar(x);
            if (!da) return q.avisar(contarDe(x), 3500);
            q.inventario.sumar(r.num(da[0]), da[1]);
            if (x.especie === 'ovejas') { const b = r.def(r.num(da[0])); q.render.particulas.estallar([x.pos[0] - 0.5, x.pos[1] + 0.2, x.pos[2] - 0.5], b, 16); [0, 0.12, 0.24].forEach((demora) => sonar({ tono: 2400, hasta: 1500, dura: 0.05, onda: 'square', volumen: 0.03, demora })); }
            else [0, 0.18, 0.36].forEach((demora) => sonar({ tono: 700, hasta: 1100, dura: 0.12, volumen: 0.06, demora }));
          },
        },
      };
      vivas.set(x, v);
      j.render.objetos.add(figura.objeto);
      j.golpeables.add(v.blanco);
      j.interactuables.add(v.charla);
    };
    const esconder = (j: Juego, v: Viva): void => { j.render.objetos.remove(v.figura.objeto); j.golpeables.delete(v.blanco); j.interactuables.delete(v.charla); vivas.delete(v.dato); };

    r.lugar({ id: 'granja', lista: () => {
      const grupos: Res[][] = [];
      for (const x of reses) { const g = grupos.find(([b]) => b!.mia === x.mia && (x.mia || b!.especie === x.especie) && lejos(b!.casa, x.casa) < 16); if (g) g.push(x); else grupos.push([x]); }
      return grupos.map((g): Lugar => {
        const [x] = g as [Res], cuenta = (['vacas', 'ovejas', 'cabras'] as const).flatMap((e) => { const n = g.filter((q) => q.especie === e).length; return n ? [`${n} ${n > 1 ? e : e.slice(0, -1)}`] : []; }).join(', '), k = x.casa.map(Math.round).join();
        return x.mia ? { id: `granja:${k}`, nombre: 'Tu ganado', detalle: cuenta, pos: x.casa, signo: 'corral', color: '#8fd06a', propio: true } : { id: `manada:${x.especie}:${k}`, nombre: mayuscula(x.especie), detalle: 'Animales silvestres', pos: x.casa, signo: 'animal', color: '#e8dcc0', cerca: 14 };
      });
    } });
    r.ficha(
      { id: 'vaca', capitulo: 'Animales', nombre: 'Vaca', detalle: 'Con un balde en la mano se la ordeña. Come trigo y maíz.', pista: 'Pasta en las islas verdes, lejos del centro.', figura: () => new FiguraRes('vacas', 0).objeto },
      { id: 'oveja', capitulo: 'Animales', nombre: 'Oveja', detalle: 'Da lana de su propio color. Come trigo, zanahorias y dientes de león.', pista: 'Pasta en las islas verdes y en la nieve.', figura: () => new FiguraRes('ovejas', 0).objeto },
      { id: 'cabra', capitulo: 'Animales', nombre: 'Cabra', detalle: 'Come casi cualquier cosa, hasta hojas, y da leche.', pista: 'Vive donde el suelo es difícil: en la nieve y entre los hongos.', figura: () => new FiguraRes('cabras', 1).objeto },
      { id: 'granja:invernadero', capitulo: 'Huerta', nombre: 'Invernadero', objeto: VIDRIO, detalle: 'Un lugar cerrado, con al menos la mitad del techo de vidrio. Adentro todo crece más rápido y la noche no cuenta. La lluvia no entra: hay que regar.', pista: 'Fundí arena rosa en el horno.' },
      { id: 'granja:abono', capitulo: 'Huerta', nombre: 'Abono', objeto: ABONO, detalle: 'Hace crecer una planta una etapa de golpe.', pista: 'Echá hojas y semillas en una compostera.' },
      { id: 'granja:cosechadora', capitulo: 'Máquinas', nombre: 'El campo solo', objeto: 'maquinas:cosechadora', detalle: 'La cosechadora, la ordeñadora y la esquiladora trabajan con fuerza. Con cintas, lo que juntan puede ir a una caja, a una compostera o al comedero.', pista: 'Hacé una cosechadora con chapas de hierro.' },
    );

    r.sistema({
      id: 'granja',
      guardar: (): Datos => ({ anillo: true, confin: true, reses: reses.map((x) => ({ ...x, pos: [...x.pos], casa: [...x.casa] })), compost: [...compost].filter(([, c]) => c.puntos || c.abono).map(([k, c]) => [k, { ...c }]), comida: [...comida].filter(([, c]) => total(c)).map(([k, c]) => [k, { ...c }]), vistos: [...vistos] }),
      cargar(_, d) { guardado = d as Datos; },
      viaja: (d, alla) => ({ compost: [], comida: [], ...(alla as Datos | undefined), vistos: (d as Datos).vistos }),
      iniciar(j) {
        juego = j;
        const parte = (afuera: boolean) => manadas(j.mundo, r, j.islas.filter((I) => !enConfin(I.x, I.z) && enAnillo(I.x, I.z) === afuera), afuera ? ~j.semilla : j.semilla);
        const confines = () => { const l = j.islas.filter((I) => enConfin(I.x, I.z)); return l.length ? manadas(j.mundo, r, l, j.semilla ^ 0x51ed27) : []; };
        reses = [...(guardado?.reses ?? parte(false)), ...(guardado?.reses && guardado.anillo ? [] : parte(true)), ...(guardado?.reses && guardado.confin ? [] : confines())];
        compost = new Map(guardado?.compost);
        comida = new Map((guardado?.comida ?? []).map(([k, c]) => [k, Object.fromEntries(Object.entries(c).filter(([id]) => r.existe(id)))]));
        vistos = new Set(guardado?.vistos);
        guardado = null;
        vivas = new Map();
        dentro = new Set();
        regadores = [];
        revisa = riega = pasta = mira = 0;
        ambiente.riego = (pos) => regadores.some((q) => moja(q, pos));
        ambiente.invernadero = (pos) => dentro.has(j.mundo.indice(...pos));
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:romper', ({ pos, bloque }) => {
          const k = clave(pos);
          if (bloque.id === COMPOSTERA || bloque.id === LISTA) { const c = compost.get(k); if (c?.abono) j.soltar(ABONO, c.abono, pos); compost.delete(k); }
          else if (bloque.id === COMEDERO || bloque.id === SERVIDO) { for (const [id, n] of Object.entries(comida.get(k) ?? {})) j.soltar(id, n, pos); comida.delete(k); }
        });
      },
      actualizar(j, dt) {
        const { pos, agachado, vel } = j.jugador, id = enMano(j), rapidez = Math.hypot(vel[0], vel[2]), noche = j.esNoche, m = j.mundo;
        if ((riega -= dt) <= 0) {
          riega = RIEGA;
          const num = r.num(ASPERSOR);
          regadores = [];
          for (const [i, n] of m.sueltos) if (n === num) { const p = m.posicion(i); if (conAgua(m, p)) regadores.push(p); }
        }
        if ((gota -= dt) <= 0) { gota = 0.35; for (const [x, y, z] of regadores) if (lejos([x, y, z], pos) < 20) j.render.particulas.estallar([x, y + 0.5, z], { arriba: '#a8d8ee', lado: '#dff2fa' }, 4); }
        if ((revisa -= dt) <= 0) {
          revisa = REVISA;
          const vidrio = r.num(VIDRIO), hay = [...m.sueltos.values()].includes(vidrio);
          dentro = hay ? bajoVidrio(m, [...m.sueltos].flatMap(([i, n]) => (etapas.has(n) ? [i] : [])), (n) => n === vidrio) : new Set();
          if (dentro.size && [...dentro].some((i) => lejos(m.posicion(i), pos) < 3) && !vistos.has('invernadero') && j.aconsejar('Es un invernadero: acá todo crece más rápido, también de noche. Eso sí, la lluvia no entra.', 7500)) vistos.add('invernadero');
        }
        if ((pasta -= dt) <= 0) {
          pasta = PASTA;
          for (const [k, c] of comida) {
            if (!total(c)) continue;
            const donde = k.split(',').map(Number) as Vec3;
            for (const x of reses) {
              if (!x.mia || x.contenta > 0 || lejos(x.pos, donde) > LLEGAN) continue;
              const que = Object.keys(c).find(come[x.especie]);
              if (!que) continue;
              pastar(x);
              sacarComida(donde, que);
              if (vivas.has(x)) corazones(j, x.pos, 3);
            }
          }
        }
        if ((mira -= dt) <= 0) {
          mira = 0.7;
          for (const x of reses) { const d = lejos(x.pos, pos), v = vivas.get(x); if (!v && d < APARECE) mostrar(j, x); else if (v && d > OLVIDA) esconder(j, v); }
        }
        let cercana: Res | null = null, dc = 18;
        for (const x of reses) {
          const crecio = pasar(x, dt), v = vivas.get(x);
          if (!v) continue;
          const { logica: l } = v, { cuerpo } = l;
          if (crecio) corazones(j, x.pos);
          l.actualizar(m, { pos, agachado, rapidez, convida: come[x.especie](id) }, noche, dt);
          // Se cayó: vuelve a donde la habían dejado.
          if (cuerpo.pos[1] < -10) { const p = apoyar(m, x.casa) ?? pos; for (const e of [0, 1, 2] as const) { cuerpo.pos[e] = p[e]; cuerpo.vel[e] = 0; } }
          for (const e of [0, 1, 2] as const) { x.pos[e] = cuerpo.pos[e]; if (x.mia && l.animo === 'sigue') x.casa[e] = x.pos[e]; }
          v.figura.mover(l, x, dt);
          if (x.busca && Math.random() < dt * 1.2) corazones(j, x.pos, 2);
          const d = lejos(x.pos, pos);
          if (d < dc) { dc = d; cercana = x; }
          if (d < 9 && !x.mia) contar(j, x.especie, { vacas: 'Hay vacas. Dales trigo o maíz para que se queden con vos, y ordeñalas con un balde.', ovejas: 'Hay ovejas. Comen trigo, zanahorias y dientes de león. Con una tijera se las esquila, y la lana sale de su color.', cabras: 'Hay cabras. Comen casi cualquier cosa, hasta hojas, y dan leche.' }[x.especie]);
        }
        if (!noche && (canta -= dt) <= 0) { canta = 7 + Math.random() * 11; if (cercana) voz((cercana as Res).especie, esCria(cercana), dc); }
      },
    });
  },
} satisfies Paquete;
