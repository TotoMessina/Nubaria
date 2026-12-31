import * as THREE from 'three';
import { hash2 } from '../../motor/azar';
import type { Luz } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Golpeable, Interactuable, Vec3 } from '../../motor/tipos';
import { FiguraCaballo } from '../reino/caballo';
import * as D from './dibujo';
import { acorde, Paraje, type Sitio } from './paraje';
import { Antena, Cabezas, cadaCuanto, Cristales, Faroles, Forja, NOTAS, pista, Puntos, type Que, Ronda, Rueda, Te, TIEMBLA } from './reglas';

const vuelta = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const FUEGO: Vec3 = [1, 0.55, 0.2], MENTA: Vec3 = [0.35, 1, 0.75];
const CHAU: Dialogo['opciones'] = [{ texto: 'Hasta luego' }];

/** Agacharse en el lugar justo un momento, para cavar. */
class Pala {
  private t = 0;
  private ruido = 0;
  constructor(private saltan: () => void) {}
  /** Devuelve true cuando terminó. */
  pasar(dt: number, ahi: boolean): boolean {
    if (!ahi) { this.t = 0; return false; }
    this.t += dt;
    if ((this.ruido -= dt) <= 0) { this.ruido = 0.22; this.saltan(); sonar({ tono: 170, hasta: 80, dura: 0.09, onda: 'triangle', volumen: 0.07 }); }
    if (this.t < 1.1) return false;
    this.t = 0;
    return true;
  }
}

class Molino extends Paraje {
  private aspas = this.pon(D.aspas(), ...D.EJE);
  private noria = this.pon(D.noria(), ...D.NORIA);
  private rueda = new Rueda();
  private vel = 0;
  private cruje = 0;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.molino());
    this.solidos = [[-2.2, -2.2, 2.4], [D.NORIA[0], D.NORIA[2], 0.75]];
    if (this.resuelto) this.vel = 1.1;
    this.alguien('nemesio', -0.2, 0.9, [2, 4], () => this.decir('nemesio', this.resuelto
      ? ['«¿Oís cómo muele? Es el ruido más lindo del mundo. Después del pan, claro.»']
      : ['«El viento se me quedó dormido y el molino con él. Si alguien empuja la rueda grande unas vueltas, las aspas se acuerdan solas de lo que tienen que hacer.»', 'Metete en el surco y caminá en círculos alrededor de la rueda, siempre para el mismo lado.'], this.resuelto ? CHAU : [{ texto: 'Dejámelo a mí' }]));
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    const meta = this.resuelto ? 1.1 : this.rueda.vel * 0.35;
    this.vel += (meta - this.vel) * Math.min(1, dt * 0.8);
    this.aspas.rotation.z -= this.vel * dt;
    if (this.resuelto) this.noria.rotation.y -= this.vel * dt * 0.4;
  }
  protected pasar(dt: number): void {
    if (this.resuelto) return;
    const [x, h, z] = this.tu, a = x - D.NORIA[0], b = z - D.NORIA[2], d = Math.hypot(a, b), empuja = Math.abs(h) < 1.5 && d > 0.6 && d < 2.9;
    this.rueda.pasar(dt, empuja ? Math.atan2(b, a) : null);
    this.noria.rotation.y = -this.rueda.giro;
    this.cartel = empuja && this.rueda.parte > 0.02 ? { titulo: 'La rueda del molino', grande: `${Math.floor(this.rueda.parte * Rueda.VUELTAS)} de ${Rueda.VUELTAS} vueltas`, parte: this.rueda.parte, apura: false } : null;
    if (this.rueda.vel > 0.4 && (this.cruje -= dt) <= 0) { this.cruje = 0.42; sonar({ tono: 95 + this.rueda.parte * 60, hasta: 70, dura: 0.16, onda: 'sawtooth', volumen: 0.022 }); }
    if (!this.rueda.lista) return;
    const pan = this.sumar('cocina:pan', 1);
    this.animo('diversion', 8);
    this.premio(`¡Se despertó el viento y arrancó el molino!${pan ? ' Nemesio te da un pan recién hecho.' : ''}`);
  }
}

class Radio extends Paraje {
  private plato = this.pon(D.plato(), 0, 3, -1);
  private foco = this.pon(D.foco(), 0, 3, -1);
  private pantalla = this.pon(D.luzConsola());
  private manivela = this.pon(D.manivela(), 0.6, 0.7, 1.6);
  private antena = new Antena(this.s.semilla);
  private pip = 0;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.torreAntena());
    this.solidos = [[0, -1, 1.15], [0, 1.6, 0.8]];
    this.resuelto = s.hecho;
    if (this.resuelto) this.antena.van = Antena.SENALES;
    this.luz(0.3, 1.2, 1.7, [0.3, 0.9, 1], 5);
    this.boton([0, 0.95, 1.62], 0.65, 'Antena vieja', () => (this.resuelto ? 'Escuchar la radio' : this.antena.gira ? 'Frenar la antena' : 'Hacer girar la antena'), () => this.tocar());
  }
  private tocar(): void {
    if (this.resuelto) {
      if (this.s.diaria()) this.animo('diversion', 14);
      acorde([660, 880, 1320], 0.07, 0.03);
      return this.s.j.hablar({ nombre: 'Radio Retazo', color: '#5ff0ff', parrafos: ['«…crrr… Buenas, buenas. Esto es Radio Retazo, la única que se escucha porque es la única que hay.»', this.s.noticia()], opciones: [{ texto: 'Apagar' }], vive: (dt) => this.vivir(dt) });
    }
    const antes = this.antena.gira, bien = this.antena.tocar();
    sonar({ tono: 180, hasta: 90, dura: 0.12, onda: 'square', volumen: 0.04 });
    if (bien) acorde([523, 784, 1046], 0.08);
    if (this.antena.lista) { this.animo('diversion', 14); return this.premio('¡Se escucha! La antena vieja enganchó una radio, y desde ahora cuenta algo cada día.'); }
    if (bien) this.s.j.avisar(`Una señal menos. Van ${this.antena.van} de ${Antena.SENALES}: hacela girar de nuevo.`, 3500);
    else if (antes) this.s.j.avisar('Puro ruido. Frenala cuando la luz se ponga verde y el pitido vaya rápido.', 3500);
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    this.antena.actualizar(dt);
    if (this.resuelto) this.antena.angulo += dt * 0.12;
    this.plato.rotation.y = this.foco.rotation.y = this.antena.angulo;
    this.manivela.rotation.x = this.antena.angulo * 3;
    const n = this.antena.senal, c = new THREE.Color().setHSL(0.02 + (n > 0.72 ? 0.36 : n * 0.13), 0.95, 0.35 + n * 0.25);
    for (const m of [this.foco, this.pantalla]) (m.material as THREE.MeshBasicMaterial).color.copy(c);
  }
  protected pasar(dt: number): void {
    if (this.resuelto || !this.antena.gira) { this.cartel = null; return; }
    const n = this.antena.senal, lejos = this.a(0, 1.6);
    this.cartel = lejos < 6 ? { titulo: 'Señal', grande: `${Math.round(n * 100)} %`, parte: n, apura: n >= 0.72 } : null;
    if (lejos < 14 && (this.pip -= dt) <= 0) { this.pip = 0.62 - n * 0.52; sonar({ tono: 420 + n * 900, dura: 0.045, onda: 'square', volumen: 0.03 / (1 + lejos / 5) }); }
  }
}

