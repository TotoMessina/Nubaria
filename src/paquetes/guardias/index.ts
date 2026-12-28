import type * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import type { Ciudad } from '../ciudades/tipos';
import { bandosDe } from '../bandos/reglas';
import { famaDe } from '../fama/reglas';
import { ciudadesDe } from '../propiedades/catalogo';
import { alcanzar, celdaDe } from '../pueblo/caminos';
import { ropaDe } from '../ropa/viva';
import { pueblosVecinos } from '../vecindad/extension';
import { claveDe } from '../vecindad/trazado';
import { Estrellas, monton } from './dibujo';
import { Guardia } from './guardia';
import { AFUERA, AGACHADO, CORREN, creen, CUANTOS, ESCONDERSE, HOJAS, libre, llama, MAX, multaDe, nuevo, perder, type Guardado, type GuardiasVivos } from './reglas';

const MONEDA = 'base:moneda', AZUL = '#7fb4d0';
/** Metros a los que ven, a los que alcanzan y a los que frenan, y segundos pegado para que lo agarren. */
const VEN = 20, ALCANZA = 1.7, FRENAN = 1.4, AGARRAN = 0.45;
/** A cuántos metros salen, hasta dónde llega la ciudad y a cuántos dejan de seguirlo. */
const SALEN = [11, 19] as const, CIUDAD = 60, LEJOS = 42;
/** Celdas que se miran para llegar, y cada cuántos segundos. */
const BUSCA = 2600, CADA = 0.45;
/** Bloques por segundo desde los que un vehículo asusta, y a cuántos metros. */
const RAPIDO = 6.5, ROZA = 1.35;
/** Segundos de calma después de arreglar las cosas, y los que tardan en irse. */
const CALMA = 15, SE_VAN = 7;
/** Segundos que tardan en llegar, antes de que esconderse empiece a contar. */
const LLEGAN = 8;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const monedas = (n: number) => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;

