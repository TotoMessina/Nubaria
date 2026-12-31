import type { Vec3 } from '../../motor/tipos';
import { hacia } from '../criaturas/andante';
import { type Campo, CORRE, giro, lugar, type Suceso, type Visita, Vivo } from './vivo';

const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ---------- Alta Corona ---------- */
/** Las ovejas y su perro: se acuerdan juntos de que vino alguien. */
export class Rebano { alarma = 0; ovejas: Oveja[] = []; get medio(): Vec3 { const n = this.ovejas.length || 1, s: Vec3 = [0, 0, 0]; for (const o of this.ovejas) o.cuerpo.pos.forEach((q, e) => { s[e]! += q / n; }); return s; } }
/** Si alguien se acerca de golpe, se amontona con las demás. */
export class Oveja extends Vivo {
  constructor(pos: Vec3, casa: Vec3, readonly r: Rebano, readonly i: number) { super({ medio: 0.22, alto: 0.8, pasea: 0.7, corre: 4.2, ronda: 6 }, pos, casa); r.ovejas.push(this); }
  override get manso(): boolean { return this.r.alarma <= 0; }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    const { r } = this, susto = v.agachado ? 1 : v.rapidez > CORRE ? 9 : v.rapidez > 0.5 ? 4.5 : 1.5;
    let s: Suceso | null = null;
    if (lejos < susto) { if (r.alarma <= 0) s = 'bala'; r.alarma = 2.6; }
    if (r.alarma <= 0) { this.pasear(c, dt); return s; }
    this.animo = 'junta';
    // Todas al medio, y el montón se corre para el otro lado.
    const m = r.medio, a = this.i * 2.4, k = 0.55 + this.i * 0.13, meta: Vec3 = [m[0] - dx * 1.6 + Math.cos(a) * k, 0, m[2] - dz * 1.6 + Math.sin(a) * k], [x, z, falta] = hacia(this.cuerpo.pos, meta);
    this.mover(c, x, z, falta > 0.35 ? entre(falta * 2.5, 0.8, this.e.corre) : 0, dt);
    if (falta <= 0.35) this.encarar(dx, dz);
    return s;
  }
}
/** Se planta entre el rebaño y quien viene; al que se queda tranquilo lo recibe moviendo la cola. */
export class Pastor extends Vivo {
  private calma = 0;
  private ladra = 0;
  constructor(pos: Vec3, casa: Vec3, readonly r: Rebano) { super({ medio: 0.2, alto: 0.65, pasea: 1.4, corre: 6, ronda: 7 }, pos, casa); }
  override get manso(): boolean { return this.animo === 'contento'; }
  override tocado(): void { this.calma = 0; }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    this.r.alarma = Math.max(0, this.r.alarma - dt);
    if (lejos > 13) { this.calma = 0; this.hacia(0, dt); this.pasear(c, dt); return null; }
    if (v.rapidez > CORRE) this.calma = 0; else if (lejos < 11) this.calma += dt * (v.rapidez < 0.6 ? 1.6 : v.agachado ? 1.3 : 0.6);
    if (this.calma > 4.5) {
      const nuevo = this.animo !== 'contento';
      this.animo = 'contento'; this.hacia(1, dt);
      this.mover(c, dx, dz, lejos > 1.7 ? entre(lejos * 1.4, 1, 4.5) : 0, dt);
      if (lejos <= 1.7) this.encarar(dx, dz);
      return nuevo ? 'contento' : null;
    }
    this.animo = 'guarda'; this.hacia(0, dt);
    const m = this.r.medio, [ox, oz, hay] = hacia(m, v.pos), d = entre(hay * 0.45, 1.6, Math.max(1.6, hay - 2.2)), [x, z, falta] = hacia(this.cuerpo.pos, [m[0] + ox * d, 0, m[2] + oz * d]);
    this.mover(c, x, z, falta > 0.4 ? entre(falta * 2.5, 1, this.e.corre) : 0, dt);
    if (falta <= 0.4) this.encarar(dx, dz);
    if (lejos < 9 && (this.ladra -= dt) <= 0) { this.ladra = 1.3 + this.azar() * 1.8; return 'ladra'; }
    return null;
  }
}

