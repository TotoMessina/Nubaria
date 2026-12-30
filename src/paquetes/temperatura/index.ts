import { fisicoDe } from '../fisico/vivo';
import { ropaDe } from '../ropa/viva';
import type { Juego } from '../../motor/juego';
import { rayo } from '../../motor/fisica';
import { sonar } from '../../motor/sonido';
import type { Isla, Paquete, Vec3 } from '../../motor/tipos';
import { alturaEn } from '../altura/lugares';
import { cambiarPor } from '../liquidos/mano';
import { ARMADURAS } from '../supervivencia/modelos';
import { CALOR, cambia, Cuerpo, DEJA, grados, REFRESCA, ropa, type Ayuda } from './cuerpo';
import * as M from './modelos';
import './temperatura.css';

const VACIA = 'temperatura:cantimplora', MATE = 'temperatura:mate', FAROL = 'altura:farol', LAVA = 'liquidos:lava', AGUA = 'liquidos:agua';
const conTragos = (n: number) => (n ? `${VACIA}-${n}` : VACIA) as `${string}:${string}`;
const TRAGOS = 4;
/** Lo que da calor si está cerca, a cuántos bloques, y lo que refresca. */
const CALIENTAN = ['muebles:hogar', 'altura:fogata', FAROL, LAVA, 'ciudades:fuego-eterno', 'ciudades:fogon', 'ciudades:brasa'], CERCA = 4;
const REFRESCAN = ['escarcha:hielo', 'escarcha:nieve'], AL_LADO = 2;
/** Lo que se come caliente. */
const CALIENTES = [MATE, 'cocina:sopa-calabaza', 'cocina:guiso-verduras', 'cocina:cazuela', 'pesca:guiso'];
/** Grados donde no hay isla, y lo que cambia cada época. */
const AIRE = 18, EPOCA: Record<string, number> = { primavera: 0, verano: 7, otono: -3, invierno: -11 };
/** Segundos que dura lo que se tomó y lo que se tarda en secarse, y cuánto saca de golpe un trago. */
const DURA = 90, SECA = 30, TRAGO = 0.45;
/** Entre cuántos bloques para arriba y cuántos llenos cuentan como estar bajo tierra. */
const ARRIBA = 14, TAPADO = 6;
const ALCANCE = 5.5;

interface Guardado { nivel: number; fresco: number; tibio: number; vistos: string[] }
const nuevo = (): Guardado => ({ nivel: 0, fresco: 0, tibio: 0, vistos: [] });
/** Lo que se comparte con otros paquetes, en `juego.datos.temperatura`. */
export interface TemperaturaViva { readonly grados: number; reponer(): void }

/** La isla donde está, aunque sea en lo alto de una montaña. En una tierra grande, la comarca. */
const lugar = (islas: readonly Isla[], [x, y, z]: Readonly<Vec3>): Isla | undefined =>
  islas.filter((i) => i.bioma && Math.hypot(i.x - x, i.z - z) < i.r * 1.1 && y > i.y - 40 && y < i.y + 60).sort((a, b) => a.r - b.r)[0];

