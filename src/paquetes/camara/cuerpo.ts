import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { OJOS } from '../../motor/jugador';
import type { Vec3 } from '../../motor/tipos';
import { tieneMango } from '../../render/brazo';
import type { Tres } from '../../render/piezas';
import { barra } from '../fisico/modelos';
import { Serie } from '../fisico/serie';
import { entre, suave, va, type Mano } from '../habitantes/gestos';
import { Actividad } from '../necesidades/actividad';
import { COLCHON } from '../pueblo/figura';
import { Rodado } from '../vehiculos/rodado';
import { apuntar, MANO, type Partes, type Persona } from '../habitantes/persona';

const { sin, cos, PI, max, min, abs } = Math;
const vuelta = (a: number): number => Math.atan2(sin(a), cos(a));
/** Lo que gira la cabeza antes de que la siga el cuerpo, en radianes. */
const CUELLO = 0.75;
/** Metros por segundo desde los que se da por caminando, y entre los que pasa de caminar a correr. */
const ANDA = 0.25, PASEA = 3, CORRE = 7.2;
/** Alto de los ojos de la figura, respecto de sus pies. */
const ALTO = OJOS;

/** Pasos de un golpe: sube, baja y vuelve. Devuelve cuánto está en alto y cuánto adelante. */
export function golpear(fase: number): [alto: number, abajo: number] {
  if (fase >= 1) return [0, 0];
  if (fase < 0.32) return [suave(fase / 0.32), 0];
  if (fase < 0.58) { const k = suave((fase - 0.32) / 0.26); return [1 - k, k]; }
  return [0, 1 - suave((fase - 0.58) / 0.42)];
}

/** Hacia dónde mira el mueble en el que está, o null si no mira para ningún lado. */
function frente(j: Juego): number | null {
  const [x, y, z] = j.jugador.pos.map(Math.floor) as Vec3;
  for (const h of [y, y + 1]) { const n = j.mundo.get(x, h, z), giro = n ? j.registro.def(n).giro : undefined; if (giro) return PI - giro(j.mundo, [x, h, z]); }
  return null;
}

/** Lo que lleva en una mano. */
class Llevado {
  readonly objeto = new THREE.Group();
  private num = 0;
  private malla: THREE.Mesh | null = null;
  mango = false;
  cubo = false;
  poner(j: Juego, num: number): void {
    if (num === this.num) return;
    this.num = num;
    this.malla?.removeFromParent();
    this.malla = null;
    if (!num) return;
    const x = (this.malla = j.render.cosa(num));
    this.cubo = !!x.userData.cubo;
    this.mango = !!j.registro.def(num).herramienta && tieneMango(x.geometry);
    // Un cubo tiene la esquina en el origen; lo demás, el centro.
    if (this.cubo) x.position.set(-0.12, 0.02, -0.12); else if (this.mango) x.scale.setScalar(0.95); else { x.position.y = 0.09; x.scale.setScalar(0.72); }
    x.castShadow = x.receiveShadow = true;
    this.objeto.add(x);
  }
  get hay(): boolean { return !!this.malla; }
  /** Lo más alto de lo que lleva, en el mundo: la punta de una caña. */
  punta(): Vec3 | null {
    const x = this.malla;
    if (!x) return null;
    if (!x.geometry.boundingBox) x.geometry.computeBoundingBox();
    const { max: m, min: n } = x.geometry.boundingBox!;
    x.updateWorldMatrix(true, false);
    return x.localToWorld(new THREE.Vector3((m.x + n.x) / 2, m.y, (m.z + n.z) / 2)).toArray() as Vec3;
  }
  soltar(): void { this.malla?.removeFromParent(); this.malla = null; this.num = 0; }
}

/** Quien juega, dibujado entero y moviéndose como se mueve. Va con la cabeza en los ojos: los pies los pone el cuerpo. */
export class CuerpoEntero {
  readonly objeto = new THREE.Group();
  private persona: Persona | null = null;
  private version = -1;
  private pesas: THREE.Mesh | null = null;
  private rumbo = NaN;
  private derecha = new Llevado();
  private izquierda = new Llevado();
  /** Cuánto está en cada cosa, de 0 a 1: así pasa de una a la otra sin saltos. */
  private en = { aire: 0, agacha: 0, nada: 0, planea: 0, vuela: 0, hilo: 0 };
  private fase = 0;
  private andar = 0;

