import { rayo } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Jugador } from '../../motor/jugador';
import { sonar } from '../../motor/sonido';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { blanco, cadena } from './centella';
import type { Efectos } from './efectos';
import type { Objetos } from './objetos';
import { enemigos, metros, type Ayuda, type Poder, type Tecla } from './rol';

/** Lo que gasta tirar el escudo, cada medio corazón que para y cada segundo de embestida. */
export const TIRA = 10, PARA = 3, EMBISTE = 16;
const TOQUE = 0.2;
/** El escudo en vuelo: metros por segundo, metros si no hay a quién pegarle, y medios corazones. */
export const RAPIDO = 26, LEJOS = 18, DANO = 5;
/** La embestida: metros por segundo, a cuánto pega, medios corazones y segundos para volver a pegarle al mismo. */
const CORRE = 11.5, ALCANZA = 1.6, CHOQUE = 4, DESCANSO = 0.8;
/** Segundos de bastión, y medios corazones que devuelve. */
export const BASTION = 9, CURA = 4;

/** ¿Viene de adelante? Quien pega empuja en la dirección en que venía. */
export function deFrente(yaw: number, empuje?: Readonly<Vec3>): boolean {
  const l = empuje ? Math.hypot(empuje[0], empuje[2]) : 0;
  return l > 0 && (empuje![2] * Math.cos(yaw) - empuje![0] * Math.sin(yaw)) / l > 0.1;
}
/** Corre hacia donde mira, sin despegar del piso. */
export function embestir(j: Jugador): void { j.vel[0] = Math.sin(j.yaw) * CORRE; j.vel[2] = -Math.cos(j.yaw) * CORRE; }

/** Un toque: el escudo sale, rebota y vuelve. Mantener: escudo en alto, y corriendo, embestida. */
export class Baluarte implements Poder {
  private lleva = -1;
  private alto = false;
  /** El escudo en vuelo y lo que le falta tocar. Sin nada más, vuelve a la mano. */
  private vuelo: { pos: Vec3; van: (Golpeable | Vec3)[]; gira: number } | null = null;
  private choco = new Map<Golpeable, number>();
  furia = 0;
  constructor(private a: Ayuda, private efectos: () => Efectos | null, private objetos: () => Objetos | null) {}
  get ocupado(): boolean { return this.alto || !!this.vuelo; }
  get enAlto(): boolean { return this.alto; }
  cortar(): void { this.lleva = -1; this.alto = false; this.vuelo = null; this.furia = 0; this.choco.clear(); }