/* ---------- Voltaje ---------- */
/** Barre. Al que pasa lo mira de arriba abajo con la luz y después le va limpiando las pisadas. */
export class Robot extends Vivo {
  private rastro: Vec3[] = [];
  private anota = 0;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.24, alto: 0.55, pasea: 1, corre: 3, ronda: 9, nocturno: true }, pos, casa); }
  override get manso(): boolean { return this.animo !== 'cierra'; }
  override tocado(): void { this.pasar('cierra', 3); }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (this.animo === 'cierra') {
      this.hacia(1, dt, 5); this.mover(c, 0, 0, 0, dt);
      if (this.reloj > 0 || (lejos < 5 && v.rapidez > CORRE)) return null;
      this.pasar('sigue'); return 'abre';
    }
    if (lejos < 4.5 && v.rapidez > CORRE) { this.pasar('cierra', 2.6); return 'cierra'; }
    if (this.animo === 'escanea') {
      this.hacia(0, dt); this.mover(c, 0, 0, 0, dt); this.encarar(dx, dz);
      if (this.reloj <= 0) this.pasar('sigue');
      return null;
    }
    this.hacia(0, dt);
    if (this.animo === 'sigue') {
      if (lejos > 14) { this.rastro = []; this.pasar('pasta', 0); return null; }
      if ((this.anota -= dt) <= 0) { this.anota = 0.25; this.rastro.push([...v.pos]); }
      const meta = this.rastro[0], [x, z, falta] = meta ? hacia(this.cuerpo.pos, meta) : [0, 1, 0];
      if (falta < 0.3 || this.rastro.length > 40) this.rastro.shift();
      this.mover(c, x, z, meta && lejos > 1.4 ? entre(falta * 2, 0.8, this.e.corre) : 0, dt);
      return null;
    }
    if (lejos < 7) { this.pasar('escanea', 1.7); return 'escanea'; }
    this.pasear(c, dt);
    return null;
  }
}

/* ---------- Cañón Rojo ---------- */
/** Toma sol. Primero se queda duro, haciendo flexiones; si das un paso más, sale en zigzag. */
export class Lagarto extends Vivo {
  private lado = 1;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.16, alto: 0.25, pasea: 0.9, corre: 9, ronda: 10 }, pos, casa); }
  override tocado(v: Visita): void { this.disparar(v.pos); }
  private disparar(de: Vec3): void { const [x, z] = hacia(de, this.cuerpo.pos); this.dir = [x, z]; this.pasar('dispara', 1.1 + this.azar() * 0.6); }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (this.animo === 'dispara') {
      if (Math.sin(this.reloj * 14) * this.lado < 0) this.lado = -this.lado;
      const a = Math.atan2(...this.dir) + this.lado * 0.55, corte = this.cuerpo.andar(c.mundo, Math.sin(a), Math.cos(a), this.e.corre, dt, true);
      if (corte) { const b = Math.atan2(...this.dir) + 1.3; this.dir = [Math.sin(b), Math.cos(b)]; }
      if (this.reloj <= 0) this.pasar('pasta', 2);
      return this.azar() < dt * 14 ? 'polvo' : null;
    }
    if (lejos < (v.agachado ? 1.2 : v.rapidez > CORRE ? 6 : 3)) { this.disparar(v.pos); return 'asusta'; }
    if (lejos < 7.5) { this.animo = 'duro'; this.hacia(1, dt); this.mover(c, 0, 0, 0, dt); this.cuerpo.rumbo += giro(Math.atan2(dx, dz) + 1.1 - this.cuerpo.rumbo) * Math.min(1, dt * 2); return null; }
    this.hacia(0, dt); this.pasear(c, dt);
    return null;
  }
}

