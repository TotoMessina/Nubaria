import * as THREE from 'three';
import type { Juego } from '../motor/juego';
import type { Registro } from '../motor/registro';
import type { Gesto } from '../motor/tipos';
import { espejo } from './animales';
import { AGARRES, antebrazo, comoSeLleva, estaHecha, manga, manoDe, MUNECA, rueda, TEZ, tieneMango, type Agarre, type Tela } from './brazo';
import { materialModelo, materialPersona } from './materiales';
import type { Modelos } from './modelos';
import { acariciando, comiendo, DURA, guardada, ida, libre, mezclar, ofreciendo, RUEDA, type Modo, type Pose } from './poses';
import type { Tres } from './piezas';
import { FOV } from './render';

/** Segundos que duran un golpe y el gesto de usar o colocar, y qué tan rápido baja y sube la mano al cambiar de objeto. */
const GOLPE = 0.32, USO = 0.26, CAMBIO = 7;
/** Qué tan rápido pasan las manos de una pose a otra (por segundo). */
const PASA = 9;
/** Dónde queda el codo derecho, que no se ve, respecto de la mano en reposo. */
const CODO = [0.24, -0.62, -0.18] as const;
/** Con algo colgando, el brazo llega de costado en vez de asomar por arriba. */
const CODO_ASA = [0.62, -0.3, 0.12] as const;
/** Mirando más abajo que esto ya se ve el timón de verdad, y mirando así de costado se lo suelta. */
const MIRA_ABAJO = -0.45, DE_COSTADO = 0.8;

const tangente = (grados: number) => Math.tan(THREE.MathUtils.degToRad(grados / 2));
/** Sale rápido y vuelve despacio. */
const envion = (fase: number) => Math.sin(Math.PI * fase ** 0.7);
const ADELANTE = new THREE.Vector3(0, 0, 1), codo = new THREE.Vector3();

/** Una mano con su brazo. */
class Lado {
  readonly objeto = new THREE.Group();
  /** Cada forma se hace la primera vez que hace falta. */
  private manos: Partial<Record<Agarre, THREE.Mesh>> = {};
  private hacer: (g: THREE.BufferGeometry, de?: THREE.Material) => THREE.Mesh;
  /** El antebrazo, con la manga encima. */
  readonly brazo: THREE.Mesh;
  private manga: THREE.Mesh;
  agarre: Agarre = 'vacia';
  /** Lo que engrosan los brazos: la muñeca cambia menos que el resto, y la mano no. */
  private grueso = 1;

  constructor(readonly lado: 1 | -1, private material: THREE.Material, private tela: THREE.Material, ancla: THREE.Group) {
    this.hacer = (g: THREE.BufferGeometry, de = material) => { const m = new THREE.Mesh(lado > 0 ? g : espejo(g), de); m.frustumCulled = false; m.receiveShadow = true; return m; };
    this.brazo = this.hacer(antebrazo());
    this.manga = this.hacer(manga(), tela);
    this.brazo.add(this.manga);
    ancla.add(this.objeto, this.brazo);
    this.vestir('vacia');
  }
  private de(a: Agarre): THREE.Mesh {
    let m = this.manos[a];
    if (!m) { m = this.manos[a] = this.hacer(manoDe(a)); this.objeto.add(m); }
    return m;
  }
  abrigar(t: Tela): void {
    const g = manga(t);
    this.manga.geometry.dispose();
    this.manga.geometry = this.lado > 0 ? g : espejo(g);
    this.grueso = 1 + ((t.grueso ?? 1) - 1) * 0.65;
    this.manga.material = t.corta ? this.material : this.tela;
  }
  /** Elige la forma de la mano y dónde va respecto de lo que lleva. */
  vestir(agarre: Agarre, tam = 1, [x, y, z]: Tres = [0, 0, 0], giro: Tres = [0, 0, 0]): void {
    this.agarre = agarre;
    const m = this.de(agarre);
    for (const o of Object.values(this.manos)) o.visible = o === m;
    m.position.set(x, y, z);
    m.rotation.set(...giro);
    m.scale.setScalar(tam);
  }
  poner({ pos, giro }: Pose, tam: number): void {
    this.objeto.position.set(...pos);
    this.objeto.rotation.set(...giro);
    this.objeto.scale.setScalar(tam);
  }
  /** Une la muñeca con el codo, que casi no se mueve. */
  unirBrazo(x: number, y: number): void {
    const { objeto: o, brazo: b } = this, m = this.de(this.agarre), [a, c, d] = MUNECA[this.agarre], e = this.agarre === 'asa' ? CODO_ASA : CODO;
    o.updateMatrix();
    m.updateMatrix();
    b.position.set(a * this.lado, c, d).applyMatrix4(m.matrix).applyMatrix4(o.matrix);
    b.scale.setScalar(o.scale.x * m.scale.x);
    b.scale.x *= this.grueso; b.scale.y *= this.grueso;
    b.quaternion.setFromUnitVectors(ADELANTE, codo.set((x + e[0]) * this.lado, y + e[1], e[2]).sub(b.position).normalize());
  }
}

