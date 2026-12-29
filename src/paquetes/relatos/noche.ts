import type { Juego } from '../../motor/juego';
import type { Mundo } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import type { Habitante } from '../ciudades/vida';
import { alcanzar } from '../pueblo/caminos';
import { Baldosa, Farol, Novio } from './dibujo';
import { acorde, alLado, camino, Escena, type Historia, medio, type Mesa, type Opciones, paradas, plano, puestoDe } from './historia';
import { ACIERTA, AGUANTA, leMira, LISTA, PASOS_VALS, PIERDE, PISA, Vals } from './reglas';
import { CAMPOSANTO, NOVIO } from './textos';

const SE_VE = 80, DETRAS = 2.6, ENFRENTE = 1.9, DEJA = 14, LLEGA = 7;
/** Celdas de camino entre un farol y el siguiente. */
export const ENTRE_FAROLES = 20;
/** Segundos para darse vuelta después de pedirle que venga. */
const GRACIA = 3;
/** Las tres notas de cada compás. */
const VALS = [[294, 440, 440], [330, 494, 494], [277, 392, 392], [294, 370, 440]] as const;

/** Dónde cae cada paso del vals: cerca del anterior y sin nada en el medio. Null si la plaza no da lugar. */
export function pista(m: Mundo, centro: Readonly<Vec3>): Vec3[] | null {
  const de = alLado(m, centro);
  if (!de) return null;
  const l = alcanzar(m, de, 200).lugares.filter((p) => p[1] === de[1] && plano(p, de) < 9), hay = new Set(l.map((p) => `${p[0]},${p[2]}`));
  const libre = (a: Vec3, b: Vec3): boolean => [0.2, 0.4, 0.6, 0.8].every((k) => hay.has(`${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)}`));
  const r: Vec3[] = [de];
  while (r.length < PASOS_VALS) {
    const a = r[r.length - 1]!, n = r.length, sirve = l.filter((p) => { const d = plano(a, p); return d >= 2 && d <= 3.7 && libre(a, p) && (n < 2 || plano(p, r[n - 2]!) > 1.5); });
    if (!sirve.length) return null;
    // Se va girando: así parece un baile y no una caminata.
    const quiere = n * 1.1, nota = (p: Vec3) => Math.cos(Math.atan2(p[2] - a[2], p[0] - a[0]) - quiere);
    r.push(sirve.reduce((x, y) => (nota(y) > nota(x) ? y : x)));
  }
  return r;
}