/* ---------- Selva Honda ---------- */
/** Te copia: si saltás salta, si te agachás se agacha, y camina para donde vos. */
export class Mono extends Vivo {
  private salta = -1;
  private estaba = true;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.2, alto: 0.7, pasea: 1.3, corre: 5, ronda: 9 }, pos, casa); }
  override get manso(): boolean { return this.animo === 'imita'; }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (lejos > (this.animo === 'imita' ? 12 : 8)) { this.hacia(0, dt); this.pasear(c, dt); return null; }
    this.animo = 'imita'; this.hacia(v.agachado ? 1 : 0, dt, 5);
    let s: Suceso | null = null;
    if (this.estaba && !v.enSuelo && v.vel[1] > 2) this.salta = 0.28;
    this.estaba = v.enSuelo;
    if (this.salta > 0 && (this.salta -= dt) <= 0 && this.cuerpo.enSuelo) { this.cuerpo.vel[1] = 7.5; this.cuerpo.enSuelo = false; s = 'imita'; }
    // Como en un espejo: para el costado va con vos; para adelante, se arrima o se corre.
    const lado = v.vel[0] * dz - v.vel[2] * dx, frente = lejos < 2 && v.rapidez > 0.5 ? -3 : lejos > 6 ? 2.4 : lejos < 3.2 && v.rapidez > CORRE ? -4.5 : 0, x = dx * frente + dz * lado * 0.8, z = dz * frente - dx * lado * 0.8, l = Math.hypot(x, z);
    this.mover(c, l ? x / l : 0, l ? z / l : 0, l > 0.4 ? Math.min(l, this.e.corre) : 0, dt);
    this.encarar(dx, dz);
    return s;
  }
}

/* ---------- Noche Larga ---------- */
/** Se acerca sólo cuando no lo mirás. Si lo mirás, está sentado, como si nada. */
export class Gato extends Vivo {
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.14, alto: 0.4, pasea: 0.9, corre: 7, ronda: 10, nocturno: true }, pos, casa); }
  override get manso(): boolean { return this.nivel > 0.8; }
  private ronca = 0;
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (lejos < 4 && v.rapidez > CORRE) { this.escapar(v.pos, 1.5); this.nivel = 0; return 'asusta'; }
    if (lejos > 18) { this.hacia(0, dt); this.pasear(c, dt); return null; }
    const l = Math.hypot(v.mirada[0], v.mirada[2]) || 1, visto = -(v.mirada[0] * dx + v.mirada[2] * dz) / l > 0.6;
    if (!visto && lejos > 1.5) { this.animo = 'acecha'; this.hacia(0, dt, 6); this.mover(c, dx, dz, this.nivel > 0.2 ? 0 : 2.4, dt); return null; }
    this.animo = 'sentado'; this.hacia(1, dt, 6); this.mover(c, 0, 0, 0, dt);
    if (lejos < 2.6 && v.rapidez < 1 && (this.ronca -= dt) <= 0) { this.ronca = 2.4; return 'ronronea'; }
    return null;
  }
}
/** Mira fijo y gira la cabeza casi del todo. Se esponja si estás cerca, y si seguís, se muda de rama. */
export class Buho extends Vivo {
  private de: Vec3 | null = null;
  private a: Vec3 | null = null;
  private t = 0;
  vuela = false;
  constructor(pos: Vec3, casa: Vec3, private perchas: readonly Vec3[]) { super({ medio: 0.18, alto: 0.6, pasea: 0, corre: 0, ronda: 0, nocturno: true }, pos, casa); }
  override tocado(): void { this.irse(); }
  private irse(): void {
    const { pos } = this.cuerpo, l = this.perchas.filter((p) => Math.hypot(p[0] - pos[0], p[2] - pos[2]) > 3);
    if (this.vuela || !l.length) return;
    this.de = [...pos]; this.a = l[Math.floor(this.azar() * l.length)]!; this.t = 0; this.vuela = true;
  }
  protected vivir(_c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    const { cuerpo: b } = this;
    if (this.vuela && this.de && this.a) {
      const [x0, y0, z0] = this.de, [x1, y1, z1] = this.a, l = Math.hypot(x1 - x0, z1 - z0);
      this.t = Math.min(1, this.t + (dt * 5) / Math.max(4, l)); this.animo = 'vuela'; this.nivel = 0; this.mira = 0;
      const t = this.t * this.t * (3 - 2 * this.t);
      b.pos.splice(0, 3, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * 2.5, z0 + (z1 - z0) * t);
      b.rumbo = Math.atan2(x1 - x0, z1 - z0);
      if (this.t >= 1) { this.vuela = false; this.reloj = 5; }
      return null;
    }
    this.animo = 'posado';
    const plano = Math.hypot(v.pos[0] - b.pos[0], v.pos[2] - b.pos[2]);
    this.mira = lejos < 26 ? entre(giro(Math.atan2(dx, dz) - b.rumbo), -2.8, 2.8) : 0;
    this.hacia(plano < 6 ? 1 : 0, dt, 2);
    if (lejos < 2.6 || (plano < 5 && v.rapidez > CORRE)) { this.irse(); if (this.vuela) return 'vuela'; }
    if (this.reloj <= 0) { this.reloj = 9 + this.azar() * 14; return lejos < 30 ? 'ulula' : null; }
    return null;
  }
}