/** Lo que se está haciendo con las manos. Los avances van de 0 a 1, y 1 es que no pasa nada. */
export interface Haciendo { /** Lo que lleva, o 0. */ num: number; golpe: number; uso: number; gesto: Gesto; va: number; /** Cuánto levanta el escudo. */ alza: number }

/** Las manos y lo que llevan. Reciben la luz y las sombras del lugar. */
export class Mano {
  /** Va pegado a la cámara, chiquito y muy cerca: se ve igual y no se mete en las paredes. */
  readonly ancla = new THREE.Group();
  /** Lo que se lleva, que puede estar girado respecto de la mano. */
  private cosa = new THREE.Group();
  private comun = materialModelo({ vertexColors: true, side: THREE.DoubleSide });
  private modelado = new THREE.Mesh(new THREE.BufferGeometry(), this.comun);
  /** Los bloques se ven con su mismo material, en chico. */
  private cubo: THREE.Mesh;
  /** El mismo material, con el brillo violeta que late en lo que está encantado. */
  private encantado = materialModelo({ vertexColors: true, side: THREE.DoubleSide, emissive: '#7a2fd0' });
  private piel: THREE.MeshStandardMaterial;
  private derecha: Lado;
  private izquierda: Lado;
  private timon: THREE.Mesh;
  /** -1 hasta la primera vez. */
  private muestra = -1;
  private altura = 0;
  private fase = 1;
  private uso = 1;
  private usaba = false;
  private seg = 0;
  private gesto: Gesto = 'da';
  /** Avance del gesto; 1 si no hay ninguno. */
  private va = 1;
  private modo: Modo | null = null;
  /** Cuánto pasó de la pose de siempre a la del modo, de 0 a 1. */
  private pasa = 0;
  private poseIzq = guardada(0.5);
  private oye: Juego | null = null;
  /** El escudo va adelante de la mano izquierda. `alza` pasa de 0 a 1 al cubrirse. */
  private escudo = new THREE.Mesh(new THREE.BufferGeometry(), this.comun);
  private cual = 0;
  private alza = 0;

  constructor(private registro: Registro, private modelos: Modelos, terreno: THREE.Material) {
    const cuerpo = (this.piel = materialPersona(true)), tela = materialPersona(true);
    this.cubo = new THREE.Mesh(new THREE.BufferGeometry(), terreno);
    this.cubo.scale.setScalar(0.3);
    this.cubo.position.setScalar(-0.15);
    this.derecha = new Lado(1, cuerpo, tela, this.ancla);
    this.izquierda = new Lado(-1, cuerpo, tela, this.ancla);
    this.timon = new THREE.Mesh(rueda(RUEDA.radio), this.comun);
    this.timon.rotation.x = RUEDA.inclina;
    this.timon.visible = false;
    this.escudo.visible = false;
    this.ancla.add(this.timon, this.escudo);
    this.cosa.add(this.modelado, this.cubo);
    this.derecha.objeto.add(this.cosa);
    for (const m of [this.modelado, this.cubo, this.timon, this.escudo]) { m.frustumCulled = false; m.receiveShadow = true; }
  }

