import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import type { Habitante } from '../ciudades/vida';
import type { Ciudad } from '../ciudades/tipos';
import type { Cosido } from '../cosido/tejido';
import { pieCerca } from '../costurera/claro';
import { alcanzar } from '../pueblo/caminos';
import type { Mundo } from '../../motor/mundo';
import { LARGO_TREN, Pieza, puesto, Tren } from './dibujo';
import { acorde, type Historia, medio, type Mesa, type Opciones, plano, puestoDe } from './historia';
import { Caldera, enMorse, golpes, HECHA, LISTA, MENSAJE, PALABRAS, REVIENTA, SOSTENER, TABLA } from './reglas';
import { PIEZAS, VAGON } from './textos';

const SE_VE = 80, TOCA = 1.7, DEJA = 14;
/** Entre qué distancias de la plaza caen las piezas, y cuánto corrida está la marca del silbato. */
const CERCA = 42, LEJOS = 95, CORRIDA = 14;
/** La hora a la que pasa el tren, una vez por día, cuando ya se lo encontró. */
const PASA = 0.3;

/** Tres lugares a los que se llega caminando desde una puerta de la ciudad, lo más separados que se pueda. */
export function repartir(m: Mundo, c: Ciudad, esDeAca: (x: number, z: number) => boolean): Vec3[] {
  const puerta = pieCerca(m, c.puertas[0] ?? c.centro) ?? c.centro, todos = alcanzar(m, puerta, 45_000).lugares;
  const sirve = (de: number) => todos.filter((p, i) => i % 7 === 0 && plano(p, c.centro) > de && plano(p, c.centro) < LEJOS && esDeAca(p[0], p[2]) && !m.liquido(...p) && m.cima(p[0], p[2]) <= p[1]);
  const l = [CERCA, 24, 0].map(sirve).find((x) => x.length >= 3) ?? [];
  const elegidos: Vec3[] = [];
  while (elegidos.length < 3 && l.length) {
    const lejos = (p: Vec3) => Math.min(plano(p, c.centro), ...elegidos.map((q) => plano(p, q)));
    elegidos.push(l.reduce((a, b) => (lejos(b) > lejos(a) ? b : a)));
  }
  return elegidos.length === 3 ? elegidos : [0, 1, 2].map((i) => pieCerca(m, c.puertas[i % Math.max(1, c.puertas.length)] ?? c.centro) ?? c.centro);
}
/** Dónde se paran el cajón y la válvula, al lado de la máquina: juntos, pero no encimados. */
export function lugares(m: Mundo, corazon: Readonly<Vec3>): [Vec3, Vec3] | null {
  const de = pieCerca(m, corazon);
  if (!de) return null;
  const l = alcanzar(m, de, 90).lugares.filter((p) => p[1] === de[1] && plano(p, de) < 6);
  for (const a of l) for (const b of l) { const d = plano(a, b); if (d >= 2 && d <= 3.2 && plano(a, de) >= 1 && plano(b, de) >= 1) return [a, b]; }
  return null;
}