/* ---------- Escarcha ---------- */
/** Se tira de cabeza a la nieve y asoma en otro lado, a ver si seguís ahí. */
export class Zorro extends Vivo {
  private a: Vec3 | null = null;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.18, alto: 0.5, pasea: 1.5, corre: 6, ronda: 12, nocturno: true }, pos, casa); }
  override tocado(): void { this.saltar(); }
  private saltar(): void { this.pasar('salta', 0.5); this.cuerpo.vel[1] = 5; this.cuerpo.enSuelo = false; }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    const cerca = lejos < (v.agachado ? 2 : v.rapidez > CORRE ? 8 : 5);
    switch (this.animo) {
      case 'salta':
        this.mover(c, -dx, -dz, 3.5, dt); this.encarar(-dx, -dz);
        if (this.reloj > 0) return null;
        this.hunde = 0.75; this.a = lugar(c, v.pos, 6, 11, this.azar) ?? [...this.casa]; this.pasar('abajo', 1.6);
        return 'zambulle';
      case 'abajo':
        this.hunde = 0.75;
        if (this.reloj > 0) return null;
        this.cuerpo.pos.splice(0, 3, ...this.a!); this.cuerpo.vel = [0, 0, 0]; this.pasar('asoma', 3.2);
        return 'asoma';
      case 'asoma':
        this.hunde += (0.24 - this.hunde) * Math.min(1, dt * 7); this.encarar(dx, dz); this.mira = 0;
        if (cerca) { this.hunde = 0; this.saltar(); return 'asusta'; }
        if (this.reloj <= 0) { this.hunde = 0; this.pasar('pasta', 0); }
        return null;
      default:
        this.hunde = 0;
        if (cerca) { this.saltar(); return 'asusta'; }
        this.pasear(c, dt);
        return null;
    }
  }
}

