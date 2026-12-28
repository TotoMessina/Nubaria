import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Color, Golpeable, Vec3 } from '../../motor/tipos';
import { Senal } from '../bandos/dibujo';
import type { Cultura } from '../ciudades/tipos';
import { Guardia } from '../guardias/guardia';
import { caminoA, celdaDe } from '../pueblo/caminos';
import { baranda, type Campo } from './campo';
import { almohadon, type Pendon } from './dibujo';
import { type Bando, descanso, finalDe, GENTE, PESA, RADIO, RINDE, type Toma, tomar, vidaDe } from './reglas';

/** Cómo se ve cada lado. */
export interface Lado { nombre: string; color: Color; cultura: string; suya?: Pick<Cultura, 'roles' | 'aspecto'> | undefined }
/** Bloques por segundo, metros a los que pega y a los que ve a alguien, segundos entre golpes y los que tarda en irse a sentar. */
const CORRE = 3.7, PEGA = 1.75, VE = 6.5, CADA = 1.5, ANTES = 0.4, CAE = 1.1;
const LEJOS = 55;
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];

/** Alguien de un lado. Cuando no puede más se sienta un rato en su campamento, y vuelve. */
class Peleador {
  estado: 'pelea' | 'cae' | 'sienta' = 'pelea';
  vida: number;
  va: number;
  private readonly cuerpo: Guardia;
  private readonly senal: Senal;
  private readonly blanco: Golpeable | null = null;
  private t = 0;
  private golpe = Math.random() * 0.5;
  private quieto = 0;
  private piensa: number;
  private elige = 3 + Math.random() * 3;
  constructor(private p: Pelea, readonly de: Bando, readonly n: number, pos: Vec3) {
    const { j } = p, l = p.lados[de];
    this.va = n % 3;
    this.piensa = n * 0.09;
    this.cuerpo = new Guardia(j, { cultura: l.cultura }, 401 + n * 37 + de * 13, medio(pos), undefined, l.suya);
    this.cuerpo.soltarFarol();
    this.cuerpo.empunar(almohadon(l.color));
    this.senal = new Senal('flecha', l.color);
    j.render.objetos.add(this.senal.objeto);
    this.vida = this.entera;
    if (de === p.mio) return;
    const frena = (s: number) => { this.quieto = Math.max(this.quieto, s); };
    this.blanco = { radio: 0.65, hostil: true, nombre: `Gente de ${l.nombre}`, centro: () => [this.pos[0], this.pos[1] + 1, this.pos[2]], alGolpear: (_, __, g) => this.recibir(g.dano, g.congela), atrapar: frena, dormir: frena };
    j.golpeables.add(this.blanco);
  }
  private get entera(): number { return vidaDe(this.de !== this.p.mio, this.p.ganadas); }
  get pos(): Vec3 { return this.cuerpo.pos; }
  get pelea(): boolean { return this.estado === 'pelea'; }
  recibir(dano: number, congela = 0): void {
    if (!this.pelea) return;
    const { j } = this.p;
    this.vida -= dano; this.golpe = Math.min(this.golpe, 0.4); this.quieto = Math.max(this.quieto, 0.4, congela);
    j.render.particulas.estallar([this.pos[0] - 0.5, this.pos[1] + 0.8, this.pos[2] - 0.5], { arriba: '#efe4cc', lado: this.p.lados[this.de].color }, 5);
    if (this.vida > 0) return;
    this.estado = 'cae'; this.t = 0; this.cuerpo.a.ruta = [];
    if (this.blanco) j.golpeables.delete(this.blanco);
    this.cuerpo.reaccionar('niega');
    sonar({ tono: 440, hasta: 260, dura: 0.18, onda: 'triangle', volumen: 0.05 });
  }
  actualizar(dt: number): void {
    const { p, cuerpo: c } = this, { j } = p;
    this.t += dt; this.quieto -= dt;
    let trabaja = false;
    if (this.estado === 'cae') { if (this.t > CAE) this.sentarse(); }
    else if (this.estado === 'sienta') { if (this.t > descanso(p.puntos[this.de], p.puntos[1 - this.de]!)) { this.estado = 'pelea'; this.vida = this.entera; c.sentar(null); if (this.blanco) j.golpeables.add(this.blanco); } }
    else if (this.quieto <= 0) {
      const rival = this.rival();
      if (rival && rival.d < PEGA) {
        c.a.ruta = []; c.mirar(rival.pos);
        this.golpe += dt; trabaja = this.golpe > CADA - ANTES;
        if (this.golpe >= CADA) { this.golpe = 0; if (rival.quien) rival.quien.recibir(2); else p.pegar(this.pos); }
      } else {
        this.golpe = Math.max(0, this.golpe - dt);
        if ((this.elige -= dt) <= 0) { this.elige = 3 + Math.random() * 2; this.va = p.conviene(this); }
        if ((this.piensa -= dt) <= 0) this.pensar(rival?.pos ?? null);
      }
    }
    c.animar(trabaja ? 'trabaja' : this.estado === 'sienta' ? 'sentado' : 'quieto');
    c.actualizar(dt, this.pelea && this.quieto <= 0 ? CORRE : 0, false);
    this.senal.objeto.visible = this.pelea;
    this.senal.actualizar(this.pos, dt);
  }
  /** El más cercano del otro lado, contando a quien juega. */
  private rival(): { pos: Vec3; d: number; quien: Peleador | null } | null {
    const { p } = this, u = p.j.jugador;
    let mejor: ReturnType<Peleador['rival']> = null;
    const mira = (pos: Vec3, quien: Peleador | null) => { const d = plano(pos, this.pos); if (d < (mejor?.d ?? VE) && Math.abs(pos[1] - this.pos[1]) < 2) mejor = { pos, d, quien }; };
    for (const q of p.gente) if (q.de !== this.de && q.pelea) mira(q.pos, q);
    // A quien juega lo encaran de a tres, como mucho.
    if (this.de !== p.mio && this.n % 2 === 0) mira(u.pos, null);
    return mejor;
  }
  private pensar(rival: Vec3 | null): void {
    const { p, cuerpo: { a } } = this, m = p.j.mundo, de = celdaDe(m, a.pos), l = p.campo.puestos[this.va]!, puesto = l[(this.n * 5 + this.de * 3) % l.length]!;
    this.piensa = 0.6 + (this.n % 4) * 0.08;
    if (!de) return;
    // Persigue sólo cerca del pendón que cuida: no se va detrás de nadie por todo el campo.
    const tras = rival && plano(rival, medio(p.campo.pendones[this.va]!)) < RADIO + 4 ? celdaDe(m, rival) : null, meta = tras ?? puesto;
    if (plano(de, meta) < 0.6) { a.ruta = []; return; }
    const r = caminoA(m, de, meta, 700, baranda(m));
    if (r) a.ruta = r.slice(1);
  }
  private sentarse(): void {
    const { p, cuerpo: c } = this, l = p.campo.tiendas[this.de], q = medio(l[(this.n * 7 + 2) % l.length]!), nube = () => p.j.render.particulas.estallar([c.pos[0] - 0.5, c.pos[1] + 0.6, c.pos[2] - 0.5], { arriba: '#c9463d', lado: '#ffe3a6' }, 14);
    nube(); c.a.pos = q; nube();
    c.mirar(medio(p.campo.sitio.centro));
    this.estado = 'sienta'; this.t = 0; this.piensa = 0;
    c.sentar(0);
  }
  liberar(): void { if (this.blanco) this.p.j.golpeables.delete(this.blanco); this.senal.liberar(); this.cuerpo.liberar(); }
}

