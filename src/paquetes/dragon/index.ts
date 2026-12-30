import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Paquete, Vec3 } from '../../motor/tipos';
import type { Montana } from '../altura/lugares';
import { barraDeJefe } from '../estructuras/barra';
import { Llama } from '../estructuras/llamas';
import { ARMADURAS } from '../supervivencia/modelos';
import { criar, HUEVO } from './crianza';
import { Dragon, OYE, PATAS } from './dragon';
import { alistar, FiguraDragon, retrato } from './figura';
import * as M from './modelos';
import { asedioDe } from '../asedio/reglas';
import { AGUANTA, ATAQUES, botin, CADA, DESDE, elegir, ESCAMA, ESCUDO, HASTA, nuevo, PETO, rumboA, vencer, vidaDe, vive, VUELVE, type Guardado } from './reglas';

/** Metros a los que se lo dibuja en su cumbre, a los que deja de verse, y a los que se cansa de seguir a alguien. */
const VE = 85, OLVIDA = 100, SIGUE = 48;
/** Metros desde los que llega cuando sale a cazar, y altura. */
const LLEGA = 58, ALTO = 20;
/** Metros a los que respeta una ciudad: ahí hay demasiados arqueros. */
const CIUDAD = 45;
/** El fuego: círculos por pasada, metros entre uno y otro, segundos que avisa el primero, lo que tarda en correr al siguiente, metros que quema. */
const CIRCULOS = 9, ENTRE = 1.9, CHISPEA = 1.1, CORRE = 0.09, QUEMA = 1.5;
/** Vida que saca cada cosa, en medios corazones. */
const DANO_FUEGO = 4, DANO_CHOQUE = 5, DANO_MORDISCO = 5;
/** Segundos que se lo ve caído antes de dejar lo suyo. */
const CAIDO = 3.2;
const ROJO = '#e2604c';
const metros = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