class Oro extends Paraje {
  private llama = this.pon(D.fuego());
  private busca: [number, number] | null = null;
  private pip = 0;
  private pala: Pala;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.campamento());
    this.solidos = [[0, 0, 0.75], [-1.9, -1.9, 1.3], [2.7, -1.2, 0.8]];
    this.luz(0, 0.7, 0, FUEGO, 9);
    this.pala = new Pala(() => { const [x, , z] = this.tu; this.chispas(x, 0.3, z, '#d98a52', '#b4552f', 7); });
    const charla = (q: 'rufo' | 'mecha') => () => this.charla(q);
    this.alguien('rufo', -1.35, 1.0, [0, 0], charla('rufo'));
    this.alguien('mecha', 1.7, 0.5, [2.6, -1.2], charla('mecha'));
  }
  private charla(q: 'rufo' | 'mecha'): void {
    if (this.resuelto) return this.decir(q, [q === 'rufo' ? '«Yo decía que era para ese lado.» Se queda pensando. «Bueno, lo pensé.»' : '«Con lo de hoy pagamos la mula. Mañana pagamos lo que se comió la mula.»']);
    if (this.busca) return this.decir(q, ['«Seguí la varilla: tiembla más seguido cuanto más cerca estás. Cuando no pare, agachate y cavá.»'], [{ texto: 'Voy' }]);
    this.decir(q, q === 'rufo' ? ['«La veta está para allá.» Señala para allá.', '«Para allá», dice Mecha, y señala para el otro lado. «Hace tres semanas que estamos así. ¿Y si llevás vos la varilla, que no opina?»'] : ['«Rufo tiene olfato para el oro. El problema es que está resfriado desde marzo.»', '«Llevate la varilla: tiembla cuando hay algo abajo.»'],
      [{ texto: 'Dame la varilla', accion: () => { this.esconder(); this.s.j.avisar('Caminá alrededor del campamento. La varilla tiembla más seguido cerca del oro: ahí, agachate para cavar.', 6500); } }, { texto: 'Ahora no' }]);
  }
  private esconder(): void {
    for (let i = 0; i < 60; i++) {
      const a = hash2(i, 3, this.s.semilla) * Math.PI * 2, d = 10 + hash2(i, 5, this.s.semilla) * 12, x = Math.cos(a) * d, z = Math.sin(a) * d, [p, , q] = this.mundo(x, 0, z);
      const y = this.s.piso(Math.floor(p), Math.floor(q));
      if (y !== null && Math.abs(y - this.s.pos[1]) < 5) { this.busca = [x, z]; return; }
    }
    this.busca = [0, 4.5];
  }
  protected vivir(dt: number): void { super.vivir(dt); this.llama.scale.y = 1 + Math.sin(this.t * 11) * 0.12; }
  protected pasar(dt: number): void {
    if (!this.busca) return;
    const d = this.a(...this.busca), u = this.s.j.jugador;
    this.cartel = { titulo: 'La varilla', grande: d > TIEMBLA ? 'Quieta' : d > 7 ? 'Tiembla apenas' : d > 2.4 ? 'Tiembla fuerte' : '¡Acá! Agachate', parte: Math.max(0, 1 - d / TIEMBLA), apura: d <= 2.4 };
    if ((this.pip -= dt) <= 0 && d < TIEMBLA) { this.pip = cadaCuanto(d); sonar({ tono: 240, hasta: 190, dura: 0.05, onda: 'triangle', volumen: 0.075 }); }
    if (this.pip > cadaCuanto(d)) this.pip = cadaCuanto(d);
    if (!this.pala.pasar(dt, d < 2.4 && u.agachado && u.enSuelo && !u.montura)) return;
    const [x, h, z] = this.tu;
    this.busca = null;
    this.chispas(x, h + 0.8, z, '#ffe08a', '#e0a020', 26);
    this.premio('¡Una pepita del tamaño de una nuez! Rufo y Mecha discuten quién la vio primero, y la reparten con vos.');
  }
}

