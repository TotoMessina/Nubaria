import type { Lugar as Grilla } from '../../motor/guardado';
import type { Juego } from '../../motor/juego';
import { ALTO, CENTRO, DESDE, HASTA } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Lugar, Paquete, Vec3 } from '../../motor/tipos';
import { capaDe, desembarco, enCapa } from '../../motor/viaje';
import { comunes } from '../../render/materiales';
import type { PuenteMapa } from '../mapa';
import { DibujoCorrientes } from '../corrientes/dibujo';
import type { Corriente } from '../corrientes/trazado';
import { brasa, fuelle, remolino } from './modelos';
import { afuera, clave, cruza, dentro, encender, hallar, interior, levantar, medio, mirar, sitio, techo, type Partes, type Poner, type Pozo } from './pozo';
import { fortaleza, LADRILLO, REFORZADA, VIVA } from './fortaleza';
import { cavar, ESCALA, FIN, INICIO, LECHO, LUMINOSA, ROCA } from './terreno';

export const POZO = 'brasas:pozo', BROCAL = 'brasas:refractaria', FUELLE = 'brasas:encendedor';
/** La primera entrada fue un arco de obsidiana. Donde quede uno encendido, se cambia por un pozo. */
const VIEJOS = ['brasas:arco-x', 'brasas:arco-z'] as const;
const CAPA = 1, NARANJA = '#ff8a3c', ROJO = '#ffb347';
/** Bloques alrededor de donde se debería salir en los que se busca un pozo ya puesto y, si no hay, un lugar para levantar otro. */
const CERCA = { arriba: 34, abajo: 12 }, BUSCA = { arriba: 30, abajo: 26 }, MARGEN = 14;
/** Metros por segundo a los que sube la columna y a los que se baja al llegar, y segundos hundido hasta que te traga. */
const SUBE = 7, BAJA = 2.6, TRAGA = 0.35;
interface Guardado { enlaces: Record<string, Vec3>; vistos: string[] }

