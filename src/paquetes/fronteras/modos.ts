import { sonar } from '../../motor/sonido';
import type { Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { caminoA, celdaDe } from '../pueblo/caminos';
import { baranda } from './campo';
import { Ariete, Parapeto, type Pendon, Puerta } from './dibujo';
import { type Peleador, type Pelea } from './pelea';
import { ARIETE, type Bando, EMPUJE, finalDe, META, PUESTO, RADIO, reservas, RINDE, rueda, TIEMPO, type Tipo, type Toma, tomar } from './reglas';

export interface Marcador { titulo: string; grande: string; parte: number; apura: boolean }
type Fin = Bando | 'empate' | null;
/** A qué se juega: qué hay que tomar, a dónde va cada quien y cuándo termina. */
export interface Modo {
  /** Metros a los que ven a alguien del otro lado. */
  readonly ve: number;
  destino(q: Peleador): Vec3;
  /** Persigue sólo a quien esté así de cerca de ahí: nadie se va detrás de otro por todo el campo. */
  correa(q: Peleador): { de: Readonly<Vec3>; radio: number };
  /** De los tres rumbos, a cuál le conviene ir. */
  elegir?(q: Peleador): number;
  /** Algo para golpear cuando no hay nadie enfrente. */
  cosa?(q: Peleador): { pos: Vec3; golpear(dano: number): void } | null;
  /** Por dónde no se pasa. */
  tapa?(x: number, z: number): boolean;
  cayo?(de: Bando): void;
  vuelve?(de: Bando): boolean;
  /** Cuánto lleva ese lado y cuánto el otro, de 0 a 100: quien va perdiendo descansa menos. */
  marcas(de: Bando): [number, number];
  actualizar(dt: number, pendones: readonly (Pendon | null)[]): Fin;
  /** Quién iba adelante, si quien juega se va antes. */
  adelante(): Bando | null;
  marcador(mio: Bando): Marcador;
  /** Cómo terminó, para seguir a «Ganaron» o «Perdieron». */
  cuenta(mio: Bando): string;
  liberar(): void;
}
const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]), medio = ([x, y, z]: Readonly<Vec3>): Vec3 => [x + 0.5, y, z + 0.5];
const reloj = (s: number) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const lugar = (l: readonly Vec3[], q: Peleador): Vec3 => l[(q.n * 5 + q.de * 3) % l.length]!;
const suena = (bien: boolean) => sonar({ tono: bien ? 523 : 330, hasta: bien ? 784 : 247, dura: 0.35, onda: 'triangle', volumen: 0.09 });
const contra = (p: Pelea, mio: Bando) => `${p.lados[mio].nombre.replace(/^./, (l) => l.toUpperCase())} contra ${p.lados[1 - mio]!.nombre}`;

export const modoDe = (p: Pelea, tipo: Tipo | 'frontera', fuerza: number): Modo => (tipo === 'campo' ? new Abierto(p, fuerza) : tipo === 'puesto' ? new PorPuesto(p) : tipo === 'capital' ? new Asalto(p) : new Pendones(p));