/** Un mensaje, tres piezas, una caldera y un tren que viene de lejos. */
export class Canon implements Historia {
  private piezas: { i: number; p: Pieza }[] = [];
  private maquina: { objetos: { removeFromParent(): unknown }[]; charlas: Interactuable[]; carbon: Vec3 } | null = null;
  private caldera: Caldera | null = null;
  private tren: { t: Tren; charla: Interactuable | null; sigue: boolean } | null = null;
  private suena = 0;
  private silba = 0;
  private hora = 0;
  private sinLugar = false;
  constructor(private m: Mesa) {}
  empieza(): void { const g = this.m.g(); g.piezas = []; g.halladas = []; g.presion = false; }
  private quedan(): number[] { const g = this.m.g(); return g.piezas.length ? [0, 1, 2].filter((i) => !g.halladas.includes(i)) : []; }
  private corazon(j: Juego): Vec3 | null { const c = this.m.ciudad(j, 'canon'); return c ? c.lugares.corazon?.[0] ?? c.centro : null; }
  meta(j: Juego) {
    const g = this.m.g(), p = g.pasos.canon, c = this.m.ciudad(j, 'canon');
    if (p === 1) { const pos = puestoDe(c, g.gente.canon[0]); return pos ? { nombre: 'El telégrafo', detalle: 'Hay un mensaje que se repite', pos } : null; }
    if (p === 2) {
      const i = this.quedan()[0];
      if (i === undefined) return null;
      const q = g.piezas[i]!;
      // El silbato no se marca justo: se lo encuentra de oído.
      return { ...PIEZAS[i]!, pos: i === 2 ? [q[0] + (j.semilla % 2 ? CORRIDA : -CORRIDA), q[1], q[2] + CORRIDA / 2] as Vec3 : q };
    }
    const pos = p === 3 ? this.corazon(j) : null;
    return pos ? { nombre: 'La máquina de la plaza', detalle: g.presion ? 'Llegó el tren: mirá adentro' : 'Echale carbón y cuidá la presión', pos } : null;
  }
  van(): string { const g = this.m.g(), p = g.pasos.canon; return p === 1 ? 'en el telégrafo' : p === 2 ? `${g.halladas.length} de 3 piezas` : p === 3 ? (g.presion ? 'mirá adentro del vagón' : 'en la plaza') : 'en la estación'; }
  private escuchar(j: Juego, nombre: string, oficio: string): void {
    const suena = (): void => golpes(MENSAJE).forEach(({ en, dura }) => sonar({ tono: 720, dura: dura + 0.03, onda: 'square', volumen: 0.035, demora: en }));
    const mostrar = (antes: string): void => {
      suena();
      this.m.decir(j, 'canon', nombre, oficio, [antes, enMorse(MENSAJE), `En la pared está la tabla:  ${TABLA}`, '«Es una sola palabra, y no para. ¿Vos qué leés?»'], [...PALABRAS.map((p) => ({ texto: p, accion: () => contestar(p) })), { texto: 'Lo sigo pensando' }]);
    };
    const contestar = (p: string): void => {
      if (p !== MENSAJE) { sonar({ tono: 220, hasta: 160, dura: 0.3, onda: 'triangle', volumen: 0.09 }); return mostrar(`«${p}» sería  ${enMorse(p)}  y no es lo que suena. Otra vez.`); }
      if (this.m.g().pasos.canon === 1) this.empezarBusqueda(j);
      this.m.decir(j, 'canon', nombre, oficio, ['«VIENE. Viene… ¡El tren viene! Pero en la bruma no encuentra la estación.»', '«Hay que prender la máquina de la plaza y hacerla silbar. Le faltan tres piezas: se las llevó un vendaval. La biela y la válvula te las marco. El silbato vas a tener que oírlo.»'], [{ texto: 'Las traigo' }]);
    };
    mostrar('El aparato golpetea solo, siempre lo mismo:');
  }
  private empezarBusqueda(j: Juego): void { this.reponer(j); this.m.avanza(j, 'canon', 2); }
  private reponer(j: Juego): void {
    const g = this.m.g(), c = this.m.ciudad(j, 'canon'), t = j.datos.cosido as Cosido | undefined;
    if (c) { g.piezas = repartir(j.mundo, c, (x, z) => t?.dominioEn(x, z)?.id === 'canon'); g.halladas = []; }
  }
  persona(j: Juego, h: Habitante): Opciones { const g = this.m.g(); return g.pasos.canon === 1 && g.gente.canon[0] === h.rol.id ? [{ texto: 'Escuchar el mensaje', accion: () => this.escuchar(j, h.nombre, h.rol.oficio) }] : []; }
  senor(j: Juego, nombre: string): Opciones { const g = this.m.g(); return g.pasos.canon === 1 && !g.gente.canon.length ? [{ texto: 'Escuchar el mensaje', accion: () => this.escuchar(j, nombre, 'el telégrafo') }] : []; }

