import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import type { Luz } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Color, Dialogo, Lugar, Nota, Vec3 } from '../../motor/tipos';
import { materialModelo } from '../../render/materiales';
import { LLAVES } from '../ciudades/vispera/historia';
import type { Maravilla } from '../confines/maravillas';
import { barraDeJefe } from '../estructuras/barra';
import { Llama } from '../estructuras/llamas';
import type { Personaje } from '../habitantes/personajes';
import { Persona } from '../habitantes/persona';
import { idDe, VARITAS } from './legendarias';
import { DANO, Mago, NOMBRE, SE_FUE, VIDA } from './mago';
import { brillo, llamarada, varita } from './modelos';
import { DE_FAROS, type Magia } from './reglas';
import type { Chispa } from './vuelo';

/** Hechizos de ciudades que hacen falta, además de los cinco faros, para que el Círculo conteste. */
export const PIDE = 4;
/** Metros al centro para llamar, los que quema un círculo de fuego, y segundos que avisa. */
const LLAMA_DESDE = 5, QUEMA = 1.25, CHISPEA = 1.2, FUEGO = 4;
const ROSA = '#ff9ad0', DORADO = '#ffe3a6';
/** Experiencia por ganarle al mago la primera vez, y por prender la Sexta Llama. */
const PUNTOS_MAGO = 60, PUNTOS_LLAMA = 80;
export interface Guardado { /** Se le ganó al mago alguna vez. */ vencido: boolean; /** La Sexta Llama está prendida en este archipiélago. */ arde: boolean; /** Ya se avisó que las piedras contestan. */ sabe: boolean }
export const nuevo = (): Guardado => ({ vencido: false, arde: false, sabe: false });
export const leer = (d: unknown): Guardado => { const x = (d ?? {}) as Partial<Guardado>; return { vencido: x.vencido === true, arde: x.arde === true, sabe: x.sabe === true }; };

const ASPECTO: Personaje = { id: 'mago-circulo', nombre: NOMBRE, bioma: '', ropa: '#2f2a44', piel: '#c99a7a', pelo: '#ece8f4', cejas: 1.5, marca: 'cicatriz', ojos: '#d0479a', pinta: 'tapado', llama: ROSA, voz: 150, techo: '', misiones: [], despedida: [] };
/** El mago, su varita, que flota, y las piedras que le quedan dando vueltas. */
export class Figura {
  readonly objeto = new THREE.Group();
  private persona = new Persona(ASPECTO);
  private vara = new THREE.Mesh(varita(VARITAS.find((v) => v.id === 'circulo')), materialModelo({ vertexColors: true }, 0.5));
  private luz = brillo(0.1, ROSA);
  private piedras = Array.from({ length: 3 }, () => new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), new THREE.MeshLambertMaterial({ color: '#6f7480' })));
  private seg = 0;
  constructor() { this.objeto.name = 'mago-circulo'; this.objeto.add(this.persona.objeto, this.vara, this.luz, ...this.piedras); }
  actualizar(dt: number, m: Mago, ojos: Readonly<Vec3>): void {
    this.seg += dt;
    const { pos } = m, sube = m.vida ? 0.18 + Math.sin(this.seg * 2) * 0.06 : 0;
    this.objeto.position.set(pos[0], pos[1] + sube, pos[2]);
    this.objeto.rotation.y = Math.atan2(ojos[0] - pos[0], ojos[2] - pos[2]);
    this.persona.animar(m.puede ? dt : 0, 0, 0, m.carga > 0);
    this.persona.llevarFarol(false);
    this.persona.hacer(m.carga > 0 ? 'conjura' : this.persona.porte, m.puede ? dt : 0);
    this.vara.position.set(-0.45, 1.15 + (m.carga > 0 ? 0.35 : 0), 0.25);
    this.vara.rotation.x = m.carga > 0 ? 0.5 : 0.15;
    // La luz que junta es el aviso: crece hasta que tira.
    this.luz.visible = m.carga > 0;
    this.luz.position.set(-0.45, 1.95, 0.45);
    this.luz.scale.setScalar(0.5 + (0.8 - Math.min(0.8, m.carga)) * 1.2);
    this.piedras.forEach((p, i) => { const a = this.seg * 1.6 + (i / 3) * Math.PI * 2; p.visible = m.vida > 0 && i < 3 - m.fase; p.position.set(Math.cos(a) * 0.85, 1.2 + Math.sin(this.seg * 2 + i) * 0.15, Math.sin(a) * 0.85); p.rotation.set(a, a * 0.7, 0); });
  }
  liberar(): void { this.objeto.removeFromParent(); this.objeto.traverse((o) => { const x = o as THREE.Mesh; x.geometry?.dispose(); }); }
}