class Idolo extends Paraje {
  private juego = new Cabezas(this.s.semilla);
  private ojos = this.pon(D.ojosIdolo());
  private cabezas = D.CABEZAS.map(([x, z], i) => { const c = this.pon(D.cabezaPiedra(), x, 0.57, z); c.rotation.y = this.rumbo(i); return c; });
  private brilla: Luz | null = null;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.idolo());
    this.solidos = [[-0.7, -1.6, 1.35], [0.7, -1.6, 1.35], ...D.CABEZAS.map(([x, z]) => [x, z, 0.75] as const)];
    if (this.resuelto) { this.juego.giros.fill(0); this.cabezas.forEach((c, i) => { c.rotation.y = this.rumbo(i); }); this.prender(); }
    D.CABEZAS.forEach(([x, z], i) => this.boton([x, 0.95, z], 0.6, 'Cabeza de piedra', () => (this.resuelto ? 'Está en paz' : 'Girar la cabeza'), () => this.girar(i)));
    this.boton([0, 1.8, -1.2], 0.9, 'El ídolo de las raíces', () => 'Mirar al ídolo', () => this.s.j.avisar(this.resuelto ? 'El ídolo sonríe. O siempre tuvo esa cara, vaya uno a saber.' : 'Tiene cara de que nadie lo mira hace siglos. Las tres cabezas miran para cualquier lado.', 4500));
  }
  private rumbo(i: number): number { const [x, z] = D.CABEZAS[i]!; return Math.atan2(-x, -1.6 - z) + (this.juego.giros[i]! * Math.PI) / 2; }
  private prender(): void { this.brilla ??= this.luz(0, 2.1, -0.4, MENTA, 9); }
  private girar(i: number): void {
    if (this.resuelto) return;
    this.juego.girar(i);
    sonar({ tono: 82, hasta: 58, dura: 0.55, onda: 'sawtooth', volumen: 0.05 });
    for (const k of [i, (i + 1) % 3]) { const [x, z] = D.CABEZAS[k]!; this.chispas(x, 0.6, z, '#9c9688', '#847e72', 6); if (!this.juego.giros[k]) sonar({ tono: 440 + k * 110, dura: 0.5, volumen: 0.05, demora: 0.35 }); }
    if (!this.juego.listas) return;
    this.prender();
    acorde([98, 147, 196], 0.25, 0.09, 1.2);
    this.premio('Las tres cabezas miran al ídolo, y al ídolo se le encienden los ojos. De entre las raíces ruedan unas monedas viejas.');
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    this.cabezas.forEach((c, i) => { c.rotation.y += vuelta(this.rumbo(i) - c.rotation.y) * Math.min(1, dt * 5); });
    (this.ojos.material as THREE.MeshBasicMaterial).color.setScalar(this.resuelto ? 1.25 + Math.sin(this.t * 1.7) * 0.3 : 0.22);
  }
  protected pasar(): void { /* Todo pasa al tocar. */ }
}

class Carruaje extends Paraje {
  private juego = new Faroles();
  private llamas = D.FAROLES.map(([x, z]) => { this.pon(D.posteFarol(), x, 0, z); const l = this.pon(D.llama(), x, 0, z); l.visible = false; return l; });
  private luces4: (Luz | null)[] = [null, null, null, null];
  private caballo = new FiguraCaballo(2, 5);
  constructor(s: Sitio) {
    super(s);
    this.pon(D.carruaje());
    this.escena.poner(this.caballo.objeto);
    this.solidos = [[-0.9, 0, 1.15], [0.9, 0, 1.0], [2.4, 0, 0.6], [4.2, 0, 0.75], ...D.FAROLES.map(([x, z]) => [x, z, 0.4] as const)];
    this.resuelto = this.juego.listos = s.hecho;
    if (s.hecho) for (let i = 0; i < 4; i++) this.encender(i);
    D.FAROLES.forEach(([x, z], i) => this.boton([x, 1.6, z], 0.5, 'Farol', () => 'Encender el farol', () => this.prender(i), () => !this.resuelto && !this.juego.quedan[i]));
    this.alguien('wenceslao', 0.9, 1.5, [0.9, 6], () => this.charla());
  }
  private charla(): void {
    if (!this.resuelto) return this.decir('wenceslao', ['«Buenas noches. Acá siempre son buenas noches. Sin los cuatro faroles prendidos no salgo: el caballo ve, el que no ve soy yo.»', '«El viento los apaga enseguida. Hay que prenderlos de una corrida, sin dormirse en ninguno.»'], [{ texto: 'Los prendo' }]);
    this.decir('wenceslao', ['«Servicio nocturno. El caballo ya sabe el camino, yo sólo lo acompaño. ¿A dónde te llevo?»'], [
      ...this.s.destinos().map(({ texto, a }) => ({ texto, accion: () => this.viajar(a()) })), { texto: 'Hoy camino' }]);
  }
  private viajar(a: Vec3 | null): void {
    const { j } = this.s;
    if (!a) return j.avisar('«Ahí no hay dónde frenar», dice Wenceslao.', 3000);
    if (j.jugador.montura) return j.avisar('Primero bajate de donde estás.', 2000);
    for (let i = 0; i < 9; i++) sonar({ tono: i % 2 ? 150 : 190, hasta: 80, dura: 0.07, onda: 'triangle', volumen: 0.08, demora: i * 0.13 });
    j.jugador.pos = [a[0] + 0.5, a[1] + 0.01, a[2] + 0.5];
    j.jugador.vel = [0, 0, 0];
    j.jugador.liberar(j.mundo);
    j.avisar('El carruaje te dejó acá y se perdió en la niebla, al trotecito.', 4500);
    j.guardar();
  }
  private encender(i: number): void { const [x, z] = D.FAROLES[i]!; this.llamas[i]!.visible = true; this.luces4[i] ??= this.luz(x, 1.8, z, [1, 0.68, 0.32], 8); }
  private prender(i: number): void {
    sonar({ tono: 500, hasta: 900, dura: 0.16, onda: 'triangle', volumen: 0.06 });
    this.encender(i);
    if (this.juego.prender(i)) this.premio('Los cuatro faroles quedaron prendidos. Wenceslao se sube el cuello y te ofrece un viaje cuando quieras.');
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    this.caballo.mover(this.mundo(4.15, 0, 0), Math.PI / 2, 0, dt, Math.sin(this.t * 0.25) > 0.6);
    // La llama tiembla más cuando está por apagarse.
    this.llamas.forEach((l, i) => { const q = this.juego.quedan[i]!, poca = !this.resuelto && q < 3; l.scale.set(1, poca ? 0.75 + Math.sin(this.t * 34) * 0.25 : 1 + Math.sin(this.t * 7 + i) * 0.08, 1); });
  }
  protected pasar(dt: number): void {
    for (const i of this.juego.pasar(dt)) {
      this.llamas[i]!.visible = false;
      const l = this.luces4[i]; if (l) this.apagar(l);
      this.luces4[i] = null;
      const [x, z] = D.FAROLES[i]!;
      this.chispas(x, 1.9, z, '#8d8a92', '#5b5866', 5);
      sonar({ tono: 700, hasta: 240, dura: 0.3, onda: 'sine', volumen: 0.05 });
    }
    const n = this.juego.quedan.filter((q) => q > 0);
    this.cartel = !this.resuelto && n.length ? { titulo: 'Faroles', grande: `${n.length} de 4`, parte: Math.min(...n) / Faroles.DURA, apura: Math.min(...n) < 3 } : null;
  }
  liberar(): void { this.caballo.liberar(); super.liberar(); }
}