/** Traer a alguien que no soporta que lo miren, y bailar con él. */
export class Noche implements Historia {
  private ruta: { faroles: Vec3[]; arbol: Vec3 } | null | undefined;
  private escena: Escena | null = null;
  private novio: Novio | null = null;
  private charla: Interactuable | null = null;
  private faroles: Farol[] = [];
  /** Por dónde pasó quien guía: él va pisando ahí. */
  private huellas: Vec3[] = [];
  private sigue: { gracia: number; visto: number } | null = null;
  private pisa = 0;
  private paso = 0;
  private baile: { pasos: Vec3[]; vals: Vals; baldosa: Baldosa; frente: Vec3 } | null = null;
  constructor(private m: Mesa) {}
  empieza(): void { this.olvidar(); this.m.g().farol = 0; }
  private corazon(j: Juego): Vec3 | null { const c = this.m.ciudad(j, 'noche'); return c ? c.lugares.corazon?.[0] ?? c.centro : null; }
  /** Los faroles van del árbol a la plaza: al revés que el camino. */
  private lugares(j: Juego) {
    if (this.ruta === undefined) { const l = camino(j, this.m.ciudad(j, 'noche'), 'noche'); this.ruta = l && { arbol: l[l.length - 1]!, faroles: paradas([...l].reverse(), ENTRE_FAROLES).slice(0, -1) }; }
    return this.ruta;
  }
  /** Donde espera: el último farol por el que pasó, o el árbol. */
  private espera(l: { faroles: Vec3[]; arbol: Vec3 }): Vec3 { return l.faroles[this.m.g().farol - 1] ?? l.arbol; }
  meta(j: Juego) {
    const g = this.m.g(), p = g.pasos.noche, c = this.m.ciudad(j, 'noche');
    if (p === 1) { const pos = puestoDe(c, g.gente.noche[0]); return pos ? { nombre: 'El camposanto', detalle: 'Quien lo cuida conoce al novio', pos } : null; }
    const plaza = this.corazon(j);
    if (p === 3) return plaza ? { nombre: 'El vals', detalle: 'El novio te espera en la plaza', pos: plaza } : null;
    const l = p === 2 ? this.lugares(j) : null;
    if (!l || !plaza) return null;
    if (!this.sigue) return { nombre: g.farol ? `El novio, en el farol ${g.farol}` : 'El novio', detalle: 'Pedile que venga', pos: this.espera(l) };
    const f = l.faroles[g.farol];
    return { nombre: f ? `Farol ${g.farol + 1}` : 'La plaza', detalle: 'Viene atrás tuyo. No te des vuelta', pos: f ?? plaza };
  }
  van(): string { const g = this.m.g(), p = g.pasos.noche; return p === 1 ? (g.gente.noche.length ? 'en el camposanto' : 'en la mansión') : p === 2 ? (g.farol ? `llegaron al farol ${g.farol} de ${this.ruta?.faroles.length ?? '?'}` : 'da vueltas al mismo árbol') : p === 3 ? 'en la plaza' : 'en la mansión'; }
  private contar(j: Juego, nombre: string, oficio: string): void {
    this.m.decir(j, 'noche', nombre, oficio, CAMPOSANTO, [{ texto: 'No voy a mirar', accion: () => { if (this.m.g().pasos.noche === 1) this.m.avanza(j, 'noche', 2); } }]);
  }
  persona(j: Juego, h: Habitante): Opciones { const g = this.m.g(); return g.pasos.noche === 1 && g.gente.noche[0] === h.rol.id ? [{ texto: 'Preguntar por el novio', accion: () => this.contar(j, h.nombre, h.rol.oficio) }] : []; }
  senor(j: Juego, nombre: string): Opciones { const g = this.m.g(); return g.pasos.noche === 1 && !g.gente.noche.length ? [{ texto: 'Preguntar por el novio', accion: () => this.contar(j, nombre, 'el novio') }] : []; }