/** El Círculo de Piedras: ahí se pelea con quien lo levantó, y ahí se prende la Sexta Llama. */
export class Circulo {
  g = nuevo();
  centro: Vec3 | null = null;
  private pelea: { m: Mago; figura: Figura; mallas: Map<Chispa, THREE.Mesh>; fuegos: Llama[]; luz: Luz } | null = null;
  private saluda: { m: Mago; figura: Figura; queda: number } | null = null;
  private fuego: { malla: THREE.Mesh; haz: THREE.Mesh; luz: Luz } | null = null;
  private aviso = 0;
  private seg = 0;
  private motas = 0;

  constructor(private magia: () => Magia, private polvo: (j: Juego, p: Vec3, color: Color, n: number) => void) {}
  get peleando(): boolean { return !!this.pelea; }
  /** Ya sabe lo que hace falta para que las piedras contesten. */
  get listo(): boolean { const m = this.magia(); return m.faros >= DE_FAROS.length && m.deCiudades >= PIDE; }
  private lleva(j: Juego): boolean { return j.registro.existe(LLAVES) && j.inventario.cuenta(j.registro.num(LLAVES)) > 0; }
  cerca(j: Juego, metros: number): boolean { const { pos } = j.jugador, c = this.centro; return !!c && !j.dimension && Math.hypot(c[0] + 0.5 - pos[0], c[2] + 0.5 - pos[2]) < metros && Math.abs(c[1] - pos[1]) < 8; }
  /** Metros a la Sexta Llama, si acá está prendida. */
  llama(j: Juego): number { const { pos } = j.jugador, c = this.centro; return this.g.arde && c && !j.dimension ? Math.hypot(c[0] + 0.5 - pos[0], c[1] - pos[1], c[2] + 0.5 - pos[2]) : Infinity; }

  /** Alguien hizo Luz. Devuelve true si las piedras contestaron. */
  llamar(j: Juego): boolean {
    if (this.pelea || !this.cerca(j, LLAMA_DESDE)) return false;
    if (!this.listo) { j.avisar(`Las piedras zumban y se callan. Piden la luz de los cinco faros y ${PIDE} hechizos de las ciudades.`, 5000); return false; }
    if (!j.esNoche) { j.avisar('Las piedras se entibian. De día no pasa nada más: probá de noche.', 4000); return false; }
    if (this.g.vencido && !this.g.arde && this.lleva(j)) { this.prender(j); return true; }
    const decir = (parrafos: string[], si: string) => j.hablar({ nombre: NOMBRE, color: ROSA, parrafos, opciones: [{ texto: 'Todavía no' }, { texto: si, accion: () => this.empezar(j) }] });
    if (this.g.vencido) decir(['«Volviste a hacer luz. ¿Otra vez? A mi edad se agradece la compañía».', ...(this.g.arde ? [] : ['«Si buscás la otra llama, traé las llaves de Serena. Sin ellas, esto es una mesa con un farol».'])], '¡Otra vez!');
    else decir([
      'La luz sube por las piedras, una por una. En la última hay alguien sentado, como si hubiera estado siempre.',
      '«Yo las paré. Nadie se acuerda para qué, y nadie preguntó nunca. Vos hiciste luz, que es una manera de preguntar».',
      '«A mí el acero me atraviesa. Mostrame qué aprendiste en esas ciudades. Cuando junte luz en la varita, corréte; y si el piso se pone rojo, no te quedes a mirar».',
    ], '¡En guardia!');
    return true;
  }

