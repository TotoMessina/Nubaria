import { Dotes, Efectos } from './dotes';
import { choca, tope } from './fisica';
import { empuje, inmerso, type DefLiquido } from './liquidos';
import type { Mundo } from './mundo';
import type { Registro } from './registro';
import { sonar } from './sonido';
import type { Bloque, Vec3 } from './tipos';

export interface Intencion { lateral: number; avance: number; salta: boolean; corre: boolean; agacha?: boolean }
/** Algo que lleva a quien juega: un animal, un barco. Mientras está puesto, reemplaza a caminar. */
export interface Montura {
  /** Dónde van las manos libres: al timón o a la crin. Si no está, siguen como siempre. */
  readonly manos?: 'timon' | 'crin';
  /** Cuánto dobla, de −1 a 1, para girar el timón. */
  readonly vira?: number;
  /** Hacia dónde apunta, como el `yaw` de quien juega. */
  readonly rumbo?: number;
  /** Si entra alguien más: metros hacia atrás de quien maneja y altura del asiento. */
  readonly pasajero?: readonly [atras: number, alto: number];
  /** Cómo va el cuerpo, para verlo de afuera. Si no está, montado con `manos: 'crin'` y de pie en lo demás. */
  readonly postura?: 'sentado' | 'acostado';
  /** Dónde va el cuerpo de quien monta respecto de donde mira: metros atrás y abajo. */
  readonly corrido?: readonly [atras: number, abajo: number];
  /** Metros que tiene que alejarse la cámara de atrás para que entre. */
  readonly lejos?: number;
  /** Lleva las dos manos ocupadas: no se pega, ni se pica, ni se usa lo que haya en la mano. */
  readonly ocupa?: boolean;
  /** Se mueve y deja a quien juega en su lugar: `pos`, `vel` y `enSuelo`. */
  llevar(j: Jugador, m: Mundo, i: Intencion, dt: number): void;
}
export const MEDIO = 0.3, ESTATURA = 1.72, OJOS = 1.55;
const GRAVEDAD = 24, SALTO = 8.4, CAMINA = 4.6, CORRE = 7.2, PLANEA = 7.5;
export const CAIDA_PLANEO = 2.1;
/** Agachado: velocidad, metros que baja la vista y qué tan rápido la baja (por segundo). */
const AGACHADO = 1.5, BAJA_VISTA = 0.3, RAPIDEZ_AGACHE = 14;
/** De costado y hacia atrás se camina más lento. */
const DE_COSTADO = 0.85, HACIA_ATRAS = 0.65;
/** Qué tan rápido una corriente de aire frena la caída (por segundo). */
const SUSTENTO = 3.5;
/** Qué tan rápido se llega a la velocidad buscada (por segundo). */
const ARRANQUE = 8, FRENADO = 11, EN_AIRE = 2.5, INERCIA_AIRE = 0.8, CON_ENVION = 0.4;
/** Margen para saltar recién salido del borde, y para apretar salto un poco antes de tocar el piso. */
const GRACIA = 0.1, ANTICIPO = 0.12;
/** Volar, en modo creativo: velocidad, corriendo, al subir o bajar, y segundos entre los dos toques de salto. */
const VUELA = 11, VUELA_RAPIDO = 22, SUBE = 9, RESPUESTA_VUELO = 8, DOBLE_SALTO = 0.3;
/** Metros de líquido desde los que se nada, cuánto queda hundido quien flota quieto, y velocidades al subir, bajar y con la corriente. */
const NADA = 0.95, FLOTA = 1.3, SUBE_NADANDO = 3.2, BAJA_NADANDO = 3, ARRASTRE = 1.6;
/** Impulso para salir del agua por una orilla. */
const TREPA = 6.4;
/** Lo más alto que se sube sin saltar: medio bloque. */
const ESCALON = 0.55;
/** Metros entre pisadas. */
const ZANCADA = 1.9, ZANCADA_CORRIENDO = 2.6;
/** Velocidad de caída desde la que el aterrizaje se siente en las piernas. */
const GOLPE = 11;