/* ---------- Palmares ---------- */
/** Camina de costado. Primero levanta las pinzas; si no te vas, se entierra. */
export class Cangrejo extends Vivo {
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.13, alto: 0.2, pasea: 1.1, corre: 3.5, ronda: 5 }, pos, casa); }
  override tocado(): void { this.pasar('abajo', 3); }
  protected vivir(c: Campo, _v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (this.animo === 'abajo') {
      this.hunde = Math.min(0.24, this.hunde + dt * 0.7); this.mover(c, 0, 0, 0, dt);
      if (lejos < 4) this.reloj = Math.max(this.reloj, 1.5);
      if (this.reloj <= 0) this.pasar('pasta', 0);
      return null;
    }
    this.hunde = Math.max(0, this.hunde - dt * 0.35);
    if (lejos < 1.9) { this.pasar('abajo', 2.5); return 'entierra'; }
    if (lejos < 5.5) {
      this.animo = 'pinzas'; this.hacia(1, dt, 5);
      const k = Math.sin(this.reloj * 1.7) > 0 ? 1 : -1, r = lejos < 3.6 ? 1.6 : 0.7;
      this.mover(c, -dx * 0.35 + dz * k, -dz * 0.35 - dx * k, r, dt); this.encarar(dx, dz);
      return null;
    }
    this.hacia(0, dt); this.pasear(c, dt);
    // El frente, para el costado de donde va.
    if (this.anda) this.cuerpo.rumbo += Math.PI / 2;
    return null;
  }
}
/** Se mete en el caparazón. Sale si te agachás o te quedás quieto un rato. */
export class Tortuga extends Vivo {
  private calma = 0;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.28, alto: 0.4, pasea: 0.32, corre: 0.5, ronda: 6 }, pos, casa); }
  override get manso(): boolean { return true; }
  override tocado(): void { this.calma = 0; this.animo = 'guardada'; this.nivel = 1; }
  protected vivir(c: Campo, v: Visita, _dx: number, _dz: number, lejos: number, dt: number): Suceso | null {
    this.calma = lejos > 5 ? 9 : v.agachado || v.rapidez < 0.3 ? this.calma + dt : 0;
    if (lejos < 4 && this.calma < 3.5) {
      const nueva = this.animo !== 'guardada';
      this.animo = 'guardada'; this.hacia(1, dt, 3.5); this.mover(c, 0, 0, 0, dt);
      return nueva ? 'guarda' : null;
    }
    this.hacia(0, dt, 0.5);
    if (this.nivel > 0.05) { this.mover(c, 0, 0, 0, dt); return null; }
    this.pasear(c, dt);
    return null;
  }
}

/* ---------- Tinta ---------- */
/** Es de papel: se pone de canto y casi no se ve. Así, en puntas de pie, se va. */
export class Garabato extends Vivo {
  private calma = 0;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.2, alto: 0.7, pasea: 1.3, corre: 4, ronda: 9, nocturno: true }, pos, casa); }
  override get manso(): boolean { return this.animo === 'contento'; }
  override tocado(): void { this.calma = 0; }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (lejos > 8.5) { this.calma = 0; this.hacia(0, dt); this.pasear(c, dt); return null; }
    this.calma = v.agachado || v.rapidez < 0.3 ? this.calma + dt : v.rapidez > CORRE ? 0 : Math.max(0, this.calma - dt);
    if (this.calma > 3) {
      const nuevo = this.animo !== 'contento';
      this.animo = 'contento'; this.hacia(0, dt);
      if (lejos > 1.9) this.mover(c, dx, dz, 1.8, dt); else this.mover(c, 0, 0, 0, dt);
      // De perfil, para que se lo vea.
      this.cuerpo.rumbo = Math.atan2(dx, dz) + 1.45;
      return nuevo ? 'contento' : null;
    }
    const nuevo = this.animo !== 'canto';
    this.animo = 'canto'; this.hacia(1, dt, 5);
    this.mover(c, -dx, -dz, lejos < 6 ? 1.5 : 0, dt); this.encarar(-dx, -dz);
    return nuevo ? 'canto' : null;
  }
}

/* ---------- Umbría ---------- */
/** No se asusta de nada: estira los ojos para verte, y el caparazón se le enciende. */
export class Caracol extends Vivo {
  toque = 0;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.4, alto: 0.95, pasea: 0.16, corre: 0.2, ronda: 6, nocturno: true }, pos, casa); }
  override get manso(): boolean { return true; }
  override tocado(): void { this.toque = 1; }
  protected vivir(c: Campo, _v: Visita, _dx: number, _dz: number, lejos: number, dt: number): Suceso | null {
    this.toque = Math.max(0, this.toque - dt * 0.5);
    const antes = this.nivel;
    this.hacia(lejos < 8 ? entre((9 - lejos) / 5, 0.2, 1) : 0, dt, 0.7);
    if (lejos < 4) this.mover(c, 0, 0, 0, dt); else this.pasear(c, dt);
    this.animo = lejos < 8 ? 'curioso' : 'pasta';
    return antes < 0.15 && this.nivel >= 0.15 ? 'brilla' : null;
  }
}

