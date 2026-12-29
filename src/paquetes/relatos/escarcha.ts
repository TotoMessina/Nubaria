import type { Juego } from '../../motor/juego';
import type { Jugador, Montura } from '../../motor/jugador';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Vec3 } from '../../motor/tipos';
import { Mesada, Nave, tempano } from './dibujo';
import { acorde, camino, Escena, type Historia, hueco, medio, type Mesa, type Opciones, plano } from './historia';
import { Bajada, CASCO, LISTA, MARES, Tablero, VIENTOS } from './reglas';
import { NAVE } from './textos';

const SE_VE = 70, LADOS = ['norte', 'este', 'sur', 'oeste'] as const;
/** Desde cuántos metros de la sede puede estar el barco, y cuánto pesa que esté más alto: así se baja. */
export const ARRIBA = [60, 4] as const;
/** Celdas antes de la sede donde se frena el barco. */
const FRENA = 9;
/** Hielos que traban el barco, y golpes que aguanta cada uno. */
const HIELOS = 5, AGUANTA = 2;
/** Alto de la cubierta donde se va parado. */
const CUBIERTA = 0.32;
/** Metros delante del mástil: se maneja desde la proa, que si no la vela tapa todo. */
const PROA = 1.25;

/** Un recorrido sin escalones ni esquinas, para deslizarse. */
export class Pista {
  readonly puntos: Vec3[];
  private readonly metros: number[] = [0];
  constructor(l: readonly Vec3[]) {
    const n = 4;
    this.puntos = l.map((_, i) => { const v = l.slice(Math.max(0, i - n), i + n + 1), s = (k: 0 | 1 | 2) => v.reduce((a, p) => a + p[k], 0) / v.length; return [s(0) + 0.5, Math.max(s(1), l[i]![1] - 0.3) + 0.12, s(2) + 0.5]; });
    for (let i = 1; i < this.puntos.length; i++) this.metros.push(this.metros[i - 1]! + Math.max(1e-3, plano(this.puntos[i - 1]!, this.puntos[i]!)));
  }
  get largo(): number { return this.metros[this.metros.length - 1]!; }
  /** Dónde se está a esos metros, corrido `lado` a la derecha, para dónde se va y cuánto baja (en radianes). */
  en(m: number, lado = 0): { pos: Vec3; yaw: number; cae: number } {
    const v = Math.max(0, Math.min(this.largo, m));
    let i = 1;
    while (i < this.metros.length - 1 && this.metros[i]! < v) i++;
    const a = this.puntos[i - 1]!, b = this.puntos[i]!, k = (v - this.metros[i - 1]!) / (this.metros[i]! - this.metros[i - 1]!);
    const p = this.puntos[Math.max(0, i - 4)]!, q = this.puntos[Math.min(this.puntos.length - 1, i + 3)]!, yaw = Math.atan2(q[0] - p[0], -(q[2] - p[2])), cae = Math.atan2(p[1] - q[1], Math.max(1, plano(p, q)));
    return { pos: [a[0] + (b[0] - a[0]) * k + Math.cos(yaw) * lado, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + Math.sin(yaw) * lado], yaw, cae };
  }
}

