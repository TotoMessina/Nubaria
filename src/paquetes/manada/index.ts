import type { Object3D } from 'three';
import { hash2 } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Ficha, Golpeable, Interactuable, Paquete, Vec3 } from '../../motor/tipos';
import type { Cosido } from '../cosido/tejido';
import { abierto, conocer } from '../silvestre/entorno';
import { suelo, type Suelos } from '../silvestre/siembra';
import { FiguraBuho, FiguraCangrejo, FiguraCaracol, FiguraCiervito, FiguraGarabato, FiguraGato, FiguraGrulla, FiguraLagarto, FiguraMono, FiguraNube, FiguraOveja, FiguraPastor, FiguraRobot, FiguraSalamandra, FiguraTortuga, FiguraZorro } from './figuras';
import { Buho, Cangrejo, Caracol, Ciervito, Garabato, Gato, Grulla, Lagarto, Mono, Nube, Oveja, type Pareja, Pastor, Rebano, Robot, Salamandra, Tortuga, Zorro } from './logicas';
import type { Campo, Suceso, Visita, Vivo } from './vivo';

/** Un grupo por cuadrado de tantos metros, cuántos de cada cien tienen uno, y a cuántos metros aparece y se olvida. */
const CUADRO = 42, HAY = 72, APARECE = 50, OLVIDA = 68;
/** Cuántos grupos a la vez, como mucho. */
const GRUPOS = 4;

type Fig = { objeto: Object3D; seVa: boolean; readonly termino: boolean; actualizar(l: Vivo, dt: number): void };
type Nace = (casa: Vec3, donde: (d: number, i: number) => Vec3, c: Campo) => { nombre: string; l: Vivo; f: Fig; radio?: number }[];
const f = (x: unknown): Fig => x as Fig;