  /* ---- El camino ---- */
  private aparece(pos: Readonly<Vec3>, rotulo: string, usar: (j: Juego) => void): void {
    const n = (this.novio = new Novio(medio(pos)));
    this.escena!.poner(n.objeto);
    this.charla = { radio: 0.75, nombre: 'El novio', rotulo, centro: () => { const [x, y, z] = n.pos; return [x, y + 1.3, z]; }, alUsar: usar };
    this.escena!.charla(this.charla);
  }
  private pedir(j: Juego): void {
    if (this.m.g().pasos.noche !== 2 || this.sigue) return;
    const venir = (): void => { this.sigue = { gracia: GRACIA, visto: 0 }; this.huellas = []; this.m.anota(j, 'noche'); j.avisar('Date vuelta y caminá. Si oís los pasos, viene.', 4000); };
    if (this.m.g().farol) return venir();
    this.m.decir(j, 'noche', 'El novio', 'doscientos años tarde', NOVIO, [{ texto: 'Venga, no lo miro', accion: venir }, { texto: 'Ya vuelvo' }]);
  }
  private seVa(j: Juego, l: { faroles: Vec3[]; arbol: Vec3 }, dice: string): void {
    this.sigue = null; this.huellas = []; this.m.tarjeta(null);
    this.novio!.poner(medio(this.espera(l)));
    acorde(330, 277); this.m.anota(j, 'noche'); j.avisar(dice, 5500);
  }
  private guiar(j: Juego, dt: number, l: { faroles: Vec3[]; arbol: Vec3 }): void {
    const g = this.m.g(), u = j.jugador, plaza = this.corazon(j)!;
    if (!this.escena) {
      this.escena = new Escena(j);
      this.faroles = l.faroles.map((q, i) => { const f = new Farol(q); f.prender(i < g.farol); this.escena!.poner(f.objeto); return f; });
      this.aparece(this.espera(l), 'Pedirle que venga', (q) => this.pedir(q));
    }
    const n = this.novio!, s = this.sigue;
    if (!s) { if (plano(n.pos, u.pos) < 12) n.mirar(u.pos); return; }
    const ultima = this.huellas.at(-1);
    if (!ultima || plano(ultima, u.pos) > 0.8) this.huellas.push([...u.pos] as Vec3);
    const d = plano(n.pos, u.pos), a = this.huellas[0]!;
    if (plano(n.pos, a) < 0.3 && this.huellas.length > 1) this.huellas.shift();
    // Camina un poco más lento que quien guía: corriendo se lo pierde. Si queda lejos, se apura lo que puede.
    if (d > DETRAS) { n.ir(this.huellas[0]!, dt, d > 6 ? 4.7 : 4.1); if ((this.pisa -= dt) <= 0) { this.pisa = 0.46; sonar({ tono: 150, hasta: 85, dura: 0.09, onda: 'triangle', volumen: 0.03 + 0.12 * Math.max(0, 1 - d / PIERDE) }); } }
    if (s.gracia > 0) s.gracia -= dt;
    else {
      s.visto = leMira(u.yaw, u.pos, n.pos) ? s.visto + dt : 0;
      if (s.visto > AGUANTA) return this.seVa(j, l, `Lo miraste, y se murió de vergüenza. Otra vez. Quedó esperando ${g.farol ? 'en el último farol' : 'en el árbol'}.`);
      if (d > PIERDE) return this.seVa(j, l, `Ibas muy rápido y se perdió. Quedó esperando ${g.farol ? 'en el último farol' : 'en el árbol'}.`);
    }
    // Por si se corta camino: vale cualquiera de los que faltan.
    for (let i = l.faroles.length - 1; i >= g.farol; i--) if (plano(medio(l.faroles[i]!), n.pos) < 4.5) { g.farol = i + 1; this.faroles.forEach((f, k) => f.prender(k <= i)); sonar({ tono: 660, dura: 0.5, onda: 'sine', volumen: 0.09 }); this.m.anota(j, 'noche'); break; }
    if (plano(medio(plaza), n.pos) < LLEGA && plano(medio(plaza), u.pos) < LLEGA) { this.limpiar(); this.m.avanza(j, 'noche', 3); return j.avisar('«Llegamos. Ya puede mirar. Me peiné.» El novio quiere ensayar antes de subir: hablale.', 6000); }
    this.m.tarjeta({ titulo: s.gracia > 0 ? 'Date vuelta' : d > PIERDE * 0.65 ? 'Los pasos suenan lejos: esperalo' : 'Viene atrás tuyo', grande: s.gracia > 0 ? `${Math.ceil(s.gracia)}` : 'No mires', parte: 1 - Math.min(1, d / PIERDE), apura: s.gracia <= 0 && d > PIERDE * 0.65 });
  }

