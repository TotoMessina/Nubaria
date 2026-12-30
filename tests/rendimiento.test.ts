import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crearRegistro } from '../src/motor/registro';
import { paquetes } from '../src/paquetes';
import { Persona } from '../src/paquetes/habitantes/persona';
import { personajes } from '../src/paquetes/habitantes/personajes';
import { FiguraGallina } from '../src/paquetes/fauna/dibujo';
import { FiguraRes } from '../src/paquetes/granja/figuras';
import { desdeDonde, Lejos, seDistingue, seUne, simplificar } from '../src/render/lejos';
import { Compas, Resolucion } from '../src/render/ritmo';

crearRegistro(paquetes);
const persona = () => { const p = new Persona(personajes[0]!); p.objeto.updateMatrixWorld(true); return p; };
const mallas = (o: THREE.Object3D) => { const l: THREE.Mesh[] = []; o.traverse((x) => { if (x instanceof THREE.Mesh) l.push(x); }); return l; };
const caras = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
const seDibuja = (m: THREE.Object3D) => m.layers.isEnabled(0);
const unida = (l: Lejos) => l.objeto.children[0] as THREE.SkinnedMesh | undefined;

describe('figuras lejanas', () => {
  const armar = () => {
    const objetos = new THREE.Group(), l = new Lejos(objetos), p = persona(), ojo = new THREE.Vector3();
    objetos.add(p.objeto);
    const a = (z: number, dt = 0.3) => { p.objeto.position.set(0, 0, z); objetos.updateMatrixWorld(true); l.actualizar(dt, ojo, 640, 73); };
    return { objetos, l, p, a };
  };

  it('la simplificada tiene muchas menos caras y ocupa el mismo lugar', () => {
    const p = persona(), partes = mallas(p.objeto).filter(seUne), g = simplificar(partes), antes = partes.reduce((n, m) => n + caras(m.geometry), 0);
    expect(partes.length).toBeGreaterThan(8);
    expect(caras(g)).toBeLessThan(antes * 0.4);
    expect(caras(g)).toBeGreaterThan(200);
    const real = new THREE.Box3(), nueva = new THREE.Box3(), v = new THREE.Vector3(), pos = g.getAttribute('position'), de = g.getAttribute('skinIndex');
    for (const m of partes) real.expandByObject(m, true);
    for (let i = 0; i < pos.count; i++) nueva.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(partes[de.getX(i)]!.matrixWorld));
    expect(real.min.distanceTo(nueva.min)).toBeLessThan(0.06);
    expect(real.max.distanceTo(nueva.max)).toBeLessThan(0.06);
  });

  it('de lejos se dibuja una sola pieza, y de cerca vuelve la completa', () => {
    const { l, p, a } = armar();
    a(-10);
    expect(unida(l)?.visible ?? false).toBe(false);
    expect(mallas(p.objeto).every(seDibuja)).toBe(true);
    a(-40);
    expect(unida(l)!.visible).toBe(true);
    expect(mallas(p.objeto).filter(seUne).some(seDibuja)).toBe(false);
    a(-10, 0.01);
    expect(unida(l)!.visible).toBe(false);
    expect(mallas(p.objeto).filter(seUne).every(seDibuja)).toBe(true);
  });

  it('a media distancia se ve completa y sólo su sombra sale de la sencilla', () => {
    const { l, p, a } = armar(), partes = mallas(p.objeto).filter(seUne), sombras = () => partes.filter((x) => x.castShadow).length;
    for (const x of partes) x.castShadow = true;
    partes[0]!.castShadow = false;
    const antes = sombras(), durante = (z: number) => { a(z); let r: [boolean, number] = [false, -1]; l.conSombras(() => { r = [!!unida(l)?.visible, sombras()]; }); return r; };
    expect(durante(-10)).toEqual([true, 0]);
    expect(unida(l)!.visible).toBe(false);
    expect(unida(l)!.castShadow).toBe(true);
    expect(sombras()).toBe(antes);
    // Muy cerca, la sombra es la de verdad.
    expect(durante(-3)).toEqual([false, antes]);
  });

  it('sigue los movimientos y lo que cada paquete esconde', () => {
    const { l, p, a } = armar();
    a(-40);
    const m = unida(l)!, partes = mallas(p.objeto).filter(seUne), huesos = m.skeleton.bones;
    p.caminar(0.3, 1.4);
    p.objeto.updateMatrixWorld(true);
    partes.forEach((x, i) => { if (x.visible) expect(huesos[i]!.matrixWorld).toBe(x.matrixWorld); });
    p.dormir(true);
    a(-40, 0.01);
    expect(huesos.filter((h) => h.matrixWorld.determinant() === 0).length).toBeGreaterThan(0);
    p.objeto.visible = false;
    a(-40, 0.01);
    expect(m.visible).toBe(false);
  });

  it('si la figura cambia o se va, no queda nada de la anterior', () => {
    const { objetos, l, p, a } = armar();
    a(-40);
    const vieja = unida(l)!;
    p.objeto.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial()));
    a(-40);
    expect(unida(l)).not.toBe(vieja);
    expect(l.objeto.children).toHaveLength(1);
    objetos.remove(p.objeto);
    a(-40, 0.01);
    expect(unida(l)!.visible).toBe(false);
    a(-40);
    expect(l.objeto.children).toHaveLength(0);
    expect(mallas(p.objeto).every(seDibuja)).toBe(true);
  });

  it('un animal chico se simplifica antes que uno grande, y conserva su material', () => {
    const objetos = new THREE.Group(), l = new Lejos(objetos), g = new FiguraGallina(0).objeto, v = new FiguraRes('vacas', 0).objeto, ojo = new THREE.Vector3();
    g.position.z = v.position.z = -16; v.position.x = 3;
    objetos.add(g, v); objetos.updateMatrixWorld(true);
    for (let i = 0; i < 3; i++) l.actualizar(0.3, ojo, 640, 73);
    expect(mallas(g).filter(seUne).some(seDibuja)).toBe(false);
    expect(mallas(v).filter(seUne).every(seDibuja)).toBe(true);
    const f = unida(l)!.geometry, m = f.getAttribute('materia');
    expect(l.objeto.children.filter((x) => x.visible)).toHaveLength(1);
    expect(m.count).toBe(f.getAttribute('position').count);
    expect(caras(f)).toBeLessThan(mallas(g).filter(seUne).reduce((n, x) => n + caras(x.geometry), 0) * 0.6);
    expect([0.05, 0.5, 1.5, 5].map(desdeDonde)).toEqual([10, 10, 15, 26]);
    // La gente también, aunque los ojos no digan de qué son.
    const partes = mallas(persona().objeto).filter(seUne), q = simplificar(partes, 0.03);
    expect(partes.some((x) => !x.geometry.getAttribute('materia'))).toBe(true);
    expect(q.getAttribute('materia').count).toBe(q.getAttribute('position').count);
  });

  it('entre mucha gente van completos los ocho más cercanos, y con poca gente todos', () => {
    const objetos = new THREE.Group(), l = new Lejos(objetos), ojo = new THREE.Vector3(), gente = Array.from({ length: 14 }, (_, i) => { const p = persona().objeto; p.position.set((i % 7) - 3, 0, -11 - i * 0.2); objetos.add(p); return p; });
    const pasar = () => { objetos.updateMatrixWorld(true); for (let i = 0; i < 20; i++) l.actualizar(0.3, ojo, 640, 73); }, completa = (o: THREE.Object3D) => mallas(o).filter(seUne).every(seDibuja);
    pasar();
    expect(gente.map(completa)).toEqual(gente.map((_, i) => i < 8));
    // Un paso de diferencia no hace que se turnen.
    gente[8]!.position.z = -11.8; pasar(); expect(completa(gente[8]!)).toBe(false);
    for (const p of gente.slice(4, 8)) objetos.remove(p);
    pasar(); expect(gente.slice(8, 12).every(completa)).toBe(true);
    objetos.remove(...gente.slice(12)); pasar(); expect([...gente.slice(0, 4), ...gente.slice(8, 12)].every(completa)).toBe(true);
  });

  it('quien está sentado sigue completo a la distancia en que uno parado ya es sencillo', () => {
    const { l, p, a } = armar();
    a(-22);
    expect(unida(l)!.visible).toBe(true);
    p.sentar(true, true);
    a(-22);
    expect(mallas(p.objeto).filter(seUne).every(seDibuja)).toBe(true);
  });

  it('lo que alguien lleva escondido no lo hace más grande', () => {
    const { l, p, a } = armar(), manta = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 1), new THREE.MeshStandardMaterial());
    manta.visible = false;
    p.objeto.add(manta);
    a(-22);
    expect(unida(l)!.visible).toBe(true);
  });

  it('dos animales iguales comparten la forma sencilla, y se suelta con el último', () => {
    const objetos = new THREE.Group(), l = new Lejos(objetos), [a, b] = [new FiguraGallina(1).objeto, new FiguraGallina(1).objeto], ojo = new THREE.Vector3();
    a!.position.z = b!.position.z = -20;
    objetos.add(a!, b!); objetos.updateMatrixWorld(true);
    const pasar = () => { for (let i = 0; i < 3; i++) l.actualizar(0.3, ojo, 640, 73); };
    pasar();
    const [x, y] = l.objeto.children as THREE.SkinnedMesh[];
    expect(x!.geometry).toBe(y!.geometry);
    expect(x!.skeleton).not.toBe(y!.skeleton);
    let sueltas = 0; x!.geometry.addEventListener('dispose', () => sueltas++);
    objetos.remove(a!); pasar();
    expect(sueltas).toBe(0);
    objetos.remove(b!); pasar();
    expect(sueltas).toBe(1);
  });

  it('una pieza espejada conserva el derecho de sus caras', () => {
    const cara = (x: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial()); m.scale.x = x; m.updateMatrixWorld(true); return m; };
    const sentido = (m: THREE.Mesh) => {
      const g = simplificar([m as never]), p = g.getAttribute('position'), [a, b, c] = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(p, g.index!.getX(i)).applyMatrix4(m.matrixWorld)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
      return Math.sign(b.sub(a).cross(c.sub(a)).z);
    };
    expect(sentido(cara(-1))).toBe(sentido(cara(1)));
  });

  it('sólo saltea lo que no llega a verse', () => {
    expect(seDistingue(1, 60, 640, 73)).toBe(true);
    expect(seDistingue(1, 160, 640, 73)).toBe(false);
    expect(seDistingue(0.01, 40, 640, 73)).toBe(false);
    expect(seDistingue(0.01, 0.01, 640, 73)).toBe(true);
    // Bajo tierra no hay niebla que tape.
    expect(seDistingue(1, 160, 640, Infinity)).toBe(true);
  });
});

