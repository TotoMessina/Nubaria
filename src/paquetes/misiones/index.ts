import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Interactuable, Lugar, Paquete, Pieza, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { apoyar } from '../fauna/lugares';
import type { PuenteMapa } from '../mapa';
import { metros, punto, rumboA } from '../mapa/bitacora';
import { diario, type Anotacion } from '../mapa/diario';
import { COMIDA } from '../pueblo/economia';
import { FiguraPoblador } from '../pueblo/figura';
import { Poblador } from '../pueblo/poblador';
import { puenteDe } from '../pueblo/puente';
import { soles } from '../pueblo/tratos';
import { pueblosVecinos } from '../vecindad/extension';
import type { Vecino } from '../vecindad/vecino';
import { catalejo, flor, medallon, rosa } from './modelos';
import { A_LA_VEZ, aceptar, AMISTAD, AMISTAD_ALLA, CATALEJO, claveDe, dejar, deHoy, nuevo, queSigue, rangoDe, ROSA, terminar, type Entorno, type Guardado, type Mision } from './reglas';
import { COSA, TEXTOS } from './textos';

const COLOR = '#ffc65c', DORADO = '#f0c65a';
/** Metros desde los que se dibuja lo que se busca, y a los que llama quien está perdido y se reconoce una construcción. */
const SE_VE = 70, LLAMA = 26, RECONOCE = 9;
/** Hasta dónde llega el catalejo y cuánto puede errarle la mirada, en radianes. */
const ALCANCE = 230, ANGULO = 0.2;
const EXPERIENCIA = 20;

/** Lo que está puesto en el mundo por una misión: alguien o algo para juntar. */
interface Presencia { m: Mision; objeto: THREE.Object3D; charla: Interactuable; actualizar(j: Juego, dt: number): void; liberar(): void }