  /* ---- La pelea ---- */
  empezar(j: Juego): void {
    if (this.pelea || !this.centro) return;
    if (j.jugador.montura) return j.avisar('Bajate primero.', 2000);
    this.soltarSaludo();
    const mallas = new Map<Chispa, THREE.Mesh>(), figura = new Figura(), fuegos: Llama[] = [], { objetos } = j.render;
    const sacar = (q: Chispa) => { const x = mallas.get(q); if (x) { x.removeFromParent(); x.traverse((o) => { const y = o as THREE.Mesh; y.geometry.dispose(); (y.material as THREE.Material).dispose(); }); } mallas.delete(q); };
    const m = new Mago(j.mundo, this.centro, j.jugador.pos, {
      chispa: (q) => { const x = brillo(0.13, ROSA); x.position.set(...q.pos); objetos.add(x); mallas.set(q, x); sonar({ tono: 650, hasta: 1200, dura: 0.15, onda: 'triangle', volumen: 0.07 }); },
      borra: (q) => { sacar(q); this.polvo(j, q.pos, ROSA, 8); },
      carga: (p) => { this.polvo(j, p, ROSA, 14); sonar({ tono: 280, hasta: 950, dura: 0.75, onda: 'sine', volumen: 0.08 }); },
      salta: (de, a) => { this.polvo(j, [de[0], de[1] + 1, de[2]], ROSA, 26); this.polvo(j, [a[0], a[1] + 1, a[2]], ROSA, 26); sonar({ tono: 1500, hasta: 500, dura: 0.2, onda: 'sine', volumen: 0.07 }); },
      toca: (p) => { this.polvo(j, p, DORADO, 16); sonar({ tono: 880, hasta: 1250, dura: 0.15, onda: 'triangle', volumen: 0.08 }); },
      rebota: () => { if (this.aviso > 0) return; this.aviso = 4; sonar({ tono: 1900, hasta: 1500, dura: 0.1, onda: 'triangle', volumen: 0.05 }); j.avisar('Lo atraviesa como si fuera humo. Sólo lo toca la magia.', 2500); },
      cae: (f) => { this.polvo(j, m.blanco.centro(), '#8b909c', 34); sonar({ tono: 110, hasta: 40, dura: 0.8, onda: 'sawtooth', volumen: 0.1 }); j.avisar(f === 1 ? 'Se le cae una piedra. «Ah, eso no lo enseñaban en mis tiempos». Cuidado con el piso.' : 'Le queda una sola piedra. «Bien. Ahora en serio».', 4500); },
      brasas: (n) => {
        const [x, y, z] = j.jugador.pos, piso = (a: number, b: number) => { let h = Math.floor(y + 1.5); while (h > y - 5 && !j.mundo.solido(Math.floor(a), h - 1, Math.floor(b))) h--; return h; };
        for (let k = 0; k < n; k++) { const lejos = k ? 2.2 + Math.random() * 3 : 0, g = Math.random() * 6.28, a = x + Math.cos(g) * lejos, b = z + Math.sin(g) * lejos, q = new Llama([a, piso(a, b) + 0.14, b], CHISPEA + (k ? Math.random() * 0.4 : 0), QUEMA); fuegos.push(q); objetos.add(q.objeto); }
        sonar({ tono: 140, hasta: 420, dura: CHISPEA, onda: 'sawtooth', volumen: 0.05 });
      },
      hiere: (d) => { j.herir(DANO, 'Te venció el Mago del Círculo.', { empuje: [d[0] * 4, 2, d[2] * 4] }); },
    });
    // Vestido de noche y de noche: sin su propia luz no se lo ve.
    const luz: Luz = { pos: [...m.pos], color: [1, 0.72, 0.86], radio: 9 };
    objetos.add(figura.objeto);
    j.render.luces.add(luz);
    j.golpeables.add(m.blanco);
    this.pelea = { m, figura, mallas, fuegos, luz };
    this.polvo(j, m.blanco.centro(), ROSA, 40);
    [196, 233, 294, 392].forEach((tono, i) => sonar({ tono, dura: 0.9, onda: 'sawtooth', volumen: 0.04, demora: i * 0.14 }));
  }
  /** Termina la pelea. Quien perdió, o se fue, puede volver a llamarlo. */
  cortar(j: Juego): void {
    if (!this.pelea) return;
    const { m, figura, fuegos, luz } = this.pelea;
    j.render.luces.delete(luz);
    m.cortar();
    for (const q of fuegos) q.liberar();
    j.golpeables.delete(m.blanco);
    this.pelea = null;
    if (m.vida) figura.liberar(); else this.saluda = { m, figura, queda: 8 };
    barraDeJefe(null);
  }
  private soltarSaludo(): void { this.saluda?.figura.liberar(); this.saluda = null; }
  private ganar(j: Juego): void {
    const primera = !this.g.vencido, num = j.registro.num(idDe('circulo')), falta = !j.inventario.cuenta(num);
    this.cortar(j);
    this.g.vencido = true;
    this.magia().varitas.add('circulo');
    if (falta) j.inventario.sumar(num, 1);
    [262, 330, 392, 523, 659, 784, 1046].forEach((tono, i) => sonar({ tono, dura: 0.9, onda: 'triangle', volumen: 0.08, demora: 0.2 + i * 0.13 }));
    j.eventos.emitir('necesidad', { cual: 'diversion', puntos: 25, fuente: 'duelo' });
    if (primera) { j.eventos.emitir('experiencia', { puntos: PUNTOS_MAGO }); j.eventos.emitir('fama', { por: 'magia', puntos: 15, unica: 'mago-circulo' }); }
    const parrafos = primera ? [
      '«Basta, basta. Ya entendí qué estabas preguntando».',
      `Se sienta en el pasto y te alcanza su varita. ${VARITAS.find((v) => v.id === 'circulo')!.detalle}.`,
      this.lleva(j) ? '«Esas llaves las conozco. Serena estuvo acá, buscando otra luz: la dejó preparada y le faltaba con qué abrirla. Hacé luz otra vez, acá en el medio».' : '«Hubo otra que vino a preguntar. Serena, se llamaba. Buscaba una luz que no fuera de los faros, y la dejó preparada acá, sin prender: había perdido las llaves. Si las encontrás, traelas».',
    ] : ['«¡Todavía me duele la vez pasada!» Se ríe, y saluda con la mano.', ...(falta ? ['«Y cuidá esa varita, que no tengo más». Te da otra.'] : [])];
    j.hablar({ nombre: NOMBRE, color: ROSA, parrafos, opciones: [{ texto: 'Gracias' }] } satisfies Dialogo);
    j.guardar();
  }