export class Jugador {
  pos: Vec3 = [0, 0, 0];
  vel: Vec3 = [0, 0, 0];
  nacer: Vec3 = [0, 0, 0];
  yaw = 0;
  pitch = 0;
  enSuelo = false;
  planeando = false;
  /** Tiene con qué planear. Un paquete puede hacer que haya que ganárselo. */
  alas = true;
  montura: Montura | null = null;
  /** Lo que da un traje de buzo: segundos de aire de más, cuánto más rápido se nada, y peso para no salir a flote solo. */
  buceo = { aire: 0, aletas: 1, lastre: false };
  /** Cómo está el agua donde se bucea: si ahí hay burbujas para respirar, y cuánto más rápido gasta el aire la presión. */
  burbujas = false;
  presion = 1;
  /** En modo creativo, tocar salto dos veces empieza o termina el vuelo. */
  puedeVolar = false;
  volando = false;
  /** El líquido que lo moja y cuántos metros tiene por encima de los pies. */
  mojado: { def: DefLiquido; hondo: number } | null = null;
  /** Agachado no se cae de los bordes, va lento y no hace ruido al pisar. */
  agachado = false;
  /** Metros por segundo que se bajan al planear. */
  caidaPlaneo = CAIDA_PLANEO;
  /** Cambios por un rato, por ejemplo al comer: multiplican lo que camina, lo que baja al planear y el daño que recibe. */
  brio = 1;
  /** De 0 a 1: con frío o calor baja, y se camina y se pica más lento. */
  temple = 1;
  /** Multiplica lo que camina y lo que pica: sube si está de buen ánimo y baja si se descuidó. */
  animo = 1;
  /** Puede comer aunque tenga la vida completa. */
  conHambre = false;
  /** Lo que aprendió para siempre. */
  readonly dotes = new Dotes();
  /** Lo que tiene por un rato. */
  readonly efectos = new Efectos();
  planeo = 1;
  aguante = 1;
  /** Va colgado de un hilo o volando por su cuenta, o viene de soltarse y conserva el envión hasta tocar el piso: así cae sin lastimarse casi. */
  suelto: '' | 'hilo' | 'vuelo' | 'aire' = '';
  /** Lo que da un traje con poderes mientras se lo lleva. Multiplican lo que pega, el daño que recibe y el de caer. */
  readonly poder = { golpe: 1, aguante: 1, caida: 1 };
  /** Lo que da el cuerpo entrenado: multiplica lo que pica y lo que camina. */
  readonly forma = { pica: 1, paso: 1 };
  /** Metros por segundo que empuja el aire: entero al planear, un poco al saltar, nada en el piso. */
  viento: Vec3 = [0, 0, 0];
  /** Metros por segundo que levanta el aire a quien planea; 0 si no hay corriente. */
  ascenso = 0;
  /** Avance del paso: cada entero es un pie que toca el piso. */
  marcha = 0;
  /** Se llama con cada pisada y cada aterrizaje. `caida` es 0 al caminar. */
  alPisar: ((bloque: Bloque | undefined, caida: number) => void) | null = null;
  private bajada = 0;
  private pesadez = 0;
  private gracia = 0;
  private anticipo = 0;
  private apretaba = false;
  private subiendo = false;
  private dobleSalto = 0;