class Refugio extends Paraje {
  private llama = this.pon(D.fuego(), 0, 0, 0.3);
  private olla = this.pon(D.olla());
  private lena: { o: THREE.Object3D; b: Interactuable }[] = [];
  private junto = 0;
  private lumbre: Luz | null = null;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.refugio());
    this.solidos = [[0, 0.3, 0.95], [-1.6, -3, 0.8], [-0.5, -3, 0.8], [0.6, -3, 0.8], [1.6, -3, 0.8], [2, -2.1, 0.5], [2, -1.2, 0.5], [-2, -2.1, 0.5], [-2, -1.2, 0.5]];
    this.alguien('nieves', -1.1, -0.9, [0, 0.3], () => this.charla());
    if (this.resuelto) this.prender(); else this.repartir();
  }
  private get fuego(): boolean { return !!this.lumbre; }
  private prender(): void { this.lumbre ??= this.luz(0, 0.8, 0.3, FUEGO, 11); }
  private repartir(): void {
    for (let i = 0; i < 3; i++) {
      let donde: Vec3 = [3.4, 0, 2.4 - i * 1.4];
      for (let k = 0; k < 40; k++) {
        const a = ((i + hash2(k, i, this.s.semilla) * 0.7) / 3) * Math.PI * 2, d = 11 + hash2(k, i + 9, this.s.semilla) * 10, [x, , z] = this.mundo(Math.cos(a) * d, 0, Math.sin(a) * d), y = this.s.piso(Math.floor(x), Math.floor(z));
        if (y !== null && Math.abs(y - this.s.pos[1]) < 6) { donde = [Math.cos(a) * d, y - this.s.pos[1], Math.sin(a) * d]; break; }
      }
      const o = this.pon(D.troncos(), ...donde, i * 2), uno: { o: THREE.Object3D; b: Interactuable } = { o, b: this.boton([donde[0], donde[1] + 0.3, donde[2]], 0.6, 'Leña seca', () => 'Juntar la leña', () => {
        o.removeFromParent(); this.escena.callar(uno.b); this.lena.splice(this.lena.indexOf(uno), 1); this.junto++;
        sonar({ tono: 210, hasta: 140, dura: 0.1, onda: 'triangle', volumen: 0.08 }); sonar({ tono: 260, hasta: 160, dura: 0.1, onda: 'triangle', volumen: 0.07, demora: 0.09 });
        this.s.j.avisar(this.junto < 3 ? `Leña: ${this.junto} de 3.` : 'Ya tenés toda la leña. Llevala al fuego.', 3000);
      }) };
      this.lena.push(uno);
    }
    const b = this.boton([0, 0.4, 0.3], 0.7, 'El fuego apagado', () => (this.junto < 3 ? `Falta leña: ${this.junto} de 3` : 'Encender el fuego'), () => {
      if (this.junto < 3) return this.s.j.avisar('Hay tres atados de leña tapados a medias por la nieve, alrededor del refugio.', 4000);
      this.escena.callar(b); this.prender();
      this.chispas(0, 0.9, 0.3, '#ffb43a', '#ff5a1a', 24);
      this.premio(`¡Prendió! ${this.sopa()}`);
    });
  }
  private sopa(): string {
    const { j } = this.s;
    j.curar(20); this.animo('hambre', 45); this.animo('energia', 30); this.animo('compania', 10);
    j.eventos.emitir('jugador:come', { puntos: 6 });
    return 'La abuela te sirve un plato hondo de sopa.';
  }
  private charla(): void {
    if (!this.fuego) return this.decir('nieves', ['«Pasá, pasá, que se escapa el frío y después no hay quien lo junte.»', this.junto < 3 ? '«Hay sopa, pero está dura como piedra. El viento me desparramó la leña: son tres atados, alrededor del refugio.»' : '«¡Esa es mi leña! Dale, encendelo vos, que a mí me crujen las rodillas.»'], [{ texto: 'Ya vuelvo' }]);
    this.decir('nieves', ['«La sopa lleva de todo menos apuro. ¿Te quedás un rato?»'], [{ texto: 'Tomar otro plato', accion: () => { acorde([330, 392], 0.15); this.s.j.avisar(this.sopa(), 3500); } }, { texto: 'Estoy bien así' }]);
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    const k = this.fuego ? 1 : 0; this.llama.visible = this.fuego;
    this.llama.scale.set(1, 1 + Math.sin(this.t * 10) * 0.12, 1);
    this.olla.rotation.y = k * Math.sin(this.t * 1.4) * 0.05;
  }
  protected pasar(): void { this.cartel = !this.fuego && this.junto ? { titulo: 'Leña', grande: `${this.junto} de 3`, parte: this.junto / 3, apura: false } : null; }
  get ocupado(): boolean { return super.ocupado || (this.junto > 0 && !this.fuego); }
}

