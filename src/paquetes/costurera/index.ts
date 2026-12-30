import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Lugar, Paquete, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import { type Cual, DOMINIOS } from '../cosido/dominios';
import { type Cosido, HILO } from '../cosido/tejido';
import { Guardia } from '../guardias/guardia';
import { ademas, rehacer } from '../habilidades/ramas';
import type { PuenteMapa } from '../mapa';
import { alcanzar } from '../pueblo/caminos';
import { Arco } from '../senores/dibujo';
import { relatosDe } from '../relatos/reglas';
import { aDe, charlas, colorDe, conDe, enFrase, nombreDe, senoresDe } from '../senores/reglas';
import { genteDe, vestida } from '../senores/ropa';
import { VOCES } from '../senores/textos';
import { Tarjeta } from '../trabajos/dibujo';
import type { Poblado } from '../vecindad/trazado';
import { pideArco, propios, vestir } from './arcos';
import { CON_LUGAR } from '../nadie/ropa';
import { nadieDe } from '../nadie/reglas';
import { ANTE_ELLA, ELLA_DICE } from '../nadie/textos';
import { buscar, type Claro, medir, pieCerca } from './claro';
import { Aguja, alfiletero, alfileteroChico, tonoDe } from './dibujo';
import { Fiesta, sueltos } from './fiesta';
import { ANFITRIONA, BRINDIS, COSIDO, delVecino, DESPUES, LIBRO, recuerdo as recuerdoDe, RETAL, VECINOS, YA } from './recuerdos';
import { vidaDe } from './repaso';
import { Libro } from './libro';
import { aperturaDe, CERRADO } from '../comienzo/apertura-reglas';
import { vecinosDe } from '../habitantes/vecino';
import { AGRADECE, amanecer, type CostureraViva, DONES, elegir, FALLO, type Final, FINALES, leer, nuevo, PARTIR, pleitoDe, QUIERE, RETAZO, retazoDe, SENORES, TRIBUTO, votos } from './reglas';
import { CUENTA, HEBRA, LLEGA, OPINA, RELATO } from './textos';