  /** Cambia la ropa y el tono de piel de los brazos. */
  abrigar(t: Tela, piel: string): void {
    this.derecha.abrigar(t); this.izquierda.abrigar(t);
    // Las manos ya vienen pintadas: se las lleva de un tono al otro.
    const de = new THREE.Color(TEZ), { r, g, b } = new THREE.Color(piel);
    this.piel.color.setRGB(r / de.r, g / de.g, b / de.b);
  }
  get haciendo(): Haciendo { return { num: Math.max(0, this.muestra), golpe: this.fase, uso: this.uso, gesto: this.gesto, va: this.va, alza: this.alza }; }
  cosaDe(num: number): THREE.Mesh { const cubo = this.modelos.esCubo(num), x = new THREE.Mesh(this.modelos.de(num), cubo ? this.cubo.material : this.comun); if (cubo) x.scale.setScalar(0.24); x.userData.cubo = cubo; return x; }
  hacer(g: Gesto): void { this.gesto = g; this.va = 0; this.uso = 1; }

  actualizar(j: Juego, dt: number, camara: THREE.PerspectiveCamera, fuera = false): void {
    if (this.oye !== j) { this.oye = j; j.eventos.on('bloque:poner', () => { this.uso = 0; }); }
    const aspecto = camara.aspect;
    this.ancla.visible = j.estado !== 'menu';
    // En el menú, donde un cuadro largo no se nota, se arman de a una las formas que van a hacer falta.
    if (!this.ancla.visible) { const falta = AGARRES.find((a) => !estaHecha(a)); if (falta) manoDe(falta); }
    if (fuera) this.ancla.visible = false;
    this.ancla.position.copy(camara.position);
    this.ancla.quaternion.copy(camara.quaternion);
    // La mano ocupa lo mismo en la pantalla con cualquier campo de visión.
    const abre = 0.2 * tangente(j.render.vision.valor) / tangente(FOV);
    this.ancla.scale.set(abre, abre, 0.2);

    const juega = j.estado === 'juego', usa = juega && j.entrada.coloca, { actual } = j.inventario;
    if (juega) this.va = Math.min(1, this.va + dt / DURA[this.gesto]);
    // Lo último que se come o se da se sigue viendo hasta que termina el gesto.
    const ocupada = this.va < 1 && this.gesto !== 'acaricia', quiere = j.jugador.montura?.ocupa ? 0 : j.inventario.cuenta(actual) || (ocupada && actual === this.muestra) ? actual : 0;
    // Baja, cambia de objeto cuando no se ve y vuelve a subir.
    if (quiere !== this.muestra) {
      this.altura = Math.max(0, this.altura - dt * CAMBIO);
      if (!this.altura || this.muestra < 0) { this.muestra = quiere; this.poner(quiere); }
    } else this.altura = Math.min(1, this.altura + dt * CAMBIO);
    this.modelado.material = j.experiencia.mejoradas.has(this.muestra) ? this.encantado : this.comun;
    this.encantado.emissiveIntensity = 0.3 + Math.sin(this.seg * 2.2) * 0.14;

    if (this.fase >= 1 && juega && j.entrada.pica) this.fase = 0;
    this.fase = Math.min(1, this.fase + dt / GOLPE);
    if (usa && !this.usaba && this.va >= 1) this.uso = 0;
    this.usaba = usa;
    this.uso = Math.min(1, this.uso + dt / USO);
    if (juega) this.seg += dt;

    const x = Math.min(0.5, 0.4 * aspecto), y = -0.43 - (1 - this.altura) * 0.6 - j.render.cuerpo.vertical * 0.5;
    this.cambiarModo(j, dt);
    this.moverDerecha(j, x, y);
    this.moverIzquierda(j, x, dt);
    this.moverEscudo(j, x, dt);
  }

