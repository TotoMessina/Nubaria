import type { Caido } from '../../motor/caidos';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { Albor } from './albor';
import { FiguraAlbor, FiguraPizpa, FiguraTopon } from './dibujo';
import { cariño, COMIDA_CIERVO, COMIDA_URRACA, CONFIA, Mansos, trinar, type Guardado } from './mansos';
import { Pizpa } from './pizpa';
import { Topon } from './topon';

const TOPONES = 2, CADA_TOPON = 14, DANO_TOPON = 3;
/** Segundos que algo tiene que estar tirado para tentar a una pizpa, y descanso entre visitas. */
const TIENTA = 8, CADA_PIZPA = 80;
/** Descanso entre visitas de una urraca a la que le convidaron. */
const VUELVE = 25;
/** Segundos entre un albor y el siguiente. */
const CADA_ALBOR = 170;
/** Hazañas que avisa: un jabalí vencido después de chocar, o que se pasó del borde, y un ciervo que se dejó tocar. */
export const BURLADO = 'criaturas:topon', ACARICIADO = 'criaturas:albor';

type Bicho<L, F> = { logica: L; figura: F; blanco: Golpeable; charla?: Interactuable };

/** Tres animales con su propio juego: el jabalí (topón) embiste, la urraca (pizpa) roba y al ciervo (albor) hay que acercarse despacio. A la urraca y al ciervo se los puede domesticar (ver mansos.ts). */
export default {
  id: 'criaturas',
  requiere: ['base'],
  instalar(r) {
    let topones: Bicho<Topon, FiguraTopon>[] = [], pizpa: Bicho<Pizpa, FiguraPizpa> | null = null, albor: Bicho<Albor, FiguraAlbor> | null = null;
    let esperaTopon = 0, esperaPizpa = 0, esperaAlbor = 0, oyendo = false, cargado = false;
    let vistos = new Set<string>(), tirado = new Map<Caido, number>();
    const mansos = new Mansos();
    /** Veces que la urraca comió lo que le dejaron. */
    let confianza = 0, guardado: Guardado | null = null;

    const poner = <L, F extends FiguraTopon | FiguraPizpa | FiguraAlbor>(j: Juego, b: Bicho<L, F>): Bicho<L, F> => {
      j.render.objetos.add(b.figura.objeto);
      j.golpeables.add(b.blanco);
      if (b.charla) j.interactuables.add(b.charla);
      return b;
    };
    const sacar = (j: Juego, b: Bicho<unknown, FiguraTopon | FiguraPizpa | FiguraAlbor>) => {
      j.render.objetos.remove(b.figura.objeto);
      b.figura.liberar();
      j.golpeables.delete(b.blanco);
      if (b.charla) j.interactuables.delete(b.charla);
    };
    /** Explica cada criatura una sola vez por partida. */
    /** El jabalí se avisa siempre: embiste. Los demás esperan a que haya calma. */
    const presentar = (j: Juego, cual: string, texto: string) => { if (vistos.has(cual)) return; if (cual === 'topon') j.avisar(texto, 7000); else if (!j.aconsejar(texto, 7000)) return; vistos.add(cual); };
    const regar = (j: Juego, [x, y, z]: Vec3, cosas: [id: string, cantidad: number][]) => cosas.filter(([id, k]) => k > 0 && r.existe(id)).forEach(([id, k], i) => {
      const a = i * 2.4 + Math.random();
      j.caidos.soltar(r.num(id), k, [x, y, z], [Math.cos(a) * 1.6, 3.5, Math.sin(a) * 1.6]);
    });
    const polvo = (j: Juego, [x, y, z]: Vec3, arriba: `#${string}`, lado: `#${string}`, n: number) => j.render.particulas.estallar([x - 0.5, y - 0.3, z - 0.5], { arriba, lado }, n);

    /** Un punto del suelo de una isla, a esa distancia de quien juega; null si no hubo suerte. */
    const suelo = (j: Juego, min: number, max: number): Vec3 | null => {
      const [px, , pz] = j.jugador.pos;
      for (let k = 0; k < 12; k++) {
        const a = Math.random() * Math.PI * 2, d = min + Math.random() * (max - min), x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d), y = j.mundo.cima(x, z);
        const isla = j.islas.find((i) => Math.hypot(i.x - x, i.z - z) < i.r * 1.2);
        if (y >= 0 && isla?.bioma && j.mundo.get(x, y, z) === r.num(isla.bioma.suelo.cima)) return [x + 0.5, y + 1, z + 0.5];
      }
      return null;
    };

    const nuevoTopon = (j: Juego, pos: Vec3) => {
      const t = new Topon(pos), b: Bicho<Topon, FiguraTopon> = {
        logica: t, figura: new FiguraTopon(),
        blanco: {
          nombre: 'Jabalí', radio: 0.8, hostil: true, centro: () => t.centro, atrapar: (s) => { t.cuerpo.preso = Math.max(t.cuerpo.preso, s); }, arrastrar: (x, z) => t.cuerpo.arrastrar(x, z), dormir: (s) => t.dormir(s), get dormido() { return t.cuerpo.dormido > 0; },
          alGolpear(juego, d, g) {
            if (!t.vida) return;
            const aturdido = t.animo === 'aturdido';
            t.golpear(g.dano, d, g.empuje, g.congela);
            polvo(juego, t.centro, '#5d4c3d', '#2b2019', t.vida ? (aturdido ? 14 : 7) : 32);
            sonar({ tono: aturdido ? 330 : 210, hasta: 110, dura: 0.12, onda: 'square', volumen: 0.05 });
            if (t.vida) return;
            sonar({ tono: 190, hasta: 45, dura: 0.6, onda: 'triangle', volumen: 0.13 });
            regar(juego, t.centro, [['hongos:turba', 3 + Math.floor(Math.random() * 3)], ['base:moneda', 3], ['cofres:engranaje', Math.random() < 0.1 ? 1 : 0]]);
            juego.eventos.emitir('criatura:vencida', { tipo: 'topon' });
            if (t.choco) juego.eventos.emitir('hazana', { id: BURLADO });
          },
        },
      };
      topones.push(poner(j, b));
    };
    const nuevaPizpa = (j: Juego, presa: Caido) => {
      const a = Math.random() * Math.PI * 2, p = new Pizpa([presa.pos[0] + Math.cos(a) * 16, presa.pos[1] + 9, presa.pos[2] + Math.sin(a) * 16], presa);
      pizpa = poner(j, {
        logica: p, figura: new FiguraPizpa(r.def(presa.num).arriba),
        blanco: {
          nombre: 'Urraca', radio: 0.6, centro: () => p.centro,
          alGolpear(juego) {
            const b = p.soltar();
            polvo(juego, p.centro, '#0e0f13', '#ece9e2', 12);
            sonar({ tono: 1400, hasta: 700, dura: 0.18, onda: 'triangle', volumen: 0.08 });
            if (!b) return;
            juego.caidos.soltar(b.num, b.cantidad, p.centro, [0, 2, 0]);
            regar(juego, p.centro, [['base:moneda', 3]]);
            juego.avisar('La urraca soltó lo que llevaba, y algo más.', 2500);
          },
        },
      });
    };
    const nuevoAlbor = (j: Juego, pos: Vec3) => {
      const a = new Albor(pos);
      albor = poner(j, {
        logica: a, figura: new FiguraAlbor(),
        blanco: { nombre: 'Ciervo', radio: 0.75, centro: () => a.centro, alGolpear: () => a.espantar() },
        charla: {
          get radio() { return a.tranquilo ? 0.9 : 0; }, centro: () => a.centro,
          get rotulo() { return convida(j) ? `Darle ${r.def(j.inventario.actual).nombre.toLowerCase()} al ciervo` : 'Acariciar al ciervo'; },
          get gesto() { return convida(j) ? 'da' : 'acaricia'; },
          alUsar(juego) {
            const c = a.centro;
            if (convida(juego)) {
              juego.inventario.gastar(juego.inventario.actual);
              a.comer();
              cariño(juego, c);
              sonar({ tono: 220, hasta: 160, dura: 0.12, onda: 'triangle', volumen: 0.08 });
              if (a.comidas < CONFIA) return juego.avisar(`El ciervo come de tu mano (${a.comidas} de ${CONFIA}). No te pares.`, 3000);
              [523, 659, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.07, demora: i * 0.11 }));
              sacar(juego, albor!);
              albor = null;
              esperaAlbor = CADA_ALBOR * 2;
              mansos.sumarCiervo(juego, a.cuerpo.pos);
              juego.eventos.emitir('hazana', { id: ACARICIADO });
              return juego.avisar('¡El ciervo ya es tu amigo! Clic derecho para montarlo; agachado, para que te espere o te siga.', 8000);
            }
            [523, 659, 784, 988, 1319].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.07, demora: i * 0.11 }));
            regar(juego, c, [['cofres:engranaje', 1], ['base:moneda', 20], ['jardin:compota', 1], ['base:lampara', 2]]);
            juego.curar(juego.salud.max);
            juego.avisar('El ciervo te apoya el hocico en la mano y se va al trote. Donde pastaba había algo enterrado.' + (mansos.ciervo ? '' : ' Con arándanos en la mano, quizás se quede.'), 6000);
            juego.eventos.emitir('hazana', { id: ACARICIADO });
            a.despedir(juego.jugador.pos);
          },
        },
      });
    };

    const convida = (j: Juego) => { const n = j.inventario.actual; return !mansos.ciervo && j.inventario.cuenta(n) > 0 && COMIDA_CIERVO.includes(r.def(n).id); };

    r.lugar({ id: 'criaturas', lista: () => [
      ...(mansos.ciervo && !mansos.ciervo.montado ? [{ id: 'ciervo', nombre: 'Tu ciervo', pos: mansos.ciervo.cuerpo.pos, signo: 'animal', color: '#e0b48a', propio: true } as const] : []),
      ...(mansos.urraca?.quieta ? [{ id: 'urraca', nombre: 'Tu urraca', pos: mansos.urraca.pos, signo: 'animal', color: '#cfe0f0', propio: true } as const] : []),
    ] });
    r.ficha(
      { id: 'jabali', capitulo: 'Animales', nombre: 'Jabalí', detalle: 'Embiste derecho. Esquivalo cerca de una pared o de un borde.', pista: 'Aparece de noche, en suelo firme, y no es amable.', figura: () => new FiguraTopon().objeto },
      { id: 'urraca', capitulo: 'Animales', nombre: 'Urraca', detalle: 'Se lleva lo que queda tirado. Si le dejás comida varias veces, se vuelve tu amiga.', pista: 'Dejá algo en el piso un rato y vigilalo.', figura: () => new FiguraPizpa('#cbbf9a').objeto, lejos: 20 },
      { id: 'ciervo', capitulo: 'Animales', nombre: 'Ciervo', detalle: 'Hay que acercarse agachado. Si come de tu mano, se deja montar.', pista: 'Es muy tímido y viene de día, de vez en cuando. Agachate y tené paciencia.', figura: () => new FiguraAlbor().objeto, lejos: 26 },
    );
    r.sistema({
      id: 'criaturas',
      // La urraca que te sigue y el ciervo montado van con vos; los que esperan, esperan allá.
      viaja(d, alla, pos) {
        type G = { vistos: string[]; confianza: number } & Guardado;
        const mio = d as G, suyo = alla as G | undefined, cerca = <T extends { pos: Vec3 }>(x: T): T => ({ ...x, pos: [...pos] });
        return { ...mio, urraca: mio.urraca && !mio.urraca.quieta ? cerca(mio.urraca) : suyo?.urraca?.quieta ? suyo.urraca : null, ciervo: suyo?.ciervo ?? null };
      },
      guardar: (j) => ({ vistos: [...vistos], confianza, ...mansos.guardar(j) }),
      cargar(_, datos) {
        // Las primeras partidas guardaban sólo la lista de vistos.
        const d = Array.isArray(datos) ? { vistos: datos as string[] } : (datos as { vistos: string[]; confianza?: number } & Guardado);
        vistos = new Set(d.vistos);
        confianza = 'confianza' in d ? d.confianza ?? 0 : 0;
        guardado = 'ciervo' in d ? d : null;
        cargado = true;
      },
      iniciar(j) {
        if (!cargado) { vistos = new Set(); confianza = 0; guardado = null; }
        cargado = false;
        mansos.iniciar(j, guardado);
        topones = []; pizpa = null; albor = null; tirado = new Map();
        esperaTopon = CADA_TOPON; esperaPizpa = 20; esperaAlbor = 45 + Math.random() * 60;
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('jugador:reaparece', () => { for (const t of topones) t.logica.seVa = true; esperaTopon = CADA_TOPON * 2; });
      },
      actualizar(j, dt) {
        const { pos, agachado, vel } = j.jugador, m = j.mundo, noche = j.esNoche && !j.nocheEnCalma;

        mansos.actualizar(j, dt);

        /* Topones: de noche, por el suelo y lejos de la luz. */
        if (noche && topones.length < TOPONES + Math.min(3, j.distancia) && (esperaTopon -= dt) <= 0) {
          const p = suelo(j, 13, 22);
          esperaTopon = p ? CADA_TOPON * (1 + Math.random()) : 2;
          if (p && !m.luzFuerte(p, 2)) nuevoTopon(j, p);
        }
        const aSalvo = topones.length > 0 && !!m.luzFuerte(pos);
        topones = topones.filter((b) => {
          const t = b.logica;
          if (!noche) t.seVa = true;
          const s = t.vida ? t.actualizar(m, { pos, aSalvo }, dt) : 'seVa';
          b.figura.actualizar(t, dt);
          if (s === 'avisa') {
            presentar(j, 'topon', 'Un jabalí. Embiste derecho: esquivalo y hacelo chocar contra algo, o que se pase del borde.');
            [0, 0.28, 0.56].forEach((demora) => sonar({ tono: 95, hasta: 60, dura: 0.14, onda: 'triangle', volumen: 0.14, demora }));
          } else if (s === 'embiste') sonar({ tono: 120, hasta: 260, dura: 0.5, onda: 'sawtooth', volumen: 0.05 });
          else if (s === 'choca') {
            polvo(j, t.centro, '#8d8c99', '#7d6047', 26);
            sonar({ tono: 160, hasta: 40, dura: 0.35, onda: 'square', volumen: 0.09 });
          } else if (s === 'golpea') {
            const [x, z] = [Math.sin(t.cuerpo.rumbo), Math.cos(t.cuerpo.rumbo)];
            j.herir(DANO_TOPON, 'Un jabalí te pasó por encima.', { empuje: [x * 9, 6, z * 9] });
          } else if (s) {
            if (s === 'cae') { sonar({ tono: 400, hasta: 70, dura: 0.9, volumen: 0.07 }); j.eventos.emitir('hazana', { id: BURLADO }); }
            else if (t.vida) polvo(j, t.centro, '#5d4c3d', '#2b2019', 18);
            sacar(j, b);
            return false;
          }
          return true;
        });

        /* Pizpa: la tienta lo que lleva un rato en el piso. Nunca roba herramientas ni lo que sale de los cofres. */
        esperaPizpa -= dt;
        for (const c of tirado.keys()) if (!j.caidos.lista.has(c)) tirado.delete(c);
        if (!pizpa) {
          let presa: Caido | null = null;
          for (const c of j.caidos.lista) {
            const b = r.def(c.num), d = Math.hypot(...c.pos.map((v, i) => v - pos[i]!));
            if (!c.apoyado || b.herramienta || b.id.startsWith('cofres:')) continue;
            const t = (tirado.get(c) ?? 0) + dt;
            tirado.set(c, t);
            if (t > TIENTA && d > 5 && d < 26 && (!presa || COMIDA_URRACA.includes(b.id))) presa = c;
          }
          // Con una urraca amiga no se acerca ninguna ladrona.
          if (presa && !mansos.urraca && esperaPizpa <= 0) nuevaPizpa(j, presa);
        } else {
          const p = pizpa.logica, s = p.actualizar(m, j.caidos, pos, dt);
          pizpa.figura.actualizar(p, dt);
          if (s === 'roba' && COMIDA_URRACA.includes(r.def(p.botin!.num).id)) {
            p.soltar();
            p.comio = true;
            cariño(j, p.centro);
            trinar();
            if (++confianza >= CONFIA) {
              sacar(j, pizpa);
              pizpa = null;
              mansos.sumarUrraca(j, p.pos);
              j.avisar('¡La urraca ya es tu amiga! Te trae lo que queda tirado lejos, a veces un regalo, y espanta a las ladronas.', 8000);
            } else j.avisar(`La urraca se comió lo que le dejaste (${confianza} de ${CONFIA}). Va a volver por más.`, 4500);
          } else if (s === 'roba') {
            presentar(j, 'pizpa', 'Una urraca te roba lo que dejaste tirado. Corré y pegale para que lo suelte. Si le dejás arándanos en el piso, quizás se haga amiga.');
            [1500, 1900, 1650].forEach((tono, i) => sonar({ tono, hasta: tono * 1.25, dura: 0.07, onda: 'triangle', volumen: 0.07, demora: i * 0.09 }));
          } else if (s === 'asusta') sonar({ tono: 1700, hasta: 1200, dura: 0.12, onda: 'triangle', volumen: 0.05 });
          else if (s === 'escapa') j.avisar('La urraca se escapó con lo que robó.', 2500);
          else if (s === 'seFue') { sacar(j, pizpa); pizpa = null; esperaPizpa = p.comio ? VUELVE : CADA_PIZPA * (0.7 + Math.random() * 0.8); }
        }

        /* Albor: de día, de a uno y de vez en cuando. */
        if (!albor) {
          if (!j.esNoche && (esperaAlbor -= dt) <= 0) {
            const p = suelo(j, 18, 32);
            if (p) nuevoAlbor(j, p); else esperaAlbor = 3;
          }
        } else {
          const a = albor.logica, c = a.centro, d = Math.hypot(...c.map((v, i) => v - pos[i]!));
          const s = j.esNoche ? 'seVa' : a.actualizar(m, { pos, agachado, rapidez: Math.hypot(vel[0], vel[2]) }, dt);
          albor.figura.actualizar(a, dt);
          if (d < 24) presentar(j, 'albor', 'Hay un ciervo cerca. Si te ve de pie se asusta: agachate y acercate despacio. Si llevás arándanos en la mano, convidale.');
          if (s === 'asusta') sonar({ tono: 900, hasta: 1300, dura: 0.15, volumen: 0.05 });
          else if (s === 'seVa') {
            polvo(j, c, '#a98f6a', '#8a5a35', 14);
            sacar(j, albor);
            albor = null;
            esperaAlbor = CADA_ALBOR * (1 + Math.random());
          }
        }
      },
    });
  },
} satisfies Paquete;
