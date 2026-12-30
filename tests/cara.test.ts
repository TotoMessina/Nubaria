import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { barba, barbita, canoso, cola, cresta, esPelo, melena, moño, rizos, rodete, trenza, trenzasLargas } from '../src/paquetes/habitantes/cabellera';
import { esculpir, GESTOS } from '../src/paquetes/habitantes/cara';
import { cara as enCara, Persona } from '../src/paquetes/habitantes/persona';
import { personajes } from '../src/paquetes/habitantes/personajes';
import { FORMAS, rasgosDe } from '../src/paquetes/habitantes/rasgos';
import { alDecir, EXPRESIONES, type Expresion } from '../src/paquetes/habitantes/semblante';
import { Vecino } from '../src/paquetes/habitantes/vecino';
import { aspecto } from '../src/paquetes/pueblo/gente';
import { alDia, nuevo } from '../src/paquetes/ropa/prendas';
import { seUne, simplificar } from '../src/render/lejos';
import { completar, type Materia } from '../src/render/materias';

const esculpidos = personajes.filter((p) => p.cara), cada = esculpidos.map((p) => [p.id, p] as const), caja = (g: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);
const mallas = (o: THREE.Object3D) => { const l: THREE.Mesh[] = []; o.traverse((x) => { if (x instanceof THREE.Mesh) l.push(x); }); return l; };
/** Va todo en una pieza: separa los triángulos de un material. */
const soloDe = (m: Materia, de: THREE.Object3D): THREE.Mesh[] => {
  const es = completar(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)), m).getAttribute('materia').array;
  return mallas(de).flatMap((x) => {
    const a = x.geometry.getAttribute('materia'), p = x.geometry.getAttribute('position'), v: number[] = [];
    for (let i = 0; a && i < p.count; i += 3) if ([0, 1, 2, 3].every((e) => a.array[i * 4 + e] === es[e])) for (let k = i; k < i + 3; k++) v.push(p.getX(k), p.getY(k), p.getZ(k));
    if (!v.length) return [];
    const s = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    s.position.copy(x.position);
    de.add(s);
    return [s];
  });
};
const conGestos = (p: Persona) => mallas(p.objeto).find((m) => m.userData.gestos)!, influye = (p: Persona) => Object.fromEntries(GESTOS.map((g, i) => [g, conGestos(p).morphTargetInfluences![i]!]));
const pasar = (p: Persona, seg: number, giro = 0) => { for (let t = 0; t < seg; t += 0.02) p.animar(0.02, giro, 0, false); };

