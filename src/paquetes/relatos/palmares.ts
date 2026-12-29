import { crearAzar } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import type { Habitante } from '../ciudades/vida';
import type { Cosido } from '../cosido/tejido';
import { alcanzar } from '../pueblo/caminos';
import { Loro, pozo } from './dibujo';
import { acorde, alLado, Escena, type Historia, medio, type Mesa, type Opciones, plano, puestoDe } from './historia';
import { ACIERTA_POZO, acertijo, type Cuenta, grita, LISTA, NUMEROS, POZOS } from './reglas';
import { PIDE, POZO, TABERNERA, VUELVE } from './textos';

const SE_VE = 70;
/** Segundos quieto para cavar, y metros que hay que moverse para volver a probar. */
const CAVA = 1.1, OTRA = 1.5;

/** Los pozos, cada uno contado desde el anterior con números que tengan acertijo. El primero se cuenta desde `de`. Null si no hay lugar. */
export function repartirPozos(m: Mundo, de: Readonly<Vec3>, semilla: number, esDeAca: (x: number, z: number) => boolean): { cuenta: Cuenta; pos: Vec3 }[] | null {
  const pies = new Map(alcanzar(m, de as Vec3, 20_000).lugares.map((p) => [`${p[0]},${p[2]}`, p])), azar = crearAzar(semilla ^ 0x10c0), ns = Object.keys(NUMEROS).map(Number).flatMap((n) => [n, -n]);
  const l: { cuenta: Cuenta; pos: Vec3 }[] = [];
  let a = de;
  while (l.length < POZOS) {
    let mejor: { cuenta: Cuenta; pos: Vec3 } | null = null, nota = -Infinity;
    for (const este of ns) for (const sur of ns) {
      const pos = pies.get(`${a[0] + este},${a[2] + sur}`), d = Math.hypot(este, sur), suerte = azar() * 26;
      if (!pos || d < 10 || d > 27 || Math.abs(este) === Math.abs(sur) || !esDeAca(pos[0], pos[2]) || m.liquido(...pos) || m.cima(pos[0], pos[2]) >= pos[1]) continue;
      // Mejor afuera del pueblo, y lejos de los otros pozos.
      const n = suerte + Math.min(30, plano(pos, de)) + Math.min(12, ...l.map((q) => plano(q.pos, pos)));
      if (n > nota) { nota = n; mejor = { cuenta: { este, sur }, pos }; }
    }
    if (!mejor) return null;
    l.push(mejor); a = mejor.pos;
  }
  return l;
}