class Botella extends Paraje {
  private pala: Pala;
  private busca: { x: number; z: number; y: number } | null = null;
  private texto = '';
  constructor(s: Sitio) {
    super(s);
    this.pon(D.orillaRestos());
    this.solidos = [[-2.6, -1.7, 1.0], [-1.6, -1.4, 0.7]];
    this.pala = new Pala(() => { const [x, , z] = this.tu; this.chispas(x, 0.3, z, '#f0e2bc', '#d9c594', 7); });
    if (this.resuelto) return;
    const { pos, piso } = s, q = pista(s.semilla, (dx, dz) => { const y = piso(pos[0] + dx, pos[2] + dz); return y !== null && Math.abs(y - pos[1]) < 5; });
    const donde = q ?? { dx: 0, dz: 3, texto: '3 pasos al sur' };
    this.texto = donde.texto;
    const b = this.pon(D.botella(), 0, 0.1, 0, 0.6); b.rotation.z = 0.35;
    this.boton([0, 0.45, 0], 0.6, 'Botella con mensaje', () => (this.busca ? 'Releer el mensaje' : 'Leer el mensaje'), () => this.leer(donde.dx, donde.dz));
    if (s.carta) this.marcar(donde.dx, donde.dz);
  }
  private marcar(x: number, z: number): void {
    if (this.busca) return;
    const { pos, piso } = this.s, y = (piso(pos[0] + x, pos[2] + z) ?? pos[1]) - pos[1];
    this.busca = { x, z, y };
    this.pon(D.cruz(), x, y, z, 0.3);
  }
  private leer(x: number, z: number): void {
    this.marcar(x, z); this.s.leida();
    acorde([587, 494, 440], 0.16, 0.05);
    this.s.j.hablar({ nombre: 'Un papel mojado', color: '#3f9fb8', parrafos: [`«A quien lo encuentre: desde esta botella, ${this.texto}. Hay dos palos cruzados. Agachate y cavá.»`, '«Lo hubiera desenterrado yo, pero me olvidé la pala. Y la isla.»'], opciones: [{ texto: 'Guardarse el papel', accion: () => this.s.j.avisar(`Desde la botella: ${this.texto}. La brújula de arriba te dice para dónde.`, 7000) }] });
  }
  protected pasar(dt: number): void {
    if (!this.busca) return;
    const { x, y, z } = this.busca, u = this.s.j.jugador, d = this.a(x, z);
    this.cartel = { titulo: 'Desde la botella', grande: this.texto, parte: Math.max(0, 1 - d / 30), apura: d < 1.7 };
    if (!this.pala.pasar(dt, d < 1.7 && u.agachado && u.enSuelo && !u.montura)) return;
    this.busca = null;
    this.pon(D.cofre(), x, y, z, Math.PI);
    this.chispas(x, y + 1, z, '#ffe08a', '#e0a020', 30);
    this.premio('¡Un cofre! Tenía monedas, arena y una nota que dice «felicitaciones, ahora escondé vos otro».');
  }
}

class Dibujo extends Paraje {
  private cual = D.DIBUJOS[Math.abs(this.s.semilla) % D.DIBUJOS.length]!;
  private juego = new Puntos(this.cual.puntos.length);
  private linea: THREE.Mesh | null = null;
  private vivo: THREE.Mesh | null = null;
  private salio = 0;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.hojaGrande());
    this.solidos = [[4.7, -3.3, 0.7], [-4.6, -3.2, 0.45]];
    if (this.resuelto) { this.terminar(); this.salio = 6; return; }
    this.cual.puntos.forEach(([x, z], i) => { this.pon(D.punto(), x, 0, z); const n = D.numero(i + 1); if (n) this.pon(n, x + 0.45, 0.045, z + 0.3); });
  }
  private terminar(): void {
    const l = this.cual.puntos;
    if (this.resuelto) l.forEach((p, i) => { if (i) this.raiz.add(D.trazo(l[i - 1]!, p)); });
    this.raiz.add(D.trazo(l.at(-1)!, l[0]!));
    this.vivo = this.pon(D.figura(D.DIBUJOS.indexOf(this.cual)), 0, 2.2, 0);
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    if (!this.vivo) return;
    this.salio += dt;
    // Se levanta de la hoja y se queda dando vueltas por arriba, siempre de costado, que es como se lo ve.
    const k = Math.min(1, this.salio / 1.6), a = this.t * 0.45, r = 3.2 * Math.max(0, Math.min(1, (this.salio - 1.6) / 2));
    this.vivo.position.set(Math.cos(a) * r, 0.2 + k * 2.2 + Math.sin(this.t * 1.9) * 0.18 * k, Math.sin(a) * r);
    this.vivo.rotation.set((1 - k) * -Math.PI / 2, r > 0.1 ? Math.PI / 2 - a + Math.PI : 0, Math.sin(this.t * 2.6) * 0.08 * k);
  }
  protected pasar(): void {
    if (this.resuelto) return;
    const l = this.cual.puntos, [x, h, z] = this.tu, adentro = Math.abs(x) < 6 && Math.abs(z) < 5 && Math.abs(h) < 1.6, van = this.juego.van;
    const i = adentro ? l.findIndex(([a, b]) => Math.hypot(a - x, b - z) < 0.6) : -1;
    if (i >= 0 && this.juego.pisar(i)) {
      sonar({ tono: 330 * 2 ** (i / 7), dura: 0.35, onda: 'triangle', volumen: 0.08 });
      this.linea?.removeFromParent(); this.linea = null;
      if (i) this.raiz.add(D.trazo(l[i - 1]!, l[i]!));
      if (this.juego.listo) { this.terminar(); this.animo('diversion', 12); this.premio(`Era ${this.cual.nombre}. ${this.cual.dice}`); return; }
      if (!i) this.s.j.avisar('La tinta te sigue los pies. Uní los puntos en orden.', 4000);
      return;
    }
    // Del último punto a los pies, como un lápiz.
    this.linea?.removeFromParent();
    this.linea = van && adentro ? D.trazo(l[van - 1]!, [x, z]) : null;
    if (this.linea) this.raiz.add(this.linea);
    this.cartel = van && adentro ? { titulo: 'Dibujo sin terminar', grande: `Falta el ${van + 1}`, parte: van / l.length, apura: false } : null;
  }
}

