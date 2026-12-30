import * as THREE from 'three';
import { Ajuste } from '../motor/ajustes';
import type { Juego } from '../motor/juego';
import { OJOS } from '../motor/jugador';
import { encierro } from '../motor/encierro';
import { esquina, type Luz, TROZO } from '../motor/mundo';
import { enterrado, HONDO, Regiones } from './regiones';
import type { Registro } from '../motor/registro';
import type { Gesto, Vec3 } from '../motor/tipos';
import { Acabado } from './acabado';
import { DibujoCaidos } from './caidos';
import { Iconos } from './iconos';
import { DibujoLiquidos } from './liquidos';
import { ambiente, bajoAgua, tenir, type Tiempo, type Tinte, verEnAgua } from './ambiente';
import type { Tela } from './brazo';
import { Lejos } from './lejos';
import { type Haciendo, Mano } from './mano';
import { Cuerpo } from './cuerpo';
import { esferaDe, mallar } from './mallador';
import { comunes, LUCES } from './materiales';
import { Modelos } from './modelos';
import { Particulas } from './particulas';
import { Cronometro, Compas, EN_MENU, mitad, Resolucion, TREINTA } from './ritmo';
import { Sueltos } from './sueltos';
import { cieloF } from './shaders';
import { materialTerreno } from './terreno';
import { completa, hornear } from './texturas';
import { Vegetacion } from './vegetacion';
import { Vista } from './vista';
import { inmerso } from '../motor/liquidos';

/** Grados de visión, de arriba a abajo, con los que está pensado el juego. */
export const FOV = 71;
const CALIDAD = 'nubaria-graficos';
/** Cuánto más claro se ve en la oscuridad con una poción. */
const VISTA = 2.4;
/** Bajo tierra la vista se acostumbra igual de día que de noche. */
const EXPOSICION_CUEVA = 1.7;
/** Al cargar, lo que está más cerca que esto se arma de una vez; el resto, de a poco, sin gastar más que estos milisegundos por cuadro. */
const DE_UNA = 56, POR_CUADRO = 4;
/** Cuántas veces el alcance de la niebla: más allá, el terreno ya tiene el color del aire y no hace falta dibujarlo. */
const TAPADO = 2.3;
/** `ramas`: si las hojas sueltas de las copas echan sombra, además de los bloques. */
export const CALIDADES = {
  alta: { sombra: 1536, radio: 44, ramas: true, pasto: 40, muestras: 2, pixeles: 1.6e6, rayos: 1 },
  media: { sombra: 1024, radio: 32, ramas: false, pasto: 40, muestras: 0, pixeles: 1.6e6, rayos: 1 },
  liviana: { sombra: 1024, radio: 30, ramas: true, pasto: 20, muestras: 0, pixeles: 0.6e6, rayos: 0 },
};
export type Calidad = keyof typeof CALIDADES;
/** La que se eligió, o la alta si no hay ninguna guardada. */
export const calidadDe = (c: string | null): Calidad => (c && Object.hasOwn(CALIDADES, c) ? c as Calidad : 'alta');
/** Menos que esto, en radio sobre distancia, la sombra de una pieza (un ojo, un botón) no llega a verse. */
const DIMINUTO = 0.01;
const v3 = () => ({ value: new THREE.Vector3() });