/* ---------- Prisma ---------- */
/** Una nube de mariposas de luz. Si te quedás quieto te rodean; si corrés, se desparraman. */
export class Nube extends Vivo {
  /** Metros a los que vuelan del medio. */
  radio = 1.6;
  private a: Vec3;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.3, alto: 1.2, pasea: 0.8, corre: 3, ronda: 9, nocturno: true }, pos, casa); this.a = [...pos]; }
  override tocado(): void { this.pasar('desparrama', 3); }
  protected vivir(c: Campo, v: Visita, _dx: number, _dz: number, lejos: number, dt: number): Suceso | null {
    let s: Suceso | null = null, meta: Vec3 = this.a, radio = 1.7, prisa = 0.8;
    if (lejos < 6 && v.rapidez > CORRE && this.animo !== 'desparrama') { this.pasar('desparrama', 3); s = 'asusta'; }
    if (this.animo === 'desparrama') { radio = 6; if (this.reloj <= 0) this.pasar('pasta', 0); }
    else if (lejos < 9 && v.rapidez < 0.6) { if (this.animo !== 'rodea') { this.animo = 'rodea'; s = 'rodea'; } meta = v.pos; radio = 2.1; prisa = 1.8; }
    else {
      this.animo = 'pasta';
      if (this.reloj <= 0) { this.reloj = 4 + this.azar() * 5; this.a = lugar(c, this.casa, 1, this.e.ronda, this.azar) ?? this.a; }
    }
    this.hacia(this.animo === 'rodea' ? 1 : 0, dt, 1);
    this.radio += (radio - this.radio) * Math.min(1, dt * (radio > this.radio ? 3 : 1));
    const { pos } = this.cuerpo;
    for (let e = 0; e < 3; e++) { const f = meta[e]! - pos[e]!; pos[e]! += entre(f, -prisa * 3 * dt, prisa * 3 * dt); }
    return s;
  }
}

/* ---------- Valle Cerezo ---------- */
/** Hace una reverencia. Si se la devolvés agachándote, se arrima. */
export class Ciervito extends Vivo {
  private hizo = false;
  private confia = 0;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.24, alto: 0.95, pasea: 1, corre: 8, ronda: 9 }, pos, casa); }
  override get manso(): boolean { return this.confia > 0; }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (lejos < 6 && v.rapidez > CORRE) { this.confia = 0; this.hizo = false; this.nivel = 0; this.escapar(v.pos, 2.2); return 'asusta'; }
    if (lejos > 12) { this.hizo = false; this.confia = 0; this.hacia(0, dt); this.pasear(c, dt); return null; }
    if (lejos > 7 && !this.confia) { this.hacia(0, dt); this.pasear(c, dt); return null; }
    if (this.animo === 'saluda') {
      this.hacia(this.reloj > 0.6 ? 1 : 0, dt, 2.6); this.mover(c, 0, 0, 0, dt); this.encarar(dx, dz);
      if (this.reloj <= 0) this.animo = 'mira';
      return null;
    }
    if (!this.hizo) { this.hizo = true; this.pasar('saluda', 1.7); return 'saluda'; }
    if (v.agachado && !this.confia) { this.confia = 1; this.pasar('saluda', 1.7); return 'saluda'; }
    this.animo = 'mira'; this.hacia(0, dt, 2.6);
    this.mover(c, dx, dz, this.confia && lejos > 1.8 ? 1.5 : 0, dt); this.encarar(dx, dz);
    return null;
  }
}
/** Lo que comparten las dos grullas: levantan vuelo juntas. */
export interface Pareja { vuela: boolean; t: number; de: Vec3; a: Vec3 }
/** Bailan entre ellas. Si te acercás, estiran el cuello; un poco más, y se van las dos a otro lado. */
export class Grulla extends Vivo {
  constructor(pos: Vec3, casa: Vec3, readonly par: Pareja, readonly i: number) { super({ medio: 0.2, alto: 1.2, pasea: 0.6, corre: 0, ronda: 6 }, pos, casa); }
  get vuela(): boolean { return this.par.vuela; }
  override tocado(): void { this.reloj = -99; }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    const { par, cuerpo: b, i } = this;
    if (par.vuela) {
      // Una sola lleva la cuenta por las dos.
      if (!i) par.t = Math.min(1, par.t + dt / 9);
      const { de, a, t } = par, q = t * t * (3 - 2 * t), alto = Math.sin(Math.PI * q) ** 0.7 * 9, vuelta = q * Math.PI * 2, r = Math.sin(Math.PI * q) * 11, atras = i ? 0.9 : -0.9, x0 = b.pos[0], z0 = b.pos[2];
      b.pos.splice(0, 3, de[0] + (a[0] - de[0]) * q + Math.sin(vuelta) * r + atras, de[1] + (a[1] - de[1]) * q + alto + (i ? 0.5 * Math.sin(Math.PI * q) : 0), de[2] + (a[2] - de[2]) * q + (1 - Math.cos(vuelta)) * r * 0.5 + atras);
      if (Math.hypot(b.pos[0] - x0, b.pos[2] - z0) > 1e-4) b.rumbo = Math.atan2(b.pos[0] - x0, b.pos[2] - z0);
      this.animo = 'vuela'; this.nivel = 0; this.mira = 0; b.vel = [0, 0, 0];
      if (t >= 1 && i) par.vuela = false;
      return null;
    }
    if (this.reloj < -50 || lejos < (v.agachado ? 2 : v.rapidez > CORRE ? 9 : 4.5)) {
      this.reloj = 1;
      par.a = lugar(c, this.casa, 4, 22, this.azar, 8) ?? [...this.casa]; par.de = [...b.pos]; par.de[0] += i ? -0.9 : 0.9; par.de[2] += i ? -0.9 : 0.9; par.t = 0; par.vuela = true;
      return 'vuela';
    }
    if (lejos < 9) { this.animo = 'alerta'; this.hacia(1, dt, 3); this.mover(c, 0, 0, 0, dt); return null; }
    this.hacia(0, dt, 2);
    if (this.animo === 'baila') { this.mover(c, 0, 0, 0, dt); if (this.reloj <= 0) this.pasar('pasta', 2); return null; }
    if (this.azar() < dt * 0.06) { this.pasar('baila', 5); return null; }
    this.pasear(c, dt);
    void dx; void dz;
    return null;
  }
}

