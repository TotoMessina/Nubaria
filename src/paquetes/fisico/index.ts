import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { DefBloque, Paquete, Vec3 } from '../../motor/tipos';
import { rumboFrente } from '../muebles/rumbos';
import { necesidadesDe } from '../necesidades/siesta';
import { ropaDe } from '../ropa/viva';
import * as M from './modelos';
import { Fisico, nombreDe, PELEA, SALTO, type Niveles } from './reglas';
import { APARATOS, Serie, type Aparato } from './serie';
import type { FisicoVivo } from './vivo';

/** Segundos entre cada mirada al cuerpo, y lo mínimo entre un aviso de que cambió y el siguiente. */
const MIRA = 4, ENTRE_AVISOS = 150;
/** Con menos energía que esto no se empieza una serie, y lo que se lleva cada una. */
const SIN_FUERZAS = 12, CANSA = 7, ENSUCIA = 6;

/** El cuerpo de quien juega: cambia con lo que hace y con lo que come, y se ve en el espejo. */
export default {
  id: 'fisico',
  requiere: ['base'],
  instalar(r) {
    let f = new Fisico(), cargado = false, oyendo = false, hambre = 100, reloj = 0, callado = 0, nombre = nombreDe(f.niveles), brazos = '', saltaba = false, serie: Serie | null = null, rinde = 1;

    const aplicar = (j: Juego): void => { const { pica, paso } = f.ayuda; Object.assign(j.jugador.forma, j.creativo ? { pica: 1, paso: 1 } : { pica, paso }); };
    const entrenar = (id: Aparato['id']) => (j: Juego, pos: Vec3): boolean => {
      const u = j.jugador;
      if (u.agachado || u.montura) return false;
      if (!j.creativo && (necesidadesDe(j)?.nivel('energia') ?? 100) < SIN_FUERZAS) { j.avisar('No te da el cuerpo. Descansá un rato y volvé.', 2500); return true; }
      rinde = f.rinde(id);
      u.montura = serie = new Serie(APARATOS[id], [...pos], j.mundo.get(...pos));
      j.avisar(APARATOS[id].empieza, 2500);
      return true;
    };
    const mueble = { arriba: '#9a6f45', lado: '#5a3a26', pisada: 'madera', dureza: 0.6, choca: true, giro: rumboFrente } as const satisfies Partial<DefBloque>;
    r.bloque({ id: 'fisico:pesas', nombre: 'Pesas', ...mueble, modelo: M.pesas, miniatura: M.chicos.pesas, detalle: 'Clic derecho para hacer una serie: da fuerza. Las primeras del día son las que más rinden', alUsar: entrenar('pesas') });
    r.bloque({ id: 'fisico:bolsa', nombre: 'Bolsa de arena', ...mueble, modelo: M.bolsa, miniatura: M.chicos.bolsa, detalle: 'Clic derecho para darle: resistencia y algo de fuerza. Las primeras del día son las que más rinden', alUsar: entrenar('bolsa') });
    r.receta({ da: 'fisico:pesas', cantidad: 1, pide: { 'base:pizarra': 4, 'base:tronco': 3 } });
    r.receta({ da: 'fisico:bolsa', cantidad: 1, pide: { 'base:tronco': 4, 'base:nubita': 3 } });
    r.ficha({ id: 'fisico', capitulo: 'Viajes', nombre: 'Tu físico', objeto: 'fisico:pesas', detalle: 'Picar, talar y pelear dan fuerza; correr, nadar y saltar, resistencia. Comer de más engorda, y moverte adelgaza. Con pesas y una bolsa de arena se entrena en casa. Todos los cuerpos ayudan en algo.', pista: 'Tu cuerpo cambia con lo que hacés.' });

    /** Una repetición más: suena, cansa y suma su parte. */
    const repetir = (j: Juego, s: Serie): void => {
      const n = s.nuevas(), { def } = s;
      if (n) {
        if (s.hechas === n) f.serie(def.id, {});
        if (!j.creativo) {
          f.sumar(def.da, (rinde * n) / def.veces);
          j.eventos.emitir('necesidad', { cual: 'energia', puntos: (-CANSA * n) / def.veces });
          j.eventos.emitir('necesidad', { cual: 'higiene', puntos: (-ENSUCIA * n) / def.veces });
        }
        if (def.id === 'bolsa') { j.render.gesto('da'); j.render.particulas.estallar([s.pos[0], s.pos[1] + 0.9, s.pos[2]], { arriba: '#d6c090', lado: '#c4a878' }, 4); }
        sonar(def.id === 'bolsa' ? { tono: 150, hasta: 70, dura: 0.12, onda: 'triangle', volumen: 0.14 } : { tono: 240, hasta: 180, dura: 0.16, onda: 'sine', volumen: 0.07 });
      }
      if (!s.terminada) return;
      serie = null;
      if (!s.hechas) return;
      if (s.hechas < def.veces) return j.avisar('Dejaste la serie por la mitad. Lo hecho, cuenta.', 2500);
      j.eventos.emitir('logro', { que: 'usar', cosa: def.id });
      const queda = f.rinde(def.id);
      j.avisar(queda > 0.5 ? '¡Serie completa! La próxima también rinde.' : queda > 0.2 ? 'Serie completa. Ya te cuesta: hoy cada una rinde menos.' : 'Serie completa. Por hoy ya está: mañana rinde de nuevo.', 3500);
    };

    r.sistema({
      id: 'fisico',
      viaja: true,
      guardar: (): Niveles => Object.fromEntries(Object.entries(f.niveles).map(([k, v]) => [k, Math.round(v * 100) / 100])) as Niveles,
      cargar(_, d) { f = new Fisico(d as Partial<Niveles>); cargado = true; },
      iniciar(j) {
        if (!cargado) f = new Fisico();
        cargado = false;
        nombre = nombreDe(f.niveles); reloj = callado = 0; serie = null; hambre = 100; brazos = '';
        j.datos.fisico = { get niveles() { return f.niveles; }, get nombre() { return nombreDe(f.niveles); }, get ayuda() { return f.ayuda; } } satisfies FisicoVivo;
        aplicar(j);
        if (oyendo) return;
        oyendo = true;
        const { eventos: e } = j;
        e.on('jugador:come', ({ puntos }) => { if (!j.creativo) f.comer(puntos, hambre); });
        e.on('criatura:vencida', () => { if (!j.creativo) f.sumar(PELEA); });
        e.on('jugador:durmio', () => f.otroDia());
      },
      actualizar(j, dt) {
        const u = j.jugador;
        if (serie) { const s = serie; repetir(j, s); if (u.montura !== s) serie = null; }
        if (!j.creativo) {
          const va = u.montura || u.planeando ? 0 : Math.hypot(u.vel[0], u.vel[2]), sube = !u.enSuelo && !u.montura && !u.nadando && u.vel[1] > 5;
          if (sube && !saltaba) f.sumar(SALTO);
          saltaba = sube;
          f.pasar(dt, { corre: u.enSuelo && va > 6.2, camina: u.enSuelo && va > 1 && va <= 6.2, nada: u.nadando && va > 0.6, pica: j.picado > 0 });
        }
        if ((reloj -= dt) <= 0) {
          reloj = MIRA;
          aplicar(j);
          // Los brazos se rehacen sólo cuando la diferencia ya se nota.
          const ahora = [f.niveles.fuerza, f.niveles.grasa].map((n) => Math.round(n / 6)).join();
          if (ahora !== brazos) { brazos = ahora; ropaDe(j)?.abrigar(); }
        }
        // Se mira después de comer: así la barra de hambre es la de antes del bocado.
        hambre = necesidadesDe(j)?.nivel('hambre') ?? 100;
        if ((callado -= dt) > 0 || u.montura) return;
        const ahora = nombreDe(f.niveles);
        if (ahora === nombre) return;
        nombre = ahora; callado = ENTRE_AVISOS;
        j.avisar(`Se te nota en el cuerpo: contextura ${ahora.toLowerCase()}. Miralo con ${j.entrada.mapa.nombre('personaje')}.`, 6000);
        [392, 523, 659].forEach((tono, i) => sonar({ tono, dura: 0.3, onda: 'triangle', volumen: 0.06, demora: i * 0.1 }));
        j.guardar();
      },
    });
  },
} satisfies Paquete;