/** Un tablero para pensar, un barco para destrabar y una bajada para agarrarse. */
export class Escarcha implements Historia {
  private ruta: Vec3[] | null | undefined;
  private sitio: Vec3 | null | undefined;
  private paso = 0;
  private escena: Escena | null = null;
  private mesa: { mesada: Mesada; tablero: Tablero; quieto: boolean } | null = null;
  private nave: Nave | null = null;
  private hielos = 0;
  private viaje: { b: Bajada; montura: Montura; timon: number; yaw: number; cabecea: number; mira: number } | null = null;
  private pista: Pista | null = null;
  private roza = 0;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); this.m.g().mar = 0; }
  private lugares(j: Juego) { if (this.ruta === undefined) this.ruta = camino(j, this.m.centro(j, 'escarcha'), 'escarcha', ...ARRIBA); return this.ruta; }
  private lugarMesa(j: Juego): Vec3 | null { if (this.sitio === undefined) { const c = this.m.centro(j, 'escarcha'); this.sitio = c && (hueco(j.mundo, c, 2, 4, 26) ?? hueco(j.mundo, c, 1, 3, 26)); } return this.sitio; }
  meta(j: Juego) {
    const p = this.m.g().pasos.escarcha;
    if (p === 1) { const pos = this.lugarMesa(j); return pos ? { nombre: 'El tablero de la abuela', detalle: 'Llevá el barquito hasta el aro', pos } : null; }
    const l = p === 2 || p === 3 ? this.lugares(j) : null;
    return l ? { nombre: 'El barco de la abuela', detalle: p === 2 ? 'Rompé el hielo que lo traba' : 'Subite: con A y D se esquiva', pos: l[l.length - 1]! } : null;
  }
  van(): string { const g = this.m.g(), p = g.pasos.escarcha; return p === 1 ? `mar ${Math.min(MARES.length, g.mar + 1)} de ${MARES.length}` : p === 2 ? `quedan ${this.hielos || HIELOS} hielos` : p === 3 ? 'con A y D se esquivan los témpanos' : 'en su salón'; }
  persona(): Opciones { return []; }
  senor(): Opciones { return []; }

  /* ---- El tablero ---- */
  private poner(): void { const { mesada, tablero: t } = this.mesa!; mesada.armar(t.piedras, t.barco, t.puerto); }
  private jugar(j: Juego, dt: number): void {
    const g = this.m.g(), pos = this.lugarMesa(j);
    if (g.mar >= MARES.length || !pos) return this.m.avanza(j, 'escarcha', 2);
    if (!this.mesa) {
      const e = (this.escena = new Escena(j)), mesada = new Mesada(pos);
      e.poner(mesada.objeto);
      this.mesa = { mesada, tablero: new Tablero(g.mar), quieto: true };
      this.poner();
      VIENTOS.forEach(([x, z], i) => e.charla({ radio: 0.3, nombre: `Cuerno del ${LADOS[i]}`, rotulo: `Llamar al barco para el ${LADOS[i]}`, centro: () => [pos[0] + 0.5 + x * 1.25, pos[1] + 1, pos[2] + 0.5 + z * 1.25], alUsar: (q) => this.soplar(q, i) }));
    }
    const x = this.mesa;
    x.quieto = x.mesada.actualizar(dt);
    if (!x.quieto || !x.tablero.llego) return;
    g.mar++; acorde(440, 554, 659);
    if (g.mar >= MARES.length) { this.limpiar(); this.m.avanza(j, 'escarcha', 2); return j.avisar('Los tres mares. Ahora sí se entiende el barco: no se frena, se elige contra qué. Está allá afuera, en el hielo.', 6500); }
    this.m.anota(j, 'escarcha'); x.tablero = new Tablero(g.mar); this.poner();
    j.avisar(`Un mar menos. El tablero da vuelta una tabla, y aparece el ${g.mar === 1 ? 'segundo' : 'tercero'}.`, 4000);
  }
  private soplar(j: Juego, i: number): void {
    const x = this.mesa;
    if (!x || !x.quieto) return;
    sonar({ tono: 196 + i * 30, dura: 0.55, onda: 'triangle', volumen: 0.09 });
    if (!x.tablero.soplar(i)) { sonar({ tono: 120, hasta: 90, dura: 0.12, onda: 'square', volumen: 0.05, demora: 0.1 }); return j.avisar('Por ahí no hay para dónde.', 1500); }
    x.mesada.ir(x.tablero.barco); x.quieto = false;
  }

  /* ---- El barco ---- */
  private plantar(): Nave {
    const n = (this.nave = new Nave()), a = this.pista!.en(0);
    n.objeto.position.set(...a.pos); n.objeto.rotation.y = Math.PI - a.yaw;
    this.escena!.poner(n.objeto);
    return n;
  }
  private trazar(l: Vec3[]): Pista { return (this.pista ??= new Pista([...l].reverse().slice(0, Math.max(6, l.length - FRENA)))); }
  private romper(j: Juego, l: Vec3[]): void {
    if (this.escena) return;
    const e = (this.escena = new Escena(j)); this.trazar(l);
    const n = this.plantar(), [x, y, z] = [n.objeto.position.x, n.objeto.position.y, n.objeto.position.z];
    this.hielos = HIELOS;
    for (let i = 0; i < HIELOS; i++) {
      const a = (i / HIELOS) * Math.PI * 2 + 0.4, c: Vec3 = [x + Math.cos(a) * 1.75, y - 1.1, z + Math.sin(a) * 1.75], o = tempano(2.6, i);
      let queda = AGUANTA;
      o.position.set(...c); e.poner(o);
      const b = e.blanco({ nombre: 'Hielo viejo', radio: 0.75, centro: () => [c[0], c[1] + 1.7, c[2]], alGolpear: (q) => {
        if (queda <= 0) return;
        q.render.particulas.estallar([c[0] - 0.5, c[1] + 1.4, c[2] - 0.5], { arriba: '#e6f7ff', lado: '#a9d8ee' }, 14); sonar({ tono: 1300, hasta: 500, dura: 0.16, onda: 'triangle', volumen: 0.08 });
        if (--queda) { o.scale.y = 1.9; return; }
        e.sacar(o); e.salvar(b);
        if (--this.hielos) return;
        this.limpiar(); this.m.avanza(j, 'escarcha', 3); q.avisar('El barco cruje, y se afloja. Subite: se maneja con A y D, y el casco aguanta tres golpes.', 6500);
      } });
    }
  }
  private navegar(j: Juego, dt: number, l: Vec3[]): void {
    if (!this.escena) {
      const e = (this.escena = new Escena(j)), pista = this.trazar(l), n = this.plantar();
      new Bajada(pista.largo, j.semilla).tempanos.forEach((t, i) => { const o = tempano(1.9, i), { pos } = pista.en(t.en + PROA + 0.5, t.lado); o.position.set(pos[0], pos[1] - 0.6, pos[2]); e.poner(o); });
      e.charla({ radio: 1.3, nombre: 'El barco de la abuela', rotulo: 'Subirse', centro: () => [n.objeto.position.x, n.objeto.position.y + (this.viaje ? -99 : 0.8), n.objeto.position.z], alUsar: (q) => this.subir(q) });
    }
    const v = this.viaje, n = this.nave!, u = j.jugador;
    if (!v) return n.actualizar(dt, false);
    // Si algo más lo bajó, por ejemplo volver a nacer, el barco vuelve arriba.
    if (u.montura !== v.montura) return this.volver();
    const { b } = v, a = this.pista!.en(b.va, b.corrido);
    n.objeto.position.set(...a.pos); n.objeto.rotation.y = Math.PI - a.yaw; v.cabecea += (a.cae - v.cabecea) * Math.min(1, dt * 7); n.objeto.rotation.x = v.cabecea; n.actualizar(dt, true, -v.timon);
    if ((this.roza -= dt) <= 0) { this.roza = 0.14; j.render.particulas.estallar([a.pos[0] - 0.5, a.pos[1] - 0.2, a.pos[2] - 0.5], { arriba: '#ffffff', lado: '#dcefff' }, 3); sonar({ tono: 150 + b.rapidez * 12, hasta: 110, dura: 0.14, onda: 'triangle', volumen: 0.025 }); }
    this.m.tarjeta({ titulo: b.golpes ? `Casco: ${CASCO - b.golpes} de ${CASCO}` : 'A y D para esquivar', grande: `${Math.max(0, Math.round(b.largo - b.va))} m`, parte: b.va / b.largo, apura: b.golpes === CASCO - 1 });
    if (b.hundido) { this.bajar(j); this.volver(); return j.avisar('El casco no dio más y te dejó en la nieve. El barco volvió solo a su lugar: es de los que insisten.', 5500); }
    if (!b.llego) return;
    this.bajar(j); this.m.tarjeta(null); this.viaje = null;
    this.m.avanza(j, 'escarcha', LISTA);
    this.m.decir(j, 'escarcha', 'El barco de la abuela', 'otra vez en casa', NAVE, [{ texto: 'Mostrárselo a la jarl' }]);
  }
  private subir(j: Juego): void {
    if (this.m.g().pasos.escarcha !== 3 || this.viaje) return;
    if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
    const pista = this.pista!, b = new Bajada(pista.largo, j.semilla), a = pista.en(0), yo = this;
    const montura: Montura = { ocupa: true, get rumbo() { return pista.en(b.va).yaw; }, llevar(u: Jugador, _: Mundo, i, dt) {
      const v = yo.viaje;
      if (!v || v.montura !== montura) { u.montura = null; return; }
      v.timon = i.lateral;
      if (b.pasar(dt, i.lateral)) { sonar({ tono: 110, hasta: 50, dura: 0.35, onda: 'sawtooth', volumen: 0.11 }); const { pos } = pista.en(b.va, b.corrido); j.render.particulas.estallar([pos[0] - 0.5, pos[1] + 0.6, pos[2] - 0.5], { arriba: '#e6f7ff', lado: '#a9d8ee' }, 26); }
      const { pos, yaw } = pista.en(b.va, b.corrido);
      // La vista dobla con el barco, y se puede mirar para donde uno quiera.
      let g = yaw - v.yaw; g = Math.atan2(Math.sin(g), Math.cos(g)); u.yaw += g; v.yaw = yaw; u.pitch -= v.cabecea - v.mira; v.mira = v.cabecea;
      u.pos = [pos[0] + Math.sin(yaw) * PROA, pos[1] + CUBIERTA - Math.tan(v.cabecea) * PROA, pos[2] - Math.cos(yaw) * PROA]; u.vel = [Math.sin(yaw) * b.rapidez, 0, -Math.cos(yaw) * b.rapidez]; u.enSuelo = true;
    } };
    this.viaje = { b, montura, timon: 0, yaw: a.yaw, cabecea: 0, mira: 0 };
    j.jugador.montura = montura; j.jugador.yaw = a.yaw; j.jugador.pitch = -0.12;
    acorde(294, 392, 494);
  }
  /** Deja a quien maneja parado en el camino. */
  private bajar(j: Juego): void {
    const v = this.viaje;
    if (!v || j.jugador.montura !== v.montura) return;
    const l = this.lugares(j)!, u = j.jugador;
    u.montura = null; u.vel = [0, 0, 0];
    u.pos = medio(l.reduce((a, p) => (plano(medio(p), u.pos) < plano(medio(a), u.pos) ? p : a)));
  }
  private volver(): void { this.viaje = null; this.m.tarjeta(null); const a = this.pista!.en(0), o = this.nave!.objeto; o.position.set(...a.pos); o.rotation.set(0, Math.PI - a.yaw, 0); }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.escena = null; this.mesa = null; this.nave = null; this.hielos = 0; }
  actualizar(j: Juego, dt: number): void {
    const p = this.m.g().pasos.escarcha, u = j.jugador.pos;
    if (this.escena && p !== this.paso && p !== LISTA) this.limpiar();
    this.paso = p;
    if (p === 1) { const s = this.lugarMesa(j); if (!s || plano(medio(s), u) < SE_VE) this.jugar(j, dt); else this.limpiar(); return; }
    const l = p === 2 || p === 3 ? this.lugares(j) : undefined;
    // Sin por dónde subir, el barco baja solo.
    if (l === null) { this.m.avanza(j, 'escarcha', LISTA); return this.m.decir(j, 'escarcha', 'El barco de la abuela', 'otra vez en casa', NAVE, [{ texto: 'Mostrárselo a la jarl' }]); }
    if (l && (this.viaje || plano(medio(l[l.length - 1]!), u) < SE_VE)) { if (p === 2) this.romper(j, l); else this.navegar(j, dt, l); return; }
    // Recién llegado, se queda donde frenó mientras haya alguien cerca.
    if (p === LISTA && this.nave && plano([this.nave.objeto.position.x, 0, this.nave.objeto.position.z], u) < SE_VE) return this.nave.actualizar(dt, false);
    if (this.escena) this.limpiar();
  }
  olvidar(): void { this.ruta = undefined; this.sitio = undefined; this.escena = null; this.mesa = null; this.nave = null; this.hielos = 0; this.viaje = null; this.pista = null; this.paso = 0; }
}