/* ---------- Tierra Brasa ---------- */
/** Se le prende el lomo. Si seguís, se va dejando brasas; si te quedás quieto, se apaga y se echa. */
export class Salamandra extends Vivo {
  private calma = 0;
  constructor(pos: Vec3, casa: Vec3) { super({ medio: 0.24, alto: 0.35, pasea: 0.7, corre: 5, ronda: 8, nocturno: true }, pos, casa); }
  override get manso(): boolean { return this.animo === 'echada'; }
  override tocado(v: Visita): void { this.calma = 0; this.nivel = 1; this.irse(v.pos); }
  private irse(de: Vec3): void { const [x, z] = hacia(de, this.cuerpo.pos); this.dir = [x, z]; this.pasar('corre', 1.4); }
  protected vivir(c: Campo, v: Visita, dx: number, dz: number, lejos: number, dt: number): Suceso | null {
    if (this.animo === 'corre') { this.hacia(1, dt); this.mover(c, ...this.dir, this.e.corre, dt); if (this.reloj <= 0) this.pasar('pasta', 0); return this.azar() < dt * 10 ? 'chispa' : null; }
    if (lejos > 7.5) { this.calma = 0; this.hacia(0, dt, 0.6); this.pasear(c, dt); return null; }
    this.calma = v.agachado || v.rapidez < 0.3 ? this.calma + dt : 0;
    if (this.calma > 3.5) { this.animo = 'echada'; this.hacia(0.12, dt, 0.6); this.mover(c, 0, 0, 0, dt); return null; }
    if (lejos < (v.rapidez > CORRE ? 4 : 2.2) && this.calma < 1) { this.irse(v.pos); return 'arde'; }
    const nueva = this.animo !== 'arde';
    this.animo = 'arde'; this.hacia(1, dt, 1.6); this.mover(c, 0, 0, 0, dt); this.encarar(dx, dz);
    return nueva ? 'arde' : null;
  }
}