/** Contar pasos con acertijos, y convencer a un loro. */
export class Palmares implements Historia {
  private ruta: { de: Vec3; pozos: { cuenta: Cuenta; pos: Vec3 }[] } | null | undefined;
  private escena: Escena | null = null;
  private loro: Loro | null = null;
  private cavados = 0;
  private quieto = 0;
  private probo: Vec3 | null = null;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); this.m.g().pozo = 0; }
  private lugares(j: Juego) {
    if (this.ruta === undefined) {
      const c = this.m.centro(j, 'palmares'), de = c && alLado(j.mundo, c), t = j.datos.cosido as Cosido | undefined, pozos = de && repartirPozos(j.mundo, de, j.semilla, (x, z) => t?.dominioEn(x, z)?.id === 'palmares');
      this.ruta = de && pozos ? { de, pozos } : null;
    }
    return this.ruta;
  }
  /** Desde dónde se cuenta ahora: ahí está el loro. */
  private desde(l: { de: Vec3; pozos: { pos: Vec3 }[] }): Vec3 { return l.pozos[Math.min(POZOS, this.m.g().pozo) - 1]?.pos ?? l.de; }
  meta(j: Juego) {
    const g = this.m.g(), p = g.pasos.palmares, c = this.m.ciudad(j, 'palmares');
    if (p === 1) { const pos = puestoDe(c, g.gente.palmares[0]); return pos ? { nombre: 'El Loro Ausente', detalle: 'En la taberna saben del loro', pos } : null; }
    const l = p === 2 || p === 3 ? this.lugares(j) : null;
    if (!l) return null;
    return p === 3 ? { nombre: 'El loro', detalle: 'Convencelo de que vuelva', pos: this.desde(l) } : { nombre: g.pozo ? `El loro, en el pozo ${g.pozo}` : 'El loro', detalle: 'Contá los pasos desde su percha', pos: this.desde(l) };
  }
  van(): string {
    const g = this.m.g(), p = g.pasos.palmares, q = this.ruta?.pozos[g.pozo];
    return p === 1 ? (g.gente.palmares.length ? 'en El Loro Ausente' : 'con el capitán') : p === 2 ? `pozo ${g.pozo + 1} de ${POZOS}${q ? `. Desde la percha: «${acertijo(q.cuenta)}»` : ''}` : p === 3 ? 'hacele caso a lo que fuiste escuchando' : 'en La Desvelada';
  }
  private contar(j: Juego, nombre: string, oficio: string): void { this.m.decir(j, 'palmares', nombre, oficio, TABERNERA, [{ texto: 'Voy a la plaza', accion: () => { if (this.m.g().pasos.palmares === 1) this.m.avanza(j, 'palmares', 2); } }]); }
  persona(j: Juego, h: Habitante): Opciones { const g = this.m.g(); return g.pasos.palmares === 1 && g.gente.palmares[0] === h.rol.id ? [{ texto: '¿Dónde está el loro?', accion: () => this.contar(j, h.nombre, h.rol.oficio) }] : []; }
  senor(j: Juego, nombre: string): Opciones { const g = this.m.g(); return g.pasos.palmares === 1 && !g.gente.palmares.length ? [{ texto: '¿Dónde está el loro?', accion: () => this.contar(j, nombre, 'el loro') }] : []; }

  private rraa(): void { sonar({ tono: 900, hasta: 520, dura: 0.16, onda: 'sawtooth', volumen: 0.05 }); sonar({ tono: 760, hasta: 420, dura: 0.22, onda: 'sawtooth', volumen: 0.05, demora: 0.17 }); }
  private hablar(j: Juego): void {
    const g = this.m.g(), l = this.lugares(j);
    this.rraa();
    if (g.pasos.palmares === 3) return this.pedir(j, 0);
    if (g.pasos.palmares !== 2 || !l) return;
    this.m.decir(j, 'palmares', 'El loro', g.pozo ? `acertijo ${g.pozo + 1} de ${POZOS}` : 'por cuenta propia', [g.pozo ? '«Contá desde acá, desde mi percha. ¿Listo? Lo digo una vez. Bueno, las que haga falta.»' : '«¡Rrraaa! ¿El tesoro? Me lo acuerdo todo. Contá desde mi percha. Un paso, una baldosa.»', `«${acertijo(l.pozos[g.pozo]!.cuenta)}»`, 'Cuando creas que es ahí, quedate quieto y cavás.'], [{ texto: 'A contar' }]);
  }
  /** Tres pedidos: con una respuesta que no va, vuelve a empezar. */
  private pedir(j: Juego, i: number): void {
    const q = PIDE[i];
    if (!q) { this.m.avanza(j, 'palmares', LISTA); return this.m.decir(j, 'palmares', 'El loro', 'casi convencido', VUELVE, [{ texto: 'Que conste' }]); }
    // La que va no está siempre en el mismo lugar.
    const l: string[] = [...q.mal]; l.splice((i * 2 + 1) % 3, 0, q.bien);
    this.m.decir(j, 'palmares', 'El loro', `condición ${i + 1} de ${PIDE.length}`, [q.pide], [...l.map((texto) => ({ texto, accion: () => { if (texto === q.bien) { sonar({ tono: 660, dura: 0.3, onda: 'triangle', volumen: 0.08 }); this.pedir(j, i + 1); } else { this.rraa(); this.m.decir(j, 'palmares', 'El loro', 'muy ofendido', [q.no], [{ texto: 'Probar otra vez', accion: () => this.pedir(j, 0) }, { texto: 'Después' }]); } } })), { texto: 'Dejame pensarlo' }]);
  }

  private buscar(j: Juego, dt: number, l: { de: Vec3; pozos: { cuenta: Cuenta; pos: Vec3 }[] }): void {
    const g = this.m.g(), u = j.jugador, q = l.pozos[g.pozo]!.pos, base = this.desde(l), x = Math.floor(u.pos[0]) - base[0], z = Math.floor(u.pos[2]) - base[2];
    this.quieto = Math.hypot(u.vel[0], u.vel[2]) < 0.2 && u.enSuelo ? this.quieto + dt : 0;
    const aca = Math.hypot(x, z) > 5, probada = !!this.probo && plano(this.probo, u.pos) < OTRA;
    this.m.tarjeta({ titulo: aca && !probada ? (this.quieto > 0.15 ? 'Cavando…' : 'Desde la percha') : 'Desde la percha', grande: `${Math.abs(x)} ${x < 0 ? 'O' : 'E'} · ${Math.abs(z)} ${z < 0 ? 'N' : 'S'}`, parte: aca && !probada ? Math.min(1, this.quieto / CAVA) : 0, apura: false });
    if (!aca || probada || this.quieto < CAVA) return;
    this.probo = [...u.pos] as Vec3; this.quieto = 0;
    j.render.particulas.estallar([u.pos[0] - 0.5, u.pos[1], u.pos[2] - 0.5], { arriba: '#e8d9a8', lado: '#cdb67c' }, 18); sonar({ tono: 170, hasta: 90, dura: 0.2, onda: 'square', volumen: 0.05 });
    const d = plano(medio(q), u.pos);
    if (d >= ACIERTA_POZO) { this.rraa(); return j.avisar(`Acá no hay nada. ${grita(d)}`, 3000); }
    const hay = POZO[g.pozo]!;
    g.pozo++; this.probo = null; acorde(523, 659, 784);
    this.loro!.irA(q); this.mostrar(l);
    if (g.pozo < POZOS) this.m.anota(j, 'palmares'); else { this.m.tarjeta(null); this.m.avanza(j, 'palmares', 3); }
    this.m.decir(j, 'palmares', hay.halla, `pozo ${g.pozo} de ${POZOS}`, [hay.dice, g.pozo < POZOS ? `«Ahora desde acá. ${acertijo(l.pozos[g.pozo]!.cuenta)}»` : 'El loro se queda mirando la hoja. Quizás ahora quiera hablar.'], [{ texto: g.pozo < POZOS ? 'A contar' : 'Hablar con él', ...(g.pozo < POZOS ? {} : { accion: () => this.pedir(j, 0) }) }]);
  }
  /** Los pozos ya cavados, con lo que había. */
  private mostrar(l: { pozos: { pos: Vec3 }[] }): void { for (; this.cavados < Math.min(POZOS, this.m.g().pozo); this.cavados++) { const [x, y, z] = l.pozos[this.cavados]!.pos; this.escena!.poner(pozo([x + 0.9, y, z], this.cavados)); } }
  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.escena = null; this.loro = null; this.cavados = 0; this.probo = null; this.quieto = 0; }
  actualizar(j: Juego, dt: number): void {
    const g = this.m.g(), p = g.pasos.palmares, l = p === 2 || p === 3 ? this.lugares(j) : undefined;
    // Sin lugar para cavar, el loro se convence solo.
    if (l === null) { this.m.avanza(j, 'palmares', LISTA); return this.m.decir(j, 'palmares', 'El loro', 'casi convencido', VUELVE, [{ texto: 'Que conste' }]); }
    // Un paso del final con pozos sin cavar no puede quedar.
    if (p === 3) g.pozo = POZOS; else if (p === 2 && g.pozo >= POZOS) return this.m.avanza(j, 'palmares', 3);
    if (!l || plano(medio(this.desde(l)), j.jugador.pos) > SE_VE) return this.limpiar();
    if (!this.escena) {
      const e = (this.escena = new Escena(j)), o = (this.loro = new Loro(this.desde(l)));
      e.poner(o.objeto);
      e.charla({ radio: 0.55, nombre: 'El loro', rotulo: 'Hablar con el loro', centro: () => o.centro, alUsar: (q) => this.hablar(q) });
      this.mostrar(l);
    }
    this.loro!.actualizar(dt, j.jugador.pos);
    if (p === 2) this.buscar(j, dt, l);
  }
  olvidar(): void { this.ruta = undefined; this.escena = null; this.loro = null; this.cavados = 0; this.quieto = 0; this.probo = null; }
}