/** La de siempre: tres pendones, y gana quien junta los puntos primero. */
class Pendones implements Modo {
  readonly ve = 6.5;
  private readonly puntos: [number, number] = [0, 0];
  private readonly tomas: Toma[];
  constructor(private p: Pelea) { this.tomas = p.campo.pendones.map(() => ({ k: 0, de: null })); }
  destino(q: Peleador): Vec3 { return lugar(this.p.campo.puestos[q.va]!, q); }
  correa(q: Peleador) { return { de: medio(this.p.campo.pendones[q.va]!), radio: RADIO + 4 }; }
  /** Cerca, que no sea propio y donde no vayan ya todos. */
  elegir(q: Peleador): number {
    const { p } = this, nota = (i: number) => plano(q.pos, p.campo.pendones[i]!) * 0.5 + p.gente.filter((x) => x !== q && x.de === q.de && x.va === i).length * 4 + (this.tomas[i]!.de === q.de && Math.abs(this.tomas[i]!.k) > 0.95 ? 7 : 0);
    return [0, 1, 2].sort((a, b) => nota(a) - nota(b))[0]!;
  }
  marcas(de: Bando): [number, number] { return [this.puntos[de], this.puntos[1 - de]!]; }
  actualizar(dt: number, pendones: readonly (Pendon | null)[]): Fin {
    const { p } = this;
    this.tomas.forEach((x, i) => {
      const c = p.campo.pendones[i]!;
      if (tomar(x, p.cuantos(medio(c)), dt) && x.de !== null) {
        const l = p.lados[x.de], bien = x.de === p.mio;
        p.j.render.particulas.estallar([c[0], c[1] + 2, c[2]], { arriba: l.color, lado: '#efe4cc' }, 30);
        suena(bien);
        p.dice(bien ? '¡Tomaron un pendón!' : `${l.nombre} se quedó con un pendón.`);
      }
      pendones[i]?.actualizar(x.k, dt);
      if (x.de !== null) this.puntos[x.de] += RINDE * dt;
    });
    return finalDe(this.puntos, p.t);
  }
  adelante(): Bando | null { const [a, b] = this.puntos; return a === b ? null : a > b ? 0 : 1; }
  marcador(mio: Bando): Marcador { const a = this.puntos[mio], b = this.puntos[1 - mio]!; return { titulo: `${contra(this.p, mio)} · ${this.tomas.filter((x) => x.de === mio).length} de 3 pendones`, grande: `${Math.floor(a)} a ${Math.floor(b)}`, parte: Math.min(1, a / META), apura: b > a + 15 }; }
  cuenta(mio: Bando): string { return `${Math.floor(this.puntos[mio])} a ${Math.floor(this.puntos[1 - mio]!)}`; }
  liberar(): void {}
}

/** Campo abierto: no hay nada que tomar. Cada vez que alguien se sienta, a su lado le queda un aliento menos. */
class Abierto implements Modo {
  readonly ve = 9;
  private readonly tenian: [number, number];
  private readonly quedan: [number, number];
  private readonly abre: [number, number] = [0, 0];
  constructor(private p: Pelea, fuerza: number) { this.tenian = [reservas(fuerza), reservas(1 - fuerza)]; this.quedan = [...this.tenian]; }
  destino(q: Peleador): Vec3 { return lugar(this.p.campo.puestos[q.va]!, q); }
  correa() { return { de: medio(this.p.campo.sitio.centro), radio: 10 }; }
  /** Vuelven de a tres, o de a uno si ya no queda nadie de pie: de a uno contra todos no dura nadie. */
  vuelve(de: Bando): boolean {
    if (!this.quedan[de]) return false;
    const { p } = this, l = p.gente.filter((q) => q.de === de);
    if (l.filter((q) => q.listo).length >= 3 || !l.some((q) => q.pelea)) this.abre[de] = p.t + 0.4;
    return p.t < this.abre[de];
  }
  /** Va al rumbo donde haya más gente enfrente. */
  elegir(q: Peleador): number {
    const { p } = this, nota = (i: number) => p.gente.filter((x) => x.de !== q.de && x.pelea && plano(x.pos, p.campo.pendones[i]!) < 8).length * 3 - plano(q.pos, p.campo.pendones[i]!) * 0.4;
    return [0, 1, 2].sort((a, b) => nota(b) - nota(a))[0]!;
  }
  cayo(de: Bando): void { this.quedan[de] = Math.max(0, this.quedan[de] - 1); if (this.quedan[de] === 5) this.p.dice(de === this.p.mio ? 'A tu lado le queda poco aliento.' : `¡A ${this.p.lados[de].nombre} le queda poco aliento!`); }
  marcas(de: Bando): [number, number] { return [(this.quedan[de] / this.tenian[de]) * 180, (this.quedan[1 - de]! / this.tenian[1 - de]!) * 180]; }
  actualizar(): Fin {
    const [a, b] = this.quedan;
    if (a && b && this.p.t < TIEMPO.campo) return null;
    return a === b ? 'empate' : a > b ? 0 : 1;
  }
  adelante(): Bando | null { const [a, b] = this.quedan; return a === b ? null : a > b ? 0 : 1; }
  marcador(mio: Bando): Marcador { const a = this.quedan[mio], b = this.quedan[1 - mio]!; return { titulo: `Aliento · ${reloj(TIEMPO.campo - this.p.t)}`, grande: `${a} a ${b}`, parte: a / this.tenian[mio], apura: a + 4 < b }; }
  cuenta(mio: Bando): string { return `con ${this.quedan[mio]} de aliento contra ${this.quedan[1 - mio]!}`; }
  liberar(): void {}
}