/** Frío y calor: cuántos grados hay, qué le hacen al cuerpo y con qué se aguantan. */
export default {
  id: 'temperatura',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    let g = nuevo(), cargado = false, cuerpo = new Cuerpo(), t = AIRE, reloj = 0, mojado = 0, oyendo = false, juego: Juego | null = null, frio: HTMLElement | null = null, calor: HTMLElement | null = null;
    let cerca = { fuego: false, lava: false, hielo: false, techo: false, sombra: false, hondo: false, abrigo: 0, ligero: 0 };
    const contar = (j: Juego, cual: string, texto: string) => { if (g.vistos.includes(cual)) return; g.vistos.push(cual); j.avisar(texto, 8000); };
    const enMano = (j: Juego) => { const n = j.inventario.actual; return n && j.inventario.cuenta(n) > 0 ? r.def(n).id : ''; };
    const nums = (ids: readonly string[]) => new Set(ids.filter((id) => r.existe(id)).map((id) => r.num(id)));
    const tragar = () => [0, 0.14, 0.28].forEach((demora, i) => sonar({ tono: 300 + i * 40, hasta: 190, dura: 0.09, onda: 'sine', volumen: 0.09, demora }));
    const pintar = (j: Juego) => {
      if (frio) frio.style.opacity = j.creativo ? '0' : (Math.max(0, -cuerpo.nivel) ** 1.6 * 0.9).toFixed(2);
      if (calor) calor.style.opacity = j.creativo ? '0' : (Math.max(0, cuerpo.nivel) ** 1.6 * 0.85).toFixed(2);
    };

    /* ---- Con qué se aguanta el calor ---- */
    const prenda = (id: keyof typeof REFRESCA & `${string}:${string}`, nombre: string, lugar: 'cabeza' | 'torso' | 'pies', color: `#${string}`, borde: `#${string}`, miniatura: () => ReturnType<typeof M.sombrero>) =>
      r.bloque({ id, nombre, arriba: color, lado: borde, colocable: false, miniatura, detalle: `Puesto, saca el ${Math.round(REFRESCA[id]! * 100)} % del calor`, equipo: { lugar, defensa: 0, usos: 160 } });
    prenda('temperatura:sombrero', 'Sombrero de paja', 'cabeza', '#dcb95f', '#b4533c', M.sombrero);
    prenda('temperatura:camisa', 'Camisa liviana', 'torso', '#f1ead8', '#8fb7c9', () => ARMADURAS.torso('#f1ead8', '#8fb7c9'));
    prenda('temperatura:sandalias', 'Sandalias', 'pies', '#b98a5a', '#7a5236', () => ARMADURAS.pies('#b98a5a', '#7a5236'));
    r.recetaSiHay({ da: 'temperatura:sombrero', cantidad: 1, pide: { 'jardin:trigo': 4, 'base:nubita': 1 } });
    r.receta({ da: 'temperatura:camisa', cantidad: 1, pide: { 'base:nubita': 6 } });
    r.receta({ da: 'temperatura:sandalias', cantidad: 1, pide: { 'base:tabla': 2, 'base:nubita': 2 } });

    /** Lo que se toca del agua que se tiene adelante, si alcanza. */
    const hayAgua = (j: Juego) => { const a = rayo(j.mundo, j.jugador.ojos, j.jugador.mirada, ALCANCE, false, true); return !!a && j.mundo.liquido(...a.pos)?.def.id === AGUA; };
    const llenar = (j: Juego) => { cambiarPor(j, conTragos(TRAGOS)); sonar({ tono: 420, hasta: 760, dura: 0.35, onda: 'sine', volumen: 0.08 }); return true; };
    r.bloque({
      id: VACIA, nombre: 'Cantimplora vacía', utensilio: true, arriba: '#7a5236', lado: '#5a3a26', miniatura: () => M.cantimplora(), detalle: 'Clic derecho mirando el agua para llenarla',
      enMano(j) { if (hayAgua(j)) return llenar(j); j.avisar('Apuntá al agua para llenarla.', 1800); return false; },
    });
    for (let n = 1; n <= TRAGOS; n++) r.bloque({
      id: conTragos(n), nombre: 'Cantimplora con agua', utensilio: true, arriba: '#2f7f9a', lado: '#7a5236', miniatura: () => M.cantimplora('#4fb4d6'),
      detalle: `Te refresca. ${n === 1 ? 'Queda un trago' : `Quedan ${n} tragos`}`,
      enMano(j) {
        if (n < TRAGOS && hayAgua(j)) return llenar(j);
        if (cuerpo.nivel <= 0 && t <= CALOR) { j.avisar('No tenés calor: guardala para después.', 1800); return false; }
        cuerpo.nivel = Math.max(Math.min(0, cuerpo.nivel), cuerpo.nivel - TRAGO);
        g.fresco = DURA;
        cambiarPor(j, conTragos(n - 1));
        j.render.gesto('come');
        tragar(); pintar(j);
        return true;
      },
    });
    r.receta({ da: VACIA, cantidad: 1, pide: { 'base:tabla': 3, 'base:nubita': 1 } });

    r.bloque({
      id: MATE, nombre: 'Mate', arriba: '#9a5f34', lado: '#6f8f3a', miniatura: M.mate, detalle: 'Bien caliente: saca el frío y lo frena un rato',
      enMano(j) { j.render.gesto('come'); tragar(); return true; },
    });
    r.recetaSiHay({ da: MATE, cantidad: 3, pide: { 'jardin:calabaza': 1, 'base:fronda': 3 } });

    /* ---- Lo que se ve ---- */
    const parte = (nombre: 'frío' | 'calor', signo: number, color: `#${string}`) => r.contador({ id: nombre === 'frío' ? 'frio' : 'calor', etiqueta: nombre, color, valor: (j) => (j.creativo || cuerpo.nivel * signo < 0.08 ? '' : `${Math.round(cuerpo.nivel * signo * 100)} %`) });
    parte('frío', -1, '#a9d8ff');
    parte('calor', 1, '#ff9a5c');
    r.ficha(
      { id: 'temperatura:frio', capitulo: 'Viajes', nombre: 'El frío', objeto: r.existe('altura:abrigo') ? 'altura:abrigo' : MATE, detalle: 'De noche, en invierno, en la nieve y en lo alto. Ayudan el fuego, un techo, la ropa de lana, el mate y las sopas. Estar mojado lo empeora.', pista: 'Se siente en la Isla Escarcha y en lo alto de las montañas.' },
      { id: 'temperatura:calor', capitulo: 'Viajes', nombre: 'El calor', objeto: 'temperatura:sombrero', detalle: 'En verano al mediodía, en la arena, entre volcanes y cerca de la lava. Ayudan la sombra, el agua, la ropa liviana y la cantimplora. La lana y la armadura lo empeoran.', pista: 'Se siente en verano, con una ola de calor.' },
    );

    /** Lo que hay alrededor. Es lo más caro, así que se mira dos veces por segundo. */
    const mirar = (j: Juego): void => {
      const m = j.mundo, [x, y, z] = j.jugador.pos.map(Math.floor) as Vec3, quema = nums(CALIENTAN), enfria = nums(REFRESCAN), lava = r.existe(LAVA) ? r.num(LAVA) : -1;
      let fuego = enMano(j) === FAROL, hayLava = false, hielo = false, techo = false, llenos = 0;
      for (let b = -2; b <= 3; b++) for (let c = -CERCA; c <= CERCA; c++) for (let a = -CERCA; a <= CERCA; a++) {
        const n = m.get(x + a, y + b, z + c);
        if (!n) continue;
        if (quema.has(n)) fuego = true;
        if (n === lava) hayLava = true;
        // El suelo nevado no cuenta: refresca lo que se tiene al lado.
        if (b >= 0 && Math.abs(a) <= AL_LADO && Math.abs(c) <= AL_LADO && enfria.has(n)) hielo = true;
      }
      for (let h = 2; h < ARRIBA; h++) if (m.solido(x, y + h, z)) { llenos++; if (h < 9) techo = true; }
      cerca = { fuego, lava: hayLava, hielo, techo, sombra: m.dentro(x, 0, z) && y < m.techo[m.columna(x, z)]!, hondo: llenos >= TAPADO, ...ropa([...j.inventario.puesto.filter(Boolean).map((n) => r.def(n!).id), ...(ropaDe(j)?.puestas() ?? [])]) };
      cerca.abrigo = Math.min(0.9, cerca.abrigo + (fisicoDe(j)?.ayuda.abrigo ?? 0));
    };
    const medir = (j: Juego): number => {
      const u = j.jugador, corre = u.enSuelo && Math.hypot(u.vel[0], u.vel[2]) > 6.2, comun = { corre, mojado: mojado > 0, lava: cerca.lava };
      // Allá no hay días ni épocas.
      if (j.dimension) return grados({ base: j.dimension.grados ?? AIRE, epoca: 0, clima: 0, hora: 0, cae: 0, viento: 0, alto: 0, techo: false, sombra: true, hondo: false, ...comun });
      const clima = j.datos.clima as { grados: number; viento: number } | undefined, epoca = EPOCA[(j.datos.estacion as { actual?: string } | undefined)?.actual ?? ''] ?? 0;
      return grados({ base: lugar(j.islas, u.pos)?.bioma?.grados ?? AIRE, epoca, clima: clima?.grados ?? 0, hora: j.hora, cae: j.lluvia, viento: clima?.viento ?? 0, alto: alturaEn(j.islas, u.pos), techo: cerca.techo, sombra: cerca.sombra, hondo: cerca.hondo, ...comun });
    };

    r.sistema({
      id: 'temperatura',
      viaja: true,
      guardar: (): Guardado => ({ ...g, nivel: cuerpo.nivel }),
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        juego = j;
        cuerpo = new Cuerpo(); cuerpo.nivel = g.nivel;
        reloj = mojado = 0;
        mirar(j);
        t = medir(j);
        j.jugador.temple = 1;
        j.datos.temperatura = { get grados() { return t; }, reponer() { cuerpo.nivel = 0; pintar(j); } } satisfies TemperaturaViva;
        if (!oyendo) {
          oyendo = true;
          j.eventos.on('jugador:reaparece', () => { cuerpo.nivel = 0; g.fresco = g.tibio = mojado = 0; if (juego) { juego.jugador.temple = 1; pintar(juego); } });
          j.eventos.on('objeto:usar', ({ bloque }) => {
            if (!CALIENTES.includes(bloque.id)) return;
            g.tibio = DURA;
            cuerpo.nivel = Math.min(Math.max(0, cuerpo.nivel), cuerpo.nivel + TRAGO);
            if (juego) pintar(juego);
          });
        }
        if (typeof document === 'undefined') return;
        const hud = document.getElementById('hud')!, velo = (id: string) => { const d = document.createElement('div'); d.id = id; hud.prepend(d); return d; };
        frio ??= velo('escarcha');
        calor ??= velo('bochorno');
        pintar(j);
      },
      actualizar(j, dt) {
        const u = j.jugador, enAgua = !!u.mojado && !u.mojado.def.quema;
        mojado = enAgua ? SECA : Math.max(0, mojado - dt * (cerca.fuego ? 4 : 1));
        g.fresco = Math.max(0, g.fresco - dt);
        g.tibio = Math.max(0, g.tibio - dt);
        const mira = (reloj -= dt) <= 0;
        if (mira) { reloj = 0.5; mirar(j); pintar(j); }
        // De a poco: entrar a la sombra o salir de una cueva no cambia todo de golpe.
        t += (medir(j) - t) * (1 - Math.exp(-dt / 1.5));
        if (j.creativo) { cuerpo.nivel = 0; u.temple = 1; return; }

        const ayuda: Ayuda = { fuego: cerca.fuego, refresca: enAgua || cerca.hielo, abrigo: cerca.abrigo, ligero: cerca.ligero, tibio: g.tibio > 0, fresco: g.fresco > 0 };
        const pasa = cuerpo.actualizar(t, ayuda, dt);
        u.temple = cuerpo.temple;
        if (mira && Math.abs(cuerpo.nivel) > 0.12 && cambia(cuerpo.nivel, t, ayuda) * cuerpo.nivel > 0) {
          if (cuerpo.nivel < 0) contar(j, 'frio', 'Te está dando frío. Acercate a un fuego, metete bajo techo o abrigate con lana. Si llega al 100 % te lastima.');
          else contar(j, 'calor', 'Te está dando calor. Buscá sombra o agua, sacate lo abrigado y llevá una cantimplora. Si llega al 100 % te lastima.');
        }
        if (pasa === 'tirita') { j.avisar('Estás tiritando: caminás y picás más lento. Buscá fuego o techo.', 4500); [0, 0.09, 0.18, 0.27].forEach((demora) => sonar({ tono: 1500, hasta: 1300, dura: 0.03, onda: 'square', volumen: 0.03, demora })); }
        else if (pasa === 'suda') { j.avisar('Estás agobiado por el calor: caminás y picás más lento. Buscá sombra o agua.', 4500); [0, 0.45].forEach((demora) => sonar({ tono: 240, hasta: 150, dura: 0.35, onda: 'sine', volumen: 0.07, demora })); }
        else if (pasa && j.salud.vida > DEJA) j.herir(1, pasa === 'congela' ? 'Te congelaste.' : 'Te insolaste.', { siempre: true });
      },
    });
  },
} satisfies Paquete;