  /* ---- Las piezas ---- */
  private buscar(j: Juego, dt: number): void {
    const g = this.m.g(), p = j.jugador.pos;
    if (g.piezas.length < 3) { this.reponer(j); this.m.anota(j, 'canon'); }
    const estan = this.quedan().filter((i) => plano(medio(g.piezas[i]!), p) < SE_VE);
    this.piezas = this.piezas.filter((x) => estan.includes(x.i) || (x.p.objeto.removeFromParent(), false));
    for (const i of estan) if (!this.piezas.some((x) => x.i === i)) { const q = new Pieza(g.piezas[i]!, i); j.render.objetos.add(q.objeto); this.piezas.push({ i, p: q }); }
    for (const x of this.piezas) x.p.actualizar(dt);
    if (estan.includes(2) && (this.suena -= dt) <= 0) {
      // Más cerca, más seguido y más agudo.
      const d = plano(medio(g.piezas[2]!), p), k = 1 - Math.min(1, d / 55);
      this.suena = 2.6 - k * 2;
      if (k > 0) sonar({ tono: 700 + k * 700, hasta: 760 + k * 820, dura: 0.16, onda: 'sine', volumen: 0.015 + k * 0.06 });
    }
    const i = estan.find((n) => { const q = g.piezas[n]!; return plano(medio(q), p) < TOCA && Math.abs(q[1] - p[1]) < 2.5; });
    if (i === undefined) return;
    g.halladas.push(i);
    j.render.particulas.estallar([...g.piezas[i]!] as Vec3, { arriba: '#d0a052', lado: '#b8693f' }, 26);
    acorde(523, 659, 784);
    const falta = 3 - g.halladas.length;
    j.avisar(`${PIEZAS[i]!.halla} ${falta ? `${falta === 1 ? 'Falta una' : `Faltan ${falta}`}.` : 'Están las tres: a la plaza.'}`, 5000);
    if (falta) this.m.anota(j, 'canon'); else this.m.avanza(j, 'canon', 3);
  }

  /* ---- La máquina ---- */
  private armar(j: Juego): void {
    const c = this.corazon(j), l = c && lugares(j.mundo, c);
    // Con la plaza toda construida no hay dónde: se prende igual, y el tren viene.
    if (!l) { if (!this.sinLugar) { this.sinLugar = true; this.listo(j); } return; }
    const [a, b] = l, charla = (pos: Vec3, nombre: string, rotulo: string, usar: (q: Juego) => void): Interactuable => ({ radio: 0.65, nombre, rotulo, centro: () => medio(pos, 0.7), alUsar: usar });
    const objetos = [puesto('carbon', a), puesto('valvula', b)], charlas = [
      charla(a, 'El carbón', 'Echar una palada', () => { this.caldera ??= new Caldera(); this.caldera.carbon(); sonar({ tono: 130, hasta: 80, dura: 0.18, onda: 'square', volumen: 0.06 }); }),
      charla(b, 'La válvula', 'Soltar vapor', (q) => { if (!this.caldera) return q.avisar('Todavía no hay presión. Primero, carbón.', 2500); this.caldera.valvula(); sonar({ tono: 1800, hasta: 900, dura: 0.4, onda: 'sawtooth', volumen: 0.025 }); q.render.particulas.estallar([b[0], b[1] + 1, b[2]], { arriba: '#ffffff', lado: '#dfe6ee' }, 14); }),
    ];
    for (const o of objetos) j.render.objetos.add(o);
    for (const x of charlas) j.interactuables.add(x);
    this.maquina = { objetos, charlas, carbon: a };
  }
  private desarmar(j: Juego): void {
    if (!this.maquina) return;
    for (const o of this.maquina.objetos) o.removeFromParent();
    for (const x of this.maquina.charlas) j.interactuables.delete(x);
    this.maquina = null; this.caldera = null; this.m.tarjeta(null);
  }
  private listo(j: Juego): void {
    this.desarmar(j);
    this.m.g().presion = true;
    this.silbar();
    this.m.anota(j, 'canon');
    j.avisar('La máquina silbó, y desde la bruma le contestaron. ¡Mirá para la entrada!', 7000);
    this.llamar(j, true);
  }
  private silbar(): void { for (const tono of [622, 740, 932]) sonar({ tono, hasta: tono * 1.02, dura: 1.6, onda: 'triangle', volumen: 0.05 }); }
  private sostener(j: Juego, dt: number): void {
    const q = this.caldera, m = this.maquina!;
    if (!q) return;
    if (plano(medio(m.carbon), j.jugador.pos) > DEJA) { this.caldera = null; this.m.tarjeta(null); return j.avisar('La máquina se quedó sin nadie y se enfrió. Se puede volver a prender.', 4000); }
    const pasa = q.pasar(dt);
    if (pasa === 'salta') { sonar({ tono: 90, hasta: 45, dura: 0.6, onda: 'sawtooth', volumen: 0.12 }); j.avisar('¡Demasiada presión! Saltó la válvula y se fue casi todo el vapor.', 3000); } else if (pasa) sonar({ tono: 110, dura: 0.12, onda: 'square', volumen: 0.05 });
    const e = q.estado;
    this.m.tarjeta({ titulo: e === 'poca' ? 'Poca presión: carbón' : e === 'mucha' ? 'Mucha presión: soltá vapor' : 'Justo: sostenela', grande: `${Math.floor(q.bien)} de ${SOSTENER} s`, parte: q.presion / REVIENTA, apura: e !== 'justa' });
    if (q.lista) this.listo(j);
  }

