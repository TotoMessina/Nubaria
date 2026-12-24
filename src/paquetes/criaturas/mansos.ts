import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { Ciervo } from './ciervo';
import { FiguraAlbor, FiguraPizpa } from './dibujo';
import { Urraca } from './urraca';

/** Lo que les gusta, y cuántas veces hay que convidarles. */
export const COMIDA_URRACA = ['jardin:baya', 'jardin:nabo', 'jardin:compota', 'pesca:brumina'], COMIDA_CIERVO = ['jardin:baya', 'jardin:nabo'], CONFIA = 3;
/** Segundos entre un regalo y otro. */
const CADA_REGALO = 200;
const REGALOS: [id: string, cantidad: number, peso: number][] = [
  ['base:esquirla', 1, 3], ['base:nubita', 2, 4], ['jardin:baya', 1, 4], ['jardin:semilla-baya', 2, 3], ['base:arcilla', 3, 4], ['prisma:cristal', 1, 2], ['hongos:espora', 1, 2], ['escarcha:hielo', 2, 2],
];

export interface Guardado { urraca: { quieta: boolean; pos: Vec3; lleva: [id: string, cantidad: number] | null } | null; ciervo: { quieto: boolean; pos: Vec3 } | null }

/** Los animales que ya son de quien juega. */
export class Mansos {
  urraca: Urraca | null = null;
  ciervo: Ciervo | null = null;
  private figUrraca: FiguraPizpa | null = null;
  private figCiervo: FiguraAlbor | null = null;
  private regalo = CADA_REGALO;
  private esRegalo = false;

  guardar(j: Juego): Guardado {
    const { urraca: u, ciervo: c } = this;
    return { urraca: u && { quieta: u.quieta, pos: [...u.pos], lleva: u.botin && [j.registro.def(u.botin.num).id, u.botin.cantidad] }, ciervo: c && { quieto: c.quieto, pos: [...c.cuerpo.pos] } };
  }
  iniciar(j: Juego, g: Guardado | null): void {
    this.urraca = this.ciervo = this.figUrraca = this.figCiervo = null;
    this.regalo = CADA_REGALO;
    if (g?.urraca) {
      const { pos, quieta, lleva } = g.urraca;
      this.sumarUrraca(j, pos).quieta = quieta;
      if (lleva && j.registro.existe(lleva[0])) j.caidos.soltar(j.registro.num(lleva[0]), lleva[1], pos);
    }
    if (g?.ciervo) this.sumarCiervo(j, g.ciervo.pos).quieto = g.ciervo.quieto;
  }

  sumarUrraca(j: Juego, pos: Vec3): Urraca {
    const u = (this.urraca = new Urraca([...pos]));
    this.figUrraca = new FiguraPizpa('#cbbf9a');
    j.render.objetos.add(this.figUrraca.objeto);
    const charla: Interactuable = {
      nombre: 'Tu urraca',
      get radio() { return u.libre || u.quieta ? 0.45 : 0; }, centro: () => u.centro,
      get rotulo() { return u.quieta ? 'Decirle a la urraca que te siga' : 'Decirle a la urraca que se quede'; },
      alUsar(juego) {
        u.quieta = !u.quieta;
        cariño(juego, u.centro);
        trinar();
        juego.avisar(u.quieta ? 'La urraca se queda acá.' : 'La urraca te sigue.', 1800);
      },
    };
    j.interactuables.add(charla);
    return u;
  }
  sumarCiervo(j: Juego, pos: Vec3): Ciervo {
    const c = (this.ciervo = new Ciervo(pos));
    this.figCiervo = new FiguraAlbor(true);
    j.render.objetos.add(this.figCiervo.objeto);
    j.interactuables.add({
      nombre: 'Tu ciervo',
      get radio() { return c.montado ? 0 : 0.85; }, centro: () => c.centro,
      get rotulo() { return !j.jugador.agachado ? 'Montar al ciervo' : c.quieto ? 'Decirle al ciervo que te siga' : 'Decirle al ciervo que se quede'; },
      alUsar(juego) {
        if (juego.jugador.agachado) {
          c.quieto = !c.quieto;
          cariño(juego, c.centro);
          juego.avisar(c.quieto ? 'El ciervo te espera acá.' : 'El ciervo te sigue.', 1800);
          return;
        }
        if (juego.jugador.montura) return;
        if (!c.montar(juego.mundo, juego.jugador)) return juego.avisar('Acá no hay altura para montar.', 2000);
        const t = juego.entrada.mapa;
        juego.avisar(`${t.nombre('correr')}: galopar. ${t.nombre('saltar')}: saltar. ${t.nombre('agacharse')}: bajarte.`, 4500);
        sonar({ tono: 300, hasta: 420, dura: 0.15, onda: 'triangle', volumen: 0.08 });
      },
    });
    return c;
  }

  actualizar(j: Juego, dt: number): void {
    const p = j.jugador, { urraca: u, ciervo: c } = this;
    if (c) {
      if (c.montado && (p.montura !== c || c.pideBajar)) { c.bajar(j.mundo, p); j.entrada.desfijar(); }
      // Mientras quien juega vuela o navega, espera; al pisar tierra, vuelve a su lado.
      if (!c.montado && c.seguir(j.mundo, p.pos, p.enSuelo && !p.montura, dt)) j.render.particulas.estallar([c.centro[0] - 0.5, c.centro[1] - 0.5, c.centro[2] - 0.5], { arriba: '#a98f6a', lado: '#8a5a35' }, 14);
      this.figCiervo!.actualizar(c, dt);
    }
    if (!u) return;
    const s = u.actualizar(j.mundo, j.caidos, { pos: p.pos, rapidez: Math.hypot(...p.vel), firme: p.enSuelo && !p.montura }, dt);
    if (s === 'junta') sonar({ tono: 1500, hasta: 1900, dura: 0.07, onda: 'triangle', volumen: 0.05 });
    else if (s === 'encuentra') { u.botin = this.elegir(j); this.esRegalo = true; }
    else if (s === 'entrega' && u.botin) {
      j.caidos.soltar(u.botin.num, u.botin.cantidad, [p.pos[0], p.pos[1] + 1, p.pos[2]], [0, 0, 0], 0);
      if (this.esRegalo) j.avisar(`La urraca te trajo un regalo: ${j.registro.def(u.botin.num).nombre.toLowerCase()}.`, 2500);
      u.botin = null;
      this.esRegalo = false;
      trinar();
    }
    if (u.libre && (this.regalo -= dt) <= 0) { this.regalo = CADA_REGALO; u.pasear(p.pos); }
    this.figUrraca!.actualizar(u, dt);
  }
  private elegir(j: Juego): { num: number; cantidad: number } {
    const hay = REGALOS.filter(([id]) => j.registro.existe(id));
    let t = Math.random() * hay.reduce((s, r) => s + r[2], 0);
    const r = hay.find((x) => (t -= x[2]) <= 0) ?? hay[0]!;
    return { num: j.registro.num(r[0]), cantidad: r[1] };
  }
}

export const trinar = (): void => [1500, 1900, 1650].forEach((tono, i) => sonar({ tono, hasta: tono * 1.25, dura: 0.07, onda: 'triangle', volumen: 0.05, demora: i * 0.09 }));
export const cariño = (j: Juego, [x, y, z]: Vec3): void => j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#ff8fa0', lado: '#ffd0d6' }, 12);