/** Lo más alto de los árboles pelados de alrededor, donde se puede posar algo. */
function perchas(c: Campo, [x, y, z]: Vec3): Vec3[] {
  const l: Vec3[] = [];
  for (let a = -13; a <= 13; a++) for (let b = -13; b <= 13; b++) {
    const px = Math.floor(x) + a, pz = Math.floor(z) + b;
    if (!c.mundo.dentro(px, 0, pz)) continue;
    const t = c.mundo.techo[c.mundo.columna(px, pz)]!;
    if (t > y + 2 && t < y + 11 && c.piso(px, pz) === null && c.mundo.solido(px, t, pz) && !l.some((p) => Math.hypot(p[0] - px - 0.5, p[2] - pz - 0.5) < 4)) l.push([px + 0.5, t + 1, pz + 0.5]);
  }
  // Las más bajas primero: ahí se lo ve mejor.
  return l.sort((p, q) => p[1] - q[1]).slice(0, 6);
}
/** Qué vive en cada suelo. */
export const VIVEN: Readonly<Record<string, readonly Nace[]>> = {
  bosque: [(casa, en) => { const r = new Rebano(); return [...Array.from({ length: 5 }, (_, i) => ({ nombre: 'Oveja', l: new Oveja(en(2.4, i), casa, r, i), f: f(new FiguraOveja(i)), radio: 0.55 })), { nombre: 'Perro pastor', l: new Pastor(en(3.6, 6), casa, r), f: f(new FiguraPastor()), radio: 0.5 }]; }],
  voltaje: [(casa) => [{ nombre: 'Robot limpiador', l: new Robot(casa, casa), f: f(new FiguraRobot()) }]],
  canon: [(casa, en) => [0, 1].map((i) => ({ nombre: 'Lagarto', l: new Lagarto(en(i * 4, i), casa), f: f(new FiguraLagarto()), radio: 0.35 }))],
  selva: [(casa, en) => [0, 1].map((i) => ({ nombre: 'Mono', l: new Mono(en(i * 3, i), casa), f: f(new FiguraMono()) }))],
  noche: [(casa) => [{ nombre: 'Gato negro', l: new Gato(casa, casa), f: f(new FiguraGato()), radio: 0.4 }], (casa, _, c) => { const p = perchas(c, casa); return [{ nombre: 'Búho', l: new Buho(p[0] ?? casa, casa, p.length ? p : [casa]), f: f(new FiguraBuho()) }]; }],
  escarcha: [(casa) => [{ nombre: 'Zorro blanco', l: new Zorro(casa, casa), f: f(new FiguraZorro()) }]],
  palmares: [(casa, en) => [0, 1, 2, 3].map((i) => ({ nombre: 'Cangrejo', l: new Cangrejo(en(i * 1.1, i), casa), f: f(new FiguraCangrejo()), radio: 0.3 })), (casa) => [{ nombre: 'Tortuga', l: new Tortuga(casa, casa), f: f(new FiguraTortuga()) }]],
  tinta: [(casa) => [{ nombre: 'Perro dibujado', l: new Garabato(casa, casa), f: f(new FiguraGarabato()) }]],
  hongos: [(casa) => [{ nombre: 'Caracol gigante', l: new Caracol(casa, casa), f: f(new FiguraCaracol()), radio: 0.8 }]],
  prisma: [(casa) => [{ nombre: 'Mariposas de luz', l: new Nube(casa, casa), f: f(new FiguraNube()) }]],
  cerezos: [(casa) => [{ nombre: 'Ciervito', l: new Ciervito(casa, casa), f: f(new FiguraCiervito()) }], (casa, en) => { const par: Pareja = { vuela: false, t: 0, de: casa, a: casa }; return [0, 1].map((i) => ({ nombre: 'Grulla', l: new Grulla(en(1 + i, i), casa, par, i), f: f(new FiguraGrulla()) })); }],
  volcan: [(casa) => [{ nombre: 'Salamandra', l: new Salamandra(casa, casa), f: f(new FiguraSalamandra()) }]],
};
const FICHAS: [id: string, nombre: string, detalle: string, pista: string, figura: () => { objeto: Object3D }][] = [
  ['perro-pastor', 'Perro pastor', 'Se planta entre vos y sus ovejas. Quedate tranquilo y viene a saludar.', 'Cuida un rebaño en los campos de Alta Corona.', () => new FiguraPastor()],
  ['robot-limpiador', 'Robot limpiador', 'Te mira de arriba abajo y después va barriendo por donde pisaste. Si corrés, se cierra.', 'Barre solo, lejos de las torres de Voltaje.', () => new FiguraRobot()],
  ['lagarto', 'Lagarto', 'Hace flexiones para que sepas de quién es la piedra. Agachado se deja mirar de cerca.', 'Toma sol en el Cañón Rojo.', () => new FiguraLagarto()],
  ['mono', 'Mono', 'Hace todo lo que hacés vos. Probá saltar, o agacharte.', 'Anda por la Selva Honda, con ganas de jugar.', () => new FiguraMono()],
  ['gato-negro', 'Gato negro', 'Se acerca sólo cuando no lo mirás. Date vuelta un ratito.', 'Anda por Noche Larga. Mirá para otro lado.', () => new FiguraGato()],
  ['buho', 'Búho', 'Te sigue con la cabeza sin mover el cuerpo. Si te arrimás mucho, se muda de rama.', 'En Noche Larga, fijate en la punta de los árboles.', () => new FiguraBuho()],
  ['zorro-blanco', 'Zorro blanco', 'Se tira de cabeza a la nieve y asoma en otro lado, a ver si seguís ahí.', 'Corre por la nieve de Escarcha.', () => new FiguraZorro()],
  ['cangrejo', 'Cangrejo', 'Camina de costado y levanta las pinzas. Si no le hacés caso, se entierra.', 'En la arena de los Palmares, siempre de a varios.', () => new FiguraCangrejo()],
  ['tortuga', 'Tortuga', 'Se guarda en el caparazón. Agachate y esperá: sale despacito.', 'Va sin apuro por la arena de los Palmares.', () => new FiguraTortuga()],
  ['perro-dibujado', 'Perro dibujado', 'Es de papel. Cuando se pone de canto casi no se lo ve; si te quedás quieto, vuelve.', 'Alguien lo dibujó en Tinta y lo dejó suelto.', () => new FiguraGarabato()],
  ['caracol', 'Caracol gigante', 'Estira los ojos para verte y se le enciende el caparazón. Si lo acariciás, suena.', 'Vive en Umbría y no le tiene miedo a nada.', () => new FiguraCaracol()],
  ['mariposa-luz', 'Mariposas de luz', 'Si te quedás quieto, te rodean. Si corrés, se desparraman.', 'Vuelan juntas entre los cristales de Prisma.', () => new FiguraNube()],
  ['ciervito', 'Ciervito', 'Te hace una reverencia. Agachate para devolvérsela y se acerca.', 'Pasta en el Valle Cerezo, y es muy educado.', () => new FiguraCiervito()],
  ['grulla', 'Grulla', 'Van de a dos y bailan entre ellas. Si te acercás de golpe, levantan vuelo juntas.', 'De a dos, en los prados del Valle Cerezo.', () => new FiguraGrulla()],
  ['salamandra', 'Salamandra', 'Se le prende el lomo cuando desconfía. Quedate quieto y se apaga.', 'Vive sobre la ceniza de Tierra Brasa.', () => new FiguraSalamandra()],
];
type Nota = [tono: number, hasta: number, dura: number, demora: number, onda?: OscillatorType];
const varias = (k: number, cada: number, g: (i: number) => Nota): Nota[] => Array.from({ length: k }, (_, i) => { const n = g(i); return [n[0], n[1], n[2], n[3] + i * cada, n[4]]; });
/** Cómo suena cada cosa, y qué tan fuerte. */
const VOZ: Record<Suceso, [number, Nota[]]> = {
  bala: [0.06, varias(6, 0.055, (i) => [430 - i * 9, 390 - i * 9, 0.06, 0, 'sawtooth'])], ladra: [0.09, [[420, 210, 0.09, 0, 'sawtooth'], [450, 220, 0.1, 0.17, 'sawtooth']]], contento: [0.05, [[620, 880, 0.12, 0], [700, 980, 0.14, 0.16]]],
  escanea: [0.035, [[660, 1320, 0.22, 0, 'square'], [990, 990, 0.08, 0.3, 'square'], [1320, 1320, 0.1, 0.42, 'square']]], cierra: [0.05, [[880, 220, 0.18, 0, 'square'], [120, 70, 0.12, 0.2, 'square']]], abre: [0.035, [[330, 660, 0.14, 0, 'square'], [880, 880, 0.07, 0.18, 'square']]],
  asusta: [0.035, [[900, 1500, 0.09, 0]]], polvo: [0, []], imita: [0.05, [[700, 1150, 0.09, 0], [820, 1300, 0.1, 0.13]]], ronronea: [0.05, varias(12, 0.085, () => [52, 47, 0.06, 0, 'triangle'])], ulula: [0.09, [[410, 380, 0.24, 0], [380, 330, 0.6, 0.36]]],
  vuela: [0.05, varias(5, 0.13, () => [190, 90, 0.09, 0, 'triangle'])], zambulle: [0.09, [[520, 120, 0.2, 0, 'triangle'], [220, 80, 0.18, 0.05, 'triangle']]], asoma: [0.05, [[240, 620, 0.12, 0, 'triangle']]], entierra: [0.04, varias(6, 0.05, () => [900, 400, 0.03, 0, 'triangle'])], guarda: [0.05, [[260, 130, 0.12, 0, 'triangle'], [180, 110, 0.1, 0.14, 'triangle']]],
  canto: [0.03, [[1400, 500, 0.1, 0, 'sawtooth']]], brilla: [0.04, [[392, 392, 0.8, 0], [587, 587, 0.9, 0.18], [784, 784, 1.1, 0.36]]], rodea: [0.03, [[1175, 1175, 0.6, 0], [1568, 1568, 0.7, 0.12], [1976, 1976, 0.9, 0.24]]], saluda: [0.04, [[523, 523, 0.4, 0], [440, 440, 0.6, 0.22]]], arde: [0.07, [[90, 260, 0.35, 0, 'sawtooth'], [700, 200, 0.05, 0.15, 'square']]], chispa: [0.015, [[1200, 300, 0.03, 0, 'square']]],
};
const oir = (d: number, s: Suceso): void => { const [volumen, notas] = VOZ[s], v = volumen / (1 + d / 7); if (v > 0.003) for (const [tono, hasta, dura, demora, onda = 'sine'] of notas) sonar({ tono, hasta, dura, demora, onda, volumen: v }); };
/** Lo que salta del piso: color de arriba y del costado, y cuánto. */
const SALTA: Partial<Record<Suceso, [`#${string}`, `#${string}`, number]>> = { polvo: ['#d98a52', '#b4552f', 3], zambulle: ['#ffffff', '#d5e4f0', 24], asoma: ['#ffffff', '#d5e4f0', 14], entierra: ['#f0e2bc', '#d9c594', 12], chispa: ['#ffb43a', '#ff5a1a', 3], arde: ['#ffb43a', '#ff5a1a', 8] };