  /* ---- El vals ---- */
  private termina(j: Juego): void { this.limpiar(); this.m.avanza(j, 'noche', LISTA); j.avisar('«Me sale. ¡Me sale!» El novio se arregló el moño y subió a la mansión. Contale a la Condesa.', 6500); }
  private bailar(j: Juego, dt: number): void {
    const plaza = this.corazon(j)!, u = j.jugador;
    if (!this.escena) {
      const pasos = pista(j.mundo, plaza);
      // Con la plaza toda construida no se puede ensayar: sube así nomás.
      if (!pasos) return this.termina(j);
      this.escena = new Escena(j);
      this.aparece(pasos[1]!, 'Ensayar el vals', (q) => {
        if (this.baile) return;
        const n0 = this.novio!, baldosa = new Baldosa(); this.escena!.poner(baldosa.objeto);
        this.baile = { pasos, vals: new Vals(), baldosa, frente: n0.pos };
        this.escena!.callar(this.charla);
        q.avisar('Parate en la luz antes de que se cierre el aro. Un paso por compás.', 4500);
      });
    }
    const n = this.novio!, b = this.baile;
    if (!b) { n.mirar(u.pos); return; }
    if (plano(medio(plaza), u.pos) > DEJA) { this.limpiar(); return j.avisar('El novio se quedó con la mano en el aire. Volvé cuando quieras.', 4000); }
    const v = b.vals, meta = b.pasos[v.va]!, antes = Math.floor(v.parte * 3);
    const que = v.pasar(dt, plano(medio(meta), u.pos) < PISA), ahora = Math.floor(v.parte * 3);
    if (ahora !== antes || que) { const tono = VALS[v.va % VALS.length]![Math.min(2, ahora)]!; sonar({ tono, dura: 0.5, onda: 'triangle', volumen: ahora ? 0.045 : 0.09 }); }
    if (que === 'bien') j.render.particulas.estallar([meta[0], meta[1] + 0.2, meta[2]], { arriba: '#ffffff', lado: '#b9a4ff' }, 8);
    if (que === 'mal') sonar({ tono: 130, hasta: 100, dura: 0.2, onda: 'triangle', volumen: 0.08 });
    if (v.termino) {
      if (v.bien >= ACIERTA) return this.termina(j);
      const bien = v.bien; this.limpiar();
      return j.avisar(`«${bien} pasos de ${PASOS_VALS}. Yo tampoco estuve fino. ¿De nuevo?» Hacen falta ${ACIERTA}.`, 5000);
    }
    b.baldosa.en(b.pasos[v.va]!, v.parte, b.pasos[v.va + 1]);
    // Baila enfrente, del otro lado de la luz: así no tapa dónde hay que pisar.
    const t = medio(b.pasos[v.va]!), d = plano(t, u.pos);
    if (d > 0.7) b.frente = [t[0] + ((t[0] - u.pos[0]) / d) * ENFRENTE, t[1], t[2] + ((t[2] - u.pos[2]) / d) * ENFRENTE];
    n.ir(b.frente, dt, 4.4); n.mirar(u.pos); n.asomar(plano(n.pos, u.pos) > 1.1);
    this.m.tarjeta({ titulo: `Paso ${v.va + 1} de ${PASOS_VALS}`, grande: `${v.bien} bien`, parte: v.parte, apura: false });
  }

  private limpiar(): void { if (this.escena) this.m.tarjeta(null); this.escena?.limpiar(); this.novio?.soltar(); this.escena = null; this.novio = null; this.charla = null; this.faroles = []; this.huellas = []; this.sigue = null; this.baile = null; }
  actualizar(j: Juego, dt: number): void {
    const p = this.m.g().pasos.noche, u = j.jugador.pos, c = this.corazon(j);
    const l = p === 2 ? this.lugares(j) : undefined;
    // Los faroles son de un paso y el baile del otro.
    if (this.escena && p !== this.paso) this.limpiar();
    this.paso = p;
    // Sin camino para salir del pueblo, llega por su cuenta.
    if (l === null) return this.m.avanza(j, 'noche', 3);
    if (l && c && Math.min(...[l.arbol, c, ...l.faroles].map((q) => plano(medio(q), u))) < SE_VE) this.guiar(j, dt, l);
    else if (p === 3 && c && plano(medio(c), u) < 40) this.bailar(j, dt);
    else if (this.escena) this.limpiar();
    this.novio?.actualizar(dt);
  }
  olvidar(): void { this.ruta = undefined; this.escena = null; this.novio = null; this.charla = null; this.faroles = []; this.huellas = []; this.sigue = null; this.baile = null; }
}