class RondaHongos extends Paraje {
  private juego = new Ronda(this.s.semilla);
  private hongos = Array.from({ length: Ronda.HONGOS }, (_, i) => this.pon(D.hongo(i), Math.cos((i * Math.PI) / 4) * D.RONDA, 0, Math.sin((i * Math.PI) / 4) * D.RONDA));
  private hunde = this.hongos.map(() => 0);
  private aro = this.pon(D.aroHongo());
  private enAire = false;
  private aviso = 0;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.centroRonda()); this.pon(D.gotas());
    this.solidos = [[0, 0, 0.7]];
    this.luz(0, 1.5, 0, MENTA, 8);
  }
  private suena(i: number, volumen = 0.09): void { const e = [0, 2, 4, 5, 7, 9, 11, 12][i]!; sonar({ tono: 262 * 2 ** (e / 12), dura: 0.7, onda: 'sine', volumen }); sonar({ tono: 524 * 2 ** (e / 12), dura: 0.4, onda: 'triangle', volumen: volumen * 0.35 }); this.hunde[i] = 1; }
  protected vivir(dt: number): void {
    super.vivir(dt);
    this.hongos.forEach((h, i) => { this.hunde[i] = Math.max(0, this.hunde[i]! - dt * 2.2); const k = this.hunde[i]! * Math.abs(Math.cos(this.t * 16)); h.scale.set(1 + k * 0.14, 1 - k * 0.45, 1 + k * 0.14); });
    const h = this.hongos[this.juego.encendido]!;
    this.aro.visible = !this.resuelto;
    this.aro.position.set(h.position.x, 0, h.position.z);
    this.aro.scale.setScalar(1 + Math.sin(this.t * 5) * 0.07);
  }
  protected pasar(dt: number): void {
    const u = this.s.j.jugador, [x, h, z] = this.tu, cae = this.enAire && u.enSuelo;
    this.enAire = !u.enSuelo;
    if (cae && Math.abs(h) < 1.6 && !u.montura) {
      const i = this.hongos.findIndex((o) => Math.hypot(o.position.x - x, o.position.z - z) < 0.95);
      if (i >= 0) {
        const antes = this.juego.van, r = this.resuelto ? 'nada' : this.juego.caer(i);
        this.suena(i);
        // Rebota solo, y así se va de uno al otro sin tocar el salto.
        if (r !== 'mal') { u.vel[1] = 7.2; u.enSuelo = false; }
        if (r === 'mal') { sonar({ tono: 160, hasta: 90, dura: 0.4, onda: 'triangle', volumen: 0.08 }); this.s.j.avisar('Ése no era. Se empieza de nuevo por el que brilla.', 2500); }
        if (r === 'bien') { const o = this.hongos[i]!.position; this.chispas(o.x, 0.9, o.z, '#a7ffd8', '#cdbbe8', 8); if (!antes) this.s.j.avisar('¡Suena! Seguí saltando al que brilla.', 3000); }
        if (this.juego.lista && !this.resuelto) { this.hongos.forEach((_, k) => this.suena(k, 0.04)); this.animo('diversion', 16); this.premio('La ronda entera cantó con vos. Un hongo te deja unas monedas de yapa.'); return; }
      } else if (this.a(0, 0) < 5 && !this.resuelto && !this.juego.van && this.t > this.aviso) { this.aviso = this.t + 25; this.s.j.aconsejar('Saltá arriba del hongo que brilla.', 3500); }
    }
    if (!this.resuelto && this.juego.pasar(dt)) this.s.j.avisar('Se apagó. Empezá de nuevo por el que brilla.', 2500);
    this.cartel = !this.resuelto && this.juego.van ? { titulo: 'La ronda', grande: `${this.juego.van} de ${Ronda.PASOS}`, parte: Math.min(1, this.juego.queda / 5.5), apura: this.juego.queda < 1.6 } : null;
  }
}

class Musica extends Paraje {
  private juego = new Cristales(this.s.semilla);
  private cristales = D.CRISTALES.map((_, i) => { const c = D.cristalGrande(i); this.raiz.add(c); return c; });
  private vibra = D.CRISTALES.map(() => 0);
  constructor(s: Sitio) {
    super(s);
    this.pon(D.lecho());
    this.solidos = D.CRISTALES.map(({ x, z }) => [x, z, 0.72] as const);
    this.luz(0, 1.6, 0, [0.85, 0.7, 1], 8);
    if (this.resuelto) D.CRISTALES.forEach((_, i) => this.juego.prendidos.add(i));
    D.CRISTALES.forEach(({ x, z, alto }, i) => {
      const nombre = 'Cristal que canta', centro = this.mundo(x, alto * 0.5, z), b: Golpeable = { nombre, radio: 0.75, centro: () => centro, alGolpear: () => this.tocar(i) };
      this.escena.blanco(b);
      this.boton([x, alto * 0.5, z], 0.75, nombre, () => 'Tocar el cristal', () => this.tocar(i));
    });
  }
  private tocar(i: number): void {
    const n = this.juego.nota[i]!, r = this.resuelto ? 'suena' : this.juego.tocar(i), tono = NOTAS[n]!;
    this.vibra[i] = 1;
    sonar({ tono, dura: 1.3, volumen: 0.1 }); sonar({ tono: tono * 2, dura: 0.8, volumen: 0.035 }); sonar({ tono: tono * 3.01, dura: 0.4, volumen: 0.015 });
    if (r === 'mal') { this.s.j.avisar('Los cristales se apagan. Van del sonido más grave al más agudo.', 3500); sonar({ tono: 130, dura: 0.5, onda: 'triangle', volumen: 0.05, demora: 0.25 }); }
    if (!this.juego.listos || this.resuelto) return;
    acorde(NOTAS, 0.16, 0.06, 1.1);
    this.animo('diversion', 14);
    this.premio('Los cinco quedaron encendidos y cantan juntos. Al pie del más alto había algo que brillaba distinto: monedas.');
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    this.cristales.forEach((c, i) => {
      const v = (this.vibra[i] = Math.max(0, this.vibra[i]! - dt * 0.9));
      (c.material as THREE.MeshStandardMaterial).emissiveIntensity = (this.juego.prendidos.has(i) ? 0.62 + Math.sin(this.t * 1.6 + i) * 0.12 : 0.1) + v * 0.8;
      c.rotation.z = Math.sin(this.t * 40) * 0.012 * v;
    });
  }
  protected pasar(): void { const n = this.juego.prendidos.size; this.cartel = !this.resuelto && n && this.a(0, 0) < 8 ? { titulo: 'De grave a agudo', grande: `${n} de ${NOTAS.length}`, parte: n / NOTAS.length, apura: false } : null; }
}