interface Animal { nombre: string; l: Vivo; f: Fig; blanco: Golpeable; charla: Interactuable }
interface Grupo { casa: Vec3; animales: Animal[]; seVa: boolean }

/** Los animales de cada dominio del Mundo Cosido. Aparecen lejos de las ciudades, cada uno con su manera de recibir a quien se acerca. No se guarda nada: cada lugar tiene siempre los mismos. */
export default {
  id: 'manada',
  requiere: ['base', 'cosido', 'silvestre'],
  instalar(r) {
    let suelos: Suelos | null = null, grupos = new Map<string, Grupo>(), casas = new Map<string, { casa: Vec3; nace: Nace } | null>(), campo: Campo | null = null, libre: (x: number, z: number) => boolean = () => true, mirar = 0;
    let visita: Visita = { pos: [0, 0, 0], mirada: [0, 0, 1], vel: [0, 0, 0], rapidez: 0, agachado: false, enSuelo: true };
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined));

    /** Quién vive en ese cuadrado, si vive alguien. */
    const vecino = (j: Juego, a: number, b: number): { casa: Vec3; nace: Nace } | null => {
      if (hash2(a, b, j.semilla + 900) * 100 > HAY) return null;
      for (let k = 0; k < 6; k++) {
        const x = Math.floor((a + 0.15 + hash2(a, b, j.semilla + 901 + k) * 0.7) * CUADRO), z = Math.floor((b + 0.15 + hash2(a, b, j.semilla + 931 + k) * 0.7) * CUADRO), q = suelo(j.mundo, suelos!, x, z), l = q && VIVEN[q.bioma];
        if (l && libre(x, z)) return { casa: [x + 0.5, q.y + 1, z + 0.5], nace: l[Math.floor(hash2(a, b, j.semilla + 961) * l.length)]! };
      }
      return null;
    };
    const mimar = (j: Juego, { nombre, l }: Animal): void => {
      const [x, y, z] = l.centro;
      j.render.particulas.estallar([x - 0.5, y, z - 0.5], { arriba: '#ff9f9a', lado: '#ffd9cf' }, 9);
      if (l instanceof Caracol) { l.toque = 1; [392, 494, 587, 784, 988].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.05, demora: i * 0.11 })); return; }
      if (nombre === 'Robot limpiador') return oir(0, 'abre');
      oir(0, nombre === 'Oveja' ? 'bala' : nombre === 'Gato negro' ? 'ronronea' : 'contento');
    };
    const poblar = (j: Juego, clave: string, casa: Vec3, nace: Nace): void => {
      const c = campo!, en = (d: number, i: number): Vec3 => { const x = casa[0] + Math.cos(i * 2.4) * d, z = casa[2] + Math.sin(i * 2.4) * d, y = c.piso(Math.floor(x), Math.floor(z)); return y !== null && Math.abs(y - casa[1]) < 3 ? [x, y, z] : [...casa]; };
      const g: Grupo = { casa, seVa: false, animales: nace([...casa], en, c).map(({ nombre, l, f, radio = 0.45 }): Animal => {
        const a: Animal = {
          nombre, l, f,
          // Nadie los puede lastimar: hacen lo suyo y listo.
          blanco: { nombre, radio, centro: () => l.centro, alGolpear: () => { l.tocado(visita); oir(1, 'asusta'); } },
          charla: { nombre, rotulo: `Acariciar: ${nombre.toLowerCase()}`, gesto: 'acaricia', centro: () => l.centro, get radio() { return l.manso && !l.duerme ? radio : 0; }, alUsar: (juego) => mimar(juego, a) },
        };
        j.render.objetos.add(f.objeto); j.golpeables.add(a.blanco); if (!(l instanceof Nube)) j.interactuables.add(a.charla);
        return a;
      }) };
      grupos.set(clave, g);
    };
    const sacar = (j: Juego, a: Animal): void => { j.render.objetos.remove(a.f.objeto); j.golpeables.delete(a.blanco); j.interactuables.delete(a.charla); };

    r.ficha(...FICHAS.map(([id, nombre, detalle, pista, figura]): Ficha => ({ id, capitulo: 'Animales', nombre, detalle, pista, cosido: true, lejos: 13, figura: () => figura().objeto })));
    r.sistema({
      id: 'manada',
      iniciar() { grupos = new Map(); casas = new Map(); campo = null; mirar = 0; },
      actualizar(j, dt) {
        const t = cosido(j);
        if (!t) { if (campo) { for (const g of grupos.values()) for (const a of g.animales) sacar(j, a); grupos.clear(); campo = null; } return; }
        const { pos, vel, agachado, mirada, enSuelo } = j.jugador;
        if (!campo) { const s = (suelos ??= conocer(r)); libre = abierto(j, t, 30); campo = { mundo: j.mundo, piso: (x, z) => { const q = suelo(j.mundo, s, x, z); return q ? q.y + 1 : null; } }; }
        visita = { pos, vel, agachado, mirada, enSuelo, rapidez: Math.hypot(vel[0], vel[2]) };
        if ((mirar -= dt) <= 0) {
          mirar = 0.5;
          const n = Math.ceil(APARECE / CUADRO), a0 = Math.floor(pos[0] / CUADRO), b0 = Math.floor(pos[2] / CUADRO), cerca: [d: number, k: string, casa: Vec3, nace: Nace][] = [];
          for (let a = a0 - n; a <= a0 + n; a++) for (let b = b0 - n; b <= b0 + n; b++) {
            const k = `${a},${b}`;
            if (grupos.has(k)) continue;
            let h = casas.get(k);
            if (h === undefined) casas.set(k, (h = vecino(j, a, b)));
            const d = h ? Math.hypot(h.casa[0] - pos[0], h.casa[2] - pos[2]) : Infinity;
            if (h && d < APARECE && d > 14) cerca.push([d, k, h.casa, h.nace]);
          }
          // De a uno por vez, así nunca se arman varios en el mismo cuadro.
          const [mejor] = cerca.sort((p, q) => p[0] - q[0]);
          if (mejor && grupos.size < GRUPOS) poblar(j, mejor[1], mejor[2], mejor[3]);
          for (const g of grupos.values()) g.seVa = Math.hypot(g.casa[0] - pos[0], g.casa[2] - pos[2]) > OLVIDA;
        }
        const noche = j.esNoche;
        for (const [k, g] of grupos) {
          g.animales = g.animales.filter((a) => {
            const s = a.l.actualizar(campo!, visita, noche, dt), p = a.l.cuerpo.pos, d = Math.hypot(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]);
            if (s) {
              oir(d, s);
              const q = SALTA[s];
              if (q && d < 26) j.render.particulas.estallar([p[0] - 0.5, p[1] - 0.3, p[2] - 0.5], { arriba: q[0], lado: q[1] }, q[2]);
            }
            if (g.seVa || p[1] < 1) a.f.seVa = true;
            a.f.actualizar(a.l, dt);
            if (!a.f.termino) return true;
            sacar(j, a);
            return false;
          });
          if (!g.animales.length) grupos.delete(k);
        }
      },
    });
  },
} satisfies Paquete;
