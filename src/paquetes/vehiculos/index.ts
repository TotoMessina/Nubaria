import type { Juego } from '../../motor/juego';
import { crearFondo, sonar } from '../../motor/sonido';
import type { Dialogo, Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import { junto } from '../criaturas/ciervo';
import { bandosDe } from '../bandos/reglas';
import { precioDe } from '../fama/reglas';
import { Tienda } from '../propiedades/locales';
import { COLORES, DibujoRodado, maqueta } from './dibujo';
import { CUALES, lugarPara, MODELOS, Rodado, type Cual } from './rodado';

const MONEDA = 'base:moneda', PINTURA = 40, GOLPES = 3, OLVIDA = 4;
export const idDe = (c: Cual) => `vehiculos:${c}` as const;
interface Puesto { v: Rodado; dibujo: DibujoRodado; blanco: Golpeable; charla: Interactuable; golpes: number; olvido: number }
interface Guardado { colores: Partial<Record<Cual, number>>; lista: { cual: Cual; pos: Vec3; rumbo: number; abordo: boolean }[] }
const nuevo = (): Guardado => ({ colores: {}, lista: [] });

/** Bicicleta, moto y avioneta: se compran en las ciudades y se llevan en la mochila. */
export default {
  id: 'vehiculos',
  requiere: ['base'],
  instalar(r) {
    let g = nuevo(), cargado = false, avisado = false;
    const puestos = new Set<Puesto>(), motor = crearFondo('lowpass');
    const color = (c: Cual) => COLORES[g.colores[c] ?? 0]!.color;
    const guardar = (j: Juego): void => { j.eventos.emitir('contadores', undefined); j.guardar(); };

    const poner = (j: Juego, cual: Cual, pos: Vec3, rumbo: number): Rodado => {
      const v = new Rodado(cual, [...pos], rumbo), { nombre } = v.modelo, ella = nombre.toLowerCase();
      const p: Puesto = {
        v, dibujo: new DibujoRodado(cual, color(cual)), golpes: 0, olvido: 0,
        blanco: { nombre, cosa: true, get radio() { return v.abordo ? 0 : 0.75; }, centro: () => v.centro, alGolpear(q) {
          p.olvido = OLVIDA;
          q.render.particulas.estallar([v.pos[0] - 0.5, v.pos[1] + 0.4, v.pos[2] - 0.5], { arriba: color(cual), lado: '#3a3c44' }, 8);
          if (++p.golpes < GOLPES) return q.avisar(`Guardando la ${ella} (${p.golpes} de ${GOLPES}).`, 1500);
          sacar(q, p);
          q.caidos.soltar(r.num(idDe(cual)), 1, v.centro, [0, 2, 0], 0.3);
        } },
        charla: { get radio() { return v.abordo ? 0 : 0.85; }, centro: () => v.centro, nombre, rotulo: `Subir a la ${ella}`, alUsar(q) {
          if (q.jugador.montura) return q.avisar('Primero bajate de donde estás.', 1800);
          v.subir(q.jugador);
          const t = q.entrada.mapa;
          q.avisar(v.modelo.vuela
            ? `${t.nombre('avanzar')}: acelerar. ${t.nombre('saltar')} con velocidad: despegar. En el aire va hacia donde mirás; ${t.nombre('atras')} frena y ${t.nombre('agacharse')} baja. Posada, ${t.nombre('agacharse')}: bajarte.`
            : `${t.nombre('avanzar')}: ir hacia donde mirás. ${t.nombre('correr')}: más rápido. ${t.nombre('saltar')}: saltar. ${t.nombre('agacharse')}: bajarte.`, 8000);
          sonar({ tono: 140, hasta: 220, dura: 0.3, onda: cual === 'bicicleta' ? 'triangle' : 'sawtooth', volumen: 0.05 });
        } },
      };
      puestos.add(p);
      j.render.objetos.add(p.dibujo.objeto); j.golpeables.add(p.blanco); j.interactuables.add(p.charla);
      return v;
    };
    const sacar = (j: Juego, p: Puesto): void => {
      puestos.delete(p);
      if (j.jugador.montura === p.v) j.jugador.montura = null;
      p.dibujo.liberar(); j.golpeables.delete(p.blanco); j.interactuables.delete(p.charla);
    };
    const bajar = (j: Juego, v: Rodado): void => {
      const u = j.jugador;
      v.abordo = v.pideBajar = false;
      u.montura = null;
      u.pos = junto(j.mundo, v.pos, v.modelo.medio + 0.5, v.modelo.medio + 1.2, 0.3, 1.72, 1) ?? [v.pos[0], v.pos[1] + 0.1, v.pos[2]];
      // En el aire se sigue de largo: se puede planear.
      u.vel = v.enSuelo ? [0, 0, 0] : [...v.vel];
      j.entrada.desfijar();
    };

    for (const c of CUALES) {
      const { nombre, detalle } = MODELOS[c];
      r.bloque({ id: idDe(c), nombre, detalle: `${detalle}. Clic derecho para apoyarla; a golpes se vuelve a guardar`, arriba: COLORES[0]!.color, lado: '#3a3c44', utensilio: true, miniatura: maqueta(c), enMano(j) {
        if (j.jugador.montura) return false;
        const p = lugarPara(j.mundo, c, j.jugador.pos, j.jugador.yaw);
        if (!p) { j.avisar('Acá no entra. Buscá un lugar llano y abierto.', 2000); return false; }
        poner(j, c, p, j.jugador.yaw);
        sonar({ tono: 260, hasta: 180, dura: 0.15, onda: 'triangle', volumen: 0.09 });
        return true;
      } });
      r.ficha({ id: idDe(c), capitulo: 'Viajes', nombre, objeto: idDe(c), detalle: `${detalle}. También puede llevar un pasajero.`, pista: `Se compra en las ciudades por ${MODELOS[c].precio} monedas.` });
    }

    /* ---- La tienda ---- */
    const abrir = (j: Juego): void => {
      const oro = j.inventario.cuentaDe(MONEDA), decir = (parrafos: string[], opciones: Dialogo['opciones']) => j.hablar({ nombre: 'Venta de vehículos', color: '#e0aa35', parrafos, opciones });
      const cobrar = (n: number): boolean => { if (!j.creativo && !j.inventario.gastar(r.num(MONEDA), n)) { j.avisar('No te alcanzan las monedas.', 2000); return false; } acorde(); return true; };
      const acorde = () => [523, 784, 1047].forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.08, demora: i * 0.09 }));
      decir([`Tenés ${oro} monedas. Lo que compres va a tu mochila, y lo apoyás donde haya lugar.`, 'Con cualquiera podés llevar pasajeros: preguntá en el tablero de trabajos.', ...[bandosDe(j)?.resumen('bandada') ?? ''].filter(Boolean)], [
        { texto: 'Hasta luego' },
        ...CUALES.map((c) => ({ texto: 'Comprar', trato: { pide: [{ id: MONEDA, cantidad: precioDe(j, MODELOS[c].precio, 'bandada') }], da: [{ id: idDe(c), cantidad: 1 }], detalle: `${MODELOS[c].nombre}. ${MODELOS[c].detalle}` }, accion: () => {
          if (!cobrar(precioDe(j, MODELOS[c].precio, 'bandada'))) return;
          j.eventos.emitir('fama', { por: 'vehiculo', puntos: Math.round(MODELOS[c].precio / 100), unica: idDe(c) });
          j.inventario.sumar(r.num(idDe(c)), 1);
          j.avisar(`¡${MODELOS[c].nombre} nueva! Está en tu mochila.`, 4000);
          guardar(j);
        } })),
        { texto: `Pintar (${precioDe(j, PINTURA, 'bandada')} monedas)`, accion: () => decir(['¿Qué vamos a pintar?'], [{ texto: 'Volver', accion: () => abrir(j) }, ...CUALES.map((c) => ({ texto: MODELOS[c].nombre, accion: () => decir([`¿De qué color querés la ${MODELOS[c].nombre.toLowerCase()}?`], [{ texto: 'Volver', accion: () => abrir(j) }, ...COLORES.map((k, i) => ({ texto: k.nombre, accion: () => {
          if ((g.colores[c] ?? 0) === i) return j.avisar('Ya es de ese color.', 1800);
          if (!cobrar(precioDe(j, PINTURA, 'bandada'))) return;
          g.colores[c] = i;
          for (const p of puestos) if (p.v.cual === c) { p.dibujo.liberar(); p.dibujo = new DibujoRodado(c, k.color); j.render.objetos.add(p.dibujo.objeto); }
          j.avisar(`Quedó como nueva: ${k.nombre.toLowerCase()}.`, 3000);
          guardar(j);
        } }))]) }))]) },
      ]);
    };
    const tienda = new Tienda('vehiculos', { nombre: 'Venta de vehículos', rotulo: 'Ver los vehículos', arriba: 'VEHÍCULOS', abajo: 'Venta y pintura', fondo: '#8a5a1c', color: '#e0aa35' }, abrir);
    r.lugar({ id: 'vehiculos', lista: () => [
      ...[...puestos].filter((p) => !p.v.abordo).map((p, i) => ({ id: `vehiculos:${i}`, nombre: `Tu ${p.v.modelo.nombre.toLowerCase()}`, pos: p.v.pos, signo: 'barco', color: color(p.v.cual), propio: true })),
      ...tienda.lugares(),
    ] });

    r.sistema({
      id: 'vehiculos',
      guardar: (): Guardado => ({ colores: g.colores, lista: [...puestos].map(({ v }) => ({ cual: v.cual, pos: [...v.pos], rumbo: v.rumbo, abordo: v.abordo })) }),
      cargar(_, d) { g = { ...nuevo(), ...(d as Partial<Guardado>) }; cargado = true; },
      // Van con quien juega: si quedaran allá, no habría cómo buscarlos. Los que no encuentran piso vuelven a la mochila.
      viaja: (d, _, [x, y, z]) => { const { colores, lista } = d as Guardado; return { colores, lista: lista.map((v, i) => ({ ...v, pos: v.abordo ? [x, y, z] : [x + 2 + i * 2, y + 2, z + 2] })) }; },
      iniciar(j) {
        if (!cargado) g = nuevo();
        cargado = false;
        for (const p of [...puestos]) sacar(j, p);
        tienda.iniciar(j);
        avisado = false;
        for (const { cual, pos, rumbo, abordo } of g.lista) if (MODELOS[cual]) { const v = poner(j, cual, pos, rumbo); if (abordo && j.salud.vida) { v.volando = v.modelo.vuela; v.subir(j.jugador); } }
      },
      actualizar(j, dt) {
        const u = j.jugador;
        let suena = 0, tono = 100;
        for (const p of [...puestos]) {
          const { v } = p;
          if (v.abordo && u.montura !== v) v.abordo = false;
          if (v.abordo && v.pideBajar) bajar(j, v);
          if (!v.abordo) v.esperar(j.mundo, dt);
          if (v.perdido) {
            const iba = v.abordo;
            if (iba) bajar(j, v);
            sacar(j, p);
            j.inventario.sumar(r.num(idDe(v.cual)), 1);
            j.avisar(`Tu ${v.modelo.nombre.toLowerCase()} volvió a la mochila.`, 3000);
            continue;
          }
          if (v.salida === null) { if (v.abordo) avisado = false; } else if (v.abordo && !avisado) { avisado = true; j.eventos.emitir('borde', { hacia: v.salida }); return; }
          if (p.golpes && (p.olvido -= dt) <= 0) p.golpes = 0;
          if (v.choque) { sonar({ tono: 120, hasta: 45, dura: 0.25, onda: 'triangle', volumen: 0.12 }); if (v.abordo) j.render.cuerpo.golpear(v.choque); v.choque = 0; }
          if (v.abordo) { suena = v.cual === 'bicicleta' ? Math.abs(v.va) * 0.003 : 0.05 + Math.abs(v.va) * 0.004; tono = (v.cual === 'bicicleta' ? 500 : 90) + Math.abs(v.va) * 14; }
          p.dibujo.actualizar(v, dt);
        }
        motor(j.estado === 'juego' ? suena : 0, tono);
        tienda.actualizar(j, dt);
      },
    });
  },
} satisfies Paquete;