class CasaDeTe extends Paraje {
  private juego = new Te();
  private tetera = this.pon(D.tetera(), -0.5, 0.54, -0.3);
  private servido = [0, 1, 2].map((i) => { const x = -0.05 + i * 0.3; this.pon(D.tacita(), x, 0.54, -0.2); return this.pon(D.teServido(), x, 0.56, -0.2); });
  private chorro = this.pon(D.chorro());
  private glu = 0;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.casita());
    this.solidos = [[-0.45, -0.3, 0.62], [0.45, -0.3, 0.62], ...[-1.4, -0.5, 0.5, 1.4].map((x) => [x, -2.5, 0.65] as const), [-2.6, 1.5, 0.45], [2.6, 1.5, 0.45], ...[-1.8, 1.8].flatMap((x) => [-2.35, 0.55].map((z) => [x, z, 0.36] as const))];
    this.luz(0, 2.2, -0.6, [1, 0.82, 0.55], 8);
    if (this.resuelto) { this.juego.van = 3; this.juego.tazas.fill(0.8); }
    this.alguien('sachiko', 0, -1.35, [0, 3], () => this.charla(), 0.17);
    this.boton([0.1, 0.72, -0.28], 0.55, 'La tetera', () => (this.resuelto ? 'Tomar una taza' : this.juego.sirve ? 'Enderezar la tetera' : 'Servir el té'), () => this.servir());
  }
  private charla(): void {
    this.decir('sachiko', this.resuelto ? ['«El té se toma en tres sorbos: uno por lo que pasó, uno por lo que viene y uno porque está rico.»'] : ['«Llegaste justo. O temprano. Para el té es lo mismo.»', '«¿Servís vos? Son tres tazas. Inclinás la tetera, y la enderezás cuando el té llega a la marca: ni corto ni rebalsado.»'], this.resuelto ? [{ texto: 'Tomar una taza', accion: () => this.tomar() }, ...CHAU] : [{ texto: 'Con cuidado' }]);
  }
  private tomar(): void { this.animo('energia', 18); this.animo('compania', 8); acorde([523, 440], 0.2, 0.05); this.s.j.avisar('Está calentito y huele a flores. Por un rato no hay ningún apuro.', 4000); }
  private servir(): void {
    if (this.resuelto) return this.tomar();
    const r = this.juego.tocar(), { j } = this.s;
    if (r === 'poco') j.avisar('Falta un poco: seguí con la misma taza.', 2500);
    if (r === 'mucho') j.avisar('Quedó demasiado llena. Sachiko la vacía sin decir nada, que es peor.', 3500);
    if (r === 'bien') acorde([523, 659], 0.1);
    if (!this.juego.listo) return;
    this.animo('energia', 30); this.animo('compania', 15);
    this.premio('Tres tazas justas. Sachiko hace una reverencia y toman el té mirando los cerezos.');
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    const { sirve, van, tazas } = this.juego, x = -0.05 + Math.min(2, van) * 0.3;
    this.tetera.rotation.z += ((sirve ? -0.75 : 0) - this.tetera.rotation.z) * Math.min(1, dt * 10);
    const p = this.tetera.position; p.x += ((sirve ? x - 0.3 : -0.5) - p.x) * Math.min(1, dt * 8); p.y += ((sirve ? 0.88 : 0.54) - p.y) * Math.min(1, dt * 8); p.z += ((sirve ? -0.2 : -0.3) - p.z) * Math.min(1, dt * 8);
    this.chorro.visible = sirve && p.y > 0.8;
    this.chorro.position.set(x, 0.76, -0.2);
    this.servido.forEach((o, i) => { o.visible = tazas[i]! > 0.03; o.position.y = 0.575 + Math.min(1, tazas[i]!) * 0.1; });
  }
  protected pasar(dt: number): void {
    // Si se va con la tetera inclinada, la endereza sola.
    if (this.juego.sirve && this.a(0, -0.3) > 5) this.juego.sirve = false;
    if (this.juego.sirve && (this.glu -= dt) <= 0) { this.glu = 0.13; sonar({ tono: 380 + this.juego.tazas[this.juego.van]! * 520, dura: 0.07, volumen: 0.035 }); }
    if (this.juego.pasar(dt)) { sonar({ tono: 300, hasta: 140, dura: 0.35, onda: 'triangle', volumen: 0.07 }); this.s.j.avisar('¡Rebalsó! Esa taza va de nuevo.', 2500); }
    const n = this.juego.tazas[this.juego.van] ?? 0;
    this.cartel = !this.resuelto && (this.juego.sirve || n > 0) && this.a(0, -0.3) < 5 ? { titulo: `Taza ${this.juego.van + 1} de 3`, grande: n < Te.DESDE ? 'Falta' : n <= Te.HASTA ? '¡Justo!' : '¡Se pasa!', parte: Math.min(1, n), apura: n >= Te.DESDE } : null;
  }
}