  /* ---- El tren ---- */
  /** Entra por la puerta más pareja con la plaza. Si no `para`, cruza y se va. */
  private llamar(j: Juego, para: boolean): void {
    const c = this.m.ciudad(j, 'canon');
    if (!c || this.tren) return;
    const p = [...c.puertas].sort((a, b) => plano(a, c.centro) - plano(b, c.centro))[0] ?? c.centro, d = Math.max(1, plano(p, c.centro)), u = [(p[0] - c.centro[0]) / d, (p[2] - c.centro[2]) / d] as const;
    const en = (k: number): Vec3 => [c.centro[0] + 0.5 + u[0] * k, c.centro[1], c.centro[2] + 0.5 + u[1] * k], t = new Tren(en(d + 38), en(para ? 9 : -d - 30), para ? 9 : 11, para);
    j.render.objetos.add(t.objeto);
    this.tren = { t, charla: null, sigue: para };
    if (!para) this.silbar();
  }
  private sacar(j: Juego): void { if (!this.tren) return; if (this.tren.charla) j.interactuables.delete(this.tren.charla); this.tren.t.liberar(); this.tren = null; }
  private andar(j: Juego, dt: number): void {
    const x = this.tren!, g = this.m.g(), [a, b, c] = x.t.pos;
    x.t.actualizar(dt);
    if (!x.t.llego && (this.silba -= dt) <= 0) { this.silba = 0.32; sonar({ tono: 95, hasta: 60, dura: 0.12, onda: 'square', volumen: 0.04 }); j.render.particulas.estallar([a - 0.5, b + 3.4, c - 0.5], { arriba: '#ffffff', lado: '#c9d3de' }, 5); }
    if (!x.t.llego) return;
    if (!x.sigue) return this.sacar(j);
    if (!x.charla) {
      this.silbar();
      x.charla = { radio: 1.9, nombre: 'El tren que nunca llegó', rotulo: 'Mirar adentro', centro: () => [a, b + 1.7, c], alUsar: (q) => {
        if (g.pasos.canon !== 3) return;
        this.m.avanza(q, 'canon', LISTA);
        j.interactuables.delete(x.charla!);
        this.m.decir(q, 'canon', 'El tren que nunca llegó', 'un tren de humo', VAGON, [{ texto: 'Dejar la gorra donde está', accion: () => { q.avisar('El tren se fue deshaciendo de a poco, como quien ya puede irse a dormir.', 5000); } }]);
      } };
      j.interactuables.add(x.charla);
    }
    if (g.pasos.canon > 3 && j.estado === 'juego') { for (let k = 0; k < LARGO_TREN; k += 2) j.render.particulas.estallar([a - 0.5, b + 1.5, c - 0.5], { arriba: '#ffffff', lado: '#c9d3de' }, 8); this.sacar(j); }
  }
  actualizar(j: Juego, dt: number): void {
    const g = this.m.g(), p = g.pasos.canon, c = this.corazon(j), cerca = !!c && plano(medio(c), j.jugador.pos) < SE_VE, antes = this.hora;
    this.hora = j.hora;
    if (p === 2) this.buscar(j, dt); else if (this.piezas.length) { for (const x of this.piezas) x.p.objeto.removeFromParent(); this.piezas = []; }
    if (p === 3 && cerca) {
      if (g.presion) { this.desarmar(j); this.llamar(j, true); }
      else { if (!this.maquina) this.armar(j); if (this.maquina) this.sostener(j, dt); }
    } else this.desarmar(j);
    // Terminada la historia, el tren pasa una vez por día.
    if (p === HECHA && cerca && antes < PASA && j.hora >= PASA && j.hora - antes < 0.05) this.llamar(j, false);
    if (this.tren) { if (cerca) this.andar(j, dt); else this.sacar(j); }
  }
  olvidar(): void { this.piezas = []; this.maquina = null; this.caldera = null; this.tren = null; this.hora = 1; this.sinLugar = false; }
}