/** Una batalla en marcha: tres pendones, dos lados, y gana quien junta los puntos primero. */
export class Pelea {
  readonly gente: Peleador[] = [];
  readonly puntos: [number, number] = [0, 0];
  readonly tomas: Toma[];
  final: Bando | 'empate' | 'lejos' | null = null;
  t = 0;
  private lejos = 0;
  private dichos = new Map<string, number>();
  constructor(readonly j: Juego, readonly campo: Campo, readonly lados: readonly [Lado, Lado], readonly mio: Bando, readonly ganadas: number, private avisar: (t: string) => void) {
    this.tomas = campo.pendones.map(() => ({ k: 0, de: null }));
    for (const de of [0, 1] as const) for (let i = 0; i < GENTE + Number(de !== mio); i++) { const l = campo.tiendas[de]; this.gente.push(new Peleador(this, de, i, l[(i * 7) % l.length]!)); }
  }
  private dice(t: string): void { if ((this.dichos.get(t) ?? -99) > this.t - 14) return; this.dichos.set(t, this.t); this.avisar(t); }
  /** A qué pendón le conviene ir: cerca, que no sea propio y donde no vayan ya todos. */
  conviene(q: Peleador): number {
    const nota = (i: number) => plano(q.pos, this.campo.pendones[i]!) * 0.5 + this.gente.filter((x) => x !== q && x.de === q.de && x.va === i).length * 4 + (this.tomas[i]!.de === q.de && Math.abs(this.tomas[i]!.k) > 0.95 ? 7 : 0);
    return [0, 1, 2].sort((a, b) => nota(a) - nota(b))[0]!;
  }
  /** Quiénes están alrededor de un pendón. */
  private cuantos(i: number): [number, number] {
    const c = medio(this.campo.pendones[i]!), en = (p: Vec3) => plano(p, c) < RADIO && Math.abs(p[1] - c[1]) < 3, n: [number, number] = [0, 0], u = this.j.jugador;
    for (const q of this.gente) if (q.pelea && en(q.pos)) n[q.de]++;
    if (en(u.pos) && !u.montura) n[this.mio] += PESA;
    return n;
  }
  /** Un almohadonazo a quien juega. Con poca vida, sólo empuja: acá nadie termina en el piso. */
  pegar(desde: Readonly<Vec3>): void {
    const { j } = this, u = j.jugador, d = plano(u.pos, desde) || 1, empuje: Vec3 = [((u.pos[0] - desde[0]) / d) * 4, 2, ((u.pos[2] - desde[2]) / d) * 4];
    if (j.salud.vida >= 3) { j.herir(1, 'Te dieron con un almohadón.', { empuje }); return; }
    if (!j.cubierto) u.empujar(empuje);
    this.dice('Estás sin aire. No te van a sacar más vida, pero tomate un respiro.');
  }
  actualizar(dt: number, pendones: readonly Pendon[]): void {
    this.t += dt;
    for (const q of this.gente) q.actualizar(dt);
    this.tomas.forEach((x, i) => {
      const c = this.campo.pendones[i]!;
      if (tomar(x, this.cuantos(i), dt) && x.de !== null) {
        const l = this.lados[x.de], bien = x.de === this.mio;
        this.j.render.particulas.estallar([c[0], c[1] + 2, c[2]], { arriba: l.color, lado: '#efe4cc' }, 30);
        sonar({ tono: bien ? 523 : 330, hasta: bien ? 784 : 247, dura: 0.35, onda: 'triangle', volumen: 0.09 });
        this.dice(bien ? '¡Tomaron un pendón!' : `${l.nombre} se quedó con un pendón.`);
      }
      pendones[i]?.actualizar(x.k, dt);
      if (x.de !== null) this.puntos[x.de] += RINDE * dt;
    });
    this.lejos = plano(this.j.jugador.pos, this.campo.sitio.centro) > LEJOS ? this.lejos + dt : 0;
    this.final = this.lejos > 10 ? 'lejos' : finalDe(this.puntos, this.t);
  }
  liberar(): void { for (const q of this.gente) q.liberar(); }
}
