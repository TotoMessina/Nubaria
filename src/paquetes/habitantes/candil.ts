import * as THREE from 'three';
import { choca } from '../../motor/fisica';
import type { Juego } from '../../motor/juego';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import { bola, lamina, pieza, rombo, torno, tubo, unir, vuelta } from '../../render/piezas';
import type { Personaje } from './personajes';
import { materialModelo } from '../../render/materiales';

const HILO = 26;

/** Un candil: capa, dos manitos y un farol por cabeza. La llama crece cuando tiene algo para decir. */
export class Candil implements Interactuable {
  readonly cuerpo = new THREE.Group();
  readonly radio = 0.8;
  readonly rotulo: string;
  /** Tiene una misión nueva o una para entregar. */
  llama = false;
  private figura = new THREE.Group();
  private fuego: THREE.Mesh;
  private hilo: THREE.Mesh;
  private seg = Math.random() * 9;

  constructor(readonly p: Personaje, pos: Vec3, private alHablar: (j: Juego) => void) {
    this.rotulo = `Hablar con ${p.nombre}`;
    const figura = new THREE.Mesh(modelo(p), materialModelo({ vertexColors: true, side: THREE.DoubleSide }));
    this.fuego = new THREE.Mesh(rombo(), new THREE.MeshBasicMaterial({ color: p.llama }));
    this.fuego.position.y = 1.16;
    this.figura.add(figura, this.fuego);
    this.hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, HILO, 6, 1, true),
      new THREE.MeshBasicMaterial({ color: p.llama, transparent: true, opacity: 0.45, depthWrite: false, fog: false }));
    this.hilo.position.y = 6.5 + HILO / 2;
    this.cuerpo.add(this.figura, this.hilo);
    this.cuerpo.position.set(...pos);
  }
  /** Si en una partida vieja hay algo construido ahí, se para encima. */
  acomodar(j: Juego): void {
    const p = this.cuerpo.position;
    while (choca(j.mundo, p.x, p.y, p.z, 0.3, 1.5) && p.y < 63) p.y++;
  }
  centro(): Vec3 { const { x, y, z } = this.cuerpo.position; return [x, y + 0.85, z]; }
  alUsar(j: Juego): void { this.alHablar(j); }

  actualizar(j: Juego, dt: number): void {
    this.seg += dt;
    const [x, , z] = j.jugador.pos, p = this.cuerpo.position, cerca = Math.hypot(x - p.x, z - p.z) < 9;
    const meta = cerca ? Math.atan2(x - p.x, z - p.z) : Math.sin(this.seg * 0.3) * 0.7, giro = this.figura.rotation;
    giro.y += Math.atan2(Math.sin(meta - giro.y), Math.cos(meta - giro.y)) * (1 - Math.exp(-dt * 4));
    giro.z = Math.sin(this.seg * 1.6) * 0.03;
    this.figura.position.y = 0.06 + Math.sin(this.seg * 2) * 0.04;
    const t = (this.llama ? 1.25 : 0.8) + Math.sin(this.seg * 11) * 0.06;
    this.fuego.scale.set(0.17 * t, 0.34 * t, 0.17 * t);
    this.fuego.rotation.y += dt * 2;
    this.hilo.visible = this.llama;
  }
}

/** Tela que cae en pliegues: angosta arriba, ancha y despareja abajo. */
function tela(arriba: number, abajo: number, alto: number, pliegues: number, hondo: number): THREE.BufferGeometry {
  const lados = pliegues * 6, filas = 8, g = new THREE.CylinderGeometry(1, 1, 1, lados, filas, true), p = g.getAttribute('position'), tono = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), t = 0.5 - p.getY(i), onda = Math.cos(a * pliegues + Math.sin(a * 2) * 0.8), r = arriba + (abajo - arriba) * t ** 0.8;
    const k = r * (1 + onda * hondo * t);
    p.setXYZ(i, Math.cos(a) * k, -t * alto + t * onda * alto * 0.03, Math.sin(a) * k);
    tono[i] = (0.92 + onda * 0.2 * t) * (t > 0.93 ? 0.7 : 1);
  }
  g.setAttribute('tono', new THREE.BufferAttribute(tono, 1));
  g.computeVertexNormals();
  return g;
}

