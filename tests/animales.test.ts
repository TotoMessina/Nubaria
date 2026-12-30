import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FiguraAguila, FiguraMontes } from '../src/paquetes/altura/figuras';
import { FiguraPollito } from '../src/paquetes/corral/modelos';
import { FiguraAlbor, FiguraPizpa, FiguraTopon } from '../src/paquetes/criaturas/dibujo';
import { FiguraArana, FiguraTriton } from '../src/paquetes/cuevas/dibujo';
import { FiguraAbeja, FiguraGaviota } from '../src/paquetes/fauna/dibujo';
import { FiguraRes } from '../src/paquetes/granja/figuras';
import { CRECE } from '../src/paquetes/granja/reses';
import { FiguraMurcielago } from '../src/paquetes/jirones/murcielago';
import { Mariposa } from '../src/paquetes/lumis/mariposa';
import { retrato } from '../src/paquetes/mar/anguila';
import { ESPECIES, pez } from '../src/paquetes/mar/modelos';
import { Medusa, Tortuga } from '../src/paquetes/mar/vida';
import { mallaRaton } from '../src/paquetes/propiedades/raton';
import { FiguraCaballo } from '../src/paquetes/reino/caballo';

/* eslint-disable @typescript-eslint/no-explicit-any */
const suelo = (mas = {}): any => ({ cuerpo: { pos: [0, 0, 0], vel: [0, 0, 0], rumbo: 0 }, animo: 'espera', helado: 0, rapidez: 0, ...mas });
const aire = (mas = {}): any => ({ pos: [0, 0, 0], vel: [0, 0, 0], rumbo: 0, animo: 'vuela', bate: true, botin: null, ...mas });
const res = (mas = {}): any => ({ especie: 'ovejas', tam: 1, edad: CRECE, rinde: 1, falta: 0, ...mas });
const andar = <F extends { objeto: THREE.Object3D }>(f: F, paso: (f: F) => void, veces = 150): THREE.Object3D => { for (let i = 0; i < veces; i++) paso(f); f.objeto.updateWorldMatrix(true, true); return f.objeto; };
const conRes = (e: 'vacas' | 'ovejas' | 'cabras', c = 0) => () => andar(new FiguraRes(e, c), (f) => f.mover(suelo(), res(), 0.02));
/** Cada uno, y si se apoya en el suelo. */
const TODOS: Record<string, [() => THREE.Object3D, boolean]> = {
  vaca: [conRes('vacas'), true], oveja: [conRes('ovejas'), true], cabra: [conRes('cabras', 1), true],
  'cabra montés': [() => andar(new FiguraMontes(1), (f) => f.seguir(suelo(), 0.02)), true],
  pollito: [() => andar(new FiguraPollito(), (f) => f.actualizar(suelo(), 0.02)), true],
  gaviota: [() => andar(new FiguraGaviota(), (f) => f.actualizar(aire(), 0.02)), false], abeja: [() => andar(new FiguraAbeja(), (f) => f.actualizar(aire(), 0.02)), false],
  águila: [() => andar(new FiguraAguila(), (f) => f.actualizar(aire(), 0.02)), false], urraca: [() => andar(new FiguraPizpa('#ffffff'), (f) => f.actualizar(aire(), 0.02)), false],
  jabalí: [() => andar(new FiguraTopon(), (f) => f.actualizar(suelo(), 0.02)), true], ciervo: [() => andar(new FiguraAlbor(true), (f) => f.actualizar(suelo(), 0.02)), true],
  caballo: [() => andar(new FiguraCaballo(0, 0), (f) => f.mover([0, 0, 0], 0, 0, 0.02)), true], ratón: [mallaRaton, true],
  murciélago: [() => andar(new FiguraMurcielago(), (f) => f.animar(0.02, 'vuela', 1)), false], mariposa: [() => new Mariposa(0).objeto, false],
  tritón: [() => andar(new FiguraTriton(), (f) => f.actualizar(suelo(), 0.02)), true], araña: [() => andar(new FiguraArana(), (f) => f.actualizar(suelo(), 0.02)), false],
  tortuga: [() => new Tortuga().objeto, false], medusa: [() => new Medusa().objeto, false], anguila: [retrato, false],
  ...Object.fromEntries(ESPECIES.map((e) => [e.nombre, [() => new THREE.Mesh(pez(e)), false] as [() => THREE.Object3D, boolean]])),
};
const mallas = (o: THREE.Object3D) => { const l: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = []; o.traverse((x) => { if (x instanceof THREE.Mesh) l.push(x); }); return l; };
const triangulos = (o: THREE.Object3D) => mallas(o).filter((m) => m.visible).reduce((s, { geometry: g }) => s + (g.index?.count ?? g.getAttribute('position').count) / 3, 0);

