import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Paquete, Vec3 } from '../../motor/tipos';
import { unir } from '../../render/piezas';
import { rumboDe } from '../formas';
import { espada, pico } from '../herramientas/modelos';
import { FUENTES, giroDe, idDe, OYEN, type Clase, type Tipo } from './clases';
import { FAENAS, faenasDe } from './faenas';
import { colocar } from './extension';
import { DibujoMaquinas } from './dibujo';
import * as M from './modelos';
import { Taller, type Guardado, type Puesta } from './taller';
import { abrir, fuerza } from './ventana';

type Def = Omit<DefBloque, 'id' | 'arriba'> & Partial<DefBloque>;

/** Fuerza del viento y del agua, máquinas que hacen cosas solas y señales que las gobiernan. */
export default {
  id: 'maquinas',
  requiere: ['base', 'formas'],
  instalar(r) {
    const clases = new Map<number, Clase>();
    let taller: Taller | null = null, dibujo: DibujoMaquinas | null = null, guardado: Guardado | undefined;
    const pieza = (pos: Vec3): Puesta | undefined => taller?.en(pos);
    /** Con otra pieza en la mano se construye: el clic la coloca al lado en vez de abrir la que ya está. */
    const arma = (j: Juego) => {
      const b = r.bloques[j.inventario.actual];
      // El mineral, el carbón, los lingotes y las herramientas no se construyen: con eso en la mano se abre igual.
      return j.jugador.agachado || (!!b?.colocable && !b.herramienta && b.id.startsWith('maquinas:') && j.inventario.cuenta(b.num) > 0);
    };
    const conVentana = (j: Juego, pos: Vec3): boolean => { const p = pieza(pos); if (!p || arma(j)) return false; abrir(j, taller!, p, (dt) => {
      // El resto del mundo espera; las máquinas y lo que llevan las cintas, no. Nada se levanta del piso.
      taller!.actualizar(dt);
      dibujo?.actualizar(j, taller!);
      j.caidos.actualizar(j.mundo, j.jugador.pos, dt, () => {}, () => 0);
    }); return true; };
    const conFuerza = (j: Juego, pos: Vec3): boolean => { const p = pieza(pos); if (!p || arma(j)) return false; j.avisar(fuerza(p), 5000); return true; };
    const clic = (alto: number) => sonar({ tono: alto, hasta: alto * 0.7, dura: 0.05, onda: 'square', volumen: 0.05 });

    const madera = { arriba: '#a5764a', lado: '#6d4a2e', pisada: 'madera', dureza: 0.6 } as const;
    const hierro = { arriba: '#9aa3ab', lado: '#3c3e44', pisada: 'dura', dureza: 0.8 } as const;
    const chico = { arriba: '#c9784a', lado: '#85878b', pisada: 'dura', dureza: 0.2 } as const;
    /** Un bloque por rumbo y por estado. Sólo el primero va en la mochila; los demás son el mismo, puesto de otra manera. */
    const poner = (tipo: Tipo, def: Def & Pick<DefBloque, 'arriba'>, { rumbos = 4, on, coloca }: { rumbos?: number; on?: Partial<DefBloque>; coloca?: DefBloque['alColocar'] } = {}) => {
      const base = idDe(tipo);
      for (const prendida of on ? [false, true] : [false]) for (let k = 0; k < rumbos; k++) {
        const primero = !prendida && !k, id = idDe(tipo, k, prendida);
        r.bloque({
          giro: () => (rumbos === 4 ? giroDe(k) : 0), ...def, ...(prendida ? on : {}), id,
          ...(primero ? { alColocar: coloca ?? ((j) => r.num(idDe(tipo, rumbos === 4 ? rumboDe(j.jugador.yaw) : 0))) } : { colocable: false, suelta: { [base]: 1 } }),
        });
        clases.set(r.num(id), { tipo, rumbo: k, on: prendida });
      }
    };

    /* ---- Materiales ---- */
    const material = (id: string, nombre: string, detalle: string, color: DefBloque['arriba'], miniatura: DefBloque['miniatura']) => r.bloque({ id: `maquinas:${id}`, nombre, detalle, arriba: color, colocable: false, miniatura });
    material('hierro', 'Hierro en bruto', 'Lo saca el taladro de la piedra. Se funde en el horno', '#c8a08a', () => M.mineral('#c8957a'));
    material('cobre', 'Cobre en bruto', 'Lo saca el taladro de la piedra. Se funde en el horno', '#c9784a', () => M.mineral('#cf7743'));
    material('lingote-hierro', 'Lingote de hierro', 'Para herramientas y máquinas. En la prensa se hace chapa', '#b9c1c8', () => M.lingote('#b9c1c8'));
    material('lingote-cobre', 'Lingote de cobre', 'Para cables y señales', '#d98a58', () => M.lingote('#d98a58'));
    material('chapa', 'Chapa de hierro', 'Sale de la prensa. Para puertas, tolvas y elevadores', '#9aa3ab', M.chapa);
    material('carbon', 'Carbón', 'Arde mucho más que la leña. Con 32, la prensa hace un diamante', '#33333a', () => M.mineral('#2c2c33'));

    /* ---- Fuerza ---- */
    poner('eje', { ...madera, nombre: 'Eje', detalle: 'Lleva la fuerza en línea recta, para el lado en que lo apoyes', modelo: M.quietas.eje, miniatura: () => M.chica(unir(M.quietas.eje(), M.moviles.eje().translate(0, 0.5, 0))) },
      { rumbos: 3, coloca: (_, a) => r.num(idDe('eje', a.normal[0] ? 1 : a.normal[1] ? 2 : 0)) });
    for (const [k, giro] of [[1, Math.PI / 2], [2, 0]] as const) Object.assign(r.def(r.num(idDe('eje', k))), { giro: () => giro, ...(k === 2 ? { modelo: M.quietas.ejeAlto } : {}) });
    poner('engranaje', { ...madera, nombre: 'Engranaje', detalle: 'Pasa la fuerza a los seis lados: para doblar o repartir. Clic derecho para medirla', choca: true, modelo: M.quietas.engranaje, miniatura: () => M.chica(unir(M.quietas.engranaje(), M.moviles.engranaje().translate(0, 0.5, 0))), alUsar: conFuerza }, { rumbos: 1 });
    poner('embrague', { ...hierro, nombre: 'Embrague', detalle: 'Como un engranaje, pero con una señal corta la fuerza', choca: true, modelo: M.quietas.embrague, miniatura: () => M.chica(M.quietas.embrague()), alUsar: conFuerza }, { rumbos: 1 });
    poner('molino', { ...madera, nombre: 'Molino de viento', detalle: 'Da fuerza por atrás, arriba, abajo y los costados. Necesita lugar libre adelante; con viento y en lo alto rinde más', choca: true, modelo: M.quietas.molino, miniatura: () => M.chica(unir(M.quietas.molino(), M.moviles.molino().translate(0, 0.5, 0.66)), 0.12), alUsar: conFuerza });
    poner('rueda', { ...madera, nombre: 'Rueda de agua', detalle: 'Da fuerza por su eje, adelante y atrás, si a los costados corre o cae agua', choca: true, modelo: M.quietas.rueda, miniatura: () => M.chica(unir(M.quietas.rueda(), M.moviles.rueda().translate(0, 0.5, 0)), 0.17), alUsar: conFuerza });

    /* ---- Transporte ---- */
    poner('cinta', { ...hierro, dureza: 0.3, nombre: 'Cinta transportadora', detalle: 'Lleva lo que esté en el piso hacia donde mirás al ponerla. Necesita fuerza, y se la pasa a las de al lado', modelo: M.quietas.cinta, miniatura: () => M.chica(unir(M.quietas.cinta(), M.moviles.cinta()), 0.32, 0.1) });
    poner('elevador', { ...hierro, dureza: 0.3, nombre: 'Elevador', detalle: 'Uno sobre otro, suben cosas y las sueltan arriba, hacia donde mirás al ponerlo. Necesita fuerza', modelo: M.quietas.elevador, miniatura: () => M.chica(unir(M.quietas.elevador(), M.moviles.elevador())) });
    poner('tolva', { ...hierro, nombre: 'Tolva', detalle: 'Baja de a una lo que le cae encima, o lo que haya en la caja o la máquina de arriba. No gasta fuerza', choca: true, modelo: M.quietas.tolva, miniatura: () => M.chica(M.quietas.tolva()) }, { rumbos: 1 });
    poner('caja', { ...madera, nombre: 'Caja', detalle: 'Guarda 400 cosas. Las cintas y las tolvas la llenan y la vacían', choca: true, modelo: M.quietas.caja, miniatura: () => M.chica(M.quietas.caja()), alUsar: conVentana }, { rumbos: 1 });

    /* ---- Máquinas ---- */
    const maquina = { choca: true, alUsar: conVentana } as const;
    poner('sierra', { ...hierro, ...maquina, nombre: 'Sierra', detalle: 'Saca 3 tablas por tronco, y corta piedra. Lo hecho sale hacia donde mirás al ponerla', modelo: M.quietas.sierra, miniatura: () => M.chica(unir(M.quietas.sierra(), M.moviles.sierra().rotateY(Math.PI / 2).translate(0, 0.62, 0))) });
    poner('prensa', { ...hierro, ...maquina, nombre: 'Prensa', detalle: 'Hace chapa, hielo, lana y hasta diamantes con carbón', modelo: M.quietas.prensa, miniatura: () => M.chica(unir(M.quietas.prensa(), M.moviles.prensa().translate(0, 0.6, 0))) });
    poner('horno', { ...hierro, ...maquina, arriba: '#8f5140', lado: '#7c4536', nombre: 'Horno', detalle: 'Funde minerales, cuece ladrillos y hace carbón. Usa leña o carbón, no fuerza', modelo: M.quietas.horno, miniatura: () => M.chica(M.quietas.horno()) });
    poner('taladro', { ...hierro, ...maquina, nombre: 'Taladro', detalle: 'Sobre tierra o piedra saca material sin gastarla. De la piedra salen hierro, cobre y, con suerte, oro', modelo: M.quietas.taladro, miniatura: () => M.chica(unir(M.quietas.taladro(), M.moviles.taladro())) });

    colocar.pieza = (tipo, { maquina: conCosas, ...def }, op) => poner(tipo, { ...(conCosas ? maquina : {}), ...def }, op);

    /* ---- Señales ---- */
    const esCable = (n: number) => clases.get(n)?.tipo === 'cable', esSenal = (n: number) => { const t = clases.get(n)?.tipo; return !!t && (t === 'cable' || FUENTES.has(t) || OYEN.has(t)); };
    poner('cable', { ...chico, dureza: 0.1, nombre: 'Cable', detalle: 'Lleva señales por el piso, y sube y baja escalones', modelo: M.cable, variante: (m, p) => M.ladosDelCable(m, p, esSenal, esCable), miniatura: () => M.chica(M.cable(15), 0.32, 0.03) }, { rumbos: 1 });
    poner('palanca', { ...chico, nombre: 'Palanca', detalle: 'Clic derecho para prender o apagar la señal', modelo: () => M.quietas.palanca(false), miniatura: () => M.chica(M.quietas.palanca(false), 0.5, 0.25), alUsar(j, pos) { const p = pieza(pos); if (!p) return false; j.ponerBloque(pos, idDe('palanca', p.rumbo, !p.on)); clic(p.on ? 300 : 420); return true; } },
      { on: { modelo: () => M.quietas.palanca(true) } });
    poner('boton', { ...chico, nombre: 'Botón', detalle: 'Da señal durante un segundo', modelo: M.quietas.boton, miniatura: () => M.chica(M.quietas.boton(), 0.6, 0.08), alUsar(_, pos) { const p = pieza(pos); if (!p) return false; taller!.apretar(p); clic(460); return true; } }, { rumbos: 1 });
    poner('pisador', { ...chico, nombre: 'Placa de presión', detalle: 'Da señal mientras haya alguien o algo encima', modelo: M.quietas.pisador, miniatura: () => M.chica(M.quietas.pisador(), 0.34, 0.04) }, { rumbos: 1 });
    poner('luz', { ...chico, nombre: 'Sensor de luz', detalle: 'Da señal de noche', modelo: () => M.quietas.sensor('#8f9bff'), miniatura: () => M.chica(M.quietas.sensor('#8f9bff'), 0.5, 0.25) }, { rumbos: 1 });
    poner('paso', { ...chico, nombre: 'Sensor de paso', detalle: 'Da señal cuando estás cerca: ideal para puertas', modelo: () => M.quietas.sensor('#7fe0a0'), miniatura: () => M.chica(M.quietas.sensor('#7fe0a0'), 0.5, 0.25) }, { rumbos: 1 });
    poner('llenado', { ...chico, nombre: 'Sensor de caja', detalle: 'Avisa cuando la caja de al lado se llena. Clic derecho para que avise cuando tenga algo', modelo: () => M.quietas.sensor('#ffd27a'), miniatura: () => M.chica(M.quietas.sensor('#ffd27a'), 0.5, 0.25),
      alUsar(j, pos) { const p = pieza(pos); if (!p || arma(j)) return false; j.ponerBloque(pos, idDe('llenado', 0, !p.on)); clic(380); j.avisar(p.on ? 'Ahora avisa cuando se llena.' : 'Ahora avisa cuando tiene algo.', 2200); return true; } }, { rumbos: 1, on: { modelo: () => M.quietas.sensor('#ff9a5a') } });
    poner('inversor', { ...chico, nombre: 'Inversor', detalle: 'Da señal adelante sólo si atrás no hay. Con varios se arman relojes y condiciones', modelo: M.quietas.inversor, miniatura: () => M.chica(M.quietas.inversor(), 0.36, 0.1) });
    poner('lampara', { ...hierro, nombre: 'Lámpara de señal', detalle: 'Se prende cuando le llega señal', choca: true, pisada: 'cristal', modelo: () => M.quietas.lampara(false), miniatura: () => M.chica(M.quietas.lampara(false)) },
      { rumbos: 1, on: { modelo: () => M.quietas.lampara(true), luz: { color: [0.95, 0.72, 0.38], radio: 11 }, brillo: 0.8 } });
    poner('puerta', { ...hierro, nombre: 'Puerta automática', detalle: 'Se abre mientras tenga señal. Apilá varias para un portón', choca: true, modelo: () => M.quietas.puerta(false), miniatura: () => M.chica(M.quietas.puerta(false)) },
      { on: { choca: false, modelo: () => M.quietas.puerta(true) } });

    r.bloque({ id: 'maquinas:pico', nombre: 'Pico de hierro', arriba: '#b9c1c8', lado: '#a98f70', detalle: 'Más rápido que el de piedra. Es el primero que saca diamantes, oro y obsidiana', herramienta: { nivel: 3, pica: { dura: 3, cristal: 2.3 }, modelo: () => pico('#b9c1c8') } });
    r.bloque({ id: 'maquinas:espada', nombre: 'Espada de hierro', arriba: '#b9c1c8', lado: '#a98f70', detalle: 'Pega más que la de piedra', herramienta: { golpe: { dano: 3 }, modelo: () => espada('#c3cbd2', '#7a5a3a', '#9aa3ab') } });

    /* ---- Recetas: hasta el taladro alcanza con madera, piedra y hierro ---- */
    const receta = (da: string, cantidad: number, pide: Record<string, number>) => r.receta({ da: `maquinas:${da}`, cantidad, pide: Object.fromEntries(Object.entries(pide).map(([id, k]) => [id.includes(':') ? id : `maquinas:${id}`, k])) });
    r.proceso(() => (Object.keys(FAENAS) as Tipo[]).flatMap((t) => faenasDe(t, (id) => r.existe(id)).map((f) => ({ en: `maquinas:${t}`, pide: Object.entries(f.pide).map(([id, cantidad]) => ({ ids: [id], cantidad })), da: f.da, nota: `${f.tarda} segundos` }))));
    receta('eje', 4, { 'base:tronco': 2 });
    receta('engranaje', 2, { 'base:tabla': 4, 'base:pizarra': 1 });
    receta('molino', 1, { 'base:tabla': 4, 'base:nubita': 4, engranaje: 1 });
    receta('rueda', 1, { 'base:tabla': 8, engranaje: 1 });
    receta('cinta', 4, { 'base:nubita': 2, 'base:tabla': 2, eje: 1 });
    receta('caja', 1, { 'base:tabla': 8 });
    receta('horno', 1, { 'base:pizarra': 8 });
    receta('sierra', 1, { 'base:pizarra': 4, 'base:tronco': 2, engranaje: 1 });
    receta('taladro', 1, { 'base:pizarra': 4, 'base:tronco': 1, 'lingote-hierro': 3, engranaje: 1 });
    receta('prensa', 1, { 'base:pizarra': 6, 'lingote-hierro': 2, engranaje: 1 });
    receta('tolva', 1, { 'base:tabla': 2, 'lingote-hierro': 2 });
    receta('elevador', 2, { cinta: 2, chapa: 1 });
    receta('embrague', 1, { engranaje: 1, 'lingote-cobre': 1 });
    receta('pico', 1, { 'base:tronco': 2, 'lingote-hierro': 3 });
    receta('espada', 1, { 'base:tronco': 1, 'lingote-hierro': 2 });
    receta('cable', 6, { 'lingote-cobre': 1 });
    receta('palanca', 1, { 'base:tronco': 1, 'base:pizarra': 1 });
    receta('boton', 2, { 'base:pizarra': 1 });
    receta('pisador', 1, { 'base:tabla': 1, 'base:pizarra': 1 });
    receta('luz', 1, { 'lingote-cobre': 1, 'base:pizarra': 1, cable: 2 });
    receta('paso', 1, { 'lingote-cobre': 1, 'lingote-hierro': 1, cable: 2 });
    receta('llenado', 1, { 'lingote-hierro': 1, 'base:pizarra': 1, cable: 2 });
    receta('inversor', 1, { 'lingote-hierro': 1, 'base:pizarra': 1, cable: 2 });
    receta('lampara', 1, { 'base:lampara': 1, cable: 1 });
    receta('puerta', 2, { chapa: 2, cable: 1 });

    for (const [id, nombre, detalle, pista] of [
      ['molino', 'La fuerza', 'Molinos y ruedas mueven todo lo que esté unido por ejes y engranajes. Si no alcanza, todo anda más lento.', 'Hacé un molino de viento.'],
      ['taladro', 'Los minerales', 'El taladro saca hierro y cobre de la piedra sin gastarla. Con el horno se hacen lingotes.', 'Hacé un taladro y apoyalo sobre piedra.'],
      ['cinta', 'El transporte', 'Las cintas y los elevadores mueven lo que está en el piso. Agachate para agarrarlo. Las tolvas lo bajan a cajas y máquinas.', 'Hacé cintas transportadoras.'],
      ['cable', 'Las señales', 'Una señal prende lámparas, abre puertas y frena máquinas. Una caja llena puede apagar el taladro que la llena.', 'Fundí cobre y hacé cable.'],
    ] as const) r.ficha({ id: `maquinas:ficha-${id}`, capitulo: 'Máquinas', nombre, objeto: `maquinas:${id}`, detalle, pista });

    r.sistema({
      id: 'maquinas',
      guardar: () => taller?.guardar() ?? { cajas: [] },
      cargar(_, d) { guardado = d as Guardado; },
      iniciar(j) {
        // Las compuertas de los canales son de otro paquete, pero también oyen señales.
        r.bloques.forEach((b, num) => { if (b?.canal?.compuerta) clases.set(num, { tipo: 'compuerta', rumbo: 0, on: b.canal.abre }); });
        taller = new Taller(j, clases, guardado);
        guardado = undefined;
        dibujo = new DibujoMaquinas();
        j.render.objetos.add(dibujo.objeto);
      },
      actualizar(j, dt) { taller!.actualizar(dt); dibujo!.actualizar(j, taller!); },
    });
  },
} satisfies Paquete;