  private cambiarModo(j: Juego, dt: number): void {
    const a = j.jugador, m = a.montura?.manos, suelta = m === 'timon' && (a.pitch < MIRA_ABAJO || Math.cos(a.yaw - (a.montura?.rumbo ?? a.yaw)) < Math.cos(DE_COSTADO));
    const quiere: Modo | null = a.montura ? (suelta ? null : m ?? null) : a.planeando ? 'planea' : null;
    // Primero suelta lo que tenía y después toma lo nuevo.
    this.pasa = quiere && quiere === this.modo ? Math.min(1, this.pasa + dt * 5) : Math.max(0, this.pasa - dt * 5);
    if (!this.pasa && quiere !== this.modo) { this.modo = quiere; this.vestirLibre(); }
    this.timon.visible = this.modo === 'timon' && this.pasa > 0;
    if (!this.timon.visible) return;
    const [x, y, z] = RUEDA.pos;
    this.timon.position.set(x, y - (1 - this.pasa) * 0.5, z);
    this.timon.rotation.z = -(a.montura?.vira ?? 0) * RUEDA.gira;
  }
  /** Con el modo cambia la forma de las manos que no llevan nada. */
  private vestirLibre(): void {
    const forma: Agarre = !this.modo ? 'vacia' : this.modo === 'planea' ? 'palma' : 'puno';
    this.izquierda.vestir(this.modo ? forma : 'palma');
    if (!this.muestra) this.derecha.vestir(forma);
  }

  private moverDerecha(j: Juego, x: number, y: number): void {
    const { cuerpo } = j.render, h = this.muestra ? this.registro.def(this.muestra).herramienta : undefined;
    const s = envion(this.fase), u = envion(this.uso) * (1 - s), respira = cuerpo.activo ? Math.sin(this.seg * 1.7) * 0.006 : 0;
    let p: Pose;
    // Vacía: el puño va derecho hacia adelante.
    if (!this.muestra) p = { pos: [x - 0.03 - s * 0.24 - u * 0.1, y + 0.02 + respira + s * 0.2 + u * 0.08, -0.74 - s * 0.34 - u * 0.2], giro: [0.12 + s * 0.1, 0.3 - s * 0.1, 1.15 - s * 0.35 - u * 0.5] };
    // De esta pose sale la línea de pesca: en reposo no se mueve sola.
    else if (h?.gesto === 'estocada') p = { pos: [x - s * 0.12, y + s * 0.08 + u * 0.05, -0.62 - s * 0.45], giro: [-1.05 - s * 0.3 + u * 0.35, 0.12, 0.12] };
    else if (h) p = { pos: [x - s * 0.16, y + respira + s * 0.1, -0.85 - s * 0.12 - u * 0.1], giro: [-0.25 - s * 1.15 - u * 0.3, 0.35, 0.12 + s * 0.3] };
    else p = { pos: [x - s * 0.16 - u * 0.12, y + 0.05 + respira + s * 0.12 + u * 0.08, -0.85 - s * 0.14 - u * 0.24], giro: [0.12 - s * 0.85 - u * 0.3, 0.12, s * 0.3] };

    if (this.modo && !this.muestra) p = mezclar(p, libre(this.modo, 1, x, this.seg, j.jugador.montura?.vira ?? 0), this.pasa * (1 - s));
    if (this.va < 1 && this.gesto === 'come') p = mezclar(p, comiendo(this.va), ida(this.va));
    if (this.va < 1 && this.gesto === 'da') p = mezclar(p, ofreciendo(x), ida(this.va, 0.35, 0.6));
    p.pos[0] += cuerpo.lateral * 0.6;
    this.derecha.poner(p, !this.muestra ? 0.8 : h ? 0.62 : 0.58);
    this.derecha.unirBrazo(x, y);
  }