describe('ritmo', () => {
  /** Juega `seg` segundos en una máquina que tarda `fijo` más `puntos` por la cantidad de puntos. */
  const jugar = (r: Resolucion, seg: number, fijo: number, puntos: number, meta?: number) => { for (let t = 0; t < seg;) { const dt = Math.max(meta ?? 1 / 60, fijo + puntos * r.escala ** 2); r.actualizar(dt, meta); t += dt; } };

  it('midiendo la placa encuentra la resolución justa y se queda quieta', () => {
    const r = new Resolucion(), usos = new Set<number>();
    for (let t = 0; t < 60;) { const placa = 0.005 + 0.018 * r.escala ** 2, dt = Math.max(1 / 60, placa); r.actualizar(dt, undefined, placa); t += dt; if (t > 30) usos.add(r.escala); }
    expect(usos.size).toBe(1);
    expect(0.005 + 0.018 * r.escala ** 2).toBeLessThan(1 / 60);
    expect(r.escala).toBeGreaterThan(0.65);
    expect(r.alLimite).toBe(false);
  });
  it('si lo lento no es la placa, no toca la imagen; si ni lo más bajo alcanza, deja el suavizado', () => {
    const r = new Resolucion(), lenta = new Resolucion();
    for (let i = 0; i < 1500; i++) { r.actualizar(0.03, undefined, 0.005); lenta.actualizar(0.04, undefined, 0.03); }
    expect(r.escala).toBe(1);
    expect(lenta.escala).toBe(0.6);
    expect(lenta.alLimite).toBe(true);
    lenta.reiniciar();
    expect(lenta.alLimite).toBe(false);
  });
  it('baja la resolución cuando lo que frena son los puntos', () => {
    const r = new Resolucion();
    jugar(r, 20, 0.004, 0.03);
    expect(r.escala).toBeLessThan(0.72);
  });
  it('si bajarla no sirve, la imagen queda nítida', () => {
    const r = new Resolucion();
    let nitida = 0, total = 0;
    for (let i = 0; i < 90; i++) { jugar(r, 1, 0.034, 0.0015); if (i > 20) { total++; if (r.escala > 0.9) nitida++; } }
    expect(nitida / total).toBeGreaterThan(0.8);
  });
  it('si sobra, sube hasta el tope', () => {
    const r = new Resolucion();
    jugar(r, 40, 0.003, 0.004);
    expect(r.escala).toBe(1);
  });
  it('a treinta por segundo no cree que va lento', () => {
    const r = new Resolucion();
    jugar(r, 40, 0.004, 0.02, 1 / 30);
    expect(r.escala).toBe(1);
  });
  it('deja pasar treinta cuadros por segundo sin perder tiempo de juego', () => {
    for (const hz of [60, 75, 120, 144]) {
      const c = new Compas();
      let cuadros = 0, tiempo = 0;
      for (let i = 0; i < hz * 10; i++) { const dt = c.tocar(1 / hz, 1 / 30); if (dt) { cuadros++; tiempo += dt; } }
      expect(cuadros / 10, `${hz}`).toBeGreaterThan(27); expect(cuadros / 10, `${hz}`).toBeLessThan(31.5);
      expect(tiempo).toBeCloseTo(10, 0);
    }
  });
});