  get ojos(): Vec3 { return [this.pos[0], this.pos[1] + OJOS - this.bajada, this.pos[2]]; }
  get mirada(): Vec3 {
    const c = Math.cos(this.pitch);
    return [Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c];
  }
  girar(yaw: number, pitch: number): void {
    this.yaw += yaw;
    this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch + pitch));
  }
  ocupa([x, y, z]: Vec3): boolean {
    const [a, b, c] = this.pos;
    return x + 1 > a - MEDIO && x < a + MEDIO && z + 1 > c - MEDIO && z < c + MEDIO && y + 1 > b + 0.001 && y < b + ESTATURA;
  }
  reaparecer(m: Mundo): void {
    this.montura = null;
    this.suelto = '';
    this.pos = [...this.nacer];
    this.liberar(m);
    this.vel = [0, 0, 0];
  }

  empujar([x, y, z]: Vec3): void {
    this.vel[0] += x; this.vel[2] += z;
    this.vel[1] = Math.max(this.vel[1], y);
    this.enSuelo = false;
  }
  /** Si quedó dentro de un bloque (por ejemplo, porque cambió el terreno), lo sube hasta salir. */
  liberar(m: Mundo): void { while (this.toca(m, this.pos) && this.pos[1] < 80) this.pos[1] = Math.floor(this.pos[1]) + 1; }

  /** Avanza en pasos cortos para no atravesar bloques. */
  mover(m: Mundo, r: Registro, i: Intencion, dt: number): void {
    this.mojado = inmerso(m, this.pos);
    if (this.montura) {
      this.volando = false;
      this.suelto = '';
      this.planeando = this.agachado = this.subiendo = this.enSuelo = false;
      this.bajada = 0;
      // Al bajarse con la tecla apretada no salta.
      this.apretaba = i.salta;
      return this.montura.llevar(this, m, i, dt);
    }
    const n = Math.max(1, Math.ceil(dt * 120));
    for (let k = 0; k < n; k++) this.paso(m, r, i, dt / n);
  }
  /** ¿Entra parado en ese lugar? */
  cabe(m: Mundo, p: Vec3): boolean { return m.dentro(Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2])) && !this.toca(m, p); }
  private toca(m: Mundo, p: Vec3): boolean { return choca(m, ...p, MEDIO, ESTATURA); }

  get nadando(): boolean { return !!this.mojado && this.mojado.hondo > NADA && !this.volando && !this.montura; }
  /** Con la cabeza abajo del agua. */
  get sumergido(): boolean { return !!this.mojado && this.mojado.hondo > OJOS - this.bajada; }

  /** ¿Hay algo donde apoyarse justo debajo de `p`, o medio bloque más abajo? */
  private sostiene(m: Mundo, p: Vec3): boolean { return this.toca(m, [p[0], p[1] - 0.05, p[2]]) || this.toca(m, [p[0], p[1] - ESCALON, p[2]]); }
  /** Si lo que hay en `p` es un escalón bajo, lo sube. La vista lo sigue de a poco. */
  private subir(m: Mundo, p: Vec3): boolean {
    const { pos } = this, y = tope(m, ...p, MEDIO);
    if (y <= p[1] || y - p[1] > ESCALON || this.toca(m, [p[0], y, p[2]]) || this.toca(m, [pos[0], y, pos[2]])) return false;
    this.bajada = Math.min(0.7, this.bajada + y - p[1]);
    this.pos = [p[0], y, p[2]];
    return true;
  }

  private piso(m: Mundo, r: Registro): Bloque | undefined {
    const [x, y, z] = this.pos;
    const en = (b: number) => r.bloques[m.get(Math.floor(x), Math.floor(b), Math.floor(z))];
    return en(y - 0.1) ?? en(y - 0.5) ?? undefined;
  }

  private volar(m: Mundo, i: Intencion, dt: number): void {
    const { pos, vel } = this, l = Math.hypot(i.lateral, i.avance) || 1, k = 1 - Math.exp(-dt * RESPUESTA_VUELO);
    const v = i.corre && i.avance > 0 ? VUELA_RAPIDO : VUELA, mx = (i.lateral / l) * v, mz = (i.avance / l) * v;
    const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    this.planeando = this.agachado = this.subiendo = this.enSuelo = false;
    this.bajada *= 1 - k;
    this.pesadez = this.gracia = this.anticipo = 0;
    vel[0] += (mx * cs + mz * sn - vel[0]) * k;
    vel[1] += ((Number(i.salta) - Number(!!i.agacha)) * SUBE - vel[1]) * k;
    vel[2] += (mx * sn - mz * cs - vel[2]) * k;
    for (const e of [0, 2, 1] as const) {
      const p: Vec3 = [...pos];
      p[e] += vel[e] * dt;
      if (!this.toca(m, p)) { pos[e] = p[e]; continue; }
      // Bajar hasta el piso termina el vuelo.
      if (e === 1 && vel[1] < 0 && i.agacha) { this.volando = false; this.enSuelo = true; }
      vel[e] = 0;
    }
  }

  private paso(m: Mundo, r: Registro, i: Intencion, dt: number): void {
    this.dobleSalto -= dt;
    if (this.puedeVolar && i.salta && !this.apretaba) {
      if (this.dobleSalto > 0) { this.volando = !this.volando; this.dobleSalto = 0; this.vel[1] = 0; } else this.dobleSalto = DOBLE_SALTO;
    }
    if (this.volando) { this.apretaba = i.salta; return this.volar(m, i, dt); }
    if (this.enSuelo && this.suelto === 'aire') this.suelto = '';
    const { vel } = this, l = Math.hypot(i.lateral, i.avance) || 1, camina = !!(i.lateral || i.avance);
    const moja = (this.mojado = inmerso(m, this.pos)), nada = !!moja && moja.hondo > NADA;
    if (nada) this.suelto = '';
    this.planeando = this.alas && !this.enSuelo && !moja && this.suelto !== 'hilo' && this.suelto !== 'vuelo' && i.salta && (vel[1] < 0 || this.ascenso > 0);
    this.agachado = !!i.agacha && !this.planeando && !nada;
    this.bajada += ((this.agachado ? BAJA_VISTA : 0) - this.bajada) * (1 - Math.exp(-dt * RAPIDEZ_AGACHE));
    const corre = i.corre && i.avance > 0 && !this.agachado;
    this.pesadez = Math.max(0, this.pesadez - dt);

    const v = this.planeando ? PLANEA : (this.agachado ? AGACHADO : corre ? CORRE : CAMINA) * this.brio * this.temple * this.animo * this.forma.paso * this.dotes.paso * (this.pesadez ? 0.45 : 1) * (!moja ? 1 : nada ? moja.def.suelto * this.dotes.nado * this.efectos.nado * this.buceo.aletas : (1 + moja.def.suelto) / 2);
    const mx = (i.lateral / l) * DE_COSTADO * v, mz = (i.avance / l) * (i.avance < 0 ? HACIA_ATRAS : 1) * v;
    const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    const ritmo = nada ? 4 : this.suelto === 'vuelo' ? 0 : this.enSuelo ? (camina ? ARRANQUE : FRENADO) * (this.piso(m, r)?.agarre ?? 1) : this.suelto === 'hilo' ? 0 : this.suelto && !this.planeando ? (camina ? CON_ENVION : 0.05) : camina ? EN_AIRE : INERCIA_AIRE;
    const k = 1 - Math.exp(-dt * ritmo);
    const sopla = this.enSuelo ? 0 : this.planeando ? 1 : 0.35;
    vel[0] += (mx * cs + mz * sn + this.viento[0] * sopla - vel[0]) * k;
    vel[2] += (mx * sn - mz * cs + this.viento[2] * sopla - vel[2]) * k;

    if (moja) {
      const [fx, , fz] = empuje(m, Math.floor(this.pos[0]), Math.floor(this.pos[1]), Math.floor(this.pos[2]));
      vel[0] += fx * ARRASTRE * k; vel[2] += fz * ARRASTRE * k;
    }

    // El salto responde a apretar la tecla, no a tenerla apretada: así se aterriza de un planeo sin rebotar.
    this.gracia = this.enSuelo ? GRACIA : this.gracia - dt;
    this.anticipo = i.salta && !this.apretaba ? ANTICIPO : this.anticipo - dt;
    this.apretaba = i.salta;
    if (nada) this.gracia = 0;
    if (this.gracia > 0 && this.anticipo > 0) {
      vel[1] = SALTO * this.dotes.salto * this.efectos.salto * (this.pesadez ? 0.85 : 1);
      this.gracia = this.anticipo = 0;
      this.enSuelo = false;
      this.subiendo = true;
    }
    if (vel[1] <= 0) this.subiendo = false;
    // Soltar la tecla antes de tiempo corta el salto.
    const peso = this.subiendo && !i.salta ? 2.2 : 1;
    if (nada) {
      // Quieto flota con la cabeza afuera; salto sube y agacharse baja.
      const flota = (moja.hondo - FLOTA) * 3, quiere = i.agacha ? -BAJA_NADANDO : i.salta ? Math.min(SUBE_NADANDO, flota + 1) : Math.max(-1, Math.min(1, flota));
      // Con la cabeza abajo del agua, o al zambullirse mirando para abajo, se va hacia donde se mira, y con lastre se puede quedar quieto en el lugar.
      const guia = (this.sumergido || (i.avance > 0 && this.pitch < -0.7)) && !i.agacha && !i.salta ? (i.avance > 0 && Math.abs(this.pitch) > 0.15 ? Math.sin(this.pitch) * v : this.buceo.lastre && moja.hondo > OJOS + 0.6 ? 0 : null) : null;
      vel[1] += ((guia ?? quiere * (i.agacha || i.salta ? this.buceo.aletas : 1)) * Math.min(1, moja.def.suelto * 1.6) - vel[1]) * (1 - Math.exp(-dt * 6));
    } else if (this.planeando && this.ascenso > 0) vel[1] += (this.ascenso - vel[1]) * (1 - Math.exp(-dt * SUSTENTO));
    else if (this.suelto !== 'vuelo') vel[1] = Math.max(vel[1] - GRAVEDAD * peso * dt, this.planeando ? -this.caidaPlaneo * this.planeo * this.dotes.planeo : -38);

    const antes: Vec3 = [...this.pos], apoyado = this.enSuelo;
    let orilla = false;
    for (const e of [0, 2] as const) {
      const p: Vec3 = [...this.pos];
      p[e] += vel[e] * dt;
      if (apoyado && this.toca(m, p) && this.subir(m, p)) continue;
      if (this.toca(m, p) || (this.agachado && apoyado && !this.sostiene(m, p))) { vel[e] = 0; orilla = true; } else this.pos[e] = p[e];
    }
    const { pos } = this;
    if (orilla && i.salta && moja && moja.hondo < FLOTA + 0.35) vel[1] = Math.max(vel[1], TREPA);
    if (apoyado && camina) {
      const pie = Math.floor(this.marcha);
      this.marcha += Math.hypot(pos[0] - antes[0], pos[2] - antes[2]) / (corre ? ZANCADA_CORRIENDO : ZANCADA);
      if (Math.floor(this.marcha) > pie && !this.agachado) this.alPisar?.(this.piso(m, r), 0);
    }
    const y = pos[1] + vel[1] * dt;
    this.enSuelo = false;
    if (!this.toca(m, [pos[0], y, pos[2]])) {
      // Al bajar una escalera los pies siguen los escalones, en vez de caer de uno en uno.
      const abajo = pos[1] - ESCALON, piso = apoyado && vel[1] <= 0 && this.toca(m, [pos[0], abajo, pos[2]]) ? tope(m, pos[0], abajo, pos[2], MEDIO) : pos[1];
      if (piso >= pos[1] || this.toca(m, [pos[0], piso, pos[2]])) { pos[1] = y; return; }
      this.bajada = Math.max(-0.7, this.bajada + piso - pos[1]);
      pos[1] = piso;
      vel[1] = 0;
      this.enSuelo = true;
      return;
    }
    if (vel[1] >= 0) { vel[1] = 0; return; }
    const piso = tope(m, pos[0], y, pos[2], MEDIO);
    if (!this.toca(m, [pos[0], piso, pos[2]])) pos[1] = piso;
    const rebote = this.piso(m, r)?.rebote ?? 0;
    if (rebote && vel[1] < -3) {
      vel[1] = Math.min(17, -vel[1] * rebote + 5);
      sonar({ tono: 300, hasta: 620, dura: 0.25, volumen: 0.1 });
      this.subiendo = false;
      return;
    }
    const caida = -vel[1];
    vel[1] = 0;
    this.enSuelo = true;
    if (apoyado || caida < 1.5 || (moja && moja.hondo > 0.5)) return;
    if (caida > GOLPE && !this.suelto) {
      this.pesadez = Math.min(0.6, (caida - GOLPE) * 0.04 + 0.12);
      vel[0] *= 0.6; vel[2] *= 0.6;
    }
    this.alPisar?.(this.piso(m, r), caida);
  }
}