  private moverIzquierda(j: Juego, x: number, dt: number): void {
    const acaricia = this.va < 1 && this.gesto === 'acaricia', i = this.izquierda, k = 1 - Math.exp(-dt * PASA);
    const meta = acaricia ? mezclar(guardada(x), acariciando(this.va), ida(this.va, 0.2, 0.8)) : this.modo && this.pasa > 0.3 ? libre(this.modo, -1, x, this.seg, j.jugador.montura?.vira ?? 0) : guardada(x);
    if (acaricia && i.agarre !== 'palma') i.vestir('palma');
    // Al timón va pegada a la rueda; lo demás llega de a poco.
    this.poseIzq = acaricia || (this.modo === 'timon' && this.pasa === 1) ? mezclar(this.poseIzq, meta, Math.min(1, k * 2.2)) : mezclar(this.poseIzq, meta, k);
    i.objeto.visible = i.brazo.visible = this.poseIzq.pos[1] > -1.1;
    if (!i.objeto.visible) return;
    i.poner({ pos: [this.poseIzq.pos[0] + j.render.cuerpo.lateral * 0.6, this.poseIzq.pos[1] - j.render.cuerpo.vertical * 0.5, this.poseIzq.pos[2]], giro: this.poseIzq.giro }, 0.8);
    i.unirBrazo(x, -0.43);
  }

  private moverEscudo(j: Juego, x: number, dt: number): void {
    const n = j.inventario.escudo, e = this.escudo;
    this.alza += ((j.cubierto ? 1 : 0) - this.alza) * (1 - Math.exp(-dt * 16));
    e.visible = !!n && !this.modo && !j.jugador.montura && this.va >= 1;
    if (!e.visible) return;
    if (n !== this.cual) { this.cual = n; e.geometry = this.modelos.de(n); }
    const a = this.alza, { cuerpo } = j.render;
    e.position.set(-x - 0.08 + a * (x - 0.06) + cuerpo.lateral * 0.6, -0.56 + a * 0.3 - cuerpo.vertical * 0.5, -0.86 + a * 0.06);
    // Se lo ve de atrás: el frente mira hacia donde se mira.
    e.rotation.set(0.12 - a * 0.1, Math.PI + 0.75 - a * 0.65, 0.1 * (1 - a));
    e.scale.setScalar(0.7);
  }

  private poner(num: number): void {
    const suelto = !!num && !this.modelos.esCubo(num), g = num ? this.modelos.de(num) : null, def = num ? this.registro.def(num) : null, d = this.derecha;
    this.modelado.visible = suelto;
    this.cubo.visible = !!num && !suelto;
    if (!g) return this.vestirLibre();
    (suelto ? this.modelado : this.cubo).geometry = g;
    this.cosa.rotation.y = def!.herramienta ? 0 : 0.48;
    // Con lo que apunta hacia adelante, la muñeca queda al costado.
    if (def!.herramienta && tieneMango(g)) return d.vestir('puno', 1.15, [0, -0.07, 0], [0, def!.herramienta.gesto === 'estocada' ? 0.9 : 0, 0]);
    if (!suelto) return d.vestir('bloque', 1.35, [0.035, -0.153, 0.05]);
    // La mano va girada como lo que lleva, menos la vuelta que se le da para mostrarlo.
    const { agarre, en: [x, y, z], chato } = comoSeLleva(g), a = this.cosa.rotation.y, c = Math.cos(a), s = Math.sin(a), en: Tres = [x * c + z * s, y, z * c - x * s];
    if (agarre === 'puno') return d.vestir('puno', 1.15, en);
    if (agarre === 'asa') return d.vestir('asa', 1.15, en, [0, 0.75, 0]);
    if (agarre === 'pinza') return d.vestir('pinza', 1.3, en, [0.25, 0.15, 0.6]);
    d.vestir('palma', 1.35, [en[0] + 0.02, en[1] - (chato ? 0.045 : 0), en[2] + 0.05]);
  }
}