const FRIO = new THREE.Color('#33292c'), ROJO = new THREE.Color('#b8261a'), NARANJA = new THREE.Color('#ff9a2a'), BLANCO = new THREE.Color('#fff4d8');
class Herreria extends Paraje {
  private juego = new Forja();
  private fuelle = this.pon(D.fuelle(), D.FUELLE[0], 0.5, D.FUELLE[2]);
  private hierro = this.pon(D.hierro());
  private lava = this.pon(D.lava());
  private sopla = 0;
  constructor(s: Sitio) {
    super(s);
    this.pon(D.forja());
    this.solidos = [[-0.7, -1.9, 1.2], [0.7, -1.9, 1.2], [0, 0.9, 0.62], [D.FUELLE[0], D.FUELLE[2], 0.8], [1.5, 0.3, 0.45], [2.7, -1.35, 0.8]];
    this.luz(0, 1.3, -0.9, [1, 0.45, 0.15], 11);
    this.alguien('yesca', -1.15, 1.35, [0, 0.9], () => this.charla());
    this.boton([D.FUELLE[0], 0.7, D.FUELLE[2]], 0.75, 'El fuelle', () => 'Darle al fuelle', () => this.soplar(), () => !this.resuelto);
    this.boton([0, 0.9, 0.9], 0.6, 'El yunque', () => 'Martillar', () => this.martillar(), () => !this.resuelto);
    const centro = this.mundo(0, 0.9, 0.9);
    this.escena.blanco({ nombre: 'El yunque', radio: 0.6, centro: () => centro, alGolpear: () => this.martillar() });
  }
  private charla(): void {
    const { j } = this.s, lleva = j.inventario.casillas[j.inventario.elegido]!, gastada = lleva.num && lleva.gasto > 0 && j.inventario.aguanta(lleva.num) > 0;
    if (!this.resuelto) return this.decir('yesca', ['«La lava calienta parejo, lo que falta es brazo. Dale al fuelle hasta que el hierro se ponga naranja, y ahí martillá.»', '«Frío rebota. Blanco se aplasta. Naranja, y son seis golpes buenos. Después te arreglo lo que tengas en la mano.»'], [{ texto: 'A martillar' }]);
    this.decir('yesca', ['«Buen brazo. ¿Tenés algo gastado? Hoy va por mi cuenta.»'], [
      { texto: gastada ? `Arreglar: ${this.s.r.bloques[lleva.num]!.nombre.toLowerCase()}` : 'Arreglar lo que llevo en la mano', ...(gastada ? {} : { apagada: 'Tené en la mano algo que esté gastado' }), accion: () => {
        lleva.gasto = 0; j.eventos.emitir('inventario', undefined); j.guardar();
        [0, 0.28, 0.56].forEach((demora) => sonar({ tono: 1250, hasta: 900, dura: 0.12, onda: 'triangle', volumen: 0.07, demora }));
        j.avisar('Quedó como nueva.', 3000);
      } }, ...CHAU]);
  }
  private soplar(): void { if (this.resuelto) return; this.juego.soplar(); this.sopla = 1; sonar({ tono: 130, hasta: 320, dura: 0.32, onda: 'sawtooth', volumen: 0.03 }); this.chispas(0, 1.5, -1.1, '#ffb43a', '#ff5a1a', 5); }
  private martillar(): void {
    if (this.resuelto) return;
    const r = this.juego.martillar(), { j } = this.s;
    sonar(r === 'justo' ? { tono: 1180 + this.juego.golpes * 70, hasta: 880, dura: 0.16, onda: 'triangle', volumen: 0.1 } : { tono: r === 'frio' ? 520 : 200, hasta: r === 'frio' ? 480 : 110, dura: 0.12, onda: 'square', volumen: 0.05 });
    this.chispas(0, 1.1, 0.9, r === 'justo' ? '#ffd24a' : '#8a8088', '#ff7a2a', r === 'justo' ? 14 : 3);
    if (r === 'frio') j.avisar('Está frío y rebota. Dale al fuelle.', 1800);
    if (r === 'pasado') j.avisar('¡Muy caliente! Se aplastó y perdiste un golpe. Esperá que baje.', 2200);
    if (this.juego.lista) { this.animo('diversion', 10); this.premio('¡Una herradura perfecta! Yesca la cuelga con las buenas, y ahora te arregla lo que tengas en la mano.'); }
  }
  protected vivir(dt: number): void {
    super.vivir(dt);
    this.sopla = Math.max(0, this.sopla - dt * 2.5);
    this.fuelle.scale.y = 1 - Math.sin(this.sopla * Math.PI) * 0.6;
    (this.lava.material as THREE.MeshBasicMaterial).color.setScalar(1.05 + Math.sin(this.t * 2.3) * 0.12 + this.sopla * 0.4);
    const k = this.juego.calor, c = (this.hierro.material as THREE.MeshBasicMaterial).color;
    if (k < Forja.FRIO) c.lerpColors(FRIO, ROJO, k / Forja.FRIO); else if (k < Forja.PASADO) c.lerpColors(ROJO, NARANJA, Math.min(1, (k - Forja.FRIO) / 0.12)); else c.lerpColors(NARANJA, BLANCO, Math.min(1, (k - Forja.PASADO) / 0.06));
    this.hierro.scale.x = 1 - this.juego.golpes * 0.06;
  }
  protected pasar(dt: number): void {
    if (this.resuelto) return;
    this.juego.pasar(dt);
    const { calor, punto, golpes } = this.juego;
    this.cartel = (calor > 0.04 || golpes) && this.a(0, 0) < 7 ? { titulo: `Golpes buenos: ${golpes} de ${Forja.GOLPES}`, grande: punto === 'frio' ? 'Frío' : punto === 'justo' ? '¡Naranja!' : 'Muy caliente', parte: calor, apura: punto === 'justo' } : null;
  }
}

export const HACE: Readonly<Record<Que, new (s: Sitio) => Paraje>> = { corona: Molino, voltaje: Radio, canon: Oro, selva: Idolo, noche: Carruaje, escarcha: Refugio, palmares: Botella, tinta: Dibujo, umbria: RondaHongos, prisma: Musica, cerezo: CasaDeTe, brasa: Herreria };
