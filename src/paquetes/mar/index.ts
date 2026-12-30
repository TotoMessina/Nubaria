import { crearAzar } from '../../motor/azar';
import type { Impacto } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import { crearFondo, sonar } from '../../motor/sonido';
import type { Color, DefBloque, Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import type { Luz } from '../../motor/mundo';
import * as G from '../granja/modelos';
import { comer } from '../jardin/plantas';
import { Anguila, enFosa, FiguraAnguila, retrato, VIDA } from './anguila';
import './mar.css';
import * as M from './modelos';
import { Adentro, ENTRAN } from './pecera';
import { AGUA, ALGA, ALMEJA, ANEMONA, ARENA, BRILLO, BURBUJAS, COFRE, CORALES, CRISTAL, type Cual, FAROL, HONDO_BAJADA, HONDO_FOSA, hundir, LECHO, MADERA, type Mar, MARMOL, NIVEL, PASTO, PIEDRAS, TOPE } from './plano';
import { CAPA, remolinos } from './remolino';
import { ALETAS, CASCO, CINTURON, detalles, presionA, reforzado, TANQUE, vestido } from './traje';
import { despedir } from './trazado';
import { Burbujas, type Cardumen, cardumenes, Medusa, respira, Tortuga } from './vida';

const PERLA = 'mar:perla', PLACA = 'mar:placa', RED = 'mar:red', PECERA = 'mar:pecera', ABIERTO = 'mar:cofre-abierto', VACIA = 'mar:almeja-abierta', LAMPARA = 'mar:lampara';
/** Segundos que tarda una almeja en hacer otra perla, y una tortuga en encontrar otra. */
const CRECE = 420, TORTUGUEA = 240;
/** Metros a los que se dibuja la anguila. */
const VIVE = 62;
const MEDUSAS = 9, TORTUGAS = 3;
interface Guardado { /** Sólo en las partidas de cuando el mar era una isla: cuál de los lugares usaba. */ lugar?: number; /** La isla ya se sacó. */ hondo?: boolean; vencida?: boolean; crecen?: Record<string, number>; peceras?: Record<string, string[]>; dichos?: string[] }
type Fila = readonly [id: string, min: number, max: number];
const BOTIN: Record<Cual, readonly Fila[]> = {
  chico: [[PLACA, 2, 2], [PERLA, 2, 3], ['base:moneda', 20, 30], ['maquinas:lingote-cobre', 3, 5], ['estructuras:mapa-tesoro', 1, 1]],
  templo: [[PLACA, 2, 2], [PERLA, 4, 5], ['base:moneda', 60, 80], ['horizonte:oro', 2, 3], [FAROL, 6, 8], ['estructuras:mapa-tesoro', 1, 1]],
  bodega: [[PLACA, 1, 1], [PERLA, 2, 3], ['base:moneda', 25, 40], ['maquinas:lingote-hierro', 3, 6]],
  capitan: [['cofres:latido', 1, 1], [PLACA, 2, 2], [PERLA, 5, 6], ['base:moneda', 90, 120], ['base:esquirla', 2, 3], ['horizonte:oro', 3, 5], ['cofres:engranaje', 2, 2], ['estructuras:mapa-tesoro', 1, 1]],
};

/** El Mar Hondo: un mundo entero bajo el agua, con arrecifes, bosques de algas, una ciudad hundida y una fosa. Se entra por un remolino. */
export default {
  id: 'mar',
  requiere: ['base', 'archipielago', 'liquidos', 'jardin'],
  instalar(r) {
    const existe = (id: string) => r.existe(id), num = (id: string) => r.num(id);
    let guardado: Guardado | undefined, vencida = false, crecen: Record<string, number> = {}, peceras: Record<string, string[]> = {}, dichos = new Set<string>();
    let mar: Mar | null = null, peces: Cardumen[] = [], tortugas: { t: Tortuga; busca: number }[] = [], medusas: Medusa[] = [], anguila: Anguila | null = null, figura: FiguraAnguila | null = null, burbujas: Burbujas | null = null;
    let puestos = '', hondo = 0, version = -1, reloj = 0, oyendo = false, suena: ReturnType<typeof crearFondo> | undefined, barra: HTMLElement | undefined, premio = 0, contar = 0;
    const adentro = new Map<string, Adentro>(), llamadores = new Map<string, Interactuable>(), faroles: Luz[] = [];
    const linterna: Luz = { pos: [0, 0, 0], color: [1, 1, 1], radio: 0 };
    /** Se dice una sola vez por partida. */
    const decir = (j: Juego, id: string, texto: string, ms = 6000) => { if (dichos.has(id)) return; dichos.add(id); j.avisar(texto, ms); };

    /* ---- Lo que hay en el agua ---- */
    /** ¿Se está plantando en agua quieta? */
    const enAgua = (j: Juego, a: Impacto): boolean => { const l = j.mundo.liquido(...(a.pos.map((v, i) => v + a.normal[i]!) as Vec3)); return l?.def.id === AGUA && l.clase === 'fuente'; };
    const vivo = { enAgua: AGUA, colocable: true, pisada: 'blanda', dureza: 0.15 } as const;
    r.bloque({ id: ARENA, nombre: 'Arena de mar', arriba: '#ead9a6', lado: '#d9c48c', textura: 'arena', dureza: 0.3 });
    for (const cual of CORALES) {
      const [arriba, lado, nombre] = M.TONOS[cual], id = `mar:coral-${cual}` as const, seco = `${id}-seco` as const;
      const comun = { nombre, arriba, lado, pisada: 'blanda', dureza: 0.15, modelo: () => M.coral(cual), miniatura: () => M.coralChico(cual) } as const;
      // Fuera del agua queda de adorno, y al sacarlo vuelve a ser el mismo.
      r.bloque({ ...comun, id, enAgua: AGUA, detalle: 'De adorno, adentro o afuera del agua. También se hace piedra de coral', alColocar: (j, a) => num(enAgua(j, a) ? id : seco) });
      r.bloque({ ...comun, id: seco, colocable: false, suelta: { [id]: 1 } });
    }
    const colores: Record<(typeof PIEDRAS)[number], [Color, Color]> = { rosa: ['#f4849f', '#dd6684'], violeta: ['#a67bd6', '#8a5fbd'], naranja: ['#f29a55', '#d97d38'], turquesa: ['#55c4b2', '#3aa595'] };
    for (const c of PIEDRAS) r.bloque({ id: `mar:piedra-${c}`, nombre: `Piedra de coral ${c}`, arriba: colores[c][0], lado: colores[c][1], textura: 'roca', pisada: 'dura', dureza: 0.6, pide: 1, detalle: 'Para construir' });
    const planta = (id: `mar:${string}`, nombre: string, arriba: Color, lado: Color, modelo: () => ReturnType<typeof M.pasto>, detalle: string) =>
      r.bloque({ ...vivo, id, nombre, arriba, lado, modelo, miniatura: () => modelo().translate(0, -0.4, 0).scale(0.36, 0.36, 0.36), detalle, colocable: false });
    planta(PASTO, 'Pasto marino', '#6fc27a', '#3f9c62', M.pasto, 'Crece en el fondo del Mar Hondo');
    planta(ALGA, 'Alga', '#7fa036', '#5c7a2c', M.alga, 'A las tortugas les encanta');
    planta(ANEMONA, 'Anémona', '#ff9ec0', '#c2486f', M.anemona, 'Los peces payaso viven cerca de ellas');
    const luz = { nombre: 'Luz de la fosa', arriba: '#a8fff2', lado: '#2a6f7a', pisada: 'blanda', dureza: 0.15, brillo: 1, luz: { color: [0.25, 0.85, 0.8], radio: 7 }, modelo: M.brillo, miniatura: () => M.brillo().translate(0, -0.35, 0).scale(0.4, 0.4, 0.4) } satisfies Partial<DefBloque>;
    r.bloque({ ...luz, id: BRILLO, enAgua: AGUA, detalle: 'Alumbra sola, adentro o afuera del agua', alColocar: (j, a) => num(enAgua(j, a) ? BRILLO : `${BRILLO}-seco`) });
    r.bloque({ ...luz, id: `${BRILLO}-seco`, colocable: false, suelta: { [BRILLO]: 1 } });
    r.bloque({ ...vivo, id: BURBUJAS, nombre: 'Burbujas', arriba: '#d6f6ff', lado: '#8c8a7c', dureza: Infinity, colocable: false, giro: () => 0, modelo: M.boca });
    r.bloque({ id: MADERA, nombre: 'Madera hundida', arriba: '#5f6b56', lado: '#4d5848', textura: 'tablas', pisada: 'madera', dureza: 0.5, detalle: 'De los barcos del Mar Hondo. Para construir' });
    r.bloque({ id: PERLA, nombre: 'Perla', arriba: '#fdf6ec', lado: '#f0dfe6', colocable: false, miniatura: M.perla, detalle: 'Sale de las almejas. Es para el traje de buzo y las lámparas' });
    r.bloque({ id: PLACA, nombre: 'Placa de buzo', arriba: '#8fb0a3', lado: '#6f8f86', colocable: false, miniatura: M.placa, detalle: 'De los barcos hundidos. Sirve para reforzar el traje' });
    r.bloque({ id: LAMPARA, nombre: 'Lámpara de perla', arriba: '#fff6e2', lado: '#c79a4b', pisada: 'cristal', dureza: 0.3, brillo: 1, luz: { color: [1, 0.92, 0.8], radio: 13 }, modelo: M.lamparaPerla, giro: () => 0, miniatura: M.lamparaPerlaChica, detalle: 'Alumbra un poco más que una lámpara común' });

    r.bloque({ id: MARMOL, nombre: 'Mármol hundido', arriba: '#c3d2cc', lado: '#b2c4be', textura: 'ladrillo', pisada: 'dura', dureza: 0.8, pide: 1, detalle: 'De la ciudad del Mar Hondo. Para construir' });
    r.bloque({ id: LECHO, nombre: 'Lecho de mar', pisada: 'dura', arriba: '#24323a', lado: '#24323a', textura: 'roca', dureza: Infinity, colocable: false, suelta: {} });
    r.bloque({ id: FAROL, nombre: 'Farol de mar', arriba: '#bdfff2', lado: '#8ff0e2', textura: 'cristal', pisada: 'cristal', dureza: 0.4, brillo: 0.55, luz: { color: [0.2, 0.46, 0.44], radio: 12 }, detalle: 'Alumbra igual adentro y afuera del agua' });
    r.bloque({ id: CRISTAL, nombre: 'Cristal de mar', arriba: '#a9e6ef', lado: '#a9e6ef', pisada: 'cristal', dureza: 0.4, choca: true, claro: true, modelo: G.marco, vidrio: G.vidrio, giro: () => 0, miniatura: G.chicas.marco, detalle: 'De esto es la cúpula. Si lo rompés, entra agua' });
    r.receta({ da: FAROL, cantidad: 2, pide: { [BRILLO]: 1, [MARMOL]: 1 } });

    /* ---- Almejas ---- */
    const llamar = (j: Juego, pos: Vec3, nombre: string, rotulo: string, alUsar: (j: Juego) => void) => {
      const l: Interactuable = { nombre, rotulo, radio: 0.5, centro: () => [pos[0] + 0.5, pos[1] + 0.35, pos[2] + 0.5], alUsar };
      callar(j, pos);
      llamadores.set(pos.join(), l);
      j.interactuables.add(l);
    };
    const callar = (j: Juego, pos: Vec3) => { const l = llamadores.get(pos.join()); if (l) j.interactuables.delete(l); llamadores.delete(pos.join()); };
    const sacarPerla = (j: Juego, pos: Vec3): boolean => {
      if (!j.esBloque(pos, ALMEJA)) return true;
      j.ponerBloque(pos, VACIA);
      callar(j, pos);
      crecen[pos.join()] = CRECE;
      j.inventario.sumar(num(PERLA), 1);
      j.eventos.emitir('experiencia', { puntos: 4 });
      [880, 1175, 1568].forEach((tono, i) => sonar({ tono, dura: 0.3, volumen: 0.07, demora: i * 0.07 }));
      decir(j, 'perla', '¡Una perla! Con perlas, cobre y vidrio se hace el traje de buzo.');
      return true;
    };
    const almejar = (j: Juego, pos: Vec3) => llamar(j, pos, 'Almeja', 'Sacar la perla', (o) => { sacarPerla(o, pos); });
    r.bloque({ ...vivo, id: ALMEJA, nombre: 'Almeja', arriba: '#d9b4c6', lado: '#c9a3b8', dureza: Infinity, colocable: false, modelo: () => M.almeja(), alUsar: sacarPerla });
    r.bloque({ ...vivo, id: VACIA, nombre: 'Almeja sin perla', arriba: '#d9b4c6', lado: '#c9a3b8', dureza: Infinity, colocable: false, modelo: () => M.almeja(true), alUsar(j) { j.avisar('Ya le sacaste la perla. Hace otra en unos minutos.', 2200); return true; } });

    /* ---- Cofres ---- */
    const abrir = (j: Juego, pos: Vec3): boolean => {
      const n = mar?.cofres.findIndex((c) => c.pos.join() === pos.join()) ?? -1, c = mar?.cofres[n];
      if (!c || !j.esBloque(pos, COFRE)) return true;
      if (c.cual === 'capitan' && !vencida) { j.avisar('No se abre mientras la anguila siga cuidándolo.', 3000); return true; }
      j.ponerBloque(pos, ABIERTO);
      callar(j, pos);
      const azar = crearAzar(j.semilla ^ Math.imul(n + 7, 0x9e3779b1)), cosas = BOTIN[c.cual].filter(([id]) => existe(id)).map(([id, a, b]) => [id, a + Math.floor(azar() * (b - a + 1))] as const);
      // Abajo del agua lo que cae se perdería: va derecho a la mochila.
      for (const [id, k] of cosas) j.inventario.sumar(num(id), k);
      j.render.particulas.estallar(pos, { arriba: '#e0b654', lado: '#d6f6ff' }, 30);
      (c.cual === 'capitan' ? [392, 523, 659, 784, 1047] : [440, 554, 659]).forEach((tono, i) => sonar({ tono, dura: 0.45, volumen: 0.08, demora: 0.1 + i * 0.09 }));
      // Primero la experiencia: si da un punto de habilidad, que su aviso no tape a este.
      j.eventos.emitir('experiencia', { puntos: c.cual === 'capitan' ? 45 : 15 });
      j.avisar(`${c.cual === 'capitan' ? '¡El tesoro del capitán!' : 'Un cofre hundido.'} Te llevás ${cosas.map(([id, k]) => `${k} × ${r.def(num(id)).nombre.toLowerCase()}`).join(', ')}.`, 7000);
      j.eventos.emitir('contadores', undefined);
      j.guardar();
      return true;
    };
    r.bloque({ ...vivo, id: COFRE, nombre: 'Cofre hundido', arriba: '#6b674e', lado: '#4f9b83', pisada: 'madera', dureza: Infinity, colocable: false, giro: () => 0, modelo: () => M.cofre(), luz: { color: [0.5, 0.42, 0.2], radio: 5 }, alUsar: abrir });
    r.bloque({ ...vivo, id: ABIERTO, nombre: 'Cofre hundido vacío', arriba: '#6b674e', lado: '#4f9b83', pisada: 'madera', dureza: 0.5, colocable: false, giro: () => 0, modelo: () => M.cofre(true), suelta: { [MADERA]: 3 } });

    /* ---- El traje y la red ---- */
    const COBRE = 'maquinas:lingote-cobre', HIERRO = 'maquinas:lingote-hierro', VIDRIO = 'granja:vidrio';
    const pieza = (id: `mar:${string}`, nombre: string, lugar: 'cabeza' | 'torso' | 'piernas' | 'pies', dibujo: keyof typeof M.PIEZAS, pide: Record<string, number>) => {
      const mejor = reforzado(id), [comun, buena] = detalles[id]!, base = { colocable: false, equipo: { lugar, defensa: 0, usos: 0 } } as const;
      r.bloque({ ...base, id, nombre, arriba: '#c9804e', lado: '#8f5530', miniatura: () => M.PIEZAS[dibujo](false), detalle: `${comun}. No se gasta` });
      r.bloque({ ...base, id: mejor, nombre: `${nombre} ${dibujo === 'aletas' ? 'reforzadas' : 'reforzado'}`, arriba: '#6f9aa6', lado: '#e0b654', miniatura: () => M.PIEZAS[dibujo](true), detalle: `${buena}. No se gasta` });
      r.recetaSiHay({ da: id, cantidad: 1, pide });
      r.recetaSiHay({ da: mejor, cantidad: 1, pide: { [id]: 1, [HIERRO]: 2, [PERLA]: 2, [PLACA]: 1 } });
    };
    pieza(CASCO, 'Casco de buzo', 'cabeza', 'casco', { [COBRE]: 5, [VIDRIO]: 1, [PERLA]: 1 });
    pieza(TANQUE, 'Tanque de aire', 'torso', 'tanque', { [COBRE]: 5, [VIDRIO]: 1, [PERLA]: 1 });
    pieza(CINTURON, 'Cinturón con lámpara', 'piernas', 'cinturon', { [COBRE]: 2, 'base:lampara': 1, 'base:nubita': 2, [PERLA]: 1 });
    pieza(ALETAS, 'Aletas', 'pies', 'aletas', { [COBRE]: 2, 'base:nubita': 2, [PERLA]: 1 });
    r.bloque({
      id: RED, nombre: 'Red de mano', arriba: '#efe9d6', lado: '#3c7f8c', detalle: 'Abajo del agua: acercate a un pez y clic derecho para atraparlo', herramienta: { modelo: M.red, gesto: 'estocada', usos: 120 },
      enMano(j) {
        const { ojos, mirada } = j.jugador, cerca = peces.map((c) => ({ c, a: c.alAlcance(ojos, mirada) })).filter((x) => x.a).sort((a, b) => a.a!.lejos - b.a!.lejos)[0];
        sonar({ tono: 380, hasta: 140, dura: 0.18, volumen: 0.06 });
        if (!cerca) { if (mar && j.jugador.sumergido) j.avisar('Se escapó. Acercate más y apuntale.', 1500); else j.avisar('Se usa abajo del agua, con un pez cerca.', 2000); return false; }
        const { especie } = cerca.c;
        cerca.c.sacar(cerca.a!.pez);
        j.inventario.sumar(num(especie.id), 1);
        j.desgastar(num(RED));
        j.eventos.emitir('experiencia', { puntos: 3 });
        [620, 930].forEach((tono, i) => sonar({ tono, dura: 0.14, onda: 'triangle', volumen: 0.08, demora: i * 0.07 }));
        j.avisar(`Atrapaste un ${especie.nombre.toLowerCase()}.`, 2000);
        decir(j, 'pecera', 'Con vidrio, arena de mar y tablas se hace una pecera para tenerlo en tu casa.');
        return false;
      },
    });
    r.receta({ da: RED, cantidad: 1, pide: { 'base:nubita': 3, 'base:tronco': 2 } });
    for (const e of M.ESPECIES) {
      r.bloque({ id: e.id, nombre: e.nombre, arriba: e.color, lado: e.lado, detalle: `Se puede poner en una pecera. También se come: cura ${e.cura === 2 ? 'un corazón' : e.cura === 3 ? 'un corazón y medio' : 'dos corazones'}`, miniatura: () => M.pezChico(e), enMano: (j) => comer(j, e.cura) });
      r.ficha({ id: e.id, capitulo: 'Mar', nombre: e.nombre, objeto: e.id, detalle: e.detalle, pista: `${e.pista} Se atrapa con una red.` });
    }

    /* ---- Pecera ---- */
    const especie = (id: string) => M.ESPECIES.find((e) => e.id === id);
    r.bloque({
      id: PECERA, nombre: 'Pecera', arriba: '#9fdcec', lado: '#c79a4b', pisada: 'cristal', dureza: 0.5, choca: true, claro: true, modelo: M.pecera, vidrio: M.agua, giro: () => 0, miniatura: M.peceraChica, detalle: `Entran ${ENTRAN} peces. Clic derecho con un pez en la mano para ponerlo, y con otra cosa para sacar uno`,
      alUsar(j, pos) {
        if (j.jugador.agachado) return false;
        const k = pos.join(), l = (peceras[k] ??= []), { actual } = j.inventario, id = j.inventario.cuenta(actual) ? r.def(actual).id : '';
        if (especie(id)) {
          if (l.length >= ENTRAN) { j.avisar('No entran más peces.', 1800); return true; }
          if (!j.inventario.gastar(actual)) return true;
          l.push(id);
          sonar({ tono: 620, hasta: 240, dura: 0.22, volumen: 0.08 });
        } else if (l.length) { j.inventario.sumar(num(l.pop()!), 1); sonar({ tono: 300, hasta: 680, dura: 0.2, volumen: 0.08 }); }
        else j.avisar('Está vacía. Los peces se atrapan con una red en el Mar Hondo.', 2600);
        return true;
      },
    });
    r.recetaSiHay({ da: PECERA, cantidad: 1, pide: { [VIDRIO]: 4, [ARENA]: 1, 'base:tabla': 3 } });
    const quitar = (j: Juego, k: string) => { const a = adentro.get(k)!; j.render.objetos.remove(a.objeto); a.liberar(); adentro.delete(k); };
    const mostrar = (j: Juego, dt: number) => {
      const m = j.mundo;
      if (version !== m.versionSueltos) {
        version = m.versionSueltos;
        const hay = new Set<string>(), n = num(PECERA);
        for (const [i, b] of m.sueltos) if (b === n) { const pos = m.posicion(i), k = pos.join(); hay.add(k); if (!adentro.has(k)) { const a = new Adentro(pos); adentro.set(k, a); j.render.objetos.add(a.objeto); } }
        for (const k of [...adentro.keys()]) if (!hay.has(k)) quitar(j, k);
      }
      const [x, y, z] = j.jugador.pos;
      for (const [k, a] of adentro) { const p = a.objeto.position; a.objeto.visible = Math.hypot(p.x - x, p.y - y, p.z - z) < 26; if (a.objeto.visible) a.actualizar((peceras[k] ?? []).flatMap((id) => especie(id) ?? []), dt); }
    };

    /* ---- Recetas de coral ---- */
    ([['cuerno', 'rosa'], ['cerebro', 'violeta'], ['abanico', 'naranja'], ['mesa', 'turquesa']] as const).forEach(([de, c]) => r.receta({ da: `mar:piedra-${c}`, cantidad: 4, pide: { [`mar:coral-${de}`]: 2, 'base:pizarra': 2 } }));
    r.receta({ da: LAMPARA, cantidad: 2, pide: { [PERLA]: 1, 'mar:coral-tubo': 1, 'base:pizarra': 1 } });

    /* ---- Cuaderno y mapa ---- */
    r.ficha({ id: 'mar:tortuga', figura: () => new Tortuga().objeto, capitulo: 'Mar', nombre: 'Tortuga marina', detalle: 'Mansa. Si le das algas, a veces te trae una perla.', pista: 'Nada tranquila por el arrecife del Mar Hondo.' });
    r.ficha({ id: 'mar:medusa', figura: () => new Medusa().objeto, capitulo: 'Mar', nombre: 'Medusa', detalle: 'Flota entre las algas de la bajada. Pica si la tocás.', pista: 'Está en el Mar Hondo, más abajo del arrecife.' });
    r.ficha({ id: 'mar:anguila', figura: retrato, lejos: 24, capitulo: 'Mar', nombre: 'Anguila gigante', detalle: 'Cuida el barco grande de la fosa. Antes de atacar se queda quieta y abre la boca: ahí hay que moverse.', pista: 'Vive en la fosa del Mar Hondo.' });
    r.ficha({ id: PERLA, capitulo: 'Mar', nombre: 'Perla', objeto: PERLA, detalle: 'Las almejas del fondo hacen una cada unos minutos.', pista: 'Buscá almejas en el arrecife del Mar Hondo. No hace falta traje.' });
    r.lugar({ id: 'mar', lista: () => (mar ? [
      { id: 'mar:ciudad', nombre: 'Ciudad hundida', detalle: 'En lo alto del templo hay un cuarto con aire', pos: mar.ciudad, signo: 'mar', color: '#dfe9e4' as const },
      { id: 'mar:fosa', nombre: 'La fosa', detalle: vencida ? 'Ya venciste a la anguila' : 'Hay un barco grande y algo que lo cuida', pos: mar.fosa.centro, signo: 'mar', color: '#2f6f8a' as const },
    ] : []) });

    remolinos(r);
    r.dimension({
      id: 'mar', nombre: 'El Mar Hondo', capa: CAPA, visibilidad: 46, turbia: 0.3, grados: 22,
      despiertos: ['ala', 'mar', 'baules', 'camara', 'cocina', 'deseos', 'experiencia', 'formas', 'gancho', 'habilidades', 'herreria', 'hojarasca', 'jardin', 'liquidos', 'magia', 'mapa', 'maquinas', 'molienda', 'muebles', 'museo', 'necesidades', 'pociones', 'supervivencia', 'teletransporte', 'temperatura'],
      inutiles: ['barco:barco', 'botes:bote', 'feria:cohete', 'horizonte:bengala', 'misiones:catalejo', 'altura:piolet', 'pueblo:diario', 'pesca:cana'],
      luz: { sol: [0.35, 0.88, 0.32], estrellas: 0, dia: 1, horizonte: [0.03, 0.17, 0.25], cenit: [0.12, 0.36, 0.44], colorSol: [0.3, 0.55, 0.58], luna: 0, exposicion: 0.95 },
      generar: hundir,
    });
    r.contador({ id: 'hondura', etiqueta: 'm de hondo', color: '#38b6d0', valor: () => (hondo > 0 ? hondo : '') });

    /* ---- La anguila ---- */
    const cartel = (l: Anguila | null) => {
      if (!l && !barra) return;
      if (!barra) { barra = document.createElement('div'); barra.id = 'anguila'; barra.innerHTML = '<b>Anguila gigante</b><div><i></i></div>'; document.querySelector('canvas')!.after(barra); }
      barra.hidden = !l;
      if (l) barra.querySelector('i')!.style.width = `${(l.vida / VIDA) * 100}%`;
    };
    const blancos: Golpeable[] = [];
    const vencer = (j: Juego) => {
      vencida = true;
      const [x, y, z] = anguila!.cabeza;
      for (let i = 0; i < 5; i++) j.render.particulas.estallar([x + Math.random() * 2 - 1.5, y + Math.random() - 0.5, z + Math.random() * 2 - 1.5], { arriba: '#a9b08a', lado: '#d6f6ff' }, 16);
      sacarAnguila(j);
      [262, 330, 392, 523, 659, 784].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.09, demora: 0.2 + i * 0.12 }));
      j.eventos.emitir('experiencia', { puntos: 60 });
      j.avisar('¡Venciste a la anguila gigante! El cofre del capitán ya se puede abrir: está en el camarote del barco.', 8000);
      j.guardar();
    };
    const sacarAnguila = (j: Juego) => {
      if (figura) { j.render.objetos.remove(figura.objeto); figura.liberar(); }
      for (const b of blancos.splice(0)) j.golpeables.delete(b);
      figura = null; anguila = null;
      cartel(null);
    };
    const traerAnguila = (j: Juego) => {
      if (vencida || !mar) return;
      const l = (anguila = new Anguila(j.mundo, mar.fosa));
      figura = new FiguraAnguila();
      j.render.objetos.add(figura.objeto);
      for (const n of [0, 2, 4, 6]) {
        const b: Golpeable = { nombre: 'Anguila gigante', hostil: true, radio: n ? 0.55 : 0.75, centro: () => [...l.cuerpo[n]!] as Vec3, alGolpear(o, _d, g) {
          // Un golpe que barre toca varios tramos a la vez, pero cuenta una sola vez.
          if (reloj === premio) return;
          premio = reloj;
          figura?.sacudir();
          sonar({ tono: 180, hasta: 90, dura: 0.2, onda: 'sawtooth', volumen: 0.07 });
          if (l.golpear(g.dano)) vencer(o);
        } };
        blancos.push(b);
        j.golpeables.add(b);
      }
    };

    /* ---- Cada partida ---- */
    const vaciar = (j: Juego) => {
      for (const o of [...peces.map((c) => c.malla), ...tortugas.map((t) => t.t.objeto), ...medusas.map((m) => m.objeto), ...(burbujas ? [burbujas.objeto] : [])]) j.render.objetos.remove(o);
      for (const c of peces) c.liberar();
      for (const { t } of tortugas) t.liberar();
      burbujas?.liberar();
      sacarAnguila(j);
      for (const k of [...adentro.keys()]) quitar(j, k);
      for (const f of [linterna, ...faroles]) j.render.luces.delete(f);
      peces = []; tortugas = []; medusas = []; faroles.length = 0; burbujas = null; mar = null; version = -1; hondo = 0;
      llamadores.clear();
    };
    const poblar = (j: Juego) => {
      const m = mar!, donde = { m: j.mundo, yo: j.jugador.pos };
      peces = cardumenes(j.mundo, donde.yo);
      for (const c of peces) { j.render.objetos.add(c.malla); if (c.especie.brilla) for (const p of c.peces.slice(0, 4)) { const l: Luz = { pos: [p.pos.x, p.pos.y, p.pos.z], color: [0.2, 0.75, 0.75], radio: 5 }; faroles.push(l); j.render.luces.add(l); } }
      tortugas = Array.from({ length: TORTUGAS }, () => ({ t: new Tortuga(donde), busca: 0 }));
      for (const x of tortugas) {
        const conAlga = () => existe(ALGA) && j.inventario.actual === num(ALGA) && j.inventario.cuenta(num(ALGA)) > 0;
        j.render.objetos.add(x.t.objeto);
        j.interactuables.add({
          nombre: 'Tortuga marina', get radio() { return x.t.objeto.visible ? 0.75 : 0; }, centro: () => x.t.centro, get rotulo() { return conAlga() ? 'Darle algas' : 'Acariciar'; }, get gesto() { return conAlga() ? 'da' : 'acaricia'; },
          alUsar(o) {
            x.t.quieta = 4;
            o.render.particulas.estallar(x.t.centro.map((v) => v - 0.5) as Vec3, { arriba: '#ff9ec0', lado: '#ffd3dd' }, 10);
            sonar({ tono: 320, hasta: 440, dura: 0.25, onda: 'triangle', volumen: 0.07 });
            if (!conAlga() || !o.inventario.gastar(num(ALGA))) return;
            if (x.busca > 0) return o.avisar('Se la comió contenta.', 1800);
            x.busca = TORTUGUEA;
            o.inventario.sumar(num(PERLA), 1);
            o.avisar('Se la comió y te dejó una perla que tenía guardada.', 3000);
          },
        });
      }
      medusas = Array.from({ length: MEDUSAS }, () => new Medusa(donde));
      for (const q of medusas) {
        j.render.objetos.add(q.objeto);
        j.golpeables.add({ nombre: 'Medusa', get radio() { return q.activa ? 0.5 : 0; }, centro: () => q.centro, alGolpear(o, d, g) {
          q.vida -= g.dano; q.empujar(d); q.descansa = Math.max(q.descansa, 0.6);
          sonar({ tono: 500, hasta: 220, dura: 0.15, volumen: 0.06 });
          if (q.vida > 0) return;
          o.render.particulas.estallar(q.centro.map((v) => v - 0.5) as Vec3, { arriba: '#ff9ee0', lado: '#c77dff' }, 20);
          q.morir();
          o.eventos.emitir('experiencia', { puntos: 5 });
        } });
      }
      burbujas = new Burbujas(m.bocas);
      j.render.objetos.add(burbujas.objeto);
      for (const c of m.cofres) if (j.esBloque(c.pos, COFRE)) llamar(j, c.pos, 'Cofre hundido', c.cual === 'capitan' ? 'Abrir el cofre del capitán' : 'Abrir el cofre', (o) => { abrir(o, c.pos); });
      for (const p of m.almejas) { if (j.esBloque(p, ALMEJA)) almejar(j, p); else if (j.esBloque(p, VACIA)) crecen[p.join()] ??= CRECE; }
      traerAnguila(j);
    };

    r.sistema({
      id: 'mar',
      guardar: (): Guardado => ({ hondo: true, vencida, crecen, peceras, dichos: [...dichos] }),
      cargar(_, d) { guardado = d as Guardado; },
      iniciar(j) {
        const g = guardado;
        guardado = undefined;
        vaciar(j);
        // De cuando el mar era una isla sólo siguen las peceras: lo demás se conoce de nuevo.
        const sigue = g?.hondo ? g : undefined;
        vencida = !!sigue?.vencida; crecen = { ...sigue?.crecen }; peceras = { ...g?.peceras }; dichos = new Set(sigue?.dichos);
        puestos = '-'; contar = 0;
        j.jugador.burbujas = false; j.jugador.presion = 1;
        if (!oyendo) {
          oyendo = true;
          j.eventos.on('bloque:romper', ({ pos, bloque }) => {
            if (bloque.id === PECERA) { for (const id of peceras[pos.join()] ?? []) j.soltar(id, 1, pos); delete peceras[pos.join()]; }
            // Un alga cortada abajo se cae entera.
            const arriba: Vec3 = [pos[0], pos[1] + 1, pos[2]];
            if (bloque.id === ALGA && j.esBloque(arriba, ALGA)) j.romper({ pos: arriba, num: num(ALGA) }, true);
          });
        }
        if (g && !g.hondo && !j.partidaNueva && !j.dimension && !j.distancia) { despedir(j, g.lugar ?? 0); contar = 9; }
        if (j.dimension?.id !== 'mar') return;
        mar = j.datos.mar as Mar;
        poblar(j);
      },
      actualizar(j, dt) {
        reloj += dt;
        // Un rato después de abrir la partida, para que no lo tapen los avisos del principio.
        if (contar > 0 && (contar -= dt) <= 0) j.avisar('El Mar Colgante ya no está: ahora hay un mundo entero bajo el agua. Se baja con una caracola: la receta está en la mesa de trabajo.', 10000);
        const yo = j.jugador, { pos, ojos } = yo;
        /* El traje sirve en cualquier agua. */
        const clave = j.inventario.puesto.join();
        if (clave !== puestos) { puestos = clave; const t = vestido(j.inventario.puesto.flatMap((n) => (n ? [r.def(n).id] : []))); yo.buceo = t; traje = t; if (t.luz) { linterna.color = t.luz.color; linterna.radio = t.luz.radio; } }
        const alumbra = !!traje.luz && yo.sumergido;
        if (alumbra) { const d = yo.mirada; linterna.pos = [ojos[0] + d[0] * 2, ojos[1] + d[1] * 2, ojos[2] + d[2] * 2]; j.render.luces.add(linterna); } else j.render.luces.delete(linterna);
        if (yo.sumergido || suena) (suena ??= crearFondo('lowpass'))(yo.sumergido && !yo.mojado?.def.quema ? 0.05 : 0, 260);
        mostrar(j, dt);

        /* Las almejas hacen otra perla, estés donde estés. */
        for (const [k, t] of Object.entries(crecen)) {
          if (t > dt) { crecen[k] = t - dt; continue; }
          delete crecen[k];
          const p = k.split(',').map(Number) as Vec3;
          if (j.esBloque(p, VACIA)) { j.ponerBloque(p, ALMEJA); almejar(j, p); }
        }
        const antes = hondo, baja = mar && yo.sumergido ? NIVEL - ojos[1] : 0;
        hondo = Math.round(baja);
        if (hondo !== antes) j.eventos.emitir('contadores', undefined);
        yo.presion = presionA(baja, traje.casco);
        yo.burbujas = !!mar && yo.sumergido && respira(mar.bocas, ojos);
        if (!mar) return;
        // Arriba de todo la corriente devuelve para abajo: la superficie no se alcanza.
        if (pos[1] > TOPE) { pos[1] = TOPE; yo.vel[1] = Math.min(yo.vel[1], -1); decir(j, 'arriba', 'La corriente no te deja subir más. La superficie está demasiado lejos.', 4000); }
        const { fosa } = mar, lejos = Math.hypot(pos[0] - fosa.centro[0], pos[2] - fosa.centro[2]);
        if (figura) figura.objeto.visible = lejos < VIVE;

        if (baja > HONDO_FOSA && traje.casco < 2) decir(j, `fosa${traje.casco}`, traje.casco ? 'La fosa. Con el casco reforzado, el aire te va a durar el doble acá abajo.' : 'La fosa. Sin casco, acá el aire se va tres veces más rápido.');
        else if (baja > HONDO_BAJADA && !traje.casco) decir(j, 'bajada', 'Acá abajo aprieta el agua y el aire dura menos. Con un casco de buzo no pasa.');
        else if (baja) decir(j, 'arrecife', 'En las almejas hay perlas para hacerte el traje de buzo. Llevalas a la cúpula o a tu casa.');
        if (yo.burbujas) decir(j, 'burbujas', 'Las burbujas que salen del fondo te llenan de aire. Quedate adentro para respirar.');

        for (const c of peces) c.actualizar(dt, ojos);
        const luminosos = peces.find((c) => c.especie.brilla);
        faroles.forEach((f, i) => { const p = luminosos!.peces[i]!; f.pos = [p.pos.x, p.pos.y, p.pos.z]; f.radio = luminosos!.falta(p) ? 0 : 5; });
        for (const t of tortugas) { t.busca -= dt; t.t.actualizar(dt, ojos); }
        burbujas!.actualizar(dt, ojos, yo.sumergido);
        const pecho: Vec3 = [pos[0], pos[1] + 0.95, pos[2]];
        for (const q of medusas) {
          q.actualizar(dt, ojos);
          const c = q.centro, d: Vec3 = [pecho[0] - c[0], pecho[1] - c[1], pecho[2] - c[2]], l = Math.hypot(d[0], d[1] * 0.7, d[2]);
          if (!q.activa || q.descansa > 0 || l > 0.95) continue;
          q.descansa = 1.8;
          if (j.herir(2, 'Te picó una medusa.', { empuje: [(d[0] / (l || 1)) * 4, 1.5, (d[2] / (l || 1)) * 4] })) decir(j, 'medusa', 'Las medusas pican. Pasá lejos, o pegales primero.');
        }
        if (anguila && figura) {
          const presa = !j.creativo && enFosa(fosa, pecho) ? pecho : null, s = anguila.actualizar(dt, presa);
          if (!presa && lejos > fosa.radio * 1.5) anguila.vida = VIDA;
          if (s === 'avisa') sonar({ tono: 70, hasta: 180, dura: 0.9, onda: 'sawtooth', volumen: 0.1 });
          if (s === 'muerde') { const d = anguila.direccion, l = Math.hypot(...d) || 1; j.herir(4, 'Te mordió la anguila gigante.', { empuje: [(d[0] / l) * 8, 2, (d[2] / l) * 8] }); }
          figura.actualizar(anguila, dt);
          if (presa) decir(j, 'anguila', 'Una anguila gigante cuida el barco. Cuando se queda quieta y abre la boca, está por atacar: ¡movete!', 7000);
          cartel(anguila.enojada && j.estado === 'juego' ? anguila : null);
        }
      },
    });
    let traje = vestido([]);
  },
} satisfies Paquete;