  /* ---- La Sexta Llama ---- */
  prender(j: Juego): void {
    const m = this.magia(), primera = m.encender(), [x, y, z] = this.centro!;
    this.g.arde = true;
    this.alumbrar(j);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; for (let t = 0; t <= 1; t += 0.2) this.polvo(j, [x + 0.5 + Math.cos(a) * 5 * (1 - t), y + 4 - t, z + 0.5 + Math.sin(a) * 5 * (1 - t)], '#ffc65c', 8); }
    this.polvo(j, [x + 0.5, y + 3, z + 0.5], DORADO, 60);
    [262, 330, 392, 523, 659, 784, 1046, 1318].forEach((tono, i) => sonar({ tono, dura: 1.8, onda: 'triangle', volumen: 0.07, demora: i * 0.2 }));
    if (primera) { j.eventos.emitir('experiencia', { puntos: PUNTOS_LLAMA }); j.eventos.emitir('fama', { por: 'magia', puntos: 25, unica: 'sexta-llama' }); }
    j.eventos.emitir('contadores', undefined);
    j.hablar({
      nombre: 'La Sexta Llama', color: DORADO,
      parrafos: primera ? [
        'Las cinco llaves giran solas, cada una para un lado distinto. En el medio del Círculo se abre una luz que no es de ningún faro.',
        'Muy abajo, donde nace la bruma, contestan cinco destellos cortos. Y después uno más, largo. Serena la vio.',
        `🌟 Sexta Llama: un hechizo que planta una llama donde estés. Cura de a poco a quien se queda cerca, y a los monstruos los aleja. Ahora te entran ${m.max} de fulgor.`,
      ] : ['Las llaves giran otra vez. Acá también queda una llama prendida.'],
      opciones: primera ? [{ texto: 'Usar Sexta Llama', accion: () => { m.elegido = 'llama'; } }, { texto: 'Seguir con el de antes' }] : [{ texto: 'Mirarla un rato' }],
    });
    j.guardar();
  }
  private alumbrar(j: Juego): void {
    if (!this.g.arde || !this.centro || this.fuego) return;
    const [x, y, z] = this.centro, malla = llamarada(2.8), haz = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: DORADO, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, fog: false })), luz: Luz = { pos: [x + 0.5, y + 3.2, z + 0.5], color: [1, 0.86, 0.55], radio: 20 };
    // Arriba del cofre de la mesa.
    malla.position.set(x + 0.5, y + 2.1, z + 0.5);
    haz.position.set(x + 0.5, y + 33, z + 0.5);
    j.render.objetos.add(malla, haz);
    j.render.luces.add(luz);
    this.fuego = { malla, haz, luz };
  }

  /* ---- Lo de siempre ---- */
  iniciar(j: Juego): void {
    // Lo que se dibujaba se fue con el mundo anterior.
    this.pelea = this.saluda = this.fuego = null;
    this.aviso = this.motas = 0;
    barraDeJefe(null);
    const p = (j.datos.maravillas as Maravilla[] | undefined)?.find((x) => x.id === 'piedras');
    this.centro = p ? [...p.centro] : null;
    this.alumbrar(j);
  }
  actualizar(j: Juego, dt: number): void {
    this.seg += dt; this.aviso -= dt;
    if (this.fuego) { const { malla } = this.fuego, k = 1 + Math.sin(this.seg * 5) * 0.04 + Math.sin(this.seg * 13) * 0.02; malla.scale.set(k, 2 - k, k); malla.rotation.y = this.seg * 0.7; }
    if (!this.g.sabe && this.centro && this.listo) { this.g.sabe = true; j.avisar('✨ En la sabana de los confines, las piedras del Círculo empezaron a brillar. Está marcado en el mapa: andá de noche y hacé Luz en el medio.', 9000); }
    if (this.saluda) { const s = this.saluda; s.figura.actualizar(dt, s.m, j.jugador.ojos); if ((s.queda -= dt) <= 0) { this.polvo(j, s.m.blanco.centro(), ROSA, 30); this.soltarSaludo(); } }
    if (!this.pelea) {
      if (this.centro && this.listo && j.esNoche && !this.g.arde && (this.motas -= dt) <= 0) { this.motas = 0.4; if (this.cerca(j, 45)) { const a = Math.floor(Math.random() * 5) / 5 * Math.PI * 2 + 0.3; this.polvo(j, [this.centro[0] + 1 + Math.cos(a) * 5, this.centro[1] + 5 + Math.random(), this.centro[2] + 1 + Math.sin(a) * 5], ROSA, 3); } }
      return;
    }
    const p = this.pelea, { m, figura, mallas } = p, { pos } = j.jugador;
    if (j.estado === 'caido' || j.jugador.montura || !this.cerca(j, SE_FUE)) { const huye = j.estado !== 'caido'; this.cortar(j); if (huye) j.avisar('El mago se sienta otra vez en su piedra. «Cuando quieras».', 3500); return; }
    m.actualizar(dt, pos);
    // Si ese golpe lo dejó sin vida, la pelea ya se cortó.
    if (this.pelea !== p) return;
    for (const [q, x] of mallas) x.position.set(...q.pos);
    figura.actualizar(dt, m, j.jugador.ojos);
    // Del lado de quien mira, para que se le vea la cara.
    { const [x, y, z] = m.pos, a = figura.objeto.rotation.y; p.luz.pos.splice(0, 3, x + Math.sin(a) * 1.2, y + 1.9, z + Math.cos(a) * 1.2); }
    p.fuegos = p.fuegos.filter((q) => {
      const pasa = q.actualizar(dt), [x, y, z] = q.pos;
      if (pasa === 'fin') { q.liberar(); return false; }
      // El pasto tapa el círculo: las brasas que suben marcan dónde es.
      if (q.falta > 0 && Math.random() < dt * 40) { const g = Math.random() * 6.28; this.polvo(j, [x + Math.cos(g) * QUEMA, y + 0.5, z + Math.sin(g) * QUEMA], '#ff5a1f', 2); }
      if (pasa === 'sale') {
        for (let h = 0; h < 3; h++) this.polvo(j, [x, y + 0.5 + h * 0.7, z], '#ff8a3a', 8);
        sonar({ tono: 200, hasta: 60, dura: 0.4, onda: 'sawtooth', volumen: 0.06 });
        if (Math.hypot(pos[0] - x, pos[2] - z) < QUEMA && Math.abs(pos[1] - y) < 2.5) j.herir(FUEGO, 'Te alcanzó el fuego del Círculo.', { empuje: [0, 5, 0] });
      }
      return true;
    });
    if (this.pelea !== p) return;
    barraDeJefe({ nombre: NOMBRE, parte: m.vida / VIDA });
    if (!m.vida && j.salud.vida > 0) this.ganar(j);
  }

  /** Adónde ir, en el mapa. */
  lugares(j: Juego): Lugar[] {
    const pos = this.centro;
    if (!pos) return [];
    if (this.g.arde) return [{ id: 'sexta-llama', nombre: 'La Sexta Llama', detalle: 'Al lado, el fulgor vuelve como junto a un faro', pos, signo: 'faro', color: DORADO }];
    if (!this.listo || (this.g.vencido && !this.lleva(j))) return [];
    return [{ id: 'circulo-magia', importante: true, nombre: 'Las piedras que brillan', detalle: this.g.vencido ? 'De noche, hacé Luz en el medio con las llaves de Serena encima' : 'De noche, hacé Luz en el medio del Círculo', pos, signo: 'maravilla', color: ROSA }];
  }
  renglones(j: Juego): ReturnType<Nota['renglones']> {
    const m = this.magia(), titulo = 'El Círculo de Piedras:';
    if (m.sexta || !m.deCiudades) return [];
    if (!this.listo) return [{ titulo, detalle: m.faros < DE_FAROS.length ? `que los faros te enseñen todo, ${m.faros}/${DE_FAROS.length}` : `aprender hechizos en las ciudades, ${m.deCiudades}/${PIDE}`, listo: false }];
    if (!this.g.vencido) return [{ titulo, detalle: 'de noche, hacer Luz en el medio. Está en la sabana de los confines', listo: false }];
    return [{ titulo: 'La sexta llama:', detalle: this.lleva(j) ? 'de noche, hacer Luz en el Círculo con las llaves de Serena encima' : 'llevar al Círculo las llaves de Serena. Son de quien termina la historia de la víspera', listo: false }];
  }
}