/** Lo común a tomar un solo pendón que ya tiene dueño: hay que sacárselo y aguantar ahí. */
abstract class Tomado implements Modo {
  readonly ve = 7;
  protected readonly toma: Toma = { k: 1, de: 1 };
  protected avance = 0;
  protected readonly centro: Vec3;
  constructor(protected p: Pelea) { this.centro = medio(p.campo.pendones[1]!); }
  protected get ataco(): boolean { return this.p.mio === 0; }
  destino(q: Peleador): Vec3 { return lugar(this.p.campo.puestos[1]!, q); }
  correa(_q: Peleador): { de: Readonly<Vec3>; radio: number } { return { de: this.centro, radio: 9 }; }
  /** Pasa un rato junto al pendón. `frena`: qué parte de lo que toma quien ataca se pierde. */
  protected pasa(dt: number, frena: number, suma: number, pendon: Pendon | null | undefined): void {
    const { p, toma } = this, [a, b] = p.cuantos(this.centro), n = a * EMPUJE;
    if (tomar(toma, [n > b ? b + (n - b) * (1 - frena) : n, b], dt) && toma.de !== null) {
      const bien = toma.de === p.mio;
      p.j.render.particulas.estallar([this.centro[0] - 0.5, this.centro[1] + 2, this.centro[2] - 0.5], { arriba: p.lados[toma.de].color, lado: '#efe4cc' }, 40);
      suena(bien);
      p.dice(toma.de ? (bien ? '¡Lo recuperaron! Ahora, a cuidarlo.' : `${p.lados[1].nombre} recuperó el pendón.`) : bien ? '¡Es de ustedes! Ahora hay que aguantar.' : `${p.lados[0].nombre} tomó el pendón. ¡Hay que sacárselo!`);
    }
    if (toma.de === 0) this.avance = Math.min(100, this.avance + suma * dt);
    pendon?.actualizar(toma.k, dt);
  }
  abstract actualizar(dt: number, pendones: readonly (Pendon | null)[]): Fin;
  abstract marcador(mio: Bando): Marcador;
  protected abstract tiempo: number;
  marcas(de: Bando): [number, number] { const a = this.avance, b = Math.min(100, (this.p.t / this.tiempo) * 100); return de ? [b, a] : [a, b]; }
  adelante(): Bando | null { return this.avance >= 50 ? 0 : 1; }
  cuenta(_mio: Bando): string { return `con la toma en ${Math.floor(this.avance)} de 100`; }
  liberar(): void {}
}