function modelo(p: Personaje): THREE.BufferGeometry {
  const metal = '#4d4a5c', bronce = '#b08a4e', claro = '#f1e2cc', aro = (r: number, grosor: number) => new THREE.TorusGeometry(r, grosor, 6, 20), acostado: [number, number, number] = [Math.PI / 2, 0, 0];
  const adornos = {
    hojas: () => [
      ...vuelta(6, (c, s, a, i) => pieza(lamina(0.3 + (i % 2) * 0.08, 0.15, 0.12), i % 2 ? '#9cc65a' : '#b4dc6e', [c * 0.03, 1.63, s * 0.03], [1, 1, 1], [0, -a, 0.15 + (i % 2) * 0.35])),
      pieza(tubo([[0, 1.6, 0], [0.02, 1.72, 0.01], [0.07, 1.8, 0]], 0.014, 0.5), '#7d9a48', [0, 0, 0]),
    ],
    ala: () => [
      pieza(torno([[0, 1.72], [0.12, 1.71], [0.18, 1.66], [0.2, 1.53], [0.3, 1.49], [0.45, 1.47], [0.46, 1.455], [0.3, 1.465], [0.18, 1.48]], 24), p.capa, [0, 0, 0]),
      pieza(aro(0.202, 0.016), '#ff7d61', [0, 1.545, 0], [1, 1, 1], acostado),
      // Bufanda, con una punta que cuelga.
      pieza(aro(0.17, 0.05), '#ff7d61', [0, 0.84, 0], [1, 1, 1.1], acostado),
      pieza(aro(0.155, 0.042), '#ff7d61', [0.01, 0.785, 0.01], [1, 1, 1], [Math.PI / 2 + 0.12, 0, 0]),
      pieza(tubo([[0.12, 0.83, 0.13], [0.15, 0.72, 0.2], [0.14, 0.58, 0.235], [0.17, 0.47, 0.27]], 0.045, 0.85), '#ff7d61', [0, 0, 0]),
    ],
    sombrero: () => [
      pieza(torno([[0.05, 1.47], [0.3, 1.46], [0.4, 1.41], [0.425, 1.45], [0.4, 1.55], [0.3, 1.67], [0.16, 1.74], [0, 1.76]], 24), '#e0ae45', [0, 0, 0]),
      ...vuelta(20, (c, s, a) => pieza(new THREE.BoxGeometry(0.2, 0.035, 0.006), claro, [c * 0.28, 1.445, s * 0.28], [1, 1, 1], [0, -a, -0.15])),
      ...vuelta(7, (c, s, _, i) => pieza(bola(0.045 + (i % 3) * 0.012, 7), claro, [c * (0.24 + (i % 2) * 0.1), 1.68 - (i % 2) * 0.08, s * (0.24 + (i % 2) * 0.1)], [1, 0.45, 1], [s * 0.6, 0, -c * 0.6])),
    ],
    pluma: () => [
      ...([['#ffe08a', 0.62, 0.11, 1.15], ['#ffb0e6', 0.46, 0.09, 1.55], ['#ffe08a', 0.34, 0.07, 0.8]] as const).map(([c, l, w, a]) => pieza(lamina(l, w, 0.14, 0.2, 10), c, [0.06, 1.55, 0], [1, 1, 1], [0, 0.35, a])),
      pieza(bola(0.045, 8), bronce, [0.07, 1.56, 0.02]),
    ],
  }[p.adorno]();
  return unir(
    // Botas.
    ...[-1, 1].map((k) => pieza(bola(0.1, 9), '#4a382f', [k * 0.12, 0.04, 0.12], [0.85, 0.7, 1.4])),
    pieza(tela(0.13, 0.36, 0.8, 9, 0.12), p.capa, [0, 0.84, 0]),
    pieza(tela(0.13, 0.27, 0.27, 7, 0.09), p.capa, [0, 0.865, 0], [1.06, 1, 1.06]),
    // Mangas, puños y manos.
    ...[-1, 1].flatMap((k) => [
      pieza(tubo([[k * 0.17, 0.72, 0.02], [k * 0.27, 0.62, 0.05], [k * 0.29, 0.5, 0.14]], 0.058, 1.25, 8, 9), p.capa, [0, 0, 0]),
      pieza(aro(0.07, 0.013), bronce, [k * 0.29, 0.505, 0.135], [1, 1, 1], [1, 0, 0]),
      pieza(bola(0.052, 9), claro, [k * 0.29, 0.46, 0.165], [1, 1.1, 0.8]),
      ...[-1, 0, 1].map((d) => pieza(tubo([[k * 0.29 + d * 0.026, 0.44, 0.17], [k * 0.29 + d * 0.034, 0.4, 0.185], [k * 0.29 + d * 0.028, 0.375, 0.17]], 0.015, 0.7, 4, 5), claro, [0, 0, 0])),
    ]),
    // Cuello y broche.
    pieza(torno([[0.2, 0.8], [0.17, 0.84], [0.11, 0.87], [0.09, 0.9]], 16), claro, [0, 0, 0]),
    pieza(torno([[0, 0.03], [0.035, 0.02], [0.045, 0]], 10), bronce, [0, 0.79, 0.175], [1, 1, 1], [Math.PI / 2 - 0.2, 0, 0]),
    // Farol: base, varillas, aros y techo.
    pieza(torno([[0.08, 0.87], [0.17, 0.885], [0.235, 0.92], [0.24, 0.945], [0.2, 0.96], [0, 0.965]], 20), metal, [0, 0, 0]),
    ...vuelta(6, (c, s) => pieza(tubo([[c * 0.2, 0.95, s * 0.2], [c * 0.245, 1.1, s * 0.245], [c * 0.245, 1.25, s * 0.245], [c * 0.205, 1.4, s * 0.205]], 0.011), metal, [0, 0, 0])),
    pieza(aro(0.247, 0.009), bronce, [0, 1.17, 0], [1, 1, 1], acostado),
    pieza(torno([[0, 1.39], [0.27, 1.39], [0.285, 1.41], [0.2, 1.46], [0.1, 1.52], [0.06, 1.58], [0.035, 1.6], [0, 1.61]], 20), metal, [0, 0, 0]),
    ...(p.adorno === 'hojas' || p.adorno === 'pluma' ? [pieza(aro(0.05, 0.01), bronce, [0, 1.65, 0])] : []),
    ...adornos,
  );
}