/** Las Brasas: cavernas de lava debajo de cada archipiélago. Se entra tirándose a un pozo encendido, y se vuelve subiendo por el aire caliente. */
export default {
  id: 'brasas',
  requiere: ['base', 'liquidos', 'bioma-volcan', 'maquinas', 'mapa', 'corrientes', 'pueblo', 'estructuras'],
  instalar(r) {
    let enlaces: Record<string, Vec3> = {}, vistos = new Set<string>(), cargado = false, oyendo = false, pozos: Pozo[] = [], version = -1, sonido = 0, seg = 0, viajando = false;
    /** El pozo por el que se acaba de llegar: hay que salir antes de volver a usarlo. */
    let recien = '', hundido = 0, dibujo = new DibujoCorrientes(), columnas = new Map<string, Corriente>(), giros = new Map<string, ReturnType<typeof remolino>>();

    r.bloque({ id: ROCA, nombre: 'Roca de brasa', detalle: 'La piedra de Las Brasas. Se pica muy rápido', pisada: 'dura', pide: 1, arriba: '#7a3a33', lado: '#6e332d', textura: 'roca', dureza: 0.4 });
    r.bloque({ id: LECHO, nombre: 'Lecho de roca', pisada: 'dura', arriba: '#2b2628', lado: '#2b2628', textura: 'roca', dureza: Infinity, colocable: false, suelta: {} });
    r.bloque({ id: LUMINOSA, nombre: 'Piedra luminosa', detalle: 'Cuelga del techo de Las Brasas. Alumbra lejos y espanta a los monstruos', pisada: 'cristal', arriba: '#ffdf9a', lado: '#ffd27a', textura: 'cristal', dureza: 0.5, brillo: 0.95, luz: { color: [1, 0.78, 0.42], radio: 12 } });
    r.bloque({ id: LADRILLO, nombre: 'Ladrillo de brasa', detalle: 'Oscuro y firme. De esto son las fortalezas', pisada: 'dura', pide: 1, arriba: '#96726a', lado: '#8c6a63', textura: 'ladrillo', dureza: 1.3 });
    for (const [id, nombre, color, brillo] of [[REFORZADA, 'Ladrillo reforzado', '#75656c', 0], [VIVA, 'Ladrillo al rojo', '#ff7a2c', 0.9]] as const) r.bloque({ id, nombre, detalle: 'No hay pico que lo rompa', pisada: 'dura', arriba: color, lado: color, textura: brillo ? 'laminas' : 'ladrillo', dureza: Infinity, colocable: false, suelta: {}, ...(brillo ? { brillo } : {}) });
    r.receta({ da: LADRILLO, cantidad: 4, pide: { [ROCA]: 4 } });
    r.bloque({ id: BROCAL, nombre: 'Piedra refractaria', detalle: 'Aguanta el fuego. Con 12 se arma el brocal de un pozo de brasas', pisada: 'dura', pide: 1, arriba: '#c08a5e', lado: '#b57f55', textura: 'ladrillo', dureza: 0.9 });
    r.bloque({ id: POZO, nombre: 'Pozo de brasas', arriba: NARANJA, lado: ROJO, pisada: 'cristal', dureza: Infinity, colocable: false, suelta: {}, brillo: 1, luz: { color: [1, 0.5, 0.18], radio: 7 }, modelo: brasa });
    for (const id of VIEJOS) r.bloque({ id, nombre: 'Arco encendido', arriba: NARANJA, lado: ROJO, pisada: 'cristal', dureza: Infinity, colocable: false, suelta: {}, brillo: 1, luz: { color: [1, 0.5, 0.18], radio: 7 }, modelo: brasa });
    const partes = (): Partes => ({ brocal: r.num(BROCAL), pozo: r.num(POZO) });
    r.bloque({
      id: FUELLE, nombre: 'Fuelle', arriba: '#8a5a34', lado: '#b9c1c8', detalle: 'Clic derecho en un brocal con lava adentro: aviva el fuego y abre el pozo a Las Brasas',
      herramienta: { usos: 64, modelo: fuelle },
      enMano(j, a) {
        if (!a) return false;
        const p = partes(), q = a.pos.map((v, i) => v + a.normal[i]!) as Vec3, [x, y, z] = a.pos;
        sonar({ tono: 420, hasta: 160, dura: 0.35, onda: 'sine', volumen: 0.07 });
        j.render.particulas.estallar(q, { arriba: '#f2e6d8', lado: '#d8c8b8' }, 6);
        // Se puede apuntar al piso, a la lava o a cualquier piedra del brocal.
        const visto = [q, a.pos, [x + 1, y, z], [x - 1, y, z], [x, y, z + 1], [x, y, z - 1]].map((c) => mirar(j.mundo, p, c as Vec3)).filter((v) => !!v).sort((u, v) => u.piedras - v.piedras || Number(u.tapado) - Number(v.tapado) || Number(v.lava) - Number(u.lava))[0];
        if (!visto) { j.avisar('Sirve para avivar un pozo: un brocal de 12 piedras refractarias con lava en el medio.', 4000); return false; }
        if (j.mundo.get(...visto.base) === p.pozo) return false;
        if (visto.piedras || visto.tapado || !visto.lava) {
          j.avisar(visto.piedras ? `Al brocal le ${visto.piedras === 1 ? 'falta 1 piedra refractaria' : `faltan ${visto.piedras} piedras refractarias`}. Son 3 por lado, sin las esquinas.` : visto.tapado ? 'El hueco de 3 por 3 tiene que estar vacío, sólo con la lava.' : 'Falta el fuego: volcá un balde de lava adentro.', 4500);
          return false;
        }
        encender(visto, p, (...c) => j.mundo.cambiar(...c));
        for (const c of interior(visto)) j.render.particulas.estallar(c, { arriba: ROJO, lado: NARANJA }, 5);
        [131, 98, 73, 55].forEach((tono, i) => sonar({ tono, hasta: tono * 1.4, dura: 1, onda: 'triangle', volumen: 0.11, demora: i * 0.1 }));
        j.desgastar(r.num(FUELLE));
        if (!vistos.has('pozo')) { vistos.add('pozo'); j.avisar(j.dimension ? 'El pozo se avivó. El aire caliente te sube al archipiélago.' : 'El pozo se abrió. Tirate adentro para bajar a Las Brasas. Llevá comida, armas y bloques.', 7000); }
        return false;
      },
    });
    r.receta({ da: BROCAL, cantidad: 4, pide: { 'base:pizarra': 3, 'maquinas:carbon': 1 } });
    r.receta({ da: FUELLE, cantidad: 1, pide: { 'base:tabla': 4, 'base:nubita': 2, 'maquinas:lingote-hierro': 1 } });
    r.ficha(
      { id: 'arco-brasas', capitulo: 'Viajes', nombre: 'Las Brasas', objeto: FUELLE, detalle: `Poné en el piso 12 piedras refractarias, 3 por lado, alrededor de un hueco de 3 por 3. Volcá un balde de lava adentro, avivalo con el fuelle y tirate. Para volver, metete en la columna de aire caliente. Un paso allá abajo son ${ESCALA} acá arriba: con dos pozos se acorta camino.`, pista: 'Con aire y fuego se puede abrir un camino hacia abajo.' },
      { id: 'piedra-luminosa', capitulo: 'Minerales', nombre: 'Piedra luminosa', objeto: LUMINOSA, detalle: 'Alumbra más que una lámpara. Donde cuelga, los monstruos no salen.', pista: 'Mirá hacia arriba en Las Brasas.' },
    );

    r.dimension({
      id: 'brasas', nombre: 'Las Brasas', capa: CAPA, seca: true, visibilidad: 62,
      despiertos: ['ala', 'brasas', 'baules', 'camara', 'cocina', 'deseos', 'estructuras', 'experiencia', 'formas', 'gancho', 'habilidades', 'herreria', 'hojarasca', 'jardin', 'liquidos', 'magia', 'mapa', 'maquinas', 'molienda', 'muebles', 'museo', 'necesidades', 'pociones', 'supervivencia', 'teletransporte', 'temperatura'],
      grados: 30,
      inutiles: ['barco:barco', 'botes:bote', 'feria:cohete', 'horizonte:bengala', 'misiones:catalejo', 'altura:piolet', 'pueblo:diario', 'pesca:cana'],
      luz: { sol: [0.3, 0.9, 0.3], estrellas: 0, dia: 0.2, horizonte: [0.2, 0.05, 0.022], cenit: [0.11, 0.045, 0.034], colorSol: [0, 0, 0], luna: 0, exposicion: 1.7 },
      generar(ctx) {
        cavar(r, ctx);
        // Va después: no cambia nada de lo que ya había en otro lado.
        const f = fortaleza(r, ctx);
        if (f) ctx.datos.estructuras = [f];
      },
    });

    /** Los pozos dan luz, así que alcanza con mirar las luces del mundo. */
    const buscar = (j: Juego): void => {
      const p = partes(), vistas = new Set<string>();
      pozos = [];
      for (const i of j.mundo.luces.keys()) {
        if (j.mundo.celdas[i] !== p.pozo) continue;
        const q = j.mundo.posicion(i);
        if (vistas.has(clave(q))) continue;
        const a = hallar(j.mundo, p, q);
        // Le sacaron una piedra al brocal: se apaga.
        if (!a) { j.mundo.cambiar(...q, 0); j.render.particulas.estallar(q, { arriba: ROJO, lado: NARANJA }, 5); continue; }
        for (const c of interior(a)) vistas.add(clave(c));
        pozos.push(a);
      }
      version = j.mundo.versionSueltos;
      dibujar(j);
    };
    /** El remolino de cada pozo y, allá abajo, la columna de aire que sube. */
    const dibujar = (j: Juego): void => {
      const antes = columnas, hay = new Set(pozos.map((a) => clave(a.base)));
      columnas = new Map();
      for (const [k, g] of giros) if (!hay.has(k)) { j.render.objetos.remove(g); g.geometry.dispose(); g.material.dispose(); giros.delete(k); }
      for (const a of pozos) {
        const k = clave(a.base), [x, y, z] = medio(a), t = techo(j.mundo, a), tope = j.dimension ? t : Math.min(t, a.base[1] + 5), ya = antes.get(k);
        columnas.set(k, ya?.tope === tope ? ya : { x, z, base: a.base[1] + 0.8, tope, radio: 1.5 });
        if (giros.has(k)) continue;
        const g = remolino();
        g.position.set(x, y + 0.74, z);
        giros.set(k, g); j.render.objetos.add(g);
      }
    };
    /** Deja un pozo donde había un arco de los de antes. El marco queda, de adorno. */
    const mudar = (j: Juego): void => {
      const nums = new Set(VIEJOS.map((id) => r.num(id))), celdas = [...j.mundo.luces.keys()].filter((i) => nums.has(j.mundo.celdas[i]!)).map((i) => j.mundo.posicion(i)), hechos: Vec3[] = [];
      const poner: Poner = (...c) => j.mundo.cambiar(...c);
      for (const q of celdas) poner(...q, 0);
      for (const q of celdas) {
        if (hechos.some((h) => Math.hypot(h[0] - q[0], h[1] - q[1], h[2] - q[2]) < 12)) continue;
        hechos.push(q);
        const base = sitio(j.mundo, q, j.dimension ? BUSCA.abajo : 12, 2, ALTO - 8, ocupado(j));
        if (base) levantar(j.mundo, partes(), base, poner);
        else if (j.dimension) levantar(j.mundo, partes(), [q[0], Math.max(18, Math.min(ALTO - 12, q[1])), q[2]], poner, true);
      }
      if (hechos.length) j.avisar('Los arcos de Las Brasas ahora son pozos: hay uno al lado de donde estaba el tuyo.', 8000);
    };
    /** El pozo en el que se está metido: arriba, hundido; abajo, en cualquier parte de la columna. */
    const metido = (j: Juego): Pozo | null => (j.jugador.montura ? null : pozos.find((a) => dentro(a, j.jugador.pos, j.dimension ? techo(j.mundo, a) : a.base[1] + 0.7)) ?? null);
    const lugar = (l: Grilla, p: Readonly<Vec3>) => `${l.join()}|${clave(p)}`;
    /** El punto que le corresponde del otro lado. */
    const cruce = ([x, y, z]: Readonly<Vec3>, baja: boolean): Vec3 => {
      const ir = (v: number) => (baja ? Math.max(INICIO + MARGEN, Math.min(FIN - MARGEN, CENTRO + (v - CENTRO) / ESCALA)) : Math.max(DESDE + MARGEN, Math.min(HASTA - MARGEN, CENTRO + (v - CENTRO) * ESCALA)));
      return [ir(x), y, ir(z)];
    };
    /** Ya del otro lado: el pozo con el que está unido, uno que haya cerca, o uno nuevo. */
    /** Un pozo no cae adentro de una fortaleza. */
    const ocupado = (j: Juego) => (x: number, z: number): boolean => !!j.dimension && ((j.datos.estructuras as { centro: Vec3 }[] | undefined) ?? []).some(({ centro: [a, , c] }) => Math.max(Math.abs(x + 1 - a), Math.abs(z + 1 - c)) < 25);
    const salida = (j: Juego, unido: Vec3 | undefined, p: Vec3, baja: boolean): Pozo => {
      buscar(j);
      const ya = unido && pozos.find((a) => clave(a.base) === clave(unido));
      if (ya) return ya;
      const lejos = (a: Pozo) => Math.hypot(a.base[0] - p[0], a.base[2] - p[2]), cerca = [...pozos].sort((a, b) => lejos(a) - lejos(b))[0];
      if (cerca && lejos(cerca) < (baja ? CERCA.abajo : CERCA.arriba)) return cerca;
      const poner: Poner = (...c) => j.mundo.cambiar(...c), [bajo, alto] = baja ? [16, 44] : [2, ALTO - 8];
      let base = sitio(j.mundo, p, baja ? BUSCA.abajo : BUSCA.arriba, bajo!, alto!, ocupado(j)), abrir = false;
      if (!base && !baja) { const q = desembarco(j.mundo, r, j.islas, p); p = q; base = sitio(j.mundo, q, BUSCA.arriba, bajo!, alto!); }
      if (!base) {
        // Sin lugar libre: arriba, sobre todo lo que haya, para no romper nada; abajo, se abre en la roca.
        const [x, z] = [Math.floor(p[0]), Math.floor(p[2])];
        let y = 24;
        if (!baja) { y = 0; for (let a = -1; a <= 3; a++) for (let c = -1; c <= 3; c++) y = Math.max(y, j.mundo.cima(x + a, z + c)); y = Math.min(ALTO - 9, y + 2); }
        base = [x, y, z]; abrir = true;
      }
      const a = levantar(j.mundo, partes(), base, poner, abrir);
      buscar(j);
      return a;
    };
    const cruzar = async (j: Juego, desde: Pozo): Promise<void> => {
      const baja = !j.dimension, de = j.archipielago, a = enCapa(de, baja ? CAPA : 0), mio = lugar(de, desde.base), unido = enlaces[mio], p = unido ?? cruce(desde.base, baja), nuevo = baja && !vistos.has('brasas');
      viajando = true;
      sonar({ tono: baja ? 300 : 90, hasta: baja ? 60 : 340, dura: 1.6, onda: 'triangle', volumen: 0.12 });
      j.hablar({ nombre: baja ? 'Las Brasas' : 'De vuelta', color: NARANJA, parrafos: [baja ? 'El fuego te traga…' : 'El aire caliente te lleva hacia arriba…'], opciones: [] });
      const fue = await j.viajar(a, [...p]);
      viajando = false;
      j.ir('juego');
      if (!fue) { recien = clave(desde.base); return; }
      const hasta = salida(j, unido, cruce(desde.base, baja), baja);
      enlaces[mio] = hasta.base; enlaces[lugar(a, hasta.base)] = desde.base;
      const fuera = afuera(j.mundo, hasta), [mx, my, mz] = medio(hasta);
      recien = clave(hasta.base); hundido = 0;
      if (baja) {
        // Se aparece en lo alto de la columna y se baja flotando.
        j.jugador.pos = [mx, Math.max(my, cruza(hasta, techo(j.mundo, hasta)) - 0.2), mz];
        j.jugador.vel = [0, -BAJA, 0];
        j.jugador.nacer = fuera.pos;
        (j.datos.mapa as PuenteMapa | undefined)?.revelar(enMapa(hasta), true);
      } else {
        // Sale despedido por encima del brocal.
        const [dx, , dz] = fuera.lado;
        j.jugador.pos = [mx + dx * 2, my + 1.02, mz + dz * 2];
        if (!dx && !dz) j.jugador.pos = fuera.pos;
        j.jugador.vel = [dx * 4, 8, dz * 4];
      }
      j.jugador.liberar(j.mundo);
      [196, 262, 330].forEach((tono, i) => sonar({ tono, dura: 0.7, onda: 'triangle', volumen: 0.08, demora: i * 0.12 }));
      if (nuevo) { vistos.add('brasas'); j.eventos.emitir('experiencia', { puntos: 30 }); }
      j.avisar(!baja ? 'Volviste al archipiélago.' : nuevo ? 'Las Brasas. La lava quema, el agua se evapora y no hay noche ni día. La brújula señala tu pozo: para volver, metete en el aire caliente. En algún lado, sobre la lava, hay una fortaleza.' : 'Las Brasas. La brújula señala tu pozo.', nuevo ? 9000 : 3500);
      j.guardar();
    };

    const enMapa = (a: Pozo): Lugar => ({ id: `pozo:${clave(a.base)}`, nombre: 'Pozo de brasas', detalle: 'Une el archipiélago con Las Brasas', pos: medio(a), signo: 'pozo', color: NARANJA, propio: true });
    r.lugar({ id: 'brasas', lista: () => pozos.map(enMapa) });
    r.contador({ id: 'brasas', etiqueta: '', color: NARANJA, valor: (j) => (j.dimension?.id === 'brasas' ? 'Las Brasas' : '') });

    r.sistema({
      id: 'brasas',
      viaja: true,
      guardar: (): Guardado => ({ enlaces, vistos: [...vistos] }),
      cargar(_, d) { const g = d as Partial<Guardado>; enlaces = { ...g.enlaces }; vistos = new Set(g.vistos); cargado = true; },
      iniciar(j) {
        if (!cargado) { enlaces = {}; vistos = new Set(); }
        cargado = false;
        viajando = false; hundido = 0; recien = '';
        dibujo = new DibujoCorrientes('#ff9a55'); columnas = new Map(); giros = new Map();
        j.render.objetos.add(dibujo.objeto);
        mudar(j);
        buscar(j);
        // Si se guardó metido en el pozo, no sale andando al cargar.
        const en = metido(j);
        if (en) recien = clave(en.base);
        if (capaDe(j.archipielago) === CAPA) {
          // Allá no hay estaciones: que no quede la nieve de arriba.
          comunes.uEpoca.value.set(0, 0, 0, 0);
          j.render.particulas.aire = '#ff9a4a';
        }
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:reaparece', () => { const a = metido(j); if (a) recien = clave(a.base); });
      },
      actualizar(j, dt) {
        if (version !== j.mundo.versionSueltos) buscar(j);
        const { vel, pos } = j.jugador, en = viajando ? null : metido(j);
        if (!en) { hundido = 0; if (!viajando) recien = ''; }
        else if (clave(en.base) === recien) { if (j.dimension && !j.jugador.volando) vel[1] = Math.max(vel[1], -BAJA); }
        else if (!j.dimension) { if ((hundido += dt) >= TRAGA) { void cruzar(j, en); return; } }
        else {
          if (pos[1] >= cruza(en, techo(j.mundo, en))) { void cruzar(j, en); return; }
          if (!j.jugador.volando) {
            const [x, , z] = medio(en), k = Math.min(1, dt * 3);
            vel[1] = Math.min(SUBE, vel[1] + 40 * dt);
            vel[0] += ((x - pos[0]) * 2 - vel[0]) * k; vel[2] += ((z - pos[2]) * 2 - vel[2]) * k;
          }
        }
        seg += dt;
        for (const g of giros.values()) g.rotation.y = seg * 1.6;
        dibujo.actualizar([...columnas.values()], seg, pos, 1);
        if ((sonido -= dt) > 0) return;
        sonido = 0.25;
        for (const a of pozos) {
          const [x, y, z] = medio(a), d = Math.hypot(x - pos[0], y - pos[1], z - pos[2]);
          if (d > 26) continue;
          j.render.particulas.estallar([x - 0.5 + (Math.random() - 0.5) * 2.6, y + 0.4 + Math.random(), z - 0.5 + (Math.random() - 0.5) * 2.6], { arriba: ROJO, lado: NARANJA }, 1);
          if (d < 10 && Math.random() < 0.3) sonar({ tono: 90 + Math.random() * 60, hasta: 60, dura: 0.7, onda: 'sine', volumen: 0.03 * (1 - d / 10) });
        }
      },
    });
  },
} satisfies Paquete;