  guardia(j: Juego, dano: number, empuje?: Vec3): number {
    if (this.furia > 0) { this.suena(); return 0; }
    if (!this.alto || !deFrente(j.jugador.yaw, empuje) || !this.a.gastar(PARA * dano)) return dano;
    this.suena();
    this.a.usar(1, true);
    this.a.cargar(8);
    return 0;
  }
  private suena(): void { sonar({ tono: 620, hasta: 410, dura: 0.3, onda: 'triangle', volumen: 0.11 }); }
  private mano(j: Juego): Vec3 { const o = j.jugador.ojos, d = j.jugador.mirada, c = Math.cos(j.jugador.yaw), s = Math.sin(j.jugador.yaw); return [o[0] - c * 0.38 + d[0] * 0.75, o[1] - 0.34 + d[1] * 0.75, o[2] - s * 0.38 + d[2] * 0.75]; }
  private tirar(j: Juego): void {
    if (this.vuelo || !this.a.gastar(TIRA)) return;
    const yo = j.jugador, o = yo.ojos, d = yo.mirada, g = blanco(j.mundo, yo, j.golpeables);
    const lejos = rayo(j.mundo, o, d, LEJOS, true), l = lejos ? Math.max(1, metros(lejos.punto, o) - 0.4) : LEJOS;
    this.vuelo = { pos: this.mano(j), van: g ? cadena(g, j.golpeables, 1 + this.a.nivel) : [[o[0] + d[0] * l, o[1] + d[1] * l, o[2] + d[2] * l]], gira: 0 };
    sonar({ tono: 300, hasta: 760, dura: 0.2, onda: 'triangle', volumen: 0.09 });
  }
  private volar(j: Juego, dt: number): void {
    const v = this.vuelo!;
    let queda = RAPIDO * dt;
    v.gira += dt * 18;
    while (queda > 0) {
      const va = v.van[0], esPunto = Array.isArray(va), vivo = va && !esPunto && va.radio > 0 && j.golpeables.has(va);
      if (va && !esPunto && !vivo) { v.van.shift(); continue; }
      const meta = !va ? this.mano(j) : esPunto ? va : (va as Golpeable).centro(), l = metros(meta, v.pos);
      if (l > queda) { for (const e of [0, 1, 2] as const) v.pos[e] += ((meta[e] - v.pos[e]) / l) * queda; break; }
      queda -= l;
      const dir: Vec3 = l > 0.01 ? [(meta[0] - v.pos[0]) / l, 0.15, (meta[2] - v.pos[2]) / l] : [0, 0, 0];
      v.pos = [...meta] as Vec3;
      if (!va) { this.vuelo = null; sonar({ tono: 240, dura: 0.08, onda: 'triangle', volumen: 0.1 }); if (!this.a.probando) return; this.a.usar(1); return; }
      v.van.shift();
      if (vivo) { (va as Golpeable).alGolpear(j, dir, { dano: DANO + this.a.nivel - 1, empuje: 1.2, congela: 0 }); this.a.usar(1, true); this.a.cargar(8); }
      this.suena();
      j.render.particulas.estallar([v.pos[0] - 0.5, v.pos[1] - 0.5, v.pos[2] - 0.5], { arriba: '#e9b949', lado: '#efe4c8' }, 8);
    }
    // Acostado, pero inclinado hacia quien lo tiró, para que se vea.
    this.objetos()?.escudo(v.pos, [-Math.sin(j.jugador.yaw) * 0.8, 1, Math.cos(j.jugador.yaw) * 0.8], v.gira);
  }
  private cargarContra(j: Juego, dt: number): void {
    const yo = j.jugador;
    if (!this.a.gastar(EMBISTE * dt)) { this.a.agotar(); this.alto = false; this.lleva = -1; return; }
    embestir(yo);
    const p: Vec3 = [yo.pos[0] + Math.sin(yo.yaw) * 0.9, yo.pos[1] + 0.9, yo.pos[2] - Math.cos(yo.yaw) * 0.9];
    for (const g of enemigos(j.golpeables, p, ALCANZA)) {
      if (this.choco.has(g)) continue;
      this.choco.set(g, DESCANSO);
      g.alGolpear(j, [Math.sin(yo.yaw), 0.3, -Math.cos(yo.yaw)], { dano: CHOQUE + this.a.nivel - 1, empuje: 2.4, congela: 0 });
      this.a.usar(1, true); this.a.cargar(8); this.suena();
      j.render.cuerpo.sacudir(1);
    }
  }
  actualizar(j: Juego, dt: number, t: Tecla): void {
    const yo = j.jugador;
    this.furia = Math.max(0, this.furia - dt);
    for (const [g, s] of this.choco) if (s <= dt) this.choco.delete(g); else this.choco.set(g, s - dt);
    if (t.baja) this.lleva = 0; else if (this.lleva >= 0) this.lleva += dt;
    if (t.sube && this.lleva >= 0 && this.lleva < TOQUE) this.tirar(j);
    if (!t.pide || !t.libre) this.lleva = -1;
    this.alto = this.lleva >= TOQUE && !this.vuelo;
    if (this.alto && yo.enSuelo && j.entrada.corre && j.entrada.avance > 0) this.cargarContra(j, dt);
    if (this.vuelo) this.volar(j, dt);
    else if (this.alto) { const o = yo.ojos, d = yo.mirada, c = Math.cos(yo.yaw), s = Math.sin(yo.yaw); this.objetos()?.escudo([o[0] - c * 0.36 + d[0] * 0.95, o[1] - 0.5 + d[1] * 0.95, o[2] - s * 0.36 + d[2] * 0.95], [d[0] - c * 0.25, d[1], d[2] - s * 0.25], 0); }
  }
  /** Bastión: un rato sin que nada te lastime, y algo de vida de vuelta. */
  maximo(j: Juego): boolean {
    const p = j.jugador.pos;
    this.furia = BASTION;
    j.salud.curar(CURA);
    j.eventos.emitir('salud', undefined);
    this.efectos()?.onda([p[0], p[1] + 0.06, p[2]], 6, ['#fff3cf', '#e9b949']);
    for (const g of enemigos(j.golpeables, p, 6)) { const c = g.centro(), l = Math.max(0.1, metros(c, p)); g.alGolpear(j, [(c[0] - p[0]) / l, 0.3, (c[2] - p[2]) / l], { dano: 2, empuje: 2.6, congela: 0 }); }
    [262, 330, 392, 523].forEach((tono, i) => sonar({ tono, dura: 0.6, onda: 'triangle', volumen: 0.1, demora: i * 0.07 }));
    return true;
  }
}