interface Defensa { pos: Vec3; vida: number; roto: number; obj: Parapeto; blanco: Golpeable; charla: Interactuable }
/** La toma de un puesto: quien defiende lo tiene desde antes, con parapetos adelante. */
class PorPuesto extends Tomado {
  protected tiempo = TIEMPO.puesto;
  private readonly defensas: Defensa[] = [];
  constructor(p: Pelea) {
    super(p);
    const { j, campo: { pendones, sitio: { hacia: [dx, dz] } } } = p, c = pendones[1]!, base = Math.atan2(-dx, -dz);
    for (let i = 0; i < PUESTO.parapetos; i++) {
      const a = base + (i - (PUESTO.parapetos - 1) / 2) * 0.95, x = Math.round(c[0] + Math.sin(a) * 3.6), z = Math.round(c[2] + Math.cos(a) * 3.6), y = j.mundo.cima(x, z) + 1;
      if (Math.abs(y - c[1]) > 3) continue;
      const pos: Vec3 = [x, y, z], d: Defensa = { pos, vida: PUESTO.vida, roto: 0, obj: new Parapeto(j, pos, a, p.lados[1].color), blanco: { radio: 0.9, cosa: true, nombre: 'Parapeto', ...(this.ataco ? { hostil: true } : {}), centro: () => [x + 0.5, y + 0.6, z + 0.5], alGolpear: (_, __, g) => { if (this.ataco) this.romper(d, g.dano); } }, charla: { radio: 1, nombre: 'Parapeto caído', rotulo: 'Volver a apilar', centro: () => [x + 0.5, y + 0.4, z + 0.5], alUsar: () => this.arreglar(d) } };
      this.defensas.push(d);
      if (this.ataco) j.golpeables.add(d.blanco);
    }
  }
  private romper(d: Defensa, dano: number): void {
    if (d.vida <= 0) return;
    const { j } = this.p;
    d.vida -= dano;
    j.render.particulas.estallar([d.pos[0], d.pos[1] + 0.6, d.pos[2]], { arriba: '#efe4cc', lado: '#cbb98f' }, 7);
    d.obj.poner(Math.max(0, d.vida / PUESTO.vida));
    if (d.vida > 0) return;
    d.roto = 0;
    j.golpeables.delete(d.blanco);
    if (!this.ataco) j.interactuables.add(d.charla);
    sonar({ tono: 220, hasta: 90, dura: 0.3, onda: 'triangle', volumen: 0.08 });
    this.p.dice(this.ataco ? '¡Cayó un parapeto! Ahora se toma más rápido.' : 'Cayó un parapeto. Podés volver a apilarlo.');
  }
  private arreglar(d: Defensa): void {
    const { j } = this.p;
    if (d.vida > 0) return;
    if (d.roto < PUESTO.arregla) { j.avisar('Las bolsas siguen rodando. Dales unos segundos.', 2000); return; }
    d.vida = PUESTO.vida; d.obj.poner(1); j.interactuables.delete(d.charla);
    sonar({ tono: 294, hasta: 440, dura: 0.25, onda: 'triangle', volumen: 0.08 });
  }
  cosa(q: Peleador) {
    if (q.de) return null;
    const d = this.defensas.find((x) => x.vida > 0 && plano(medio(x.pos), q.pos) < 2);
    return d ? { pos: medio(d.pos), golpear: (n: number) => this.romper(d, n) } : null;
  }
  override destino(q: Peleador): Vec3 {
    // Dos de cada tres van primero a los parapetos.
    const l = q.de || q.n % 3 === 0 ? [] : this.defensas.filter((d) => d.vida > 0);
    return l.length ? celdaDe(this.p.j.mundo, medio(l[q.n % l.length]!.pos)) ?? super.destino(q) : super.destino(q);
  }
  actualizar(dt: number, pendones: readonly (Pendon | null)[]): Fin {
    for (const d of this.defensas) if (d.vida <= 0) d.roto += dt;
    this.pasa(dt, this.defensas.filter((d) => d.vida > 0).length * PUESTO.frena, PUESTO.avanza, pendones[1]);
    return this.avance >= 100 ? 0 : this.p.t >= this.tiempo ? 1 : null;
  }
  marcador(mio: Bando): Marcador { return { titulo: `${mio ? 'Cuidá el puesto' : 'Tomá el puesto'} · ${reloj(this.tiempo - this.p.t)}`, grande: `Toma: ${Math.floor(this.avance)} %`, parte: mio ? 1 - this.avance / 100 : this.avance / 100, apura: mio ? this.toma.de === 0 : this.tiempo - this.p.t < 30 }; }
  override liberar(): void { for (const d of this.defensas) { d.obj.liberar(); this.p.j.golpeables.delete(d.blanco); this.p.j.interactuables.delete(d.charla); } }
}