const MONEDA = 'base:moneda', ORO = 'costurera:hilo-oro', RECUERDO = 'costurera:alfiletero', LUGAR = 'costurera:aguja', ELLA = 'La Costurera', LILA = '#8a5f8f';
/** Metros a los que se arma el claro, a los que se desarma y a los que se deja una ceremonia por la mitad. */
const SE_VE = 85, SE_VA = 105, DEJA = 26;
/** Metros a los que se toca una hebra y a los que se cruza una puerta, y segundos que dura el final. */
const FIESTA = { deja: 60, premio: [['feria:cohete', 6, 'cohetes'], ['feria:farolito-amarillo', 3, 'farolitos de papel']] as const } as const;
const TOCA = 1.7, CRUZA = 0.85, SALE = 1.8, CIERRE = 5;
type Opciones = Dialogo['opciones'];
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`, plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = (p: Readonly<Vec3>): Vec3 => [p[0] + 0.5, p[1], p[2] + 0.5];
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.5, onda: 'triangle', volumen: 0.08, demora: i * 0.12 }));
const juntar = (l: readonly string[]) => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
const suya = vestida('costurera', { ropa: '#6f4a78', otra: LILA, bajo: '#3f2c48', filo: '#c9463d', cabeza: 'panuelo', piel: '#d8a582', pelo: '#e4e0da', falda: true, capa: '#4a3052' }, '#c9463d');

/** El final del Mundo Cosido: quién lo cosió, y qué hacer con las costuras. */
export default {
  id: 'costurera',
  // Sin pedir `senores`, como las fronteras: lo haría instalarse antes que los bloques que usa.
  requiere: ['base', 'cosido'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, mide = 0, juego: Juego | null = null, tarjeta: Tarjeta | null = null, arcos: number[] = [], pisa = false, reunidos = false, llega = false, deFiesta = false, fiesta: Fiesta | null = null, libro: Libro | null = null;
    /** Los que vinieron a la fiesta, sin contar a la Costurera. `baila`: ya contó lo suyo. */
    let vienen: { id: string; baila(): void }[] = [];
    let escena: { claro: Claro; aguja: Aguja; ella: Guardia; senores: { d: Cual; cuerpo: Guardia }[]; puertas: { d: Cual; arco: Arco }[]; /** El retazo que faltaba, si se lo cosió. */ invitado: Guardia | null; retal: Guardia | null; charlas: Interactuable[] } | null = null;
    /** Lo que se está haciendo: las hebras que ya se tocaron y, con todas, los segundos que faltan para el final. */
    let rito: { cual: Final; hechas: Set<number>; cierra: number; chispa: number } | null = null;

    r.bloque({ id: ORO, nombre: 'Hilo de oro', detalle: 'El hilo del mundo, cuando lo lleva alguien. Alumbra apenas', arriba: '#f0bf4c', lado: '#dca83a', textura: 'lana', dureza: 0.4, amortigua: 0.3, brillo: 0.25 });
    r.bloque({ id: RECUERDO, nombre: 'Alfiletero de la Costurera', detalle: 'Un recuerdo de cuando decidiste qué hacer con el mundo', arriba: '#c23f38', lado: '#7d241f', pisada: 'madera', dureza: 0.3, modelo: alfiletero, giro: () => 0, miniatura: alfileteroChico });

    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined));
    const mapa = (j: Juego): void => { const l = lugar(); if (l) (j.datos.mapa as PuenteMapa | undefined)?.revelar(l, true); };
    const lugar = (): Lugar | null => (g.fase === 2 && g.sitio ? { id: LUGAR, nombre: 'La aguja de la Costurera', detalle: g.eleccion ? (g.eleccion === 'descoser' ? 'Desde ahí hay una puerta a cada dominio' : g.eleccion === 'dejar' ? 'La Costurera te guarda un retazo por día' : 'Ahí te esperan el tributo y los pleitos') : 'Te esperan los señores y la Costurera', pos: g.sitio, signo: g.eleccion ? 'maravilla' : 'mision', color: g.eleccion ? tonoDe(g.eleccion) : '#c9463d', propio: true, importante: true } : null);
    /** Los señores que hay en este mundo: en una partida muy construida puede faltar alguno. */
    const hay = (j: Juego): Cual[] => { const s = senoresDe(j); return s ? SENORES.filter((d) => s.sitio(d)) : []; };
    /** Los que tendría que haber: ocho, o doce en los mundos de trece dominios. */
    const todos = (j: Juego): Cual[] => { const l = cosido(j)?.tela.dominios.map((d) => d.id) ?? []; return SENORES.filter((d) => l.includes(d)); };
    const faltan = (j: Juego): Cual[] => hay(j).filter((d) => !g.hebras.includes(d));
    ademas.add((d) => { if (g.eleccion && juego && cosido(juego) && !juego.creativo) DONES[g.eleccion].da(d); });

    /* ---- El claro ---- */
    const claroPara = (j: Juego): Claro | null => {
      const c = cosido(j), casa = senoresDe(j)?.sitio('costura'), agujero = nadieDe(j)?.sitio;
      if (!c) return null;
      const ciudades = (j.datos.ciudades as Ciudad[] | undefined) ?? [], pueblos = (j.datos.vecindad as Poblado[] | undefined) ?? [], hechos: Vec3[] = [];
      for (const [i, b] of j.mundo.cambios) if (b) hechos.push(j.mundo.posicion(i));
      return buscar(j.mundo, c, casa ?? [c.tela.casa.x, 0, c.tela.casa.z], (x, z) => (!!agujero && Math.hypot(agujero[0] - x, agujero[2] - z) < 16) || ciudades.some((q) => Math.hypot(q.centro[0] - x, q.centro[2] - z) < 52) || pueblos.some((q) => Math.hypot(q.centro[0] - x, q.centro[2] - z) < 34) || hechos.some((p) => Math.hypot(p[0] - x, p[2] - z) < 12), todos(j).length);
    };
    const desarmar = (j: Juego): void => {
      if (!escena) return;
      escena.aguja.liberar(); escena.ella.liberar(); escena.invitado?.liberar(); escena.retal?.liberar();
      fiesta?.liberar(); fiesta = null; vienen = [];
      for (const v of vecinosDe(j)?.lista() ?? []) vecinosDe(j)!.invitar(v.id, null);
      for (const s of escena.senores) s.cuerpo.liberar();
      for (const p of escena.puertas) p.arco.liberar();
      for (const c of escena.charlas) j.interactuables.delete(c);
      escena = null; rito = null;
      tarjeta?.pintar(null);
    };
    const montar = (j: Juego): void => {
      const s = senoresDe(j);
      if (!g.sitio || !s) return;
      let claro = medir(j.mundo, g.sitio, todos(j).length);
      if (!claro) {
        // Se construyó o se cavó ahí: la aguja se corre.
        claro = claroPara(j);
        if (!claro) return;
        g.sitio = claro.centro;
        j.avisar('Donde estaba la aguja ya no hay lugar. La Costurera se corrió un poco: mirá el mapa.', 5000); j.guardar();
        return;
      }
      const { centro, puestos, suya: pie } = claro, l = hay(j), aguja = new Aguja(centro, g.eleccion, llega), ella = new Guardia(j, { cultura: '' }, 733, medio(pie), suya.roles[0], suya), asamblea = !g.eleccion || reunidos || deFiesta;
      llega = false;
      j.render.objetos.add(aguja.objeto);
      ella.soltarFarol(); ella.mirar([centro[0] + 0.5, 0, centro[2] + 12]);
      escena = { claro, aguja, ella, senores: [], puertas: [], invitado: null, retal: null, charlas: [] };
      const oir = (quien: Guardia, nombre: string, hace: (q: Juego) => void): void => { const c: Interactuable = { radio: 0.75, nombre, rotulo: `Hablar con ${nombre}`, centro: () => [quien.pos[0], quien.pos[1] + 1, quien.pos[2]], alUsar: (q) => { quien.mirar(q.jugador.pos); if (!q.creativo) hace(q); } }; j.interactuables.add(c); escena!.charlas.push(c); };
      oir(ella, ELLA, hablar);
      const retazo = nadieDe(j)?.nombre, al = !g.eleccion && retazo ? pieCerca(j.mundo, [pie[0] + 2, pie[1], pie[2]]) : null;
      if (retazo && al) {
        const q = (escena.invitado = new Guardia(j, { cultura: '' }, 611, medio(al), CON_LUGAR.roles[0], CON_LUGAR));
        q.soltarFarol(); q.mirar(medio(pie));
        oir(q, retazo, (x) => x.hablar({ nombre: retazo, oficio: 'al lado de quien cosió el mundo', color: LILA, parrafos: ANTE_ELLA(retazo), opciones: [{ texto: 'Me alegro' }] }));
      }
      if (asamblea) {
        l.forEach((d, i) => {
          const ciudad = DOMINIOS.find((x) => x.id === d)!.ciudad, gente = genteDe(d), rol = ciudad ? CULTURAS[ciudad]?.roles.find((x) => x.id === 'custodia') : undefined, cuerpo = gente ? new Guardia(j, { cultura: '' }, 300 + SENORES.indexOf(d), medio(puestos[i]!), gente.roles[0], gente) : new Guardia(j, { cultura: ciudad! }, 300 + SENORES.indexOf(d), medio(puestos[i]!), rol);
          cuerpo.soltarFarol(); cuerpo.mirar(medio(centro));
          escena!.senores.push({ d, cuerpo });
          oir(cuerpo, s.nombre(d), (q) => (fiesta ? contar(q, d) : opinar(q, d)));
        });
        if (deFiesta) recibir(j, oir);
        else aguja.tender(l.map((_, i) => { const p = medio(puestos[i]!); return [p[0], p[1] + 1.05, p[2]] as Vec3; }), l.map(colorDe));
      } else if (g.eleccion === 'descoser') l.forEach((d, i) => {
        const p = puestos[i]!, arco = new Arco(p, centro, colorDe(d), true), c: Interactuable = { radio: 1.2, nombre: `Puerta ${aDe(d)}`, rotulo: `Puerta ${aDe(d)}`, centro: () => [p[0] + 0.5, p[1] + 1.3, p[2] + 0.5], alUsar: (q) => cruzar(q, d) };
        j.render.objetos.add(arco.objeto); j.interactuables.add(c);
        escena!.puertas.push({ d, arco }); escena!.charlas.push(c);
      });
      pisa = true;
    };

    /* ---- La fiesta ---- */
    /** Los que no son señores: Retal, quien ahora tiene nombre, los vecinos a los que se ayudó, la música y la comida. */
    const recibir = (j: Juego, oir: (quien: Guardia, nombre: string, hace: (q: Juego) => void) => void): void => {
      const e = escena!, f = g.eleccion!, s = senoresDe(j)!, alMedio = medio(e.claro.centro), nombre = nadieDe(j)?.destino === 'cosido' ? nadieDe(j)!.nombre : null, encargos = j.datos.encargos as { hecho(id: string): boolean } | undefined;
      const vecinos = (vecinosDe(j)?.lista() ?? []).flatMap((v) => { const dice = delVecino(v.id, (m) => !!encargos?.hecho(m), aperturaDe(j)?.paso === CERRADO); return dice ? [{ ...v, dice }] : []; });
      const l = sueltos(j.mundo, e.claro, 5 + vecinos.length), musico = l.shift(), de = genteDe('costura');
      const llega = (id: string, quien: Guardia, como: string, oficio: string, color: Dialogo['color'], dice: readonly string[]): Guardia => {
        quien.soltarFarol(); quien.mirar(alMedio);
        vienen.push({ id, baila: () => { quien.baila = true; } });
        oir(quien, como, (q) => escuchar(q, id, como, oficio, color, dice));
        return quien;
      };
      for (const { d, cuerpo } of e.senores) vienen.push({ id: d, baila: () => { cuerpo.baila = true; } });
      const alRetal = de && s.sitio('costura') ? l.shift() : undefined, alNadie = nombre ? l.shift() : undefined;
      if (alRetal) e.retal = llega('costura', new Guardia(j, { cultura: '' }, 312, medio(alRetal), de!.roles[0], de!), s.nombre('costura'), VOCES.costura.titulo, colorDe('costura'), RETAL[f]);
      if (alNadie) e.invitado = llega('nadie', new Guardia(j, { cultura: '' }, 611, medio(alNadie), CON_LUGAR.roles[0], CON_LUGAR), nombre!, 'con lugar en la mesa', LILA, COSIDO(nombre!));
      for (const v of vecinos) {
        const lugar = l.shift(), { oficio, color } = VECINOS[v.id]!;
        if (!lugar) break;
        vienen.push({ id: v.id, baila: () => vecinosDe(j)?.bailar(v.id) });
        vecinosDe(j)!.invitar(v.id, { lugar: medio(lugar), habla: (q) => escuchar(q, v.id, v.nombre, oficio, color, v.dice) });
      }
      fiesta = new Fiesta(j, e.claro, musico ? [musico, ...l.slice(0, 2)] : [], e.aguja.ojo, () => j.hablar({ nombre: 'Trina Laúd', oficio: 'Juglara', color: '#d9a441', parrafos: [`«Ahora suena “${fiesta!.orquesta.tonada.nombre}”. Si alguien pregunta, la compuse yo.»`], opciones: [{ texto: 'Que siga' }, { texto: 'Tocá otra', accion: () => fiesta?.orquesta.cambiar() }] }));
    };
    const cuantos = (): number => vienen.filter((v) => fiesta?.oidos.has(v.id)).length;
    /** Alguien cuenta lo que recuerda. La primera vez se suma a la cuenta, y después sale a bailar. */
    const escuchar = (j: Juego, id: string, nombre: string, oficio: string, color: Dialogo['color'], dice: readonly string[]): void => {
      if (!fiesta) return;
      const todo = (): void => {
        const nueva = !fiesta?.oidos.has(id);
        j.hablar({ nombre, oficio, color, parrafos: [...dice], opciones: [{ texto: nueva ? 'Yo también me acuerdo' : 'Linda historia', accion: () => {
          if (!fiesta) return;
          fiesta.oidos.add(id); vienen.find((v) => v.id === id)?.baila();
          if (!nueva) return;
          acorde(523, 659, 784);
          if (cuantos() === vienen.length && !fiesta.brindado) j.avisar('Ya los escuchaste a todos. La Costurera te espera con la copa en la mano.', 5000);
        } }] });
      };
      if (!fiesta.oidos.has(id)) return todo();
      j.hablar({ nombre, oficio, color, parrafos: [YA[Math.floor(Math.random() * YA.length)]!], opciones: [{ texto: 'Seguí, seguí' }, { texto: 'Contámelo otra vez', accion: todo }] });
    };
    const contar = (j: Juego, d: Cual): void => {
      const s = senoresDe(j)!;
      escuchar(j, d, s.nombre(d), VOCES[d].titulo, colorDe(d), recuerdoDe(d, SENORES.indexOf(d), { historia: (relatosDe(j)?.hechas() as readonly Cual[] | undefined)?.includes(d) ?? false, final: g.eleccion!, nivel: s.nivel(d) }));
    };
    const festejar = (j: Juego): void => {
      if (!g.eleccion || rito || deFiesta || !escena) return;
      deFiesta = true;
      desarmar(j); montar(j);
      if (!fiesta) { deFiesta = false; return; }
      fiesta.salva(); acorde(392, 523, 659, 784);
      j.avisar(`Vinieron ${vienen.length}, y cada uno se trajo un recuerdo tuyo. Escuchá a quien quieras.`, 6000);
    };
    const guardarTodo = (j: Juego, dice: string): void => { deFiesta = false; tarjeta?.pintar(null); desarmar(j); montar(j); j.avisar(dice, 4500); };
    const abrirLibro = (j: Juego): void => { (libro ??= new Libro(j)).abrir(vidaDe(j, g.eleccion)); };
    const brindar = (j: Juego): void => {
      if (!fiesta || !g.eleccion) return;
      const primera = !g.brindado, da = primera ? FIESTA.premio.filter(([id]) => r.existe(id)) : [];
      fiesta.brindado = g.brindado = true;
      tarjeta?.pintar(null);
      for (const [id, k] of da) j.inventario.sumar(r.num(id), k);
      if (primera) { j.eventos.emitir('experiencia', { puntos: 40 }); j.eventos.emitir('hazana', { id: 'costurera:fiesta' }); }
      for (const v of vienen) v.baila();
      escena!.ella.baila = true;
      for (const { cuerpo } of escena!.senores) cuerpo.reaccionar('rie');
      fiesta.salva(); acorde(262, 330, 392, 523, 659, 784);
      j.eventos.emitir('contadores', undefined); j.guardar();
      pinta(j, 'levanta la copa', [BRINDIS[g.eleccion], 'Todos levantan lo que tienen en la mano. Alguien levanta una empanada.', LIBRO, da.length ? `Te llevás ${juntar(da.map(([, k, que]) => `${k} ${que}`))}, que sobraron.` : ''], [{ texto: 'Abrir el libro', accion: () => abrirLibro(j) }, { texto: 'Después lo miro' }]);
    };
    const atender = (j: Juego): void => {
      const f = fiesta!, van = cuantos(), sigo = { texto: 'Sigo dando vueltas' }, brinda = { texto: 'Brindar', accion: () => brindar(j) };
      pinta(j, 'quien hace la fiesta', f.brindado ? [DESPUES[Math.floor(Math.random() * DESPUES.length)]!] : [...ANFITRIONA, van ? `Escuchaste ${van} de ${vienen.length} recuerdos.` : ''], [
        ...(f.brindado ? [sigo, { texto: 'Abrir el libro', accion: () => abrirLibro(j) }] : van === vienen.length ? [brinda, sigo] : [sigo, brinda]),
        { texto: 'Que se vayan a dormir', accion: () => guardarTodo(j, 'Se fueron de a uno, prometiendo volver. La Costurera barre la guirnalda y tararea.') },
      ]);
    };

    /* ---- Las puertas ---- */
    /** `mira` es hacia dónde se queda mirando al llegar. */
    const saltar = (j: Juego, a: Readonly<Vec3>, mira: Readonly<Vec3>): void => {
      if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
      const nube = ([x, y, z]: Readonly<Vec3>) => j.render.particulas.estallar([x - 0.5, y + 0.9, z - 0.5], { arriba: '#f4efe4', lado: '#ffe3a6' }, 30);
      nube(j.jugador.pos);
      j.jugador.pos = [a[0] + 0.5, a[1] + 0.01, a[2] + 0.5]; j.jugador.vel = [0, 0, 0];
      if (plano(a, mira) > 0.5) { j.jugador.yaw = Math.atan2(mira[0] - a[0], a[2] - mira[2]); j.jugador.pitch = 0; }
      j.jugador.liberar(j.mundo);
      pisa = true;
      nube(j.jugador.pos);
      [330, 494, 659].forEach((tono, i) => sonar({ tono, hasta: tono * 1.5, dura: 0.5, onda: 'sine', volumen: 0.08, demora: i * 0.07 }));
      j.guardar();
    };
    /** Al lado de quien manda, sin caerle encima: puede estar en un trono, donde nadie más se para. */
    const cruzar = (j: Juego, d: Cual): void => {
      const s = senoresDe(j)?.sitio(d);
      if (!s) return;
      const de = pieCerca(j.mundo, s);
      if (!de) return j.avisar('Del otro lado no hay dónde pararse. Probá otro día.', 3000);
      saltar(j, alcanzar(j.mundo, de, 40, (p) => plano(p, de) >= 2).hallado ?? de, s);
    };
    const volverAca = (j: Juego): void => {
      const c = g.sitio && medir(j.mundo, g.sitio, todos(j).length);
      if (!c) return j.avisar('La aguja se está corriendo de lugar. Buscala en el mapa.', 3500);
      // Un poco al costado del medio, lejos de las puertas y de ella.
      saltar(j, alcanzar(j.mundo, c.centro, 60, (p) => plano(p, c.centro) >= 1.9 && plano(p, c.suya) > 2).hallado ?? c.centro, c.suya);
    };

    /* ---- Las charlas ---- */
    const pinta = (j: Juego, oficio: string, parrafos: readonly string[], opciones: Opciones): void => j.hablar({ nombre: ELLA, oficio, color: LILA, parrafos: parrafos.filter(Boolean), opciones });
    const opinar = (j: Juego, d: Cual): void => {
      const f = QUIERE[d]!;
      j.hablar({ nombre: senoresDe(j)!.nombre(d), oficio: VOCES[d].titulo, color: colorDe(d), parrafos: rito ? [`«No me sueltes la mano ahora. Bueno, sí. O no. Lo que hayas decidido.»`] : [`«${OPINA[d]}»`, `${nombreDe(d)} prefiere ${CUENTA[f].nombre.toLowerCase()}. Si elegís otra cosa, no se va a enojar.`], opciones: [{ texto: 'Lo voy a pensar' }] });
    };
    const empezar = (j: Juego, f: Final): void => {
      if (rito) return;
      if (g.eleccion && !reunidos) { reunidos = true; desarmar(j); montar(j); }
      if (!escena) return;
      rito = { cual: f, hechas: new Set(), cierra: 0, chispa: 0 };
      acorde(262, 330, 392);
      j.avisar(`${CUENTA[f].hace} Son ${escena.senores.length}, en ronda.`, 6000);
    };
    const proponer = (j: Juego, f: Final): void => {
      const c = CUENTA[f], l = votos(f).filter((d) => hay(j).includes(d)), don = DONES[f];
      pinta(j, c.nombre.toLowerCase(), [`«${c.ella}»`, 'Nada de lo que construiste se toca, y podés cambiar de idea cuando quieras.', ...c.pasa, `Te queda el don ${don.nombre}: ${don.que}.${g.eleccion ? ` Reemplaza al que tenés ahora.` : ''}`, l.length ? `Es lo que prefieren ${juntar(l.map(enFrase))}.` : ''], [{ texto: 'Lo pienso un poco más', accion: () => hablar(j) }, { texto: `Decidido: ${c.nombre.toLowerCase()}`, accion: () => empezar(j, f) }]);
    };
    const pleito = (j: Juego): void => {
      const p = pleitoDe(g, todos(j)), { de: a, con: b } = p, s = senoresDe(j)!, oro = j.inventario.cuentaDe(MONEDA);
      const fallar = (texto: string, hacer: () => void): void => { if (g.fallado || g.eleccion !== 'gobernar') return; g.fallado = true; hacer(); acorde(392, 523); j.eventos.emitir('experiencia', { puntos: 12 }); j.guardar(); pinta(j, 'el pleito de hoy', [texto], [{ texto: 'Que pase quien sigue', accion: () => hablar(j) }]); };
      const razon = (x: Cual, y: Cual) => fallar(`${nombreDe(x)} se va con la frente alta. ${nombreDe(y)} pide que conste que no está de acuerdo. Consta.`, () => { s.mover(x, FALLO.gana, false); s.mover(y, FALLO.pierde, false); });
      pinta(j, 'el pleito de hoy', [p.que, `${nombreDe(a)}: «${p.a}»`, `${nombreDe(b)}: «${p.b}»`], [
        { texto: 'Lo pienso', accion: () => hablar(j) },
        { texto: `Darle la razón ${aDe(a)}`, accion: () => razon(a, b) }, { texto: `Darle la razón ${aDe(b)}`, accion: () => razon(b, a) },
        { texto: `Partir la diferencia (${monedas(PARTIR)})`, ...(oro < PARTIR ? { apagada: `Tenés ${oro}` } : {}), accion: () => { if (!g.fallado && j.inventario.gastar(r.num(MONEDA), PARTIR)) fallar('Pagaste vos, y se fueron los dos contentos. La Costurera te mira de costado: «Eso no lo podés hacer siempre». Pero sonríe.', () => { s.mover(a, FALLO.ambos, false); s.mover(b, FALLO.ambos, false); }); } },
      ]);
    };
    const hablar = (j: Juego): void => {
      const s = senoresDe(j);
      if (!s) return;
      if (rito) return pinta(j, 'sostiene el nudo', [rito.cierra ? '«Shh. Mirá.»' : `«${CUENTA[rito.cual].hace} Sin apuro.»`], [{ texto: 'Sigo' }, ...(rito.cierra ? [] : [{ texto: 'Esperá, quiero pensarlo mejor', accion: () => { soltar(j); hablar(j); } }])]);
      if (fiesta) return atender(j);
      const f = g.eleccion, caminos = FINALES.filter((x) => x !== f).map((x) => ({ texto: CUENTA[x].nombre, accion: () => proponer(j, x) }));
      if (!f) {
        const primera = !g.conocida;
        if (primera) { g.conocida = true; j.eventos.emitir('experiencia', { puntos: 30 }); j.guardar(); }
        return pinta(j, 'quien cosió el mundo', primera ? (nadieDe(j)?.destino ? [...LLEGA.slice(0, 2), ELLA_DICE[nadieDe(j)!.destino!], ...LLEGA.slice(2)] : LLEGA) : ['«Están todos acá, y cada cual tiene una opinión. Escuchalos, si querés. Después decidís vos.»'], [{ texto: 'Primero los escucho' }, ...caminos]);
      }
      const l = hay(j).filter((d) => s.nivel(d) >= 1), don = DONES[f], ya = g.cobrado ? { apagada: 'Ya lo recibiste. Mañana hay más' } : {}, d = retazoDe(g, todos(j));
      pinta(j, CUENTA[f].nombre.toLowerCase(), [`«${CUENTA[f].saluda}»`, `Tenés el don ${don.nombre}: ${don.que}.`], [
        { texto: 'Hasta luego' },
        { texto: g.brindado ? 'Hacer otra fiesta' : 'Hacer una fiesta con todos', accion: () => festejar(j) },
        ...(g.brindado ? [{ texto: 'Mirar el libro de tu historia', accion: () => abrirLibro(j) }] : []),
        ...(f === 'dejar' ? [{ texto: 'Recibir el retazo de hoy', ...ya, accion: () => {
          if (g.cobrado) return;
          g.cobrado = true;
          const da = VOCES[d].da.filter(([id]) => r.existe(id));
          for (const [id, k] of da) j.inventario.sumar(r.num(id), k);
          j.inventario.sumar(r.num(MONEDA), RETAZO);
          acorde(784, 988); j.guardar();
          pinta(j, 'el retazo de hoy', [`«Hoy se soltó un pedacito ${conDe(d)}. Venía con esto adentro.»`, `Te da ${juntar([...da.map(([id, k]) => `${k} de ${r.def(r.num(id)).nombre.toLowerCase()}`), monedas(RETAZO)])}.`], [{ texto: 'Gracias', accion: () => hablar(j) }]);
        } }] : []),
        ...(f === 'gobernar' ? [{ texto: 'Recibir el tributo de hoy', ...(g.cobrado ? ya : l.length ? {} : { apagada: 'Hoy no te abre la puerta nadie' }), accion: () => {
          if (g.cobrado || !l.length) return;
          g.cobrado = true; j.inventario.sumar(r.num(MONEDA), l.length * TRIBUTO);
          acorde(784, 988); j.guardar();
          pinta(j, 'el tributo de hoy', [`Mandaron algo ${juntar(l.map(enFrase))}: ${monedas(l.length * TRIBUTO)} en total.`, l.length < hay(j).length ? 'Manda quien te abre la puerta. Con más confianza, manda más gente.' : '«Todos. No se ponen de acuerdo ni en la hora, y mandaron todos.»'], [{ texto: 'Que se agradezca', accion: () => hablar(j) }]);
        } }, { texto: 'Escuchar el pleito de hoy', ...(g.fallado ? { apagada: 'Por hoy no hay más' } : {}), accion: () => pleito(j) }] : []),
        { texto: 'Cambiar de idea', accion: () => pinta(j, 'el hilo se vuelve a enhebrar', ['«Se puede. Todo lo que cosí alguna vez lo descosí primero. Los llamo, y lo hacemos de nuevo.»'], [{ texto: 'No, está bien así', accion: () => hablar(j) }, ...caminos]) },
      ]);
    };
    const reunir = (j: Juego, d: Cual, nombre: string, volver: () => void): Opciones => {
      const s = senoresDe(j)!, decir = (oficio: string, parrafos: string[], opciones: Opciones) => j.hablar({ nombre, oficio, color: colorDe(d), parrafos: parrafos.filter(Boolean), opciones });
      if (d !== 'costura') {
        if (g.eleccion === 'descoser') return [{ texto: 'Volver a la aguja', accion: () => volverAca(j) }];
        if (g.fase !== 1 || g.hebras.includes(d)) return [];
        // Donde hay una historia, la hebra es por haber ayudado; en los demás, por confianza.
        const historia = relatosDe(j)?.traba(d), traba = historia !== undefined ? historia : s.nivel(d) < 1 ? `Primero te tiene que abrir la puerta: ${s.puntos(d)} de 20 de confianza` : null;
        return [{ texto: 'Pedir una hebra para la Costurera', ...(traba ? { apagada: traba } : {}), accion: () => {
          if (traba || g.hebras.includes(d) || g.fase !== 1) return;
          g.hebras.push(d);
          acorde(523, 659, 988); j.eventos.emitir('experiencia', { puntos: 15 }); j.guardar();
          const n = faltan(j).length;
          decir('una hebra', [`«${HEBRA[d]}»`, n ? `Te da una hebra ${conDe(d)}. ${n === 1 ? 'Falta una' : `Faltan ${n}`}.` : `Te da una hebra ${conDe(d)}. Era la última: llevaselas a Retal.`], [{ texto: 'La voy a cuidar', accion: volver }]);
        } }];
      }
      const juntas = (): void => {
        const f = faltan(j), [abiertos, total] = s.pasos(), conHistoria = f.filter((d) => relatosDe(j)?.traba(d));
        decir('el primer retazo', [f.length ? `Falta la hebra ${juntar(f.map(conDe))}. ${conHistoria.length ? `${juntar(conHistoria.map(enFrase)).replace(/^./, (c) => c.toUpperCase())} ${conHistoria.length === 1 ? 'la da' : 'la dan'} por una mano con su historia.${conHistoria.length < f.length ? ' El resto, quien te abre la puerta: 20 de confianza.' : ''}` : 'La da quien te abre la puerta: 20 de confianza.'}` : 'Están todas las hebras.', abiertos < total ? `Hay ${abiertos} de ${total} faros encendidos.` : 'Los faros están encendidos.', 'Una hebra dada no se pierde, aunque después se enojen. Podés juntar primero las de un lado y después las del otro, o sentar a los rivales a cenar.'], [{ texto: 'Sigo con eso', accion: volver }, { texto: 'Llamar a la Costurera', ...(f.length ? { apagada: `Faltan ${f.length} hebras`.replace('Faltan 1 hebras', 'Falta 1 hebra') } : abiertos < total ? { apagada: `Faltan ${total - abiertos} faros`.replace('Faltan 1 faros', 'Falta 1 faro') } : {}), accion: () => {
          if (g.fase !== 1 || faltan(j).length || s.pasos()[0] < s.pasos()[1]) return;
          const c = claroPara(j);
          if (!c) return decir('el primer retazo', ['«Las anudé y tiré. Se movió algo, pero no encuentra dónde clavarse: está todo construido. Dejale un claro grande y parejo en La Costura.»'], [{ texto: 'Voy a hacer lugar' }]);
          g.fase = 2; g.sitio = c.centro; llega = true;
          acorde(262, 392, 523, 659, 784); mapa(j); j.guardar();
          decir('el primer retazo', ['Retal anuda todas las hebras, tira una sola vez, y algo enorme silba en el cielo.', '«Ahí cayó. Es la aguja. Los señores ya están yendo, y no vienen a pelear, que yo sepa. Andá. Te está esperando.»', 'El lugar quedó marcado en el mapa.'], [{ texto: 'Allá voy' }]);
        } }]);
      };
      if (g.fase === 0) return [{ texto: '¿Quién cosió el mundo?', accion: () => decir('el primer retazo', [...RELATO], [{ texto: 'Qué historia', accion: volver }, { texto: 'Voy a juntar las hebras', accion: () => { if (g.fase) return; g.fase = 1; acorde(392, 523, 659); j.guardar(); juntas(); } }]) }];
      return [{ texto: g.fase === 1 ? 'Las hebras para la Costurera' : '¿Dónde está la Costurera?', accion: g.fase === 1 ? juntas : () => { mapa(j); decir('el primer retazo', [g.eleccion ? '«Al lado de su aguja. Le llevé una silla y me la devolvió remendada.»' : '«Al lado de la aguja. Te la marqué en el mapa. No la hagas esperar, que ya esperó bastante.»'], [{ texto: 'Gracias', accion: volver }]); } }];
    };
    charlas.add((j, d, nombre, volver) => (cosido(j) && j.datos.costurera && !j.creativo ? reunir(j, d, nombre, volver) : []));

    /* ---- Hacerlo ---- */
    /** Se deja por la mitad: las hebras vuelven a como estaban. */
    const soltar = (j: Juego): void => {
      rito = null; tarjeta?.pintar(null);
      if (g.eleccion) reunidos = false;
      desarmar(j); montar(j);
    };
    const terminar = (j: Juego, f: Final): void => {
      const s = senoresDe(j)!, era = g.eleccion, { estrena, paga } = elegir(g, f), l = votos(f).filter((d) => hay(j).includes(d));
      rito = null; reunidos = false; tarjeta?.pintar(null);
      vestir(j.mundo, arcos, pideArco(f, r.num(HILO), r.num(ORO)));
      j.jugador.liberar(j.mundo);
      if (f === 'gobernar') s.pactar();
      if (estrena) for (const d of l) s.mover(d, AGRADECE, false);
      if (paga) j.inventario.sumar(r.num(MONEDA), paga);
      const recuerdo = !era;
      if (recuerdo) j.inventario.sumar(r.num(RECUERDO), 1);
      rehacer(j.dotes);
      if (estrena) { j.eventos.emitir('experiencia', { puntos: recuerdo ? 100 : 30 }); j.eventos.emitir('hazana', { id: `costurera:${f}` }); }
      if (recuerdo) j.eventos.emitir('fama', { por: 'aventura', puntos: 20, unica: 'costurera' });
      desarmar(j); montar(j);
      j.eventos.emitir('contadores', undefined); j.guardar();
      const don = DONES[f];
      pinta(j, CUENTA[f].nombre.toLowerCase(), [...CUENTA[f].epilogo, `Tenés el don ${don.nombre}: ${don.que}.`, paga ? `Entre todos juntaron ${monedas(paga)}.${recuerdo ? ' La Costurera te da su alfiletero.' : ''}` : '', estrena && l.length ? `Se lo agradecen ${juntar(l.map(enFrase))}.` : ''], recuerdo ? [{ texto: 'Que empiece la fiesta', accion: () => festejar(j) }, { texto: 'Fin. Y a seguir' }] : [{ texto: 'Que así sea' }]);
    };
    const oficiar = (j: Juego, dt: number): void => {
      const e = escena!, q = rito!, p = j.jugador.pos, tono = tonoDe(q.cual), total = e.senores.length;
      if (q.cierra) {
        // Las chispas suben por la aguja, cada vez más arriba.
        if ((q.chispa -= dt) <= 0) {
          q.chispa = 0.22;
          const k = 1 - q.cierra / CIERRE, [x, y, z] = e.claro.centro, o = e.aguja.ojo;
          j.render.particulas.estallar([x + (o[0] - x - 0.5) * k, y + (o[1] - y) * k, z + (o[2] - z - 0.5) * k], { arriba: tono, lado: '#fff6dc' }, 16);
          sonar({ tono: 262 * 2 ** (Math.floor(k * 12) / 6), dura: 0.5, onda: 'triangle', volumen: 0.06 });
        }
        if ((q.cierra -= dt) <= 0) terminar(j, q.cual);
        return;
      }
      if (plano(p, e.claro.centro) > DEJA) { j.avisar('Te alejaste, y la Costurera volvió a sostener el nudo. No pasó nada.', 4000); soltar(j); return; }
      e.senores.forEach(({ cuerpo }, i) => {
        if (q.hechas.has(i) || plano(cuerpo.pos, p) > TOCA || Math.abs(cuerpo.pos[1] - p[1]) > 2.4) return;
        q.hechas.add(i);
        e.aguja.tocar(i, q.cual); cuerpo.mirar(p); cuerpo.reaccionar('asiente');
        j.render.particulas.estallar([cuerpo.pos[0] - 0.5, cuerpo.pos[1] + 1, cuerpo.pos[2] - 0.5], { arriba: tono, lado: colorDe(e.senores[i]!.d) }, 22);
        acorde(330 * 2 ** (q.hechas.size / 8), 495 * 2 ** (q.hechas.size / 8));
        if (q.hechas.size === total) { q.cierra = CIERRE; e.aguja.pintar(q.cual); tarjeta?.pintar(null); }
      });
      if (!q.cierra) tarjeta?.pintar({ titulo: CUENTA[q.cual].hace.replace(/\.$/, ''), grande: `${q.hechas.size} de ${total}`, parte: q.hechas.size / total, apura: false });
    };

    r.nota({ id: 'costurera', renglones: (j) => { if (!cosido(j) || !g.fase || !senoresDe(j)) return []; if (g.eleccion) return g.brindado || fiesta ? [] : [{ titulo: 'La fiesta de La Costura', detalle: 'cuando quieras, hablá con la Costurera', listo: false }]; const [a, n] = senoresDe(j)!.pasos(), l = hay(j), k = l.length - faltan(j).length; return [g.fase === 2 ? { titulo: 'La Costurera espera', detalle: 'al lado de su aguja, en La Costura', listo: false } : { titulo: 'Las hebras', detalle: `${k} de ${l.length}, y ${a} de ${n} faros${k === l.length && a === n ? '. Llevaselas a Retal' : ''}`, listo: k === l.length && a === n }]; } });
    r.lugar({ id: 'costurera', lista: (j) => { const l = cosido(j) ? lugar() : null; return l ? [l] : []; } });
    r.ficha({ id: 'costurera', cosido: true, capitulo: 'Viajes', nombre: 'La Costurera', objeto: RECUERDO, detalle: 'Cosió los pedazos de los mundos antes de que la bruma se los comiera, y sostuvo el nudo hasta que alguien le dijo que ya estaba. Con ella se puede descoser el mundo, dejarlo como está o gobernarlo, y también cambiar de idea.', pista: 'Preguntale a Retal, en La Costura, quién cosió el mundo.' });

    r.sistema({
      id: 'costurera',
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        // Lo dibujado se fue con el mundo anterior.
        escena = null; rito = null; reunidos = false; llega = false; pisa = true; deFiesta = false; vienen = [];
        fiesta?.liberar(); fiesta = null;
        juego = j; antes = j.hora; mide = 0;
        tarjeta ??= new Tarjeta();
        tarjeta.pintar(null);
        if (!cosido(j)) { delete j.datos.costurera; arcos = []; return; }
        j.datos.costurera = {
          get eleccion() { return j.creativo ? null : g.eleccion; }, get fase() { return g.fase; }, get sitio() { return g.sitio; }, get deFiesta() { return !!fiesta; },
          empezar() { g.fase ||= 1; },
          dar(d) { if (g.fase === 2 || g.hebras.includes(d) || !SENORES.includes(d)) return false; g.hebras.push(d); return true; },
        } satisfies CostureraViva;
        arcos = propios(j.mundo, (j.datos.arcos as number[] | undefined) ?? [], r.num(HILO));
        if (g.eleccion) vestir(j.mundo, arcos, pideArco(g.eleccion, r.num(HILO), r.num(ORO)));
        rehacer(j.dotes);
      },
      actualizar(j, dt) {
        const nace = j.hora < antes - 0.5;
        antes = j.hora;
        if (!cosido(j)) { deFiesta = false; desarmar(j); return; }
        if (nace) amanecer(g);
        if (!escena) { if (g.fase === 2 && g.sitio && !j.creativo && (mide -= dt) <= 0) { mide = 0.5; if (plano(g.sitio, j.jugador.pos) < SE_VE) montar(j); } return; }
        const e = escena, p = j.jugador.pos;
        if (e.aguja.actualizar(dt)) {
          const [x, y, z] = e.claro.centro;
          for (let i = 0; i < 3; i++) j.render.particulas.estallar([x, y + i * 0.4, z], { arriba: '#8a6a48', lado: '#6f5338' }, 40);
          sonar({ tono: 90, hasta: 40, dura: 0.7, onda: 'sine', volumen: 0.16 }); acorde(784, 1175);
        }
        e.ella.actualizar(dt, 0, true); e.invitado?.actualizar(dt, 0, true); e.retal?.actualizar(dt, 0, true);
        for (const s of e.senores) s.cuerpo.actualizar(dt, 0, true);
        for (const { arco } of e.puertas) arco.actualizar(dt);
        if (rito) { oficiar(j, dt); return; }
        if (fiesta) {
          fiesta.actualizar(dt);
          const van = cuantos();
          if (j.creativo || plano(e.claro.centro, p) > FIESTA.deja) return guardarTodo(j, 'Te fuiste, y la fiesta siguió un rato más. Cuando quieras, hacen otra.');
          tarjeta?.pintar(fiesta.brindado ? null : { titulo: 'Recuerdos', grande: `${van} de ${vienen.length}`, parte: van / vienen.length, apura: false });
          return;
        }
        if (plano(e.claro.centro, p) > SE_VA) { desarmar(j); return; }
        const cerca = (a: Arco) => (Math.abs(a.pos[1] - p[1]) < 1.8 ? plano(medio(a.pos), p) : 99), en = e.puertas.find(({ arco }) => cerca(arco) < (pisa ? SALE : CRUZA));
        if (!en) pisa = false; else if (!pisa && !j.jugador.montura) cruzar(j, en.d);
      },
    });
  },
} satisfies Paquete;