export class Render {
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(FOV, 1, 0.05, 400);
  /** Lo cambia el paquete de clima. */
  /** El cielo propio de donde se está parado, o null si es el de siempre. */
  tinte: Tinte | null = null;
  /** Deja que un material se corte en un plano: sólo mientras algo está cruzando de un lado a otro. */
  set recortable(v: boolean) { this.gl.localClippingEnabled = v; }
  readonly tiempo: Tiempo = { nubes: 0, alcance: 1, destello: 0 };
  /** Campo de visión elegido, en grados. */
  readonly vision = new Ajuste('nubaria-fov', FOV, 50, 110);
  /** No abre la visión al ir rápido. */
  readonly visionFija = new Ajuste('nubaria-fov-fijo', 0, 0, 1);
  readonly cuerpo = new Cuerpo();
  /** Desde dónde se mira: los ojos, la espalda o el frente. */
  readonly vista = new Vista();
  readonly particulas = new Particulas();
  /** Poné acá los objetos 3D de tu paquete: se vacía solo al cambiar de mundo. */
  readonly objetos = new THREE.Group();
  private lejos = new Lejos(this.objetos);
  private mano: Mano;
  private sueltos: Sueltos;
  private liquidos = new DibujoLiquidos();
  private caidos: DibujoCaidos;
  private iconos: Iconos;
  private gl: THREE.WebGLRenderer;
  private contorno = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)), new THREE.LineBasicMaterial({ color: '#000000', transparent: true, opacity: 0.45, fog: false }));
  private solLuz = new THREE.DirectionalLight();
  private cieloLuz = new THREE.HemisphereLight();
  private bruma = new THREE.Fog('#ffffff');
  private acabado = new Acabado();
  private rayos = new THREE.Vector3();
  private vegetacion: Vegetacion;
  private terreno: THREE.MeshStandardMaterial;
  private suelo: Regiones;
  /** Desde donde se mira no se ve el revés de la tierra ni las cuevas lejanas. */
  private tapadas = false;
  /** Quedan trozos a la vista por armar. */
  private armando = false;
  /** Los que faltan armar y se llegan a ver, del más cercano al más lejano, y desde dónde se eligieron. */
  private cola: number[] = [];
  private colaDesde: [x: number, z: number, alcance: number, sucios: number] = [Infinity, 0, 0, 0];
  private niebla = 0;
  private esperaLuces = 0;
  /** Luces que se mueven, por ejemplo de una criatura. Se vacía al cambiar de mundo. */
  readonly luces = new Set<Luz>();
  /** Las que está usando el shader ahora. */
  private elegidas: Luz[] = [];
  private deMano: Luz = { pos: [0, 0, 0], color: [0, 0, 0], radio: 0 };
  /** Cuánto está viendo en la oscuridad, de 0 a 1. */
  private deNoche = 0;
  /** Qué tan bajo tierra está quien juega, de 0 a 1. Cambia de a poco, como la vista. */
  encierro = 0;
  private encierroMeta = 0;
  private cuadro = 0;
  private medida = '';
  private resolucion = new Resolucion();
  private reloj!: Cronometro;
  private cono = new THREE.Frustum();
  private ve = new THREE.Matrix4();
  private centro = new THREE.Vector3();
  private esfera = new THREE.Sphere();
  private compas = new Compas();
  private estado = '';
  private nivel: Calidad = calidadDe(localStorage.getItem(CALIDAD));
  private u = { ...comunes, uOjo: v3(), uR: v3(), uU: v3(), uF: v3(), uT: { value: new THREE.Vector2() }, uNoche: { value: 0 }, uAgua: { value: 0 }, uNubes: { value: 0 } };

  constructor(lienzo: HTMLCanvasElement, registro: Registro) {
    this.gl = new THREE.WebGLRenderer({ canvas: lienzo, powerPreference: 'high-performance' });
    this.gl.setClearColor(0, 0);
    // Preguntarle a la placa si cada programa salió bien la hace esperar: sólo mientras se desarrolla.
    this.gl.debug.checkShaderErrors = import.meta.env.DEV;
    this.gl.shadowMap.enabled = true;
    const mapa = this.gl.shadowMap, rehacer = mapa.render.bind(mapa);
    mapa.render = (...a) => { if (mapa.needsUpdate) this.lejos.conSombras(() => rehacer(...a)); };
    this.reloj = new Cronometro(this.gl.getContext() as WebGL2RenderingContext);
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.camara.rotation.order = 'YXZ';
    this.terreno = materialTerreno(registro, hornear(this.gl));
    this.suelo = new Regiones(this.terreno);
    // Se dibuja después de lo opaco, sólo donde no hay nada adelante.
    const cielo = completa(cieloF, this.u, { depthTest: true, depthFunc: THREE.LessEqualDepth }).malla;
    cielo.renderOrder = 100;
    this.escena.fog = this.bruma;
    this.vegetacion = new Vegetacion(registro, this.escena);
    const modelos = new Modelos(registro);
    this.mano = new Mano(registro, modelos, this.terreno);
    this.caidos = new DibujoCaidos(registro, modelos, this.terreno);
    this.iconos = new Iconos(registro, modelos, this.terreno);
    this.sueltos = new Sueltos(registro);
    this.solLuz.castShadow = true;
    this.solLuz.shadow.bias = -0.0004;
    this.solLuz.shadow.normalBias = 0.05;
    this.escena.add(this.suelo.objeto, this.mano.ancla, this.sueltos.objeto, this.liquidos.objeto, this.caidos.objeto, cielo, this.objetos, this.lejos.objeto, this.contorno, this.particulas.objeto, this.solLuz, this.solLuz.target, this.cieloLuz);
    this.aplicarCalidad();
  }

  /** Hace un gesto con las manos, una sola vez. */
  gesto(g: Gesto): void { this.mano.hacer(g); }
  /** Cambia la ropa y el tono de piel de los brazos. */
  abrigar(t: Tela, piel: string): void { this.mano.abrigar(t, piel); }
  /** Lo que están haciendo las manos, para quien se dibuja entero. */
  get manos(): Haciendo { return this.mano.haciendo; }
  /** Un objeto como se lo lleva en la mano. Comparte la forma: no hay que tirarla. */
  cosa(num: number): THREE.Mesh { return this.mano.cosaDe(num); }
  /** Una figura de pie, vista de frente o girada, en un lienzo de ese tamaño. */
  retrato(objeto: THREE.Object3D, giro: number, ancho: number, alto: number, cara = false): HTMLCanvasElement { return this.iconos.retrato(this.gl, objeto, giro, ancho, alto, cara); }

  /** Imagen de un objeto para los menús. */
  icono(num: number): string { return this.iconos.de(this.gl, num); }
  /** Foto de una figura, por ejemplo un animal. Se saca una sola vez por `id`. */
  foto(id: string, hacer: () => THREE.Object3D): string { return this.iconos.figura(this.gl, id, hacer); }

  get calidad(): Calidad { return this.nivel; }
  elegirCalidad(c: Calidad): void {
    this.nivel = c;
    localStorage.setItem(CALIDAD, c);
    this.aplicarCalidad();
  }
  private aplicarCalidad(): void {
    const c = CALIDADES[this.nivel], s = this.solLuz.shadow;
    comunes.uPasto.value = c.pasto; comunes.uSombra.value = c.radio;
    this.vegetacion.sombra(c.ramas);
    s.mapSize.set(c.sombra, c.sombra);
    // El borde queda igual de suave con cualquier tamaño.
    s.radius = 2.5 * Math.min(1, c.sombra / 2048 * 44 / c.radio);
    s.map?.dispose(); s.map = null;
    Object.assign(s.camera, { left: -c.radio, right: c.radio, top: c.radio, bottom: -c.radio, near: 1, far: 220 });
    s.camera.updateProjectionMatrix();
    this.resolucion.reiniciar();
  }

  nuevoMundo(): void {
    this.objetos.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) (m as THREE.Material).dispose();
    });
    this.lejos.vaciar();
    this.objetos.clear();
    // Lo lejano se arma de a poco: que mientras tanto no se vea el mundo anterior.
    this.suelo.vaciar();
    this.cola = [];
    this.colaDesde = [Infinity, 0, 0, 0];
    this.vegetacion.vaciar();
    this.liquidos.vaciar();
    this.luces.clear();
    this.encierro = this.encierroMeta = 0;
    this.particulas.vaciar();
    this.cuerpo.reiniciar();
    Object.assign(this.tiempo, { nubes: 0, alcance: 1, destello: 0 });
    this.niebla = 0;
    this.esperaLuces = 0;
  }

  dibujar(j: Juego, dt: number): void {
    const w = innerWidth, h = innerHeight;
    if (!w || !h) return;
    // Con un menú abierto el mundo no se mueve: se dibuja menos seguido, salvo al abrirlo o cerrarlo.
    if (j.estado === 'juego') { if (!document.hidden) this.resolucion.actualizar(dt, mitad.activo ? TREINTA : undefined, this.reloj.tarda); }
    else if (!(dt = this.compas.tocar(dt, j.estado === this.estado && !this.armando ? EN_MENU : 0))) return;
    this.estado = j.estado;
    comunes.uSeg.value += dt;
    this.ajustar(w, h);
    const lejos = j.visibilidad * this.tiempo.alcance;
    this.niebla = this.niebla ? this.niebla + (lejos - this.niebla) * Math.min(1, dt * 0.6) : lejos;
    this.rehacerSucios(j, Math.max(lejos, this.niebla) * 1.25 * TAPADO);

    const { camara: c, cuerpo, u, vista } = this, { yaw, pitch, montura } = j.jugador;
    if (j.estado === 'juego') cuerpo.actualizar(j.jugador, dt);
    const desde = vista.ubicar(j.mundo, j.jugador.ojos, yaw, pitch, dt, montura?.lejos), fuera = vista.afuera, [x, y, z] = desde.pos;
    const ojo: Vec3 = fuera ? desde.pos : [x + Math.cos(yaw) * cuerpo.lateral, y + cuerpo.vertical, z + Math.sin(yaw) * cuerpo.lateral];
    // De afuera, lo que cuenta es si la cámara está abajo del agua.
    const { mojado, sumergido } = j.jugador, moja = fuera ? inmerso(j.mundo, ojo) : sumergido ? { def: mojado!.def, hondo: Math.max(0, mojado!.hondo - OJOS) } : null, hondo = moja && !moja.def.quema ? moja.hondo * (j.dimension?.turbia ?? 1) : -1, cielo = j.dimension?.luz ?? ambiente(j.hora, this.tiempo), a = bajoAgua(this.tinte && !j.dimension ? tenir(cielo, this.tinte) : cielo, hondo, j.dimension?.luz.dia);
    c.position.set(...ojo);
    c.rotation.set(desde.pitch, -desde.yaw, fuera ? 0 : cuerpo.giro);
    const fov = this.vision.valor + (this.visionFija.activo ? 0 : cuerpo.apertura);
    if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    if (!fuera) vista.mira = [0, 0];
    else if (vista.modo.valor > 1) vista.mira = null;
    else { const p = this.rayos.set(...vista.blanco(j.mundo, j.jugador.ojos, j.jugador.mirada, dt, j.enMira?.centro())).project(c); vista.mira = [p.x, p.y]; }
    c.matrixWorld.extractBasis(u.uR.value, u.uU.value, u.uF.value);
    u.uF.value.negate();
    const ty = Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    u.uT.value.set(ty * c.aspect, ty);
    u.uOjo.value.set(...ojo);
    u.uHor.value.set(...a.horizonte); u.uCen.value.set(...a.cenit);
    u.uSol.value.set(...a.sol); u.uSolCol.value.set(...a.colorSol);
    u.uNoche.value = a.estrellas; u.uAgua.value = j.mundo.anegado ? 1 : 0; u.uNubes.value = this.tiempo.nubes; u.uViento.value = 0.7 + this.tiempo.nubes * 1.3;
    this.bruma.color.setRGB(...a.horizonte);
    this.bruma.far = hondo < 0 ? this.niebla * 1.25 : verEnAgua(hondo);
    this.iluminar(a, ojo);
    this.caidos.actualizar(j.caidos, comunes.uSeg.value, ojo, Math.min(60, this.niebla * 1.25));
    this.recortar(j, ojo);
    this.liquidos.actualizar(j.mundo, ojo, this.encierro > 0.02 ? Infinity : this.bruma.far * TAPADO);
    // Si ya no queda qué bajar, los que están adentro de la niebla no se dibujan, y los medio lejos no echan sombra.
    const justo = this.resolucion.alLimite;
    this.sueltos.actualizar(j.mundo, c, this.bruma.far * (justo ? 0.95 : 1.3), justo ? 30 : CALIDADES[this.nivel].radio + 8, h / (2 * ty), this.encierro > 0.02 ? Infinity : this.bruma.far, this.tapadas);

    if ((this.esperaLuces -= dt) <= 0) this.elegirLuces(j);
    this.moverLuces(j, fuera ? j.jugador.ojos : ojo);
    this.encierro += (this.encierroMeta - this.encierro) * Math.min(1, dt * 1.8);
    comunes.uEncierro.value = this.encierro;
    this.deNoche += (j.jugador.efectos.vista - this.deNoche) * Math.min(1, dt * 2);
    this.contorno.visible = !!j.blanco && j.estado !== 'menu';
    if (j.blanco) this.contorno.position.set(...j.blanco.pos).addScalar(0.5);
    this.particulas.actualizar(dt, comunes.uSeg.value, ojo, 1 - a.dia, h * this.gl.getPixelRatio());
    this.mano.actualizar(j, dt, c, fuera);
    this.lejos.actualizar(dt, c.position, h / (2 * ty), this.encierro > 0.02 ? Infinity : this.bruma.far);
    this.reloj.empezar();
    this.gl.setRenderTarget(this.acabado.escena);
    this.gl.render(this.escena, c);
    // Los rayos salen del sol sólo si está delante de la cámara.
    const p = this.rayos.set(...a.sol).multiplyScalar(100).add(c.position).project(c), frente = Math.max(0, u.uF.value.dot(u.uSol.value));
    p.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5, CALIDADES[this.nivel].rayos * frente ** 3 * Math.min(1, a.colorSol[0] * 1.5));
    this.acabado.dibujar(this.gl, (a.exposicion + (EXPOSICION_CUEVA - a.exposicion) * this.encierro) * (1 + VISTA * this.deNoche * Math.max(1 - a.dia, this.encierro)), p);
    this.reloj.terminar();
  }

  /** Saca lo que no se llega a ver. Bajo tierra no hay niebla que tape, así que ahí se dibuja todo. */
  private recortar(j: Juego, ojo: Vec3): void {
    const hasta = this.encierro > 0.02 ? Infinity : this.bruma.far * TAPADO;
    // En una dimensión no hay cielo que diga qué está enterrado. Mirando desde muy abajo se ve el revés de la tierra, salvo adentro de una cueva.
    this.tapadas = !j.dimension && !j.mundo.techado && !j.mundo.anegado && (ojo[1] > HONDO + 1 || this.encierro > 0.5);
    this.suelo.actualizar(this.camara.position, hasta, this.tapadas, j.mundo.sucios, !this.armando || this.cuadro % 3 === 0);
    this.vegetacion.recortar(j.mundo, ojo[0], ojo[2], hasta);
  }

  /** Sol o luna con sombras, siguiendo a quien juega, y la luz pareja del cielo. */
  private iluminar(a: ReturnType<typeof ambiente>, ojo: Vec3): void {
    const { solLuz: l, cieloLuz: h } = this, deSol = a.colorSol[0] > 0.02, { radio, sombra } = CALIDADES[this.nivel];
    h.color.setRGB(...a.cenit).lerp(this.bruma.color, 0.55);
    h.groundColor.copy(this.bruma.color).multiplyScalar(0.42);
    h.intensity = 4.2;
    if (deSol) { l.color.setRGB(...a.colorSol); l.intensity = 5; } else { l.color.setRGB(0.62, 0.71, 0.95); l.intensity = 0.32 * a.luna; }
    // La sombra se corre de a un punto entero: si no, los bordes titilan al caminar.
    const dir = new THREE.Vector3(...a.sol).multiplyScalar(deSol ? 1 : -1), lado = new THREE.Vector3(0, 0, 1).cross(dir).normalize(), sube = dir.clone().cross(lado), paso = (radio * 2) / sombra;
    const o = new THREE.Vector3(...ojo), encajar = (e: THREE.Vector3) => Math.round(o.dot(e) / paso) * paso;
    l.target.position.set(0, 0, 0).addScaledVector(lado, encajar(lado)).addScaledVector(sube, encajar(sube)).addScaledVector(dir, o.dot(dir));
    l.position.copy(l.target.position).addScaledVector(dir, 110);
    l.shadow.camera.up.copy(sube);
    // Rehacer las sombras es lo más caro de un cuadro: si va justo, se hace más espaciado.
    if (this.cuadro++ % (this.resolucion.apurado ? 5 : 3) === 0 && l.intensity > 0) this.gl.shadowMap.needsUpdate = true;
  }

  private ajustar(w: number, h: number): void {
    const c = CALIDADES[this.nivel], pr = Math.min(devicePixelRatio, 1.5), clave = [w, h, pr, this.resolucion.escala, this.resolucion.alLimite, this.nivel].join();
    if (clave === this.medida) return;
    this.medida = clave;
    this.gl.setPixelRatio(pr);
    this.gl.setSize(w, h, false);
    const W = w * pr, H = h * pr, k = Math.min(1, Math.sqrt(c.pixeles / (W * H))) * this.resolucion.escala;
    this.acabado.medir(Math.round(W * k), Math.round(H * k), this.resolucion.alLimite ? 0 : c.muestras);
    this.camara.aspect = w / h;
    this.camara.updateProjectionMatrix();
  }

  /** Arma los trozos que cambiaron y se llegan a ver, empezando por los más cercanos. Los demás esperan a que uno se acerque. */
  private rehacerSucios(j: Juego, alcance: number): void {
    const { sucios } = j.mundo, [x, , z] = j.jugador.pos, [vx, vz, va, cuantos] = this.colaDesde;
    this.armando = false;
    if (!sucios.size) return;
    const lejos = (k: number) => { const [a, b] = esquina(k); return Math.hypot(a + TROZO / 2 - x, b + TROZO / 2 - z); };
    if (cuantos !== sucios.size || Math.abs(alcance - va) > 4 || Math.hypot(x - vx, z - vz) > 4) {
      const van: [k: number, d: number][] = [];
      for (const k of sucios) if (Regiones.lejos(k, x, z) < alcance) van.push([k, lejos(k)]);
      this.cola = van.sort((a, b) => a[1] - b[1]).map(([k]) => k);
    }
    const desde = performance.now();
    let n = 0;
    for (const k of this.cola) {
      if (n && lejos(k) > DE_UNA && performance.now() - desde > POR_CUADRO) break;
      this.rehacer(j, k);
      sucios.delete(k);
      n++;
    }
    this.cola.splice(0, n);
    this.armando = this.cola.length > 0;
    this.colaDesde = [x, z, alcance, sucios.size];
  }

  private rehacer(j: Juego, k: number): void {
    const donde = esquina(k), datos = mallar(j.mundo, k);
    const esfera = esferaDe(datos, donde);
    this.suelo.poner(k, datos, esfera, enterrado(j.mundo, k));
    if (datos.length) this.vegetacion.rehacer(j.mundo, k, esfera); else this.vegetacion.sacar(k);
  }

  /** El shader admite 12 luces: usa las más cercanas. */
  private elegirLuces(j: Juego): void {
    this.esperaLuces = 0.25;
    const [x, y, z] = j.jugador.ojos, ojos = new THREE.Vector3(x, y, z);
    // Las criaturas y objetos de los paquetes también echan sombra.
    this.objetos.traverse((o) => {
      // Three.js dibuja dos veces lo transparente de doble cara, y cada vez rehace su programa. Con lo que no recibe luz, una alcanza.
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial && o.material.transparent && o.material.side === THREE.DoubleSide) o.material.forceSinglePass = true;
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) { o.receiveShadow = true; o.castShadow = !o.material.transparent && !diminuto(o, ojos); }
    });
    this.encierroMeta = j.mundo.techado ? 0 : encierro(j.mundo, [x, y, z]);
    const cerca: { l: Luz; d: number }[] = [], medir = (l: Luz) => { const d = Math.hypot(l.pos[0] - x, l.pos[1] - y, l.pos[2] - z) - l.radio; if (d < 40) cerca.push({ l, d }); };
    for (const l of j.mundo.luces.values()) medir(l);
    for (const l of this.luces) medir(l);
    cerca.sort((a, b) => a.d - b.d);
    // El primer lugar queda para lo que se lleva en la mano.
    this.elegidas = [this.deMano, ...cerca.slice(0, LUCES - 1).map((c) => c.l)];
  }
  /** Un bloque con luz también alumbra en la mano, un poco menos que puesto. */
  private moverLuces(j: Juego, ojo: Vec3): void {
    const n = j.inventario.actual, luz = j.inventario.cuenta(n) ? j.registro.bloques[n]?.luz : undefined, d = j.jugador.mirada, m = this.deMano;
    m.radio = luz ? luz.radio * 0.9 : 0;
    if (luz) { m.color = luz.color; m.pos = [ojo[0] + d[0] * 0.3, ojo[1] - 0.2, ojo[2] + d[2] * 0.3]; }
    // Cada punto de la pantalla repasa todas las que se mandan: van sólo las que alumbran algo de lo que se ve.
    const { esfera, cono } = this, c = this.camara;
    cono.setFromProjectionMatrix(this.ve.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse.copy(c.matrixWorld).invert()));
    let van = 0;
    for (const l of this.elegidas) {
      if (l.radio <= 0 || !cono.intersectsSphere(esfera.set(this.centro.set(...l.pos), l.radio))) continue;
      this.u.uLuzPos.value[van]!.set(...l.pos, l.radio);
      this.u.uLuzCol.value[van++]!.set(...l.color);
    }
    comunes.uLuces.value = van;
  }
}

function diminuto(o: THREE.Mesh, ojos: THREE.Vector3): boolean {
  if (o instanceof THREE.InstancedMesh || o instanceof THREE.SkinnedMesh) return false;
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  const m = o.matrixWorld, d = Math.hypot(m.elements[12]! - ojos.x, m.elements[13]! - ojos.y, m.elements[14]! - ojos.z);
  return o.geometry.boundingSphere!.radius * m.getMaxScaleOnAxis() < d * DIMINUTO;
}
