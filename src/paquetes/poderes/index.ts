import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Paquete } from '../../motor/tipos';
import { ropaDe, type Traje } from '../ropa/viva';
import { charlas } from '../senores/reglas';
import { pueblosVecinos } from '../vecindad/extension';
import { Armazon, HAZ } from './armazon';
import { Baluarte, TIRA } from './baluarte';
import { Centella, RAYO } from './centella';
import { CAE, Coloso } from './coloso';
import { DibujoHilo } from './dibujo';
import { DibujoRed } from './dibujo-red';
import { Efectos } from './efectos';
import { Hilandera, LANZA } from './hilandera';
import { Iman, JUNTA } from './iman';
import { Objetos } from './objetos';
import { ORIGENES } from './origen';
import { Panel } from './panel';
import { actual, cargar, descansar, FICHAS, gastar, leer, LLENO, nivel, nuevo, pasar, probando, puede, ROLES, tope, usar, type PoderesVivos, type Rol } from './reglas';
import type { Ayuda, Poder } from './rol';
import { TRAJES } from './trajes';

type Opciones = Dialogo['opciones'];
/** Segundos entre dos avisos iguales. */
const CALLA = 6;
/** Con menos energía que esto, el rol no puede hacer nada. */
const MINIMO: Readonly<Record<Rol, number>> = { hilo: LANZA, coloso: CAE, centella: RAYO, armazon: HAZ, baluarte: TIRA, iman: JUNTA };
const acorde = (...tonos: number[]) => tonos.forEach((tono, i) => sonar({ tono, dura: 0.4, onda: 'triangle', volumen: 0.08, demora: i * 0.1 }));