/** Misiones que piden los pueblos vecinos y llevan por todo el mapa. */
export default {
  id: 'misiones',
  requiere: ['base'],
  instalar(r) {
    let g: Guardado = nuevo(), cargado = false, antes = 0, reloj = 0, brillo = 0, presentes: Presencia[] = [], llamo = new Set<number>();
    const vecinoDe = (clave: string | undefined): Vecino | undefined => pueblosVecinos.lista().find((v) => claveDe(v.t) === clave);
    const nombre = (id: string) => r.def(r.num(id)).nombre;
    const quien = (m: Mision): string => m.quien?.nombre ?? vecinoDe(m.a)?.t.nombre ?? '';
    const titulo = (m: Mision): string => TEXTOS[m.clase].titulo(quien(m));
    const idLugar = (m: Mision) => `mision:${m.id}`;
    /** A dónde hay que ir ahora: lo que se busca o, si ya está, el pueblo que la pidió. */
    const lugarDe = (m: Mision): Lugar | null => {
      if (!m.vuelta && m.clase !== 'paquete') return { id: idLugar(m), nombre: titulo(m), detalle: m.clase === 'perdido' ? 'Está en algún lugar de esta isla' : m.clase === 'cueva' ? 'Se entra por acá' : m.clase === 'cumbre' ? 'En lo más alto' : m.clase === 'refugio' ? 'Una cabaña en la ladera' : 'Algo que nadie reconoce', pos: m.marca, signo: 'mision', color: COLOR, propio: true };
      const v = vecinoDe(m.clase === 'paquete' ? m.a : m.de);
      return v ? { id: idLugar(m), nombre: titulo(m), detalle: `Te esperan en ${v.t.nombre}`, pos: v.t.centro, signo: 'mision', color: COLOR, propio: true } : null;
    };
    const seguir = (j: Juego, m: Mision): void => {
      const l = lugarDe(m), mapa = j.datos.mapa as PuenteMapa | undefined;
      if (l && mapa) (mapa.revelar as (l: Lugar, seguir?: boolean) => void)(l, true);
    };
    const entorno = (j: Juego): Entorno => ({ mundo: j.mundo, registro: r, islas: j.islas, datos: j.datos, pueblos: pueblosVecinos.lista().map((v) => v.t), conocido: (k) => !!vecinoDe(k)?.e.conocido });
    const cambio = (j: Juego): void => { armar(j); j.eventos.emitir('contadores', undefined); j.guardar(); };
    const premioDe = (m: Mision): string => [soles(m.soles), ...Object.entries(m.cosas).filter(([id]) => r.existe(id)).map(([id, k]) => `${k} × ${nombre(id)}`)].join(' y ');
    const piezas = (m: Mision): Pieza[] => [{ signo: '●', color: DORADO, que: 'monedas', cantidad: m.soles }, ...Object.entries(m.cosas).filter(([id]) => r.existe(id)).map(([id, cantidad]) => ({ id, cantidad }))];

    /* ---- Charlas ---- */
    const decir = (j: Juego, v: Vecino, parrafos: string[], opciones: Dialogo['opciones'], tratos: Dialogo['tratos'] = []) => j.hablar({ nombre: v.t.nombre, color: COLOR, parrafos, opciones, tratos });
    const cobrar = (j: Juego, v: Vecino, m: Mision): void => {
      const que = titulo(m), rango = terminar(g, m, que, v.t.nombre), dice = TEXTOS[m.clase].contar(quien(m));
      puenteDe(j).reino.soles += m.soles;
      for (const [id, k] of Object.entries(m.cosas)) if (r.existe(id)) j.inventario.sumar(r.num(id), k);
      vecinoDe(m.de)?.querer(j, AMISTAD);
      if (m.a && m.a !== m.de) v.querer(j, AMISTAD_ALLA);
      j.eventos.emitir('experiencia', { puntos: EXPERIENCIA });
      j.eventos.emitir('hazana', { id: `misiones:${m.clase}` });
      [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.08, demora: i * 0.1 }));
      if (rango?.da) j.inventario.sumar(r.num(rango.da), 1);
      if (rango?.corazon) j.sumarCorazon();
      cambio(j);
      decir(j, v, [dice, `Recibiste ${premioDe(m)}.`, ...(rango ? [`Ahora sos ${rango.nombre}. ${rango.dice}`] : [])], [{ texto: 'Fue un gusto' }]);
    };
    const ofrecer = (j: Juego, v: Vecino): void => {
      const clave = claveDe(v.t), va = g.curso.find((m) => m.de === clave), m = deHoy(entorno(j), g, v.t, Math.random), chau = { texto: 'Hasta luego' };
      if (va) return decir(j, v, [`${TEXTOS[va.clase].hacer(quien(va))}: con eso ya nos ayudás un montón.`, 'Está anotado en tu mapa, en la solapa Misiones.'], [chau, { texto: 'Señalarlo con la brújula', accion: () => seguir(j, va) }]);
      if (!m) return decir(j, v, ['Por ahora no hay nada que nos preocupe. Preguntá mañana.'], [chau]);
      const p = m.a ? vecinoDe(m.a)?.t.centro ?? m.marca : m.marca, lejos = Math.round(metros(j.jugador.pos, p) / 10) * 10, lleno = g.curso.length >= A_LA_VEZ;
      const trato = { pide: [{ signo: '!', color: COLOR, que: titulo(m), cantidad: 1 } as Pieza], da: piezas(m), detalle: `${titulo(m)} por ${premioDe(m)}` };
      decir(j, v, [TEXTOS[m.clase].pide(quien(m)), `Queda al ${punto(rumboA(j.jugador.pos, p))}, a unos ${lejos} metros.`, ...(lleno ? [`Ya tenés ${A_LA_VEZ} misiones en curso. Terminá o dejá alguna primero.`] : [])], [
        { texto: 'Ahora no puedo' },
        ...(lleno ? [] : [{ texto: 'Yo me ocupo', accion: () => {
          if (!aceptar(g, m)) return;
          seguir(j, m);
          [392, 523, 659].forEach((tono, i) => sonar({ tono, dura: 0.35, onda: 'triangle' as const, volumen: 0.08, demora: i * 0.1 }));
          j.avisar(`Misión nueva: ${titulo(m)}. La brújula ya la señala.`, 5500);
          cambio(j);
        } }]),
      ], [trato]);
    };
    const otras = pueblosVecinos.charla;
    pueblosVecinos.charla = (j, v) => {
      const k = claveDe(v.t), listas = g.curso.filter((m) => (m.clase === 'paquete' ? m.a === k : m.vuelta && m.de === k));
      return [...listas.map((m) => ({ texto: TEXTOS[m.clase].opcion(quien(m)), accion: () => cobrar(j, v, m) })), { texto: '¿Hay alguna misión?', accion: () => ofrecer(j, v) }, ...(otras?.(j, v) ?? [])];
    };

    /* ---- Lo que se busca ---- */
    const lograr = (j: Juego, m: Mision, aviso: string): void => {
      m.vuelta = true;
      const v = vecinoDe(m.de);
      [659, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.4, volumen: 0.08, demora: i * 0.1 }));
      j.avisar(`${aviso}${v ? ` Volvé a ${v.t.nombre} a contarlo.` : ''}`, 6000);
      seguir(j, m);
      cambio(j);
    };
    const hallar = (j: Juego, m: Mision): void => {
      const [x, y, z] = m.pos;
      j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#ffe9a8', lado: COLOR }, 24);
      lograr(j, m, `Encontraste: ${COSA[m.clase]!.toLowerCase()}.`);
    };
    const socorrer = (j: Juego, m: Mision, p: Poblador): void => {
      const d = m.quien!, ids = [...j.inventario.cantidades].filter(([, k]) => k > 0).map(([n]) => r.def(n).id).filter((id) => COMIDA[id]).sort((a, b) => COMIDA[a]! - COMIDA[b]!), v = vecinoDe(m.de);
      p.atender();
      j.hablar({
        nombre: d.nombre, color: COLOR,
        parrafos: [`¡Qué alegría ver a alguien! Me perdí en la bruma volviendo a ${v?.t.nombre ?? 'casa'} y ya no tengo fuerzas.`, ids.length ? '¿Tenés algo de comer? Con eso llego.' : 'Si me trajeras algo de comer, lo que sea, podría volver por mi cuenta.'],
        opciones: [{ texto: ids.length ? 'Todavía no' : 'Voy a buscar algo' }, ...ids.slice(0, 5).map((id) => ({ texto: `Darle ${nombre(id)}`, accion: () => {
          if (!j.creativo && !j.inventario.gastar(r.num(id), 1)) return;
          const [x, y, z] = p.cuerpo.pos;
          j.render.particulas.estallar([x - 0.5, y + 0.6, z - 0.5], { arriba: '#ffe9a8', lado: '#8fd6cb' }, 40);
          lograr(j, m, `${d.nombre} comió y salió para su casa.`);
        } }))],
      });
    };
    const presentar = (j: Juego, m: Mision): Presencia | null => {
      if (m.vuelta || m.clase === 'paquete' || m.clase === 'explorar' || m.clase === 'refugio') return null;
      if (m.clase === 'perdido') {
        const p = new Poblador({ ...m.quien!, pos: apoyar(j.mundo, m.pos) ?? m.pos }), f = new FiguraPoblador(p);
        return {
          m, objeto: f.objeto, liberar: () => f.liberar(), actualizar: (juego, dt) => f.actualizar(p, juego.jugador.ojos, juego.esNoche, dt),
          charla: { radio: 0.7, nombre: m.quien!.nombre, rotulo: `Hablar con ${m.quien!.nombre}`, centro: () => p.centro, alUsar: (juego) => socorrer(juego, m, p) },
        };
      }
      const objeto = new THREE.Mesh(m.clase === 'cumbre' ? flor() : medallon(), materialModelo({ vertexColors: true, side: THREE.DoubleSide, emissive: '#6b5a2c' }, 0.5)), [x, y, z] = m.pos, que = COSA[m.clase]!;
      objeto.position.set(x, y, z);
      if (m.clase === 'cumbre') objeto.scale.setScalar(1.6);
      return {
        m, objeto, liberar() { objeto.geometry.dispose(); objeto.material.dispose(); },
        actualizar(_, dt) { if (m.clase === 'cueva') { objeto.rotation.y += dt * 1.2; objeto.position.y = y + 0.12 + Math.sin(objeto.rotation.y * 1.5) * 0.05; } },
        charla: { radio: 0.6, nombre: que, rotulo: `Juntar: ${que.toLowerCase()}`, centro: () => [x, y + 0.35, z], alUsar: (juego) => hallar(juego, m) },
      };
    };
    const sacar = (j: Juego, p: Presencia): void => { j.render.objetos.remove(p.objeto); j.interactuables.delete(p.charla); p.liberar(); };
    /** Pone lo que hace falta y saca lo que ya no. */
    const armar = (j: Juego): void => {
      const { pos } = j.jugador, toca = (m: Mision) => g.curso.includes(m) && !m.vuelta && metros(pos, m.pos) < SE_VE;
      presentes = presentes.filter((p) => { const queda = toca(p.m); if (!queda) sacar(j, p); return queda; });
      for (const m of g.curso) if (toca(m) && !presentes.some((p) => p.m === m)) {
        const p = presentar(j, m);
        if (!p) continue;
        presentes.push(p);
        j.render.objetos.add(p.objeto);
        j.interactuables.add(p.charla);
      }
    };

    /* ---- Mapa, notas y diario ---- */
    const pasos = (m: Mision): Anotacion['pasos'] => {
      const a = { texto: TEXTOS[m.clase].hacer(quien(m)), ya: m.vuelta };
      return m.clase === 'paquete' ? [a] : [a, { texto: `Volver a ${vecinoDe(m.de)?.t.nombre ?? 'su pueblo'}`, ya: false }];
    };
    r.lugar({ id: 'misiones', lista: () => g.curso.flatMap((m) => lugarDe(m) ?? []) });
    r.nota({ id: 'misiones-vecinas', renglones: () => g.curso.map((m) => ({ titulo: `${titulo(m)}:`, detalle: pasos(m).find((p) => !p.ya)!.texto.replace(/^./, (c) => c.toLowerCase()), listo: m.vuelta })) });
    diario.leer = (j) => {
      const rango = rangoDe(g.hechas), sigue = queSigue(g.hechas), desde = rango?.desde ?? 0;
      return {
        vacio: 'No tenés misiones en curso. Hablá con la gente de los pueblos vecinos: siempre hay alguien que necesita una mano.',
        curso: g.curso.map((m) => ({
          titulo: titulo(m), texto: `${vecinoDe(m.de)?.t.nombre ?? 'Un pueblo'}: ${TEXTOS[m.clase].pide(quien(m))}`, pasos: pasos(m), premio: premioDe(m), lugar: idLugar(m),
          dejar: () => { if (dejar(g, m)) cambio(j); },
        })),
        rango: {
          nombre: rango?.nombre ?? 'Sin rango todavía', parte: sigue ? (g.hechas - desde) / (sigue.desde - desde) : 1,
          texto: `${g.hechas === 1 ? '1 misión hecha' : `${g.hechas} misiones hechas`}.${sigue ? ` ${sigue.desde - g.hechas === 1 ? 'Falta 1' : `Faltan ${sigue.desde - g.hechas}`} para ${sigue.nombre}${sigue.da ? `, con premio: ${nombre(sigue.da)}` : sigue.corazon ? ', con un corazón más' : ''}.` : ' Llegaste al rango más alto.'}`,
        },
        hechas: g.historia.map((h) => ({ titulo: h.titulo, detalle: h.pueblo })),
      };
    };

    /* ---- Premios ---- */
    r.bloque({
      id: CATALEJO, nombre: 'Catalejo', arriba: '#d9a441', lado: '#8a5a33', utensilio: true, miniatura: catalejo, detalle: 'Clic derecho mirando a lo lejos: anota en el mapa el lugar que se vea',
      enMano(j) {
        const { ojos: o, mirada: d } = j.jugador, plano = Math.hypot(d[0], d[2]) || 1, faltan = (j.datos.mapa as PuenteMapa | undefined)?.faltan() ?? [];
        const visto = faltan.map((l) => { const x = l.pos[0] - o[0], z = l.pos[2] - o[2], lejos = Math.hypot(x, z) || 1; return { l, lejos, a: Math.acos(Math.min(1, Math.max(-1, (x * d[0] + z * d[2]) / lejos / plano))) }; })
          .filter((x) => x.lejos < ALCANCE && x.a < ANGULO).sort((a, b) => a.lejos - b.lejos)[0];
        sonar({ tono: visto ? 880 : 300, hasta: visto ? 1320 : 240, dura: 0.25, onda: 'triangle', volumen: 0.07 });
        if (!visto) { j.avisar('Para ese lado no se ve nada nuevo. Probá girando un poco.', 2600); return false; }
        (j.datos.mapa as PuenteMapa).revelar(visto.l);
        j.avisar(`Se ve algo a unos ${Math.round(visto.lejos / 10) * 10} metros: ${visto.l.nombre}. Quedó en el mapa.`, 5000);
        return false; // no se gasta
      },
    });
    r.bloque({ id: ROSA, nombre: 'Rosa de los vientos', arriba: '#ffd36b', lado: '#8f8a84', pisada: 'dura', dureza: 0.5, choca: true, modelo: rosa, giro: () => 0, luz: { color: [1, 0.82, 0.45], radio: 12 }, miniatura: () => rosa().scale(0.32, 0.32, 0.32).translate(0, -0.18, 0), detalle: 'Premio de quien recorrió todas las islas. Da mucha luz' });
    r.ficha({ id: CATALEJO, capitulo: 'Viajes', nombre: 'Catalejo', objeto: CATALEJO, detalle: 'Mirando a lo lejos, anota en el mapa el lugar desconocido más cercano hacia ese lado.', pista: 'Lo regalan a quien cumple tres misiones de los pueblos vecinos.' });
    r.ficha({ id: ROSA, capitulo: 'Viajes', nombre: 'Rosa de los vientos', objeto: ROSA, detalle: 'Puesta en el piso, su cara mira siempre al sur. De noche alumbra como un faro chico.', pista: 'La recibe quien cumple quince misiones de los pueblos vecinos.' });

    r.sistema({
      id: 'misiones',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      // Lo que está en curso es de cada archipiélago; lo que se lleva ganado, de quien viaja.
      viaja: (d, alla) => { const { hechas, historia } = d as Guardado; return { ...nuevo(), ...(alla as Guardado | undefined), hechas, historia }; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        antes = j.hora; reloj = 0; brillo = 0; presentes = []; llamo = new Set();
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) g.dia++;
        antes = j.hora;
        for (const p of presentes) p.actualizar(j, dt);
        if ((brillo -= dt) <= 0) {
          brillo = 1.4;
          for (const p of presentes) if (p.m.clase !== 'perdido' && metros(j.jugador.pos, p.m.pos) < 30) j.render.particulas.estallar([p.m.pos[0] - 0.5, p.m.pos[1] + 0.4, p.m.pos[2] - 0.5], { arriba: '#ffe9a8', lado: COLOR }, 3);
        }
        if ((reloj -= dt) > 0) return;
        reloj = 0.5;
        // Si uno de los pueblos ya no está, su misión no se puede terminar.
        if (pueblosVecinos.lista().length && g.curso.some((m) => !vecinoDe(m.de) || (m.a && !vecinoDe(m.a)))) g.curso = g.curso.filter((m) => vecinoDe(m.de) && (!m.a || vecinoDe(m.a)));
        armar(j);
        const { pos } = j.jugador, cerca = (p: Vec3) => Math.hypot(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]);
        for (const m of [...g.curso]) {
          if (m.vuelta) continue;
          if (m.clase === 'explorar' && cerca(m.pos) < RECONOCE) lograr(j, m, 'Ya viste de cerca qué es.');
          if (m.clase === 'refugio' && cerca(m.pos) < RECONOCE) lograr(j, m, 'El refugio sigue en pie. Adentro hay fuego y un catre.');
          if (m.clase === 'perdido' && !llamo.has(m.id) && cerca(m.pos) < LLAMA) {
            llamo.add(m.id);
            j.avisar(`${m.quien!.nombre}: ¡Eh, acá! ¡Al ${punto(rumboA(pos, m.pos))}!`, 5000);
            [520, 640, 520].forEach((tono, i) => sonar({ tono, dura: 0.16, onda: 'triangle', volumen: 0.08, demora: i * 0.17 }));
          }
        }
      },
    });
  },
} satisfies Paquete;