describe('caras esculpidas', () => {
  it('las llevan los cuatro de las islas, y el pelo con el detalle fino', () => { expect(esculpidos.map((p) => p.id)).toEqual(['tila', 'ormo', 'pipa', 'lirio']); expect(personajes.filter((p) => p.mechones).map((p) => p.id)).toEqual(['tila', 'ormo', 'pipa', 'lirio']); });

  it.each(cada)('%s: sin puntos rotos, simétrica y con los ojos dentro de la cara', (_id, p) => {
    const r = esculpir(p, p.cara!);
    for (const g of [r.cara, r.fija, ...r.ojos, r.brillos, r.parpados, r.bajos]) for (const k of ['position', 'normal', 'color']) expect(g.getAttribute(k).array.every(Number.isFinite), k).toBe(true);
    const piel = caja(r.cara), ojo = caja(r.ojos[1]).translate(new THREE.Vector3(...r.eje));
    expect(piel.min.x + piel.max.x).toBeCloseTo(0, 3);
    expect(ojo.max.z).toBeLessThan(enCara(0.03, 0.118) + 0.008);
    expect(ojo.max.z).toBeLessThan(piel.max.z - 0.005);
  });

  it.each(cada)('%s: cada gesto mueve algo, poco, y nunca el cráneo ni la nuca', (_id, p) => {
    const { cara } = esculpir(p, p.cara!), base = cara.getAttribute('position'), v = new THREE.Vector3();
    expect(cara.morphAttributes.position).toHaveLength(GESTOS.length);
    cara.morphAttributes.position!.forEach((m, k) => {
      let mayor = 0;
      for (let i = 0; i < m.count; i++) { const l = v.fromBufferAttribute(m, i).length(); mayor = Math.max(mayor, l); if (base.getZ(i) < 0 || base.getY(i) > 0.21) expect(l, GESTOS[k]).toBeLessThan(0.0005); }
      expect(mayor, GESTOS[k]).toBeGreaterThan(0.004);
      expect(mayor, GESTOS[k]).toBeLessThan(0.03);
      expect(cara.morphAttributes.normal![k]!.array.every(Number.isFinite)).toBe(true);
    });
  });

  it.each(cada)('%s: los párpados cerrados tapan el iris', (_id, p) => {
    const r = esculpir(p, p.cara!), malla = new THREE.Mesh(r.parpados.clone().rotateX(r.cierra), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rayo = new THREE.Raycaster();
    for (const dx of [-0.008, 0, 0.008]) for (const dy of [-0.004, 0, 0.008]) {
      rayo.set(new THREE.Vector3(r.eje[0] + dx, dy, 1), new THREE.Vector3(0, 0, -1));
      expect(rayo.intersectObject(malla).length, `${dx},${dy}`).toBeGreaterThan(0);
    }
  });
});

describe('pelo por mechones', () => {
  const borde = (a: number) => (a < 0.75 ? 0.182 : a < 1.3 ? 0.182 - ((a - 0.75) / 0.55) * 0.31 : -0.14);
  it.each([
    ['melena', (c: string) => [melena(c, borde, 0.013)]], ['melena fina', (c: string) => [melena(c, borde, 0.013, true)]], ['moño', (c: string) => [moño(c, [0, 0.26, -0.06], 0.05)]], ['trenza', (c: string) => trenza(0.084, 9, c)], ['trenzas largas', trenzasLargas], ['cola', (c: string) => [cola(c)]],
    ['cresta', (c: string) => [cresta(c)]], ['rizos', (c: string) => rizos(c, () => 0.1, 0.012)], ['rizos con sombrero', (c: string) => rizos(c, () => 0.1, 0.012, { tapado: true })], ['barba', (c: string) => [barba(c, 0.11)]], ['barba corta', (c: string) => [barba(c, 0.03)]], ['barbita', (c: string) => [barbita(c)]],
  ] as const)('%s: sin puntos rotos, liviana y siempre igual', (_id, peinar) => {
    const a = peinar('#5b3722'), b = peinar('#5b3722');
    expect(a.reduce((n, g) => n + g.getAttribute('position').count / 3, 0)).toBeLessThan(7000);
    a.forEach((g, i) => {
      expect(esPelo(g)).toBe(true);
      for (const k of ['position', 'normal', 'color']) expect(g.getAttribute(k).array.every(Number.isFinite), k).toBe(true);
      expect(g.getAttribute('position').array).toEqual(b[i]!.getAttribute('position').array);
    });
  });
  it.each(Object.entries(import.meta.glob<Record<string, unknown>>('../src/paquetes/ciudades/*/index.ts', { eager: true })))('%s: a nadie le tapa los ojos ni pesa de más', (ruta, m) => {
    const c = Object.values(m).find((x): x is { roles: string[]; aspecto(r: string, s: number): ConstructorParameters<typeof Persona>[0] } => !!x && typeof x === 'object' && 'roles' in x && 'aspecto' in x);
    if (!c) return;
    const rayo = new THREE.Raycaster();
    let conPelo = 0;
    c.roles.forEach((rol, i) => {
      const f = new Persona(c.aspecto(rol, i * 131 + 7)), pelos = soloDe('pelo', f['cabeza']);
      if (!pelos.length) return;
      conPelo++;
      expect(pelos.reduce((n, x) => n + x.geometry.getAttribute('position').count / 3, 0), rol).toBeLessThan(5000);
      f.objeto.updateMatrixWorld(true);
      for (const k of [-1, 1]) { rayo.set(f['cabeza'].localToWorld(new THREE.Vector3(k * 0.0335, 0.115, 0.5)), new THREE.Vector3(0, 0, -1)); rayo.far = 0.42; expect(rayo.intersectObjects(pelos).length, rol).toBe(0); }
    });
    if (!ruta.includes('voltaje')) expect(conPelo).toBeGreaterThan(5);
  });
  it.each([['rodete', rodete], ['canoso', canoso]] as const)('%s: sin puntos rotos, liviano y siempre igual', (_id, peinar) => {
    const a = peinar('#5b3722'), b = peinar('#5b3722');
    expect(a.reduce((n, g) => n + g.getAttribute('position').count / 3, 0)).toBeLessThan(12000);
    a.forEach((g, i) => {
      for (const k of ['position', 'normal', 'color']) expect(g.getAttribute(k).array.every(Number.isFinite), k).toBe(true);
      expect(g.getAttribute('position').array).toEqual(b[i]!.getAttribute('position').array);
    });
  });
  it.each(cada.filter(([, p]) => p.mechones))('%s: no le tapa los ojos, ni con las cejas en alto', (_id, p) => {
    const f = new Persona(p), rayo = new THREE.Raycaster(), [x, y] = esculpir(p, p.cara!).eje;
    f.poner('sorpresa');
    pasar(f, 0.5);
    const cabeza = f['cabeza'], [cabello] = soloDe('pelo', cabeza);
    f.objeto.updateMatrixWorld(true);
    for (const lado of [-1, 1]) for (const [dx, dy] of [[0, 0], [0.008, 0.003], [-0.008, 0.003]] as const) {
      const de = cabeza.localToWorld(new THREE.Vector3(lado * x + dx, y + dy, 0.5)), a = new THREE.Vector3(0, 0, -1).transformDirection(cabeza.matrixWorld);
      rayo.set(de, a);
      expect(rayo.intersectObject(cabello!).filter((h) => cabeza.worldToLocal(h.point.clone()).z > 0)).toHaveLength(0);
    }
  });
});

describe('una cara para cada uno', () => {
  const vecino = (semilla: number, mas = {}) => aspecto({ id: semilla, nombre: `v${semilla}`, semilla, ...mas } as never), gente = Array.from({ length: 60 }, (_, i) => vecino(i * 7919 + 3));

  it('la misma persona tiene siempre la misma, y dos personas nunca comparten', () => {
    expect(gente.map(rasgosDe)).toEqual(gente.map((p) => rasgosDe({ ...p })));
    expect(new Set(gente.map((p) => JSON.stringify(rasgosDe(p)))).size).toBe(gente.length);
    // Se nota: entre los extremos cambian la mandíbula, el largo y la nariz.
    for (const k of [(r: ReturnType<typeof rasgosDe>) => r.mandibula, (r: ReturnType<typeof rasgosDe>) => r.alto, (r: ReturnType<typeof rasgosDe>) => r.nariz.largo]) { const l = gente.map((p) => k(rasgosDe(p))); expect(Math.max(...l) / Math.min(...l)).toBeGreaterThan(1.25); }
  });
  it('todas salen enteras: sin puntos rotos, y los ojos cierran', () => {
    for (const p of gente.slice(0, 20)) {
      const r = esculpir(p, rasgosDe(p), false), malla = new THREE.Mesh(r.parpados.clone().rotateX(r.cierra), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      for (const g of [r.cara, r.fija, ...r.ojos, r.brillos, r.parpados, r.bajos]) for (const k of ['position', 'normal', 'color']) expect(g.getAttribute(k).array.every(Number.isFinite), k).toBe(true);
      expect(caja(r.ojos[1]).max.z + r.eje[2]).toBeLessThan(caja(r.cara).max.z);
      expect(new THREE.Raycaster(new THREE.Vector3(r.eje[0], 0, 1), new THREE.Vector3(0, 0, -1)).intersectObject(malla).length).toBeGreaterThan(0);
    }
  });
  it('las canas traen arrugas, y los chicos tienen ojos grandes y ninguna', () => {
    const p = vecino(5), viejo = rasgosDe({ ...p, pelo: '#b9b3ac' }), nino = rasgosDe(vecino(5, { edad: 3 }));
    expect(viejo.edad).toBeGreaterThan(0.6);
    expect(nino.edad).toBe(0);
    expect(nino.ojo).toBeGreaterThan(rasgosDe(p).ojo);
    expect(nino.nariz.largo).toBeLessThan(rasgosDe(p).nariz.largo);
  });
  it('la de la gente es más liviana, y quien la tiene tapada lleva la lisa', () => {
    const p = vecino(9), puntos = (x: Persona) => conGestos(x)?.geometry.getAttribute('position').count;
    expect(puntos(new Persona(p))).toBeLessThan(puntos(new Persona(personajes[2]!))! * 0.5);
    expect(puntos(new Persona({ ...p, cara: null }))).toBeUndefined();
  });
  it('quien juega elige la forma, y una partida de antes recibe una', () => {
    const { rostro: _, ...viejo } = nuevo().aspecto;
    expect(alDia({ aspecto: viejo as never }).aspecto.rostro).toBe('ovalada');
    for (const rostro of Object.keys(FORMAS)) expect(alDia({ aspecto: { ...viejo, rostro } as never }).aspecto.rostro).toBe(rostro);
  });
});

describe('expresiones', () => {
  it('cada una es distinta de las demás y dura lo que tiene que durar', () => {
    const vistas = new Set<string>();
    for (const e of Object.keys(EXPRESIONES) as Expresion[]) {
      const p = new Persona(esculpidos[0]!);
      p.poner(e, 1);
      pasar(p, 0.8);
      vistas.add(JSON.stringify(Object.values(influye(p)).map((v) => v.toFixed(1))));
      pasar(p, 2);
      for (const v of Object.values(influye(p))) expect(v, e).toBeLessThan(0.02);
    }
    expect(vistas.size).toBeGreaterThanOrEqual(8);
  });
  it('las reacciones de siempre también se ven en la cara', () => {
    const p = new Persona(esculpidos[1]!);
    p.reaccionar('enoja');
    pasar(p, 0.6);
    expect(influye(p).ceno).toBeGreaterThan(0.9);
  });
  it('la boca se cierra en la m, se abre en la a y se redondea en la o', () => {
    expect(alDecir('mamá', 0).abre ?? 0).toBe(0);
    expect(alDecir('mamá', 3).abre).toBeGreaterThan(0.6);
    expect(alDecir('sol', 1).redonda).toBeGreaterThan(0.5);
    expect(alDecir('¡Hola!', 2).cejaAlta).toBeGreaterThan(alDecir('Hola.', 1).cejaAlta ?? 0);
  });
  it('habla mientras dura el texto, y callar la frena', () => {
    const p = new Persona(esculpidos[0]!), abre = (seg: number) => { let l = 0; for (let t = 0; t < seg; t += 0.02) { p.animar(0.02, 0, 0, false); l = Math.max(l, influye(p).abre!); } return l; };
    p.decir('la casa de la montaña');
    expect(abre(1)).toBeGreaterThan(0.3);
    pasar(p, 2);
    expect(abre(0.5)).toBeLessThan(0.05);
    p.decir('la casa de la montaña');
    pasar(p, 0.3);
    p.callar();
    pasar(p, 0.5);
    expect(abre(0.5)).toBeLessThan(0.05);
  });
  it('los ojos llegan antes que la cabeza, y después vuelven al centro', () => {
    const azar = Math.random;
    Math.random = () => 0.5;
    try {
      const p = new Persona(esculpidos[0]!), ojo = mallas(p['cabeza']).filter((m) => m.position.x && m.position.y > 0.1)[0]!, cabeza = ojo.parent!;
      pasar(p, 0.14, 0.4);
      expect(ojo.rotation.y).toBeGreaterThan(0.15);
      expect(cabeza.rotation.y).toBeLessThan(ojo.rotation.y);
      pasar(p, 3, 0.4);
      expect(Math.abs(ojo.rotation.y)).toBeLessThan(0.05);
      expect(cabeza.rotation.y).toBeGreaterThan(0.35);
    } finally { Math.random = azar; }
  });
  it('Tila saluda al que se acerca, habla mientras dura la charla y despide con un gesto', () => {
    const v = new Vecino(esculpidos[0]!, [0, 0, 0], () => {}), cara = () => { const m = mallas(v.cuerpo).find((x) => x.userData.gestos)!; return Object.fromEntries(GESTOS.map((g, i) => [g, m.morphTargetInfluences![i]!])); };
    const j = { estado: 'juego', jugador: { ojos: [0, 1.6, 30] } }, pasa = (seg: number) => { let abre = 0; for (let t = 0; t < seg; t += 0.02) { v.actualizar(j as never, 0.02); abre = Math.max(abre, cara().abre!); } return abre; };
    pasa(0.5);
    expect(cara().cejaAlta).toBeLessThan(0.05);
    j.jugador.ojos = [0, 1.6, 2];
    pasa(0.6);
    expect(cara().cejaAlta).toBeGreaterThan(0.5);
    pasa(3);
    j.estado = 'dialogo';
    v.decir('la casa de la montaña');
    expect(pasa(1)).toBeGreaterThan(0.3);
    j.estado = 'juego';
    pasa(0.6);
    expect(cara().sonrie).toBeGreaterThan(0.4);
    expect(cara().abre).toBeLessThan(0.05);
  });
  it('de lejos la cara entra en la figura de una sola pieza', () => {
    const p = new Persona(esculpidos[0]!), m = conGestos(p);
    p.objeto.updateMatrixWorld(true);
    expect(seUne(m)).toBe(true);
    expect(simplificar([m as never]).getAttribute('position').count).toBeGreaterThan(20);
  });
});