/** Los roles con poderes, uno a la vez: quien hila se balancea, el Coloso salta y golpea el piso, Centella vuela y tira rayos, el Armazón tiene propulsores y placas, el Baluarte, un escudo que vuelve, y el Imán, esquirlas. */
export default {
  id: 'poderes',
  requiere: ['base'],
  instalar(r) {
    let g = nuevo(), cargado = false, panel: Panel | null = null, dibujo: DibujoHilo | null = null, red: DibujoRed | null = null, efectos: Efectos | null = null, objetos: Objetos | null = null, juego: Juego | null = null;
    let apretada = false, saltaba = false, callado = 0, oyendo: Juego | null = null;
    const avisar = (texto: string): void => { if (callado <= 0) { callado = CALLA; juego?.avisar(texto, 4000); } };
    const tecla = (j: Juego): string => j.entrada.mapa.nombre('poder');

    const ayuda: Ayuda = {
      gastar(n) { if (juego?.creativo || gastar(g, n)) return true; avisar('Te quedaste sin energía. Vuelve sola, y más rápido con los pies en el piso.'); return false; },
      usar(n, practica = false) {
        if (practica && probando(g)) return;
        const paso = usar(g, n), j = juego;
        if (!j || !paso) return;
        if (paso === 'prueba') return acorde(659, 784, 988);
        g.energia = tope(g);
        acorde(523, 659, 784);
        j.avisar(`${actual(g)!.titulo} de nivel ${nivel(g)}: ahora tenés ${tope(g)} de energía.`, 5000);
      },
      cargar(n) {
        const j = juego;
        if (!j || !g.activo || !poderes[g.activo].maximo || poderes[g.activo].furia || !cargar(g, n)) return;
        acorde(392, 587, 784);
        j.avisar(`Tenés listo el poder máximo: ${j.entrada.mapa.nombre('agacharse')} y ${tecla(j)}.`, 6000);
      },
      avisar,
      agotar() { g.energia = 0; },
      get nivel() { return nivel(g); },
      get probando() { return probando(g); },
    };
    const poderes: Record<Rol, Poder> = { hilo: new Hilandera(ayuda, () => dibujo, () => red), coloso: new Coloso(ayuda, () => efectos), centella: new Centella(ayuda, () => efectos), armazon: new Armazon(ayuda, () => efectos, () => objetos), baluarte: new Baluarte(ayuda, () => efectos, () => objetos), iman: new Iman(ayuda, () => efectos, () => objetos) };

    /* ---- Los trajes ---- */
    const cortar = (j: Juego): void => { for (const rol of ROLES) poderes[rol].cortar(j); };
    const mostrar = (j: Juego): void => { const ropa = ropaDe(j); if (!ropa) return; ropa.traje = g.activo && actual(g)?.titulo ? trajes[g.activo] : null; ropa.abrigar(); };
    /** Se pone el traje de ese rol, o se lo saca si ya lo llevaba. */
    const cambiar = (j: Juego, rol: Rol): void => {
      if (!g.roles[rol].titulo) return;
      cortar(j);
      if (g.activo === rol) g.puesto = !g.puesto; else pasar(g, rol);
      mostrar(j);
      sonar({ tono: g.puesto ? 330 : 520, hasta: g.puesto ? 620 : 300, dura: 0.16, onda: 'triangle', volumen: 0.07 });
      j.guardar();
    };
    const trajes = Object.fromEntries(ROLES.map((rol): [Rol, Traje] => [rol, { ...TRAJES[rol], get nombre() { return g.roles[rol].titulo ?? FICHAS[rol].titulos[0]!; }, get puesto() { return g.activo === rol && g.puesto; }, cambiar: () => { if (juego) cambiar(juego, rol); } }])) as Record<Rol, Traje>;
    /** En casa se elige entre todos. Afuera, sólo el que se está usando; con un poder prestado, se puede volver a los propios. */
    const aMano = (casa: boolean): Traje[] => ROLES.filter((rol) => g.roles[rol].titulo && (casa || rol === g.activo || !actual(g)?.titulo)).map((rol) => trajes[rol]);

    /* ---- Cómo se consiguen ---- */
    const pedir = (j: Juego, rol: Rol, nombre: string, volver?: () => void): Opciones => {
      const e = g.roles[rol], o = ORIGENES[rol], f = FICHAS[rol], mas = volver ? { accion: volver } : {};
      if (e.titulo) return [];
      const decir = (parrafos: string[], opciones: Opciones): void => j.hablar({ nombre, color: f.color, parrafos, opciones });
      const llevar = (): void => {
        if (e.titulo) return;
        cortar(j);
        pasar(g, rol);
        e.prueba ??= 0;
        g.energia = tope(g);
        mostrar(j);
        acorde(392, 523, 659);
        j.avisar(`${o.sigue} Se usa con ${tecla(j)}.`, 7000);
        j.guardar();
      };
      if (e.prueba !== null) return [{ texto: o.sobre, accion: () => decir([`«Todavía te está midiendo. Llevás ${Math.floor(e.prueba!)} de ${f.prueba} ${f.unidad}.»`, o.como(tecla(j))], g.activo === rol ? [{ texto: 'Sigo probando', ...mas }] : [{ texto: 'Volver a probar', accion: llevar }, { texto: 'Ahora no', ...mas }]) }];
      return [{ texto: o.pregunta, accion: () => decir([o.cuenta, o.reto, o.como(tecla(j))], [{ texto: o.acepta, accion: llevar }, { texto: 'Ahora no', ...mas }]) }];
    };
    const elegir = (j: Juego, rol: Rol): void => {
      const o = ORIGENES[rol], e = g.roles[rol], { titulos, color } = FICHAS[rol];
      const ser = (t: string) => (): void => {
        if (e.titulo) return;
        e.titulo = t; e.prueba = null; g.puesto = true; g.energia = tope(g);
        mostrar(j);
        acorde(523, 659, 784, 1047);
        j.eventos.emitir('experiencia', { puntos: 30 });
        j.avisar(`Ya tenés tu traje. Se pone y se saca con ${j.entrada.mapa.nombre('personaje')}.${ROLES.filter((q) => g.roles[q].titulo).length > 1 ? ' Para cambiarlo por otro, usá tu ropero o un espejo.' : ''}`, 7500);
        j.guardar();
      };
      j.hablar({ nombre: o.quien, color, parrafos: [o.gana, titulos.length > 1 ? '¿Cómo te van a decir?' : `Desde hoy te dicen ${titulos[0]!}.`], opciones: titulos.map((t) => ({ texto: titulos.length > 1 ? t : 'Que se enteren', accion: ser(t) })) });
    };
    const de = (j: Juego, cual: (rol: Rol) => boolean, nombre: string, volver?: () => void): Opciones => (j.creativo ? [] : ROLES.filter(cual).flatMap((rol) => pedir(j, rol, nombre, volver)));
    charlas.add((j, d, nombre, volver) => de(j, (rol) => ORIGENES[rol].dominio === d, nombre, volver));
    const otras = pueblosVecinos.charla;
    // Donde no hay dominios, cada poder lo guarda la gente de un pueblo.
    pueblosVecinos.charla = (j, v) => [...(otras?.(j, v) ?? []), ...(j.datos.cosido ? [] : de(j, (rol) => ORIGENES[rol].bioma === v.t.bioma, v.t.nombre))];

    r.ficha(
      { id: 'poderes', capitulo: 'Viajes', nombre: 'El ovillo inquieto', objeto: 'base:nubita', detalle: 'Un hilo que elige a quien lo lleva. Con él te balanceás de árbol en árbol y de techo en techo, y atás a lo que te ataque. Gasta energía, que vuelve al pisar, y cuanto más viajás colgando, más energía tenés.', pista: 'Dicen que se mueve solo. En el Mundo Cosido lo cuida quien manda en La Costura; en las islas, la gente del bosque.' },
      { id: 'poderes-coloso', capitulo: 'Viajes', nombre: 'La piedra que late', objeto: 'base:pizarra', detalle: 'Quien la lleva pega más fuerte, aguanta más, salta como tres casas y hace temblar el piso al caer. No rompe nada de lo construido.', pista: 'Late desde antes que nadie. En el Mundo Cosido la cuida quien manda en la Selva Honda; en las islas, la gente de los volcanes.' },
      { id: 'poderes-centella', capitulo: 'Viajes', nombre: 'La vara que zumba', objeto: 'base:esquirla', detalle: 'Un pararrayos que no soltó ninguno. Un toque tira un rayo que salta de un enemigo a otro; con la tecla apretada, se vuela.', pista: 'Le cayeron cien rayos. En el Mundo Cosido la guarda quien manda en Escarcha; en las islas, la gente de la nieve.' },
      { id: 'poderes-armazon', capitulo: 'Viajes', nombre: 'La armadura que pasea', objeto: 'base:lampara', detalle: 'Sube con propulsores, tira un haz que atraviesa a varios y tiene placas que paran los primeros golpes. Se arreglan solas si nadie te pega por un rato.', pista: 'Se prende sola de noche. En el Mundo Cosido la cuida quien manda en Voltaje; en las islas, la gente de los cristales.' },
      { id: 'poderes-baluarte', capitulo: 'Viajes', nombre: 'El escudo que vuelve', objeto: 'base:tabla', detalle: 'Lo tirás, rebota entre los que ataquen y vuelve a la mano. En alto para lo que venga de adelante, y corriendo con él se embiste.', pista: 'Está colgado bajo, para que cualquiera lo alcance. En el Mundo Cosido, donde quien manda en La Corona; en las islas, entre los cerezos.' },
      { id: 'poderes-iman', capitulo: 'Viajes', nombre: 'La herradura sin caballo', objeto: 'base:moneda', detalle: 'Junta esquirlas que giran alrededor, paran golpes y salen disparadas. También atrae lo que haya tirado cerca.', pista: 'Donde está, no se pierde un clavo. En el Mundo Cosido la tiene quien manda en el Cañón Rojo; en las islas, la gente de los hongos.' },
    );
    r.mando({ id: 'poder', rotulo: 'Poder', opciones: ROLES.map((rol) => ({ nombre: FICHAS[rol].titulos[0]!, elegida: () => (g.activo ?? 'hilo') === rol, elegir: (j) => { cortar(j); pasar(g, rol); mostrar(j); } })) });

    r.sistema({
      id: 'poderes',
      viaja: true,
      guardar: () => g,
      cargar(_, d) { g = leer(d); cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j;
        j.jugador.suelto = '';
        cortar(j);
        apretada = saltaba = false; callado = 0;
        Object.assign(j.jugador.poder, { golpe: 1, aguante: 1, caida: 1 });
        j.datos.poderes = { get rol() { return g.activo; }, get titulo() { return actual(g)?.titulo ?? null; }, get puesto() { return g.puesto; }, get nivel() { return nivel(g); }, cargar: ayuda.cargar, drenar: (n) => { g.energia = Math.max(0, g.energia - n); } } satisfies PoderesVivos;
        j.guardia = (dano, empuje) => { const p = g.activo && (g.puesto || probando(g)) ? poderes[g.activo] : null; return p?.guardia ? Math.max(0, p.guardia(j, dano, empuje)) : dano; };
        if (oyendo !== j) { oyendo = j; j.eventos.on('jugador:herido', () => { if (g.activo === 'coloso' && g.puesto) ayuda.cargar(12); }); }
        if (typeof document === 'undefined') return;
        panel ??= new Panel();
        dibujo ??= new DibujoHilo();
        red ??= new DibujoRed();
        efectos ??= new Efectos();
        objetos ??= new Objetos();
        dibujo.ocultar(); efectos.vaciar(); objetos.vaciar();
        j.render.objetos.add(dibujo.objeto, red.objeto, efectos.objeto, objetos.objeto);
      },
      actualizar(j, dt) {
        const yo = j.jugador, ropa = ropaDe(j), pide = j.entrada.poder, salta = j.entrada.salta, libre = !yo.montura && !yo.volando && !yo.nadando;
        callado -= dt;
        if (ropa && ropa.trajes !== aMano) { ropa.trajes = aMano; mostrar(j); }
        if (j.creativo && !g.activo) g.activo = 'hilo';

        let baja = pide && !apretada;
        const sube = !pide && apretada;
        apretada = pide;
        if (baja && !puede(g) && !j.creativo) { baja = false; avisar('Todavía no tenés ningún poder. Preguntale a quien mande en un dominio o, en las islas, a la gente de los pueblos.'); }
        // Al usar un poder, el traje se pone solo.
        if (baja && !g.puesto && actual(g)?.titulo && g.activo) cambiar(j, g.activo);

        const lleva = g.puesto || probando(g), anda = !!g.activo && (lleva || j.creativo), p = g.activo ? poderes[g.activo] : null, f = g.activo && lleva ? FICHAS[g.activo] : null, furia = p?.furia ?? 0;
        yo.poder.golpe = (f?.golpe ?? 1) * (furia ? 1.6 : 1);
        yo.poder.aguante = (f?.aguante ?? 1) * (furia ? 0.6 : 1);
        yo.poder.caida = f?.caida ?? 1;

        if (baja && j.entrada.agacha && p?.maximo && libre) {
          baja = false;
          if (!j.creativo && g.maximo < LLENO) avisar(`El poder máximo está al ${Math.floor(g.maximo)} %. Se junta usando tus poderes.`);
          else if (p.maximo(j)) g.maximo = 0;
          else avisar('No hay nada que te ataque cerca: mejor guardalo.');
        }
        if (p && anda) p.actualizar(j, dt, { pide: pide && (baja || !j.entrada.agacha || p.ocupado), baja, sube, salta: salta && !saltaba, libre });
        saltaba = salta;
        if (!p?.ocupado) descansar(g, dt, yo.enSuelo || !libre);
        // Se elige con los pies en el piso, no en medio del aire. También si se cerró el juego justo antes.
        const e = actual(g);
        if (g.activo && e && e.prueba !== null && e.prueba >= FICHAS[g.activo].prueba && !p?.ocupado && (yo.enSuelo || !libre)) elegir(j, g.activo);

        efectos?.actualizar(dt);
        objetos?.cerrar();
        panel?.pintar(g, !lleva || j.creativo, tecla(j), p?.maximo ? { atajo: `${j.entrada.mapa.nombre('agacharse')}+${tecla(j)}`, furia } : null, g.activo ? MINIMO[g.activo] : 0, p?.cuenta);
      },
    });
  },
} satisfies Paquete;