  constructor() { this.objeto.rotation.order = 'YXZ'; }

  /** Rehace la figura si cambió la ropa o el cuerpo. */
  vestir(version: number, hacer: () => Persona): void {
    if (this.version === version && this.persona) return;
    this.version = version;
    const p = hacer();
    this.soltar();
    this.persona = p;
    p.llevarFarol(false);
    p.mover(({ derecho, izquierdo }) => { for (const [b, l] of [[derecho, this.derecha], [izquierdo, this.izquierda]] as const) { l.objeto.position.set(0, -MANO, 0.004); b.codo.add(l.objeto); } });
    p.objeto.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; } });
    this.objeto.add(p.objeto);
  }
  private soltar(): void {
    this.derecha.soltar(); this.izquierda.soltar(); this.pesas?.removeFromParent();
    this.persona?.objeto.removeFromParent();
    this.persona?.objeto.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) (m as THREE.Material).dispose(); } });
    this.persona = null;
  }
  olvidar(): void { this.persona = this.pesas = null; this.derecha.soltar(); this.izquierda.soltar(); this.objeto.clear(); this.version = -1; this.rumbo = NaN; }
  punta(): Vec3 | null { return this.objeto.visible ? this.derecha.punta() : null; }

  actualizar(j: Juego, dt: number): void {
    const p = this.persona, u = j.jugador, m = u.montura;
    if (!p) return;
    const { en } = this, h = j.render.manos, fijo = m?.manos === 'timon', postura = m?.postura ?? (m?.manos === 'crin' ? 'monta' : m ? 'quieto' : null);
    const adelante = u.vel[0] * sin(u.yaw) - u.vel[2] * cos(u.yaw), costado = u.vel[0] * cos(u.yaw) + u.vel[2] * sin(u.yaw), v = m ? 0 : Math.hypot(adelante, costado);
    const vuela = u.volando || u.suelto === 'vuelo', nada = u.nadando, k = (r: number) => 1 - Math.exp(-dt * r);
    const lleva = (a: keyof typeof en, si: boolean, r = 10) => { en[a] += (Number(si) - en[a]) * k(r); if (en[a] < 0.004) en[a] = 0; };
    lleva('planea', u.planeando, 8); lleva('vuela', vuela, 6); lleva('nada', nada, 6); lleva('agacha', u.agachado, 14); lleva('hilo', u.suelto === 'hilo', 8);
    lleva('aire', !m && !u.enSuelo && !nada && !vuela && !u.planeando, 9);
    this.fase += dt;

    // El cuerpo va para donde camina, sin darle nunca la espalda a lo que mira.
    const ocupado = h.golpe < 1 || h.uso < 1 || h.va < 1 || j.cubierto, sentado = postura === 'sentado' || postura === 'monta', atras = adelante < -0.3;
    if (Number.isNaN(this.rumbo)) this.rumbo = u.yaw;
    if (sentado || fijo || postura === 'acostado') this.rumbo += vuelta((m!.rumbo ?? frente(j) ?? u.yaw) - this.rumbo) * k(14);
    else if (v > ANDA && !vuela) { const g = Math.atan2(costado, max(0.001, abs(adelante))) * (atras ? -1 : 1); this.rumbo += vuelta(u.yaw + max(-0.85, min(0.85, g)) * (ocupado ? 0.35 : 0.8) - this.rumbo) * k(11); }
    else { const falta = vuelta(u.yaw - this.rumbo), tope = ocupado || en.nada > 0.3 || en.vuela > 0.3 || en.planea > 0.3 ? 0.05 : CUELLO; if (abs(falta) > tope) this.rumbo += (falta - Math.sign(falta) * tope) * k(12); }

    p.animar(dt, vuelta(this.rumbo - u.yaw), -u.pitch * 0.8, false);
    const corre = max(0, min(1, (v - PASEA) / (CORRE - PASEA))), piso = u.enSuelo && !m && !nada && v > ANDA;
    this.andar += (Number(piso) - this.andar) * k(12);
    if (piso) p.caminar(atras ? -dt : dt, v, corre * (1 - en.agacha));
    if (sentado) p.sentar(true, true);
    p.dormir(postura === 'acostado');
    p.mover((q) => { this.acomodar(j, q, postura, atras); });

    // Acostado o nadando se inclina todo, y la cabeza se queda donde están los ojos.
    const rapido = min(1, Math.hypot(u.vel[0], u.vel[1], u.vel[2]) / 3.5), acostado = postura === 'acostado', o = this.objeto, [x, y, z] = u.ojos;
    const inclina = acostado ? -PI / 2 : en.nada * (0.18 + 1.15 * min(1, v / 1.8)) + en.vuela * rapido * 1.05 + en.planea * 0.5;
    o.rotation.set(inclina, PI - this.rumbo, 0);
    const alto = ALTO - (u.pos[1] + OJOS - y);
    // En la cama, como la gente de los pueblos: la cabeza en la almohada.
    if (acostado) { o.position.set(u.pos[0] + sin(PI - this.rumbo) * 1.35, u.pos[1] + COLCHON + 0.1, u.pos[2] + cos(PI - this.rumbo) * 1.35); return; }
    // Parado, los pies van en el piso aunque la vista suba un escalón de a poco.
    const pies = new THREE.Vector3(0, -ALTO, 0).applyEuler(o.rotation), t = min(1, en.nada + en.vuela + en.planea);
    o.position.set(x + pies.x * t, entre(y - alto, y + pies.y, t), z + pies.z * t);
    if (m?.corrido) { const [atras, abajo] = m.corrido; o.position.x -= sin(this.rumbo) * atras; o.position.z += cos(this.rumbo) * atras; o.position.y -= abajo; }
  }

  private acomodar(j: Juego, q: Partes, postura: string | null, atras: boolean): void {
    const { en, fase: s, derecha, izquierda } = this, u = j.jugador, h = j.render.manos, { tronco, piernas, derecho, izquierdo, cadera } = q, serie = u.montura instanceof Serie ? u.montura : null;
    const lado = (i: number): number => piernas[i]!.userData.lado as number, pierna = (i: number, x: number, z: number, dobla: number, k: number): void => { const r = piernas[i]!.rotation; r.x = entre(r.x, x, k); r.z = entre(r.z, z, k); q.rodilla(i, entre(piernas[i]!.morphTargetInfluences![0]!, dobla, k)); };
    const manos = (der: Mano | null, izq: Mano | null, k: number): void => { if (der) derecho.hasta(der, k); if (izq) izquierdo.hasta(izq, k); };

    if (postura === 'monta') {
      for (const i of [0, 1]) pierna(i, -0.95, lado(i) * 0.34, 0.75, 1);
      const rodado = u.montura instanceof Rodado && u.montura.corrido[0] ? 1 : 0, l = 0.12 + rodado * 0.14;
      tronco.rotation.set(0.1 + rodado * 0.16, 0, 0);
      manos({ en: [-l, 1.02, 0.36 + rodado * 0.12], eje: [1, 0, 0.2] }, { en: [l, 1.02, 0.36 + rodado * 0.12], eje: [1, 0, -0.2] }, 1);
    }
    if (u.montura?.manos === 'timon') { const g = (u.montura.vira ?? 0) * 0.16; manos({ en: [-0.2, 1.16 + g, 0.4], eje: [0.3, 1, 0] }, { en: [0.2, 1.16 - g, 0.4], eje: [-0.3, 1, 0] }, 1); }
    if (u.montura instanceof Actividad) {
      const { id } = u.montura.def, a = sin(s * 5) * 0.03, b = sin(s * 7.3) * 0.03;
      // Adentro de la tina no entran estiradas.
      if (id === 'tina') for (const i of [0, 1]) pierna(i, -2.15, lado(i) * 0.05, 1.5, 1);
      else if (postura === 'quieto') { tronco.rotation.x += 0.14; manos({ en: [-0.13 + a, 1.05 + b, 0.38], palma: [0, -1, 0] }, { en: [0.13 + b, 1.05 - a, 0.38], palma: [0, -1, 0] }, 1); }
    }
    if (en.agacha) {
      // Las dos rodillas flexionadas; al andar siguen alternándose un poco.
      const k = en.agacha, a = 0.75, paso = this.andar * 0.35;
      for (const i of [0, 1]) { const r = piernas[i]!.rotation.x; pierna(i, -a + r * paso, lado(i) * 0.1, 0.96, k); }
      q.subir(-cadera * (1 - cos(a)) * k); tronco.rotation.x += 0.3 * k;
    }
    if (en.aire) {
      const k = en.aire, cae = max(0, min(1, -u.vel[1] / 9)), a = sin(s * 9) * 0.1 * cae;
      pierna(0, entre(-0.75, -0.3, cae), lado(0) * 0.05, entre(0.75, 0.35, cae), k); pierna(1, entre(0.25, 0.12, cae), lado(1) * 0.05, entre(0.45, 0.3, cae), k);
      izquierdo.a([-0.35 - cae * 0.5 + a, 0.5 + cae * 0.75, -0.6, 0], k); derecho.a([-0.35 - cae * 0.5 - a, 0.5 + cae * 0.75, -0.6, 0], k);
    }
    if (en.planea) {
      const k = en.planea;
      for (const i of [0, 1]) pierna(i, 0.3 + sin(s * 2.1 + i) * 0.06, lado(i) * 0.04, 0.22, k);
      tronco.rotation.x = entre(tronco.rotation.x, -0.12, k);
      manos({ en: [-0.3, 1.76, 0.1], eje: [1, 0, 0] }, { en: [0.3, 1.76, 0.1], eje: [1, 0, 0] }, k);
    }
    if (en.nada) {
      const k = en.nada, v = min(1, Math.hypot(u.vel[0], u.vel[2]) / 1.8), b = s * 4.2;
      for (const i of [0, 1]) pierna(i, sin(s * (5 + v * 4) + i * PI) * 0.32, lado(i) * 0.06, 0.18, k);
      // Quieto se sostiene con las manos; avanzando, brazadas.
      const brazada = (l: number, f: number): Mano => ({ en: va([l * (0.42 + sin(b + f) * 0.08), 1.12, 0.26 + cos(b + f) * 0.1], [l * 0.17, 1.42 + cos(b + f) * 0.42, 0.12 + sin(b + f) * 0.34], v), palma: [0, -1, 0] });
      manos(brazada(-1, 0), brazada(1, PI), k);
      q.cabeza.rotation.x = entre(q.cabeza.rotation.x, -0.75 * v, k);
    }
    if (en.vuela) {
      const k = en.vuela, v = min(1, Math.hypot(...u.vel) / 3.5);
      for (const i of [0, 1]) pierna(i, entre(i ? 0.1 : -0.35, 0.12, v), lado(i) * 0.05, entre(i ? 0.2 : 0.55, 0.08, v), k);
      izquierdo.a([entre(-0.1, 0.35, v), entre(0.4, 0.22, v), -0.25, 0], k); derecho.a([entre(-0.1, 0.35, v), entre(0.4, 0.22, v), -0.25, 0], k);
      q.cabeza.rotation.x = entre(q.cabeza.rotation.x, -0.8 * v, k);
    }
    if (en.hilo) { const k = en.hilo; for (const i of [0, 1]) pierna(i, i ? 0.35 : -0.6, lado(i) * 0.05, i ? 0.5 : 0.8, k); derecho.hasta({ en: [-0.14, 1.78, 0.22], eje: [0, 1, 0.3] }, k); izquierdo.hasta({ en: [0.05, 1.5, 0.3], eje: [0, 1, 0.3] }, k * 0.8); }

    /* ---- Lo que hace con las manos ---- */
    const ocupa = !!u.montura?.ocupa || postura === 'acostado' || en.nada > 0.6 || en.planea > 0.6, num = ocupa ? 0 : h.num;
    derecha.poner(j, num); izquierda.poner(j, u.montura || ocupa ? 0 : j.inventario.escudo);
    if (serie?.def.id !== 'pesas') this.pesas?.removeFromParent();
    if (serie) {
      const f = serie.fase;
      if (serie.def.id === 'pesas') {
        const a = sin(PI * f) ** 2, y = entre(1.68, 1.22, a), dobla = Math.acos(1 - (serie.def.baja * a) / cadera);
        for (const i of [0, 1]) pierna(i, -dobla, lado(i) * 0.16, (dobla * 4) / PI, 1);
        manos({ en: [-0.17, y, 0.2], eje: [1, 0, 0] }, { en: [0.17, y, 0.2], eje: [1, 0, 0] }, 1);
        if (!this.pesas) { this.pesas = new THREE.Mesh(barra().translate(0, -0.575, 0), j.render.cosa(j.registro.num('fisico:pesas')).material); this.pesas.castShadow = true; }
        if (this.pesas.parent !== tronco) tronco.add(this.pesas);
        this.pesas.position.set(0, y, 0.2);
      } else {
        const pega = (n: number): number => { const x = (f * 2 + n) % 2; return x < 1 ? sin(PI * min(1, x * 1.25)) : 0; }, d = pega(0), i = pega(1);
        tronco.rotation.set(0.12, (d - i) * 0.32, 0);
        manos({ en: va([-0.13, 1.3, 0.24], [-0.02, 1.36, 0.55], d), eje: [1, 0, 0] }, { en: va([0.13, 1.3, 0.24], [0.02, 1.36, 0.55], i), eje: [1, 0, 0] }, 1);
        pierna(0, lado(0) * -0.2, lado(0) * 0.1, 0.2, 1); pierna(1, lado(1) * -0.2, lado(1) * 0.1, 0.2, 1);
      }
      return;
    }
    if (ocupa) return;
    const sube = sin(u.pitch), [alto, abajo] = golpear(h.golpe), usa = h.uso < 1 ? sin(PI * h.uso) : 0, bambolea = this.andar * sin(s * 8) * 0.02 * (atras ? -1 : 1), firme = u.montura?.manos ? 0 : 1;
    if (derecha.hay && firme) {
      const { mango } = derecha, largo = mango ? 1 : 0;
      // En reposo, al costado y apuntando para adelante; pega de arriba hacia donde se mira.
      const quieta: Tres = mango ? [-0.25, 0.98 + bambolea, 0.2] : [-0.2, 1.04 + bambolea, 0.3], arriba: Tres = [-0.2, 1.46, 0.12], pega: Tres = [-0.07, 1.16 + sube * 0.32, 0.46];
      const lugar = va(va(quieta, arriba, alto), pega, max(abajo, usa)), eje = va(va(mango ? [0.05, 0.75, 0.62] : [0, 1, 0], mango ? [0, 0.75, -0.6] : [0, 1, -0.2], alto), mango ? [0.12, -0.15 + sube, 1] : [0, 0.8, 0.5], max(abajo, usa * (1 - largo * 0.4)));
      derecho.hasta(mango ? { en: lugar, eje } : { en: lugar, palma: [0, 1, 0.1] }, 1);
      apuntar(derecha.objeto, derecho, { eje, frente: mango ? [0, eje[2], -eje[1]] : [0, 0, 1] });
    } else if (firme && (alto || abajo || usa)) derecho.hasta({ en: va(va([-0.18, 1.2, 0.2], [-0.24, 1.24, 0.02], alto), [-0.04, 1.3 + sube * 0.32, 0.54], max(abajo, usa * 0.8)), eje: [1, 0, 0] }, max(alto, abajo, usa));
    if ((alto || abajo) && !izquierda.hay) izquierdo.a([-0.25 - abajo * 0.2, 0.3, -0.7, 0], max(alto, abajo));
    if (alto || abajo) { tronco.rotation.y += alto * -0.22 + abajo * 0.26; tronco.rotation.x += abajo * (0.12 - sube * 0.2); }
    if (h.va < 1) {
      const k = min(1, h.va * 5, (1 - h.va) * 5);
      if (h.gesto === 'come') derecho.hasta({ en: [-0.045, 1.4 + sin(h.va * 26) * 0.012, 0.2], palma: [0.3, 0.6, -0.7] }, k);
      else if (h.gesto === 'da') derecho.hasta({ en: [-0.08, 1.14, 0.5], palma: [0, 1, 0] }, k);
      else { izquierdo.hasta({ en: [0.12 + sin(h.va * 14) * 0.06, 1.0, 0.46], palma: [0, -1, 0.2] }, k); tronco.rotation.x += 0.16 * k; }
    }
    if (izquierda.hay && firme) {
      const a = h.alza, frente = va([0.75, 0, 0.6], [0.05, 0, 1], a);
      izquierdo.hasta({ en: va([0.27, 1.02 - bambolea, 0.16], [0.07, 1.22, 0.36], a), eje: [0, 1, 0.1] }, 1);
      apuntar(izquierda.objeto, izquierdo, { eje: [0, 1, 0], frente });
    }
  }
}