/** La guardia de las ciudades: si se rompe algo o se asusta a la gente, salen a buscarlo. Nunca lastiman. */
export default {
  id: 'guardias',
  requiere: ['base'],
  instalar(r) {
    let g = nuevo(), cargado = false, oyendo = false, antes = 0, juego: Juego | null = null, hud: Estrellas | null = null;
    let tropa: Guardia[] = [], visto: Vec3 = [0, 0, 0], escondido = 0, espera = 0, pegado = 0, calma = 0, seVan = 0, susto = 0, ropa = '', charla = false, faltan = 0;
    let obra = new Map<number, string>(), armada: unknown = null;
    const montones = new Map<string, { malla: THREE.Mesh; charla: Interactuable }>(), alAtrapar = new Set<() => string>();
    const ciudad = (j: Juego, clave = g.ciudad): Ciudad | undefined => ciudadesDe(j).find((c) => c.clave === clave);
    const vecino = (clave: string) => pueblosVecinos.lista().find((v) => claveDe(v.t) === clave);
    const puesta = (j: Juego) => ropaDe(j)?.puestas().join() ?? '';
    const listo = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };

    const soltar = (): void => { for (const x of tropa) x.liberar(); tropa = []; seVan = faltan = 0; };
    /** Se terminó: los que quedan a la vista se vuelven caminando. */
    const dejar = (j: Juego): void => { g.estrellas = 0; escondido = pegado = faltan = 0; seVan = SE_VAN; for (const x of tropa) x.a.ruta = []; listo(j); };
    const alerta = (j: Juego, clave: string, n: number, dice: string, desde: readonly Vec3[] = []): void => {
      const c = ciudad(j, clave);
      if (j.creativo || !c || calma > 0 || !n) return;
      if (n === 1 && !g.estrellas && bandosDe(j)?.perdona()) { calma = CALMA; return j.avisar(`${dice} Pero la guardia te conoce, y por hoy no vio nada.`, 5000); }
      if (g.ciudad !== clave || seVan) soltar();
      const era = g.estrellas;
      g.estrellas = Math.min(MAX, Math.max(era, n)); g.ciudad = clave;
      escondido = -LLEGAN; visto = [...j.jugador.pos]; ropa = puesta(j);
      for (const p of desde.slice(0, CUANTOS[g.estrellas]! - tropa.length)) tropa.push(new Guardia(j, c, 40 + tropa.length * 7, p));
      faltan = CUANTOS[g.estrellas]! - tropa.length;
      if (g.estrellas === era) return;
      j.avisar(era ? dice : `${dice} ¡Escondete, o corré!`, 5000);
      [587, 440, 587, 440].forEach((tono, i) => sonar({ tono, dura: 0.16, onda: 'square', volumen: 0.045, demora: i * 0.17 }));
      listo(j);
    };

    /** Una travesura de más. Si la guardia la deja pasar, tampoco se enteran los demás. */
    const lio = (j: Juego, clave: string, dice: string): void => { const era = g.estrellas; alerta(j, clave, era + 1, dice); if (g.estrellas > era) bandosDe(j)?.hecho('lio'); };

    /** De a uno, por donde no los vea quien juega. */
    const salir = (j: Juego, c: Ciudad): void => {
      const { pos, ojos } = j.jugador, de = celdaDe(j.mundo, pos) ?? celdaDe(j.mundo, [c.centro[0] + 2.5, c.centro[1], c.centro[2] + 0.5]);
      faltan--;
      if (!de) return;
      const l = alcanzar(j.mundo, de, BUSCA).lugares.filter((p) => { const d = plano(p, pos); return d > SALEN[0] && d < SALEN[1]; }), al = () => l[Math.floor(Math.random() * l.length)];
      let mejor = al();
      for (let i = 0; i < 12 && mejor && libre(j.mundo, [ojos[0], ojos[1] - 1.55, ojos[2]], mejor); i++) mejor = al();
      if (mejor) tropa.push(new Guardia(j, c, 40 + tropa.length * 7, [mejor[0] + 0.5, mejor[1], mejor[2] + 0.5]));
    };

    /* ---- Cuando lo alcanzan ---- */
    const barrendero = (j: Juego, clave: string, n: number): void => {
      const c = ciudad(j, clave);
      if (!c) return;
      const de = celdaDe(j.mundo, [c.centro[0] + 2.5, c.centro[1], c.centro[2] + 0.5]) ?? celdaDe(j.mundo, j.jugador.pos), l = de ? alcanzar(j.mundo, de, 500).lugares.filter((p) => plano(p, c.centro) < 14 && plano(p, c.centro) > 2) : [];
      g.barrer = [];
      for (let i = 0; i < 200 && g.barrer.length < n * HOJAS && l.length; i++) { const p = l[Math.floor(Math.random() * l.length)]!; if (!g.barrer.some((q) => plano(p, q) < 3)) g.barrer.push([...p]); }
      g.deuda = g.barrer.length ? clave : '';
    };
    const atrapar = (j: Juego, x: Guardia): void => {
      const n = g.estrellas, clave = g.ciudad, multa = Math.ceil(multaDe(n, j.inventario.cuentaDe(MONEDA)) * ((bandosDe(j)?.nivel('corona') ?? 0) >= 2 ? 0.5 : 1)), algo = [...alAtrapar].map((f) => f()).filter(Boolean), suerte = algo.length ? 0 : creen(n, famaDe(j)?.nivel ?? 0);
      const cerrar = (dice: string): void => { charla = false; calma = CALMA; dejar(j); j.avisar(dice, 5000); };
      charla = true;
      for (const y of tropa) { y.a.ruta = []; y.mirar(j.jugador.pos); }
      x.reaccionar('niega');
      j.hablar({
        nombre: 'La guardia', oficio: vecino(clave)?.t.nombre ?? '', color: AZUL,
        parrafos: ['«Hasta acá llegaste. Respirá, que nadie te va a hacer nada.»', ...algo, multa ? `«Son ${monedas(multa)} de multa, o barrés la plaza.»` : '«No llevás casi nada encima. Con barrer la plaza estamos a mano.»'],
        opciones: [
          ...(multa ? [{ texto: `Pagar ${monedas(multa)}`, accion: () => { if (j.inventario.gastar(r.num(MONEDA), multa)) { bandosDe(j)?.hecho('multa'); cerrar('«Listo. Y con cuidado, ¿eh?»'); } } }] : []),
          { texto: `Barrer la plaza (${n * HOJAS} montones de hojas)`, accion: () => { barrendero(j, clave, n); cerrar(g.barrer.length ? '«La escoba está allá. Antes de que amanezca, por favor.»' : '«Hoy ya está todo barrido. Andá, andá.»'); } },
          ...(suerte ? [{ texto: '«Fue sin querer, de verdad»', accion: () => {
            if (Math.random() < suerte) { x.reaccionar('rie'); return cerrar('«Bueno, te creo. Por esta vez.»'); }
            x.reaccionar('niega'); barrendero(j, clave, n);
            cerrar(g.barrer.length ? '«Eso dicen todos. Tomá la escoba.»' : '«Eso dicen todos. Que no se repita.»');
          } }] : []),
        ],
      });
    };

    const barrer = (j: Juego): void => {
      for (const [k, m] of montones) if (!g.barrer.some((p) => p.join() === k)) { m.malla.removeFromParent(); j.interactuables.delete(m.charla); montones.delete(k); }
      for (const p of g.barrer) {
        const k = p.join();
        if (montones.has(k)) continue;
        const malla = monton(p), centro: Vec3 = [p[0] + 0.5, p[1] + 0.2, p[2] + 0.5];
        const q: Interactuable = { radio: 0.5, nombre: 'Hojas secas', rotulo: 'Barrer', centro: () => centro, alUsar: (juego) => {
          g.barrer = g.barrer.filter((o) => o.join() !== k);
          juego.render.particulas.estallar([p[0], p[1], p[2]], { arriba: '#d99a3a', lado: '#a4502a' }, 16);
          sonar({ tono: 700, hasta: 300, dura: 0.2, onda: 'triangle', volumen: 0.06 });
          if (!g.barrer.length) { vecino(g.deuda)?.querer(juego, 2); bandosDe(juego)?.hecho('barrer'); g.deuda = ''; juego.avisar('La plaza quedó impecable. Están a mano.', 4000); }
          listo(juego);
        } };
        j.render.objetos.add(malla); j.interactuables.add(q); montones.set(k, { malla, charla: q });
      }
    };

    /* ---- Las travesuras ---- */
    const rompio = (j: Juego, pos: Vec3, id: string): void => {
      // Lo que rompe quien juega en una ciudad, menos lo suyo y lo que se cosecha.
      const lista = pueblosVecinos.lista();
      if (armada !== lista[0]) { armada = lista[0]; obra = new Map(); for (const c of ciudadesDe(j)) for (const [i, b] of vecino(c.clave)?.t.obra ?? []) if (b) obra.set(i, c.clave); }
      const clave = obra.get(j.mundo.indice(...pos));
      if (!clave || j.creativo || pueblosVecinos.mio?.(pos) || /^(jardin|granja):/.test(id)) return;
      if (llama(g, 'rotos')) lio(j, clave, 'Alguien vio lo que rompiste y llamó a la guardia.');
    };
    const asustar = (j: Juego, dt: number): void => {
      const { montura, vel, pos } = j.jugador;
      if ((susto -= dt) > 0 || !montura || Math.hypot(vel[0], vel[2]) < RAPIDO) return;
      const c = ciudadesDe(j).find((x) => plano(x.centro, pos) < CIUDAD);
      if (!c) return;
      for (const q of j.interactuables) {
        if (!q.persona || q.persona.ocupado) continue;
        const [x, y, z] = q.centro();
        if (Math.hypot(x - pos[0], z - pos[2]) > ROZA || Math.abs(y - 1 - pos[1]) > 1.6) continue;
        susto = 4;
        q.persona.reaccionar?.('enoja');
        sonar({ tono: 520, hasta: 760, dura: 0.18, onda: 'triangle', volumen: 0.08 });
        if (llama(g, 'sustos')) lio(j, c.clave, 'Casi te llevás a alguien por delante, y llamaron a la guardia.');
        else j.avisar(`${q.nombre ?? 'Alguien'}: «¡Eh! ¡Más despacio, que hay gente!»`, 3500);
        return;
      }
    };

    const perseguir = (j: Juego, dt: number): void => {
      const c = ciudad(j), m = j.mundo, u = j.jugador, n = g.estrellas;
      if (!c) return dejar(j);
      if (faltan > 0) salir(j, c);
      const afuera = plano(u.pos, c.centro) > CIUDAD, ven = tropa.some((x) => plano(x.pos, u.pos) < VEN && Math.abs(x.pos[1] - u.pos[1]) < 9 && libre(m, x.pos, u.pos, u.agachado ? 0.7 : 1.1));
      if (ven) { visto = [...u.pos]; escondido = 0; ropa = puesta(j); }
      else {
        escondido += dt * (u.agachado ? AGACHADO : 1) * (afuera ? AFUERA : 1) * (bandosDe(j)?.escondite ?? 1);
        // Con otra ropa y sin que lo hayan visto cambiarse, ya no saben a quién buscan.
        if (ropa !== puesta(j)) { dejar(j); bandosDe(j)?.hecho('escapo'); calma = CALMA; return j.avisar('Con esa ropa no te reconoce nadie. La guardia sigue de largo.', 4500); }
        const q = perder(n, escondido);
        escondido = q.seg;
        if (q.estrellas < n) {
          g.estrellas = q.estrellas;
          sonar({ tono: 660, hasta: 440, dura: 0.3, onda: 'triangle', volumen: 0.07 });
          if (!q.estrellas) { dejar(j); bandosDe(j)?.hecho('escapo'); return j.avisar('Los perdiste. La guardia se cansó de buscar.', 4000); }
          while (tropa.length > CUANTOS[q.estrellas]!) tropa.pop()!.liberar();
        }
      }
      if ((espera -= dt) <= 0) {
        espera = CADA;
        // Un solo recorrido desde quien juega sirve para todos.
        const meta = celdaDe(m, visto), a = meta && alcanzar(m, meta, BUSCA);
        for (const x of tropa) {
          const aca = celdaDe(m, x.pos);
          if (!a || !aca) continue;
          const ruta = a.ruta(aca).reverse();
          if (ruta.length > 1) x.a.ruta = ruta.slice(1);
          // Donde lo vieron por última vez no hay nadie: buscan alrededor.
          else if (!ven && !x.a.ruta.length) { const l = a.lugares.filter((p) => plano(p, visto) < 12), q = l[Math.floor(Math.random() * l.length)], b = q && alcanzar(m, aca, BUSCA, (p) => p.join() === q.join()); if (b?.hallado) x.a.ruta = b.ruta(b.hallado).slice(1); }
        }
      }
      let toca: Guardia | null = null;
      for (const x of tropa) {
        // A un paso frenan: no hace falta más.
        if (ven && plano(x.pos, u.pos) < FRENAN && Math.abs(x.pos[1] - u.pos[1]) < 1.8) { x.a.ruta = []; x.mirar(u.pos); }
        x.actualizar(dt, CORREN[n]! * (ven ? 1 : 0.7), true);
        if (ven && plano(x.pos, u.pos) < ALCANZA && Math.abs(x.pos[1] - u.pos[1]) < 1.8) toca = x;
      }
      // Los que quedaron muy atrás dejan el lugar a otros.
      for (const x of [...tropa]) if (plano(x.pos, u.pos) > LEJOS && !afuera) { x.liberar(); tropa.splice(tropa.indexOf(x), 1); faltan++; }
      pegado = toca ? pegado + dt : 0;
      if (toca && pegado > AGARRAN && j.estado === 'juego') atrapar(j, toca);
    };

    r.nota({ id: 'guardias', renglones: () => (g.barrer.length ? [{ titulo: 'Barrer la plaza', detalle: `quedan ${g.barrer.length}`, listo: false }] : []) });
    r.lugar({ id: 'guardias', lista: () => (g.barrer[0] ? [{ id: 'guardias:barrer', nombre: 'Barrer la plaza', detalle: `Quedan ${g.barrer.length} montones`, pos: g.barrer[0], signo: 'mision', color: '#d99a3a', propio: true }] : []) });
    r.ficha({ id: 'guardias', capitulo: 'Viajes', nombre: 'La guardia', objeto: MONEDA, detalle: 'Si rompés cosas de una ciudad o asustás a la gente con un vehículo o con magia, te salen a buscar. No lastiman: cobran una multa o te hacen barrer. Se los pierde escondiéndose, mejor agachado, o cambiándose de ropa donde no miren.', pista: 'En las ciudades hay reglas.' });

    r.sistema({
      id: 'guardias',
      guardar: () => g,
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        soltar();
        for (const m of montones.values()) m.malla.removeFromParent();
        montones.clear(); alAtrapar.clear();
        juego = j; antes = j.hora; armada = null; charla = false; calma = pegado = escondido = susto = 0; visto = [...j.jugador.pos]; ropa = puesta(j);
        faltan = CUANTOS[g.estrellas] ?? 0;
        hud?.pintar(0, MAX, null);
        j.datos.guardias = { get estrellas() { return g.estrellas; }, alerta: (c, n, dice, desde) => alerta(j, c, n, dice, desde), susto(c, dice) { if (j.creativo || calma > 0 || !llama(g, 'sustos')) return false; lio(j, c, dice); return true; }, alAtrapar } satisfies GuardiasVivos;
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:romper', ({ pos, bloque }) => { if (juego) rompio(juego, pos, bloque.id); });
      },
      actualizar(j, dt) {
        if (j.hora < antes - 0.5) {
          g.rotos = g.sustos = 0;
          if (g.barrer.length) { vecino(g.deuda)?.querer(j, -4); g.barrer = []; g.deuda = ''; j.avisar('Amaneció y la plaza quedó sin barrer. A la gente no le gustó.', 5000); listo(j); }
        }
        antes = j.hora;
        calma -= dt;
        barrer(j);
        asustar(j, dt);
        // Si se cerró la charla sin elegir, siguen ahí.
        if (charla && j.estado === 'juego') { charla = false; pegado = -1.5; }
        if (g.estrellas && !charla) perseguir(j, dt);
        else if (charla) for (const x of tropa) x.actualizar(dt, 0, true);
        else if (tropa.length) {
          for (const x of tropa) {
            if (!x.a.ruta.length) { const aca = celdaDe(j.mundo, x.pos), a = aca && alcanzar(j.mundo, aca, 500), l = a?.lugares.filter((p) => plano(p, x.pos) > 8) ?? [], q = l[Math.floor(Math.random() * l.length)]; if (a && q) x.a.ruta = a.ruta(q).slice(1); }
            x.actualizar(dt, 2.2, false);
          }
          if ((seVan -= dt) <= 0) soltar();
        }
        hud ??= new Estrellas();
        hud.pintar(g.estrellas, MAX, escondido > 0 ? ESCONDERSE - escondido : null);
      },
    });
  },
} satisfies Paquete;