describe('los animales', () => {
  for (const [nombre, [hacer, pisa]] of Object.entries(TODOS)) it(`${nombre}: bien formado, liviano${pisa ? ' y con los pies en el suelo' : ''}`, () => {
    const o = hacer();
    for (const { geometry: g, material } of mallas(o)) {
      for (const n of ['position', 'normal', 'color']) { const a = g.getAttribute(n); if (n === 'color' && !(material as any).vertexColors) continue; expect(a, `${nombre} ${n}`).toBeDefined(); expect(Array.from(a.array).every(Number.isFinite), `${nombre} ${n}`).toBe(true); }
      // Este material lee de qué es cada punto: sin eso se ve negro.
      if (material.customProgramCacheKey().startsWith('persona')) expect(g.getAttribute('materia'), nombre).toBeDefined();
    }
    expect(triangulos(o)).toBeLessThan(nombre.startsWith('Pez') ? 1500 : 12500);
    if (pisa) expect(Math.abs(new THREE.Box3().setFromObject(o, true).min.y), nombre).toBeLessThan(0.035);
  });
  it('la lana baja al esquilar y vuelve a crecer', () => {
    const f = new FiguraRes('ovejas', 0), ancho = (falta: number) => new THREE.Box3().setFromObject(andar(f, (x) => x.mover(suelo(), res({ falta }), 0.02)), true).getSize(new THREE.Vector3()).x, llena = ancho(0), esquilada = ancho(999);
    expect(esquilada).toBeLessThan(llena * 0.9);
    expect(ancho(0)).toBeCloseTo(llena, 2);
  });
  it('congelados se ponen celestes, y después vuelven', () => {
    const j = new FiguraTopon(), a = new FiguraArana(), tono = (o: THREE.Object3D) => (mallas(o)[0]!.material as THREE.MeshStandardMaterial).color.getHexString();
    for (const f of [j, a]) { f.actualizar(suelo({ helado: 2 }), 0.02); expect(tono(f.objeto)).toBe('a8d4ee'); f.actualizar(suelo(), 0.02); expect(tono(f.objeto)).toBe('ffffff'); }
  });
  it('pestañean, y dos iguales comparten la forma aunque uno se vaya', () => {
    const uno = new FiguraAlbor(), otro = new FiguraAlbor(), cuantas = new Set<number>();
    for (let i = 0; i < 500; i++) { uno.actualizar(suelo(), 0.02); cuantas.add(mallas(uno.objeto).filter((m) => m.visible).length); }
    expect(cuantas.size).toBe(2);
    uno.liberar();
    expect(mallas(otro.objeto)[0]!.geometry).toBe(mallas(uno.objeto)[0]!.geometry);
    expect(mallas(otro.objeto)[0]!.geometry.getAttribute('position').count).toBeGreaterThan(100);
  });
  it('la urraca pliega las alas al apoyarse', () => {
    const f = new FiguraPizpa('#ffffff'), ancho = (apoyada: boolean) => { f.actualizar(aire({ apoyada }), 2); f.objeto.updateWorldMatrix(true, true); let x = 0; for (const m of mallas(f.objeto)) if (m.visible) x = Math.max(x, new THREE.Box3().setFromObject(m, true).max.x); return x; };
    expect(ancho(true)).toBeLessThan(0.15);
    expect(ancho(false)).toBeGreaterThan(0.2);
  });
});