/** El asalto a una capital: llevar el ariete hasta la puerta de honor, abrirla y tomar el pendón. */
class Asalto extends Tomado {
  protected tiempo = TIEMPO.capital;
  private readonly via: Vec3[];
  private readonly largo: number;
  private readonly puerta: Puerta;
  private readonly donde: Vec3;
  private readonly carro: Ariete;
  private readonly blanco: Golpeable;
  private s = 0;
  private golpes = 0;
  private espera = 0;
  private traba = 0;
  private pos: Vec3;
  constructor(p: Pelea) {
    super(p);
    const { j, campo: { pendones, campamentos, sitio: { hacia: [dx, dz] } } } = p, m = j.mundo, fin = pendones[1]!, tapa = baranda(m);
    // La puerta va en el camino, a unos pasos del pendón.
    const cerca = [4, 5, 3].flatMap((d) => { const x = Math.round(fin[0] - dx * d), z = Math.round(fin[2] - dz * d), c = celdaDe(m, [x + 0.5, m.cima(x, z) + 1, z + 0.5]); return c && Math.abs(c[1] - fin[1]) <= 3 ? [c] : []; }), camino = cerca.map((c) => [c, caminoA(m, campamentos[0], c, 3000, tapa)] as const).find(([, r]) => r);
    this.donde = camino?.[0] ?? fin;
    this.via = (camino?.[1] ?? caminoA(m, campamentos[0], fin, 3000, tapa) ?? [campamentos[0], fin]).map(medio);
    this.largo = Math.max(3, this.via.length - 1 - 2.4);
    this.s = Math.min(3, this.largo / 3);
    this.puerta = new Puerta(j, this.donde, Math.atan2(dx, dz), p.lados[1].color);
    this.pos = this.en(this.s);
    this.carro = new Ariete(j, [this.pos[0] - 0.5, this.pos[1], this.pos[2] - 0.5], p.lados[0].color);
    // Quien defiende lo puede trabar a golpes.
    this.blanco = { radio: 1.1, cosa: true, hostil: true, nombre: 'Ariete', centro: () => [this.pos[0], this.pos[1] + 1, this.pos[2]], alGolpear: (_, __, g) => { this.traba = Math.min(3, this.traba + g.dano * 0.3); j.render.particulas.estallar([this.pos[0] - 0.5, this.pos[1] + 0.6, this.pos[2] - 0.5], { arriba: '#8a6440', lado: '#5f4329' }, 6); } };
    if (!this.ataco) j.golpeables.add(this.blanco);
  }
  private en(s: number): Vec3 { const i = Math.max(0, Math.min(this.via.length - 1, Math.floor(s))), a = this.via[i]!, b = this.via[Math.min(this.via.length - 1, i + 1)]!, k = Math.min(1, s - i); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  private get abierta(): boolean { return this.puerta.abierta; }
  /** Qué tan adentro del marco está un punto: a lo largo del paso y a lo ancho. */
  private marco(x: number, z: number): [number, number] { const [dx, dz] = this.p.campo.sitio.hacia, u = x - this.donde[0] - 0.5, v = z - this.donde[2] - 0.5; return [u * dx + v * dz, u * -dz + v * dx]; }
  tapa(x: number, z: number): boolean { if (this.abierta) return false; const [a, b] = this.marco(x + 0.5, z + 0.5); return Math.abs(a) < 0.75 && Math.abs(b) < 2.3; }
  override destino(q: Peleador): Vec3 {
    // Quien defiende deja a uno de cada tres en el pendón.
    if (this.abierta || (q.de && q.n % 3 === 2)) return super.destino(q);
    const m = this.p.j.mundo, [dx, dz] = this.p.campo.sitio.hacia, i = Math.max(0, Math.min(this.via.length - 3, Math.round(this.s) + (q.de ? 2 : (q.n % 3) - 1))), v = this.via[i]!, l = (q.n % 2 ? 1 : -1) * (1.3 + (q.n % 4) * 0.4);
    return celdaDe(m, [v[0] - dz * l, v[1], v[2] + dx * l]) ?? celdaDe(m, v) ?? super.destino(q);
  }
  override correa(q: Peleador) { return this.abierta || (q.de && q.n % 3 === 2) ? { de: this.centro, radio: 8 } : { de: this.pos, radio: 8 }; }
  actualizar(dt: number, pendones: readonly (Pendon | null)[]): Fin {
    const { p } = this;
    this.puerta.actualizar(dt);
    this.traba = Math.max(0, this.traba - dt);
    const antes = this.s, n = p.cuantos(this.pos, ARIETE.radio);
    if (!this.abierta) {
      const v = this.traba > 0 ? 0 : rueda(n);
      this.s = Math.max(Math.min(3, this.largo / 3), Math.min(this.largo, this.s + v * dt));
      if (this.s >= this.largo && n[0] > 0 && !this.traba && (this.espera += dt) >= ARIETE.cada) {
        this.espera = 0; this.golpes++;
        this.carro.golpe(); this.puerta.golpe();
        sonar({ tono: 130, hasta: 60, dura: 0.35, onda: 'triangle', volumen: 0.16 });
        p.j.render.particulas.estallar([this.donde[0], this.donde[1] + 1.2, this.donde[2]], { arriba: '#94693f', lado: '#efe4cc' }, 12);
        if (this.golpes === 1) p.dice(this.ataco ? '¡Llegó el ariete! La puerta ya cruje.' : 'El ariete llegó a la puerta. ¡Hay que sacarlos de ahí!');
        if (this.golpes >= ARIETE.golpes) {
          this.puerta.abierta = true;
          p.j.golpeables.delete(this.blanco);
          suena(this.ataco);
          p.dice(this.ataco ? '¡Se abrió! Ahora, al pendón.' : '¡Se abrió la puerta! Todos al pendón.');
        }
      }
      this.empujarse();
      this.toma.k = 1; this.toma.de = 1;
      pendones[1]?.actualizar(1, dt);
    } else this.pasa(dt, 0, ARIETE.avanza, pendones[1]);
    this.pos = this.en(this.s);
    const a = this.en(this.s - 1), b = this.en(this.s + 1);
    if (antes !== this.s || p.t < 1) this.carro.poner(this.pos, Math.atan2(b[0] - a[0], b[2] - a[2]), this.s, dt); else this.carro.poner(this.pos, this.carro.malla.rotation.y, this.s, dt);
    return this.avance >= 100 ? 0 : p.t >= this.tiempo ? 1 : null;
  }
  /** Quien juega tampoco pasa por la puerta cerrada. */
  private empujarse(): void {
    const u = this.p.j.jugador, [a, b] = this.marco(u.pos[0], u.pos[2]);
    if (Math.abs(a) > 0.5 || Math.abs(b) > 1.7 || Math.abs(u.pos[1] - this.donde[1]) > 2.4) return;
    const [dx, dz] = this.p.campo.sitio.hacia, s = (a < 0 ? -0.5 : 0.5) - a;
    u.pos = [u.pos[0] + dx * s, u.pos[1], u.pos[2] + dz * s];
  }
  /** Todo el asalto de 0 a 100: la mitad es llegar y abrir. */
  private get todo(): number { return this.abierta ? 50 + this.avance / 2 : (this.s / this.largo) * 35 + (this.golpes / ARIETE.golpes) * 15; }
  override marcas(de: Bando): [number, number] { const a = this.todo, b = (this.p.t / this.tiempo) * 100; return de ? [b, a] : [a, b]; }
  override adelante(): Bando { return this.todo > 70 ? 0 : 1; }
  marcador(mio: Bando): Marcador {
    const quedan = reloj(this.tiempo - this.p.t), llega = this.s >= this.largo;
    return { titulo: `${mio ? 'Defendé la capital' : 'Asalto'} · ${quedan}`, grande: this.abierta ? `Toma: ${Math.floor(this.avance)} %` : llega ? `Puerta: ${this.golpes} de ${ARIETE.golpes}` : `Ariete: a ${Math.ceil(this.largo - this.s)} m`, parte: mio ? 1 - this.todo / 100 : this.todo / 100, apura: mio ? this.abierta || llega : this.tiempo - this.p.t < 40 };
  }
  override cuenta(mio: Bando): string { return this.abierta ? super.cuenta(mio) : this.s >= this.largo ? 'con la puerta todavía en pie' : 'sin que el ariete llegara a la puerta'; }
  override liberar(): void { this.puerta.liberar(); this.carro.liberar(); this.p.j.golpeables.delete(this.blanco); }
}