/** Un dragón en la cumbre más alta: duerme, sale a cazar cada tantos días y se lo puede ir a buscar. No rompe nada de lo construido. */
export default {
  id: 'dragon',
  requiere: ['base', 'altura', 'estructuras', 'supervivencia'],
  instalar(r) {
    let g = nuevo(), cargado = false, antes = 0, reloj = 0, lecho: Vec3 | null = null, oyendo = false, enBarra = false;
    let vivo: { d: Dragon; figura: FiguraDragon; blanco: Golpeable; /** Salió a cazar: pelea lejos de su cumbre. */ caza: boolean; cayo: number; humo: number; aleteo: number } | null = null;
    let fuegos: Llama[] = [];
    const crianza = criar(r);

    const barra = (v: Dragon | null): void => { if (v) barraDeJefe({ nombre: nombre(), parte: v.vida / v.vidaMax }); else if (enBarra) barraDeJefe(null); enBarra = !!v; };
    const nombre = (): string => (g.veces ? `Dragón ${['', 'II', 'III', 'IV', 'V'][Math.min(4, g.veces)]}` : 'Dragón');
    const rugir = (lejos: number): void => { const volumen = 0.16 / (1 + lejos / 30); sonar({ tono: 130, hasta: 48, dura: 1.3, onda: 'sawtooth', volumen }); sonar({ tono: 190, hasta: 70, dura: 0.9, onda: 'square', volumen: volumen * 0.35, demora: 0.08 }); };
    /** El piso más cercano, con lugar encima. El agua y la lava no sirven. */
    const piso = (j: Juego) => (x: number, y: number, z: number): number | null => {
      const a = Math.floor(x), c = Math.floor(z), m = j.mundo;
      for (let b = Math.floor(y) + 4; b > y - 9; b--) if (m.solido(a, b, c)) return m.solido(a, b + 1, c) || m.solido(a, b + 2, c) || m.liquido(a, b + 1, c) ? null : b + 1;
      return null;
    };
    /** Hay algo encima de la cabeza: ni el fuego ni las garras llegan. */
    const bajoTecho = (j: Juego): boolean => { const [x, y, z] = j.jugador.pos, a = Math.floor(x), c = Math.floor(z); for (let b = Math.floor(y + 1.8); b < y + 24; b++) if (j.mundo.solido(a, b, c)) return true; return false; };
    const chispear = (j: Juego, [x, y, z]: Vec3, n: number, arriba: `#${string}` = '#ffb347', lado: `#${string}` = '#ff5a1f'): void => j.render.particulas.estallar([x - 0.5, y - 0.5, z - 0.5], { arriba, lado }, n);

    const apagar = (): void => { for (const f of fuegos) f.liberar(); fuegos = []; };
    const sacar = (j: Juego): void => { if (!vivo) return; vivo.figura.liberar(); j.golpeables.delete(vivo.blanco); vivo = null; apagar(); barra(null); };
    const poner = (j: Juego): NonNullable<typeof vivo> => {
      const d = new Dragon([lecho![0] + 0.5, lecho![1], lecho![2] + 0.5], piso(j), vidaDe(g.veces)), figura = new FiguraDragon();
      const blanco: Golpeable = {
        get nombre() { return d.modo === 'duerme' ? `${nombre()}, durmiendo` : nombre(); },
        get radio() { return d.modo === 'muere' ? 0 : 1.7; },
        get hostil() { return d.modo !== 'duerme'; },
        centro: () => [d.pos[0], d.pos[1] + 0.1, d.pos[2]],
        alGolpear(q, _, golpe) {
          const dormia = d.modo === 'duerme', volaba = !d.enPiso;
          if (!golpe.dano && !golpe.congela) return;
          figura.sacudir();
          chispear(q, d.pos, 10, '#9a3427', '#5d1f1c');
          sonar({ tono: 170, hasta: 80, dura: 0.18, onda: 'sawtooth', volumen: 0.08 });
          if (d.golpear(golpe.dano, golpe.congela)) return morir(q);
          if (dormia) { rugir(0); q.avisar('Lo agarraste dormido: ese golpe valió doble. ¡Ahora está despierto!', 4000); }
          else if (golpe.congela && volaba && d.modo === 'baja') q.avisar('¡Se le helaron las alas! Está cayendo.', 2500);
        },
      };
      vivo = { d, figura, blanco, caza: false, cayo: 0, humo: 0, aleteo: 0 };
      figura.actualizar(d, 1);
      j.render.objetos.add(figura.objeto);
      j.golpeables.add(blanco);
      return vivo;
    };
    const morir = (j: Juego): void => { vivo!.cayo = CAIDO; apagar(); barra(null); rugir(0); sonar({ tono: 90, hasta: 30, dura: 2.2, onda: 'sawtooth', volumen: 0.12, demora: 0.5 }); j.avisar('¡El dragón cae!', 3000); };
    const premiar = (j: Juego): void => {
      const { d } = vivo!, y = piso(j)(...d.pos), aca = j.jugador.pos;
      // Si cayó al vacío o lejos, lo suyo aparece al lado de quien ganó.
      const en: Vec3 = y !== null && metros(d.pos, aca) < 14 ? [d.pos[0], y + 0.6, d.pos[2]] : [aca[0], aca[1] + 0.6, aca[2]], cosas = botin(g.veces).filter(([id]) => r.existe(id)), conHuevo = crianza.falta(j);
      if (conHuevo) cosas.push([HUEVO, 1]);
      cosas.forEach(([id, k], i) => { const a = (i / cosas.length) * Math.PI * 2; j.caidos.soltar(r.num(id), k, en, [Math.cos(a) * 1.4, 3.4, Math.sin(a) * 1.4], 1); });
      chispear(j, en, 50, '#ffd45c', ROJO);
      const primera = !g.veces;
      vencer(g);
      sacar(j);
      [262, 330, 392, 523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.8, onda: 'triangle', volumen: 0.09, demora: i * 0.12 }));
      j.avisar(`${primera ? `Venciste al dragón. Con sus escamas se hacen un escudo y un peto. En ${VUELVE} días otro va a ocupar la cumbre.` : `Otro dragón menos. En ${VUELVE} días viene uno más fuerte.`}${conHuevo ? ' ¡Y dejó un huevo! Al lado de un fuego puede nacer.' : ''}`, 10000);
      j.eventos.emitir('fama', primera ? { por: 'jefe', puntos: 25, unica: 'dragon' } : { por: 'jefe', puntos: 12 });
      j.eventos.emitir('jefe:vencido', { id: 'dragon' });
      j.eventos.emitir('hazana', { id: 'dragon:vencido' });
      j.eventos.emitir('experiencia', { puntos: 100 });
      j.eventos.emitir('contadores', undefined);
      j.guardar();
    };

    /* ---- Lo que hace daño ---- */
    /** Con escudo de escamas puesto, el fuego saca la mitad. */
    const quemar = (j: Juego, empuje: Vec3): void => {
      const cubre = j.inventario.escudo === r.num(ESCUDO);
      j.herir(cubre ? DANO_FUEGO / 2 : DANO_FUEGO, 'Te alcanzó el fuego del dragón.', { empuje });
    };
    /** Una línea de círculos al rojo que cruza por donde está quien juega. */
    const soplar = (j: Juego, d: Dragon): void => {
      const { pos } = j.jugador, l = Math.hypot(pos[0] - d.pos[0], pos[2] - d.pos[2]) || 1, dx = (pos[0] - d.pos[0]) / l, dz = (pos[2] - d.pos[2]) / l;
      for (const lado of d.furioso ? [-1.7, 1.7] : [0]) for (let k = 0; k < CIRCULOS; k++) {
        const s = (k - (CIRCULOS - 1) / 2) * ENTRE, x = pos[0] + dx * s - dz * lado, z = pos[2] + dz * s + dx * lado, y = piso(j)(x, pos[1], z);
        if (y === null) continue;
        const f = new Llama([x, y, z], CHISPEA + k * CORRE, QUEMA);
        fuegos.push(f);
        j.render.objetos.add(f.objeto);
      }
      sonar({ tono: 120, hasta: 480, dura: CHISPEA, onda: 'sawtooth', volumen: 0.07 });
    };
    const arder = (j: Juego, dt: number): void => {
      let sono = false;
      fuegos = fuegos.filter((f) => {
        const pasa = f.actualizar(dt), [x, y, z] = f.pos, { pos } = j.jugador;
        if (pasa === 'fin') { f.liberar(); return false; }
        if (pasa !== 'sale') return true;
        for (let h = 0; h < 3; h++) chispear(j, [x, y + 0.4 + h * 0.8, z], 6);
        if (!sono) { sono = true; sonar({ tono: 200, hasta: 60, dura: 0.35, onda: 'sawtooth', volumen: 0.05 }); }
        if (Math.hypot(pos[0] - x, pos[2] - z) < QUEMA && Math.abs(pos[1] - y) < 2.5 && !bajoTecho(j)) quemar(j, [0, 5, 0]);
        return true;
      });
    };

    /* ---- Salir a cazar ---- */
    const enCiudad = (j: Juego): boolean => [...((j.datos.ciudades as { centro: Vec3 }[] | undefined) ?? []), ...((j.datos.vecindad as { centro: Vec3 }[] | undefined) ?? [])].some((c) => Math.hypot(c.centro[0] - j.jugador.pos[0], c.centro[2] - j.jugador.pos[2]) < CIUDAD);
    const cazar = (j: Juego): void => {
      const { pos } = j.jugador, a = Math.atan2(lecho![0] - pos[0], lecho![2] - pos[2]), v = vivo ?? poner(j);
      v.caza = true;
      v.d.salir([pos[0] + Math.sin(a) * LLEGA, pos[1] + ALTO, pos[2] + Math.cos(a) * LLEGA]);
      g.proximo = g.dia + CADA;
      rugir(20);
      j.avisar(`¡El dragón! Viene del ${rumboA(lecho![0] - pos[0], lecho![2] - pos[2])}. Salí de los círculos rojos, o metete bajo techo hasta que se canse.`, 7000);
    };
    /** Mira si hoy toca, y avisa a la mañana. */
    const vigilar = (j: Juego): void => {
      if (!lecho || !vive(g) || j.creativo || j.tregua || g.dia < g.proximo) return;
      if (j.hora > HASTA) { if (j.hora < 0.9) g.proximo = g.dia + 1; return; }
      if (g.avisado !== g.dia) { g.avisado = g.dia; if (j.hora < DESDE) { rugir(45); j.avisar(`Sale humo de una cumbre, al ${rumboA(lecho[0] - j.jugador.pos[0], lecho[2] - j.jugador.pos[2])}. Hoy el dragón puede salir a cazar: bajo techo no te alcanza.`, 8000); } }
      if (j.hora < DESDE || asedioDe(j)?.hoy || j.jugador.montura || j.jugador.nadando || bajoTecho(j) || enCiudad(j) || (vivo && vivo.d.modo !== 'duerme')) return;
      // Al lado de su cumbre no hace falta que salga: ya está ahí.
      if (Math.hypot(lecho[0] - j.jugador.pos[0], lecho[2] - j.jugador.pos[2]) > SIGUE) cazar(j);
    };

    const andar = (j: Juego, dt: number): void => {
      const v = vivo!, { d } = v, u = j.jugador, techo = bajoTecho(j);
      if (d.modo === 'muere') {
        d.actualizar(dt, { pos: u.pos });
        v.figura.actualizar(d, dt);
        if ((v.cayo -= dt) <= 0) premiar(j);
        return;
      }
      const que = d.actualizar(dt, { pos: u.pos, agachado: u.agachado }), hacia = (fuerza: number): Vec3 => { const x = u.pos[0] - d.pos[0], z = u.pos[2] - d.pos[2], l = Math.hypot(x, z) || 1; return [(x / l) * fuerza, 3.5, (z / l) * fuerza]; };
      const lejos = metros(d.pos, u.pos);
      if (que === 'despierta') { rugir(0); j.avisar('Se despertó. Esquivá el fuego y pegale cuando baje a descansar, de costado: de frente muerde.', 6000); }
      else if (que === 'ruge') rugir(lejos);
      else if (que === 'sopla') soplar(j, d);
      else if (que === 'choca') { if (!techo) j.herir(DANO_CHOQUE, 'El dragón te embistió.', { empuje: hacia(9) }); }
      else if (que === 'muerde') { sonar({ tono: 420, hasta: 90, dura: 0.15, onda: 'square', volumen: 0.09 }); if (Math.abs(u.pos[1] - d.pos[1]) < 3) j.herir(DANO_MORDISCO, 'El dragón te mordió.', { empuje: hacia(6) }); }
      else if (que === 'aterriza') { sonar({ tono: 80, hasta: 35, dura: 0.6, onda: 'triangle', volumen: 0.16 }); chispear(j, [d.pos[0], d.pos[1] - PATAS + 0.3, d.pos[2]], 24, '#cfc4b0', '#8d8474'); }
      // Lejos de su cumbre no se juega la vida, y nunca sigue a nadie para siempre.
      const harto = v.caza ? (d.ataques >= ATAQUES && d.modo === 'ronda') || d.vida < d.vidaMax * (1 - AGUANTA) || lejos > LLEGA * 1.6 : d.modo !== 'duerme' && Math.hypot(d.lecho[0] - u.pos[0], d.lecho[2] - u.pos[2]) > SIGUE;
      if (harto && d.modo !== 'seVa' && d.modo !== 'duerme') {
        const herido = d.vida < d.vidaMax * (1 - AGUANTA), donde = rumboA(d.lecho[0] - u.pos[0], d.lecho[2] - u.pos[2]);
        d.irse();
        if (v.caza) {
          if (herido && r.existe(ESCAMA)) { j.caidos.soltar(r.num(ESCAMA), 2, [u.pos[0], u.pos[1] + 2.5, u.pos[2]], [0, 1, 0], 0.5); j.eventos.emitir('fama', { por: 'jefe', puntos: 5 }); }
          j.avisar(`${herido ? 'Lo hiciste huir, y se le cayeron unas escamas' : 'El dragón se cansó'}. Volvió a su cumbre, al ${donde}${g.sabido ? '' : ': quedó marcada en el mapa'}.`, 7000);
          g.sabido = true;
        } else j.avisar('El dragón te deja ir y vuelve a su cumbre.', 3500);
        j.guardar();
      }
      if (d.modo === 'seVa' && lejos > VE) d.acostarse();
      if (d.modo === 'duerme') { v.caza = false; d.vida = Math.min(d.vidaMax, d.vida + dt * 4); }
      if (metros(d.pos, u.pos) > OLVIDA) return sacar(j);

      barra(d.modo === 'duerme' || d.modo === 'seVa' ? null : d);
      if (d.modo === 'sopla') { const b = d.boca; for (let i = 0; i < 3; i++) chispear(j, [b[0] - (d.pos[0] - b[0]) * i * 0.25, b[1] - i * 0.7, b[2] - (d.pos[2] - b[2]) * i * 0.25], 3); }
      if (d.modo === 'duerme' && (v.humo -= dt) <= 0) { v.humo = 1.1; chispear(j, [d.pos[0] + Math.sin(d.rumbo) * 3.2, d.pos[1] - 0.4, d.pos[2] + Math.cos(d.rumbo) * 3.2], 4, '#8a8480', '#5c5856'); if (lejos < 25) sonar({ tono: 62, hasta: 44, dura: 1, onda: 'sawtooth', volumen: 0.035 / (1 + lejos / 10) }); }
      if (!d.enPiso && (v.aleteo -= dt) <= 0) { v.aleteo = d.modo === 'avisa' || d.modo === 'baja' ? 0.84 : 1.43; sonar({ tono: 95, hasta: 45, dura: 0.3, onda: 'triangle', volumen: 0.1 / (1 + lejos / 12) }); }
      v.figura.actualizar(d, dt);
    };

    /* ---- Objetos, mapa y cuaderno ---- */
    r.bloque({ id: ESCAMA, nombre: 'Escama de dragón', arriba: '#9a3427', lado: '#d9a441', colocable: false, miniatura: M.escama, detalle: 'Liviana y dura como el hierro. El fuego no la quema' });
    r.bloque({ id: ESCUDO, nombre: 'Escudo de escamas', arriba: '#9a3427', lado: '#d9a441', colocable: false, miniatura: M.escudo, detalle: 'Aguanta el triple que el de madera. Con él puesto, el fuego del dragón saca la mitad', equipo: { lugar: 'escudo', defensa: 0, usos: 450 } });
    r.bloque({ id: PETO, nombre: 'Peto de escamas', arriba: '#9a3427', lado: '#d9a441', colocable: false, miniatura: () => ARMADURAS.torso('#9a3427', '#d9a441'), detalle: 'Puesto, ataja el 32 % de cada golpe. Dura más que uno de diamante', equipo: { lugar: 'torso', defensa: 8, usos: 700 } });
    r.recetaSiHay({ da: ESCUDO, cantidad: 1, pide: { [ESCAMA]: 4, 'supervivencia:escudo': 1, 'horizonte:oro': 2 } });
    r.recetaSiHay({ da: PETO, cantidad: 1, pide: { [ESCAMA]: 6, 'supervivencia:peto-hierro': 1, 'horizonte:oro': 2 } });
    r.ficha(
      { id: 'dragon', capitulo: 'Monstruos', nombre: 'Dragón', lejos: 40, figura: retrato, detalle: 'Cada dos o tres ataques baja a descansar: ahí hay que pegarle, de costado. El frío le hiela las alas y lo tira al piso.', pista: 'Duerme en la cumbre más alta. Los días que sale a cazar, se ve humo.' },
      { id: ESCAMA, capitulo: 'Monstruos', nombre: 'Escama de dragón', objeto: ESCAMA, detalle: 'Con ellas se cubren un escudo y un peto que duran más que los de diamante.', pista: 'Se le caen a un dragón que huye herido, y quedan muchas cuando se lo vence.' },
    );
    r.lugar({ id: 'dragon', lista: () => (lecho ? [{ id: 'dragon:cumbre', nombre: 'Cumbre del dragón', detalle: vive(g) ? `Duerme acá. De pie te oye a ${OYE} metros; agachado, casi no` : `Está vacía. Otro dragón la ocupa en ${g.vuelve - g.dia === 1 ? 'un día' : `${g.vuelve - g.dia} días`}`, pos: lecho, signo: 'maravilla', color: ROJO, cerca: 40, importante: true, ...(g.sabido ? { propio: true } : {}) }] : []) });

    r.sistema({
      id: 'dragon',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      // Cada archipiélago tiene el suyo, pero los días pasan para todos.
      viaja: (trae, alla) => { const { dia } = trae as Guardado, suyo = alla as Guardado | undefined; return suyo ? { ...suyo, dia, proximo: Math.max(suyo.proximo, dia + 1) } : nuevo(dia); },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        vivo = null; apagar(); barra(null); antes = j.hora; reloj = 2;
        const montes = (j.datos.montes as Montana[] | undefined) ?? [], hechos = [...j.mundo.cambios.keys()].map((i) => j.mundo.posicion(i));
        const cual = montes.find((m) => m.id === g.monte) ?? elegir(montes, (m) => hechos.some((p) => metros(p, m.cima) < 9) || metros(j.jugador.pos, m.cima) < 16);
        g.monte = cual?.id;
        lecho = cual ? [...cual.cima] : null;
        if (oyendo) return;
        oyendo = true;
        // Quien cayó no lo encuentra encima al levantarse.
        j.eventos.on('jugador:reaparece', () => { if (vivo?.d.modo !== 'muere') sacar(j); });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) g.dia++;
        antes = j.hora;
        arder(j, dt);
        if ((reloj -= dt) <= 0) {
          reloj = 1;
          vigilar(j);
          // Con la cumbre vacía, a quien no tiene uno siempre le queda un huevo.
          if (lecho && !vive(g) && g.veces && metros(lecho, j.jugador.pos) < 9 && crianza.falta(j)) { j.caidos.soltar(r.num(HUEVO), 1, [lecho[0] + 0.5, lecho[1] + 0.6, lecho[2] + 0.5]); j.avisar('Entre las cenizas del nido quedó un huevo. Al lado de un fuego puede nacer.', 6000); }
          if (!vivo && lecho && vive(g) && metros(lecho, j.jugador.pos) < VE && alistar()) poner(j);
        }
        if (vivo) andar(j, dt);
      },
    });
  },
} satisfies Paquete;
