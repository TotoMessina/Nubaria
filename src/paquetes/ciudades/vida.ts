import { crearAzar } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import type { Dialogo, Interactuable, Vec3 } from '../../motor/tipos';
import { esLargo, gestoDe } from '../habitantes/gestos';
import { celdaDe } from '../pueblo/caminos';
import { FiguraPoblador } from '../pueblo/figura';
import { alDia, type Datos } from '../pueblo/gente';
import { Poblador, type Entorno } from '../pueblo/poblador';
import { pueblosVecinos } from '../vecindad/extension';
import type { Vecino } from '../vecindad/vecino';
import type { Ciudad, Cultura, Rol } from './tipos';

/** Metros a la plaza desde los que la gente se mueve, a cada uno para dibujarlo, y para dibujar a quien duerme. */
const ANDA = 80, SE_VE = 46, SE_VE_DORMIDO = 12;
/** Cuánta gente como mucho. */
const MAXIMO = 14;
/** Horas del día, de 0 a 1, entre las que se trabaja, y desde la que se va a la taberna. */
const DE_TRABAJO = [0.02, 0.38] as const;
/** Segundos que un guardia se queda por la misma zona. */
const TURNO = 28;
/** Lo que se rodea al caminar aunque no choque. */
const ESTORBAN = ['vecindad:cama', 'vecindad:puesto', 'vecindad:muelle', 'vecindad:banco', 'muebles:silla', 'muebles:farol-mesa'];

export interface Habitante { rol: Rol; nombre: string; p: Poblador; figura: FiguraPoblador | null; cara: number; /** Su cama de siempre, aunque ahora la casa sea de quien juega. */ cama: Vec3 | null }
/** Lo que alguien dice y ofrece además de lo de siempre. */
export type Propio = (j: Juego, h: Habitante) => { dice?: string; opciones?: Dialogo['opciones'] };

/** La gente de una ciudad: cada uno con su oficio, su ropa y sus horarios. */
export class Vida {
  readonly gente: Habitante[] = [];
  /** Segundos que le quedan a una fiesta en la plaza. */
  fiesta = 0;
  /** Hay mercado: los chicos y uno de cada dos dejan lo que hacen y van a mirar. */
  mercado = false;
  private tiempo = 0;
  private estorbos: Set<number>;
  /** Muebles que chocan: tampoco se camina por arriba. */
  private altos: Set<number>;

  constructor(j: Juego, readonly ciudad: Ciudad, private cultura: Cultura, orden: number, private propio: Propio) {
    const { lugares } = ciudad, azar = crearAzar(j.semilla ^ Math.imul(orden + 23, 0x9e3779b1)), camas = [...ciudad.camas];
    this.estorbos = new Set(ESTORBAN.filter((id) => j.registro.existe(id)).map((id) => j.registro.num(id)));
    this.altos = new Set(j.registro.bloques.flatMap((d, n) => (d?.modelo && d.choca ? [n] : [])));
    lugares.puerta = ciudad.puertas; lugares.puesto = [ciudad.puesto];
    const desde = Math.floor(azar() * 20), van = { ella: 0, el: 0 };
    for (const rol of cultura.roles) {
      const puesto = rol.puesto ? lugares[rol.puesto]?.[0] ?? null : null, i = this.gente.length;
      if (i >= MAXIMO || (rol.puesto && !puesto) || (!rol.vela && !camas.length)) continue;
      // La cama más cercana a donde trabaja.
      const de = puesto ?? ciudad.centro, metros = (c: Vec3) => Math.hypot(c[0] - de[0], c[2] - de[2]), cama = rol.vela ? null : camas.splice(camas.reduce((m, c, k) => (metros(c) < metros(camas[m]!) ? k : m), 0), 1)[0]!;
      const cara = Math.floor(azar() * 1e6), lista = rol.ella ? 'ella' : 'el', nombre = rol.nombre ?? cultura.nombres[lista][(desde + van[lista]++) % cultura.nombres[lista].length]!, pos = this.junto(j, puesto ?? this.lugar(rol, i) ?? ciudad.centro);
      const datos: Datos = alDia({ id: 9500 + orden * 20 + i, nombre, oficio: 'huerta', semilla: cara, cama, pos, sinCasa: 0, regalo: false, puesto, ...(rol.nino ? { edad: 1 } : {}) });
      const h: Habitante = { rol, nombre, p: new Poblador(datos), figura: null, cara, cama };
      this.gente.push(h);
    }
  }
  get caminan(): Vec3[] { return this.gente.filter((h) => h.p.animo === 'camina').map((h) => h.p.cuerpo.pos); }
  quien(rol: string): Habitante | undefined { return this.gente.find((h) => h.rol.id === rol); }

  private lugar(rol: Rol, vuelta: number): Vec3 | undefined { const l = (rol.ronda ?? []).flatMap((k) => this.ciudad.lugares[k] ?? []); return l.length ? l[vuelta % l.length] : undefined; }
  /** Un lugar donde pararse al lado de algo. */
  private junto(j: Juego, [x, y, z]: Vec3): Vec3 {
    // Primero en el piso; arriba de un mueble, sólo si no hay otra.
    for (const dy of [0, -1, 1]) for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [0, 2], [-2, 0], [0, -2]] as const) { const c = celdaDe(j.mundo, [x + a + 0.5, y + dy, z + b + 0.5]); if (c && c[1] === y + dy) return [c[0] + 0.5, c[1], c[2] + 0.5]; }
    return [x + 0.5, y + 1, z + 0.5];
  }

  actualizar(j: Juego, dt: number, v: Vecino): void {
    const { pos, ojos } = j.jugador, m = j.mundo;
    if (v.lejos(pos) > ANDA) { for (const h of this.gente) if (h.figura) h.figura.objeto.visible = false; return; }
    this.tiempo += dt;
    this.fiesta = Math.max(0, this.fiesta - dt);
    const trabaja = !j.esNoche && j.hora > DE_TRABAJO[0] && j.hora < DE_TRABAJO[1], tarde = !j.esNoche && j.hora >= DE_TRABAJO[1], fiesta = this.fiesta > 0;
    const { centro, lugares } = this.ciudad, plaza = this.junto(j, [centro[0] + 2, centro[1], centro[2]]), taberna = lugares.taberna?.[0], todos = this.gente.map((h) => h.p.cuerpo.pos);
    const estorba = (a: number, b: number, c: number) => this.estorbos.has(m.get(a, b, c)) || this.altos.has(m.get(a, b - 1, c));
    let hechas = 0;
    this.gente.forEach((h, i) => {
      // Si compraron su casa, pasa la noche en la taberna.
      h.p.datos.cama = h.cama && pueblosVecinos.mio?.(h.cama) ? null : h.cama;
      const { rol, p } = h, ronda = this.lugar(rol, i + Math.floor(this.tiempo / TURNO));
      // A la tarde se juntan en la taberna; quien vigila sigue con su vuelta.
      const compra = this.mercado && !j.esNoche && !rol.vela && rol.id !== 'custodia' && (!!rol.nino || i % 2 === 0);
      const base = fiesta || compra ? plaza : (tarde || (j.esNoche && !p.datos.cama)) && taberna && !rol.vela && !rol.nino && rol.id !== 'custodia' ? taberna : ronda ?? plaza;
      const e: Entorno = { noche: j.esNoche && !rol.vela && !fiesta, jornada: trabaja && !fiesta && !compra, fiesta, plaza: base, quien: pos, gente: todos, visitas: [base], estorba };
      p.actualizar(m, e, dt);
      const [x, , z] = p.cuerpo.pos, lejos = Math.hypot(x - pos[0], z - pos[2]), seVe = lejos < (p.animo === 'duerme' ? SE_VE_DORMIDO : SE_VE);
      if (seVe && !h.figura && !hechas) { hechas++; this.dibujar(j, h, v); }
      if (!h.figura) return;
      h.figura.objeto.visible = seVe;
      h.figura.deTurno = trabaja && !compra && !rol.puesto;
      if (seVe) h.figura.actualizar(p, ojos, j.esNoche, dt, fiesta);
    });
  }
  /** De a uno por cuadro, para que no se note al acercarse. */
  private dibujar(j: Juego, h: Habitante, v: Vecino): void {
    const { p, nombre } = h;
    h.figura = new FiguraPoblador(p, this.cultura.aspecto(h.rol, h.cara));
    h.figura.gesto = gestoDe(h.rol); p.deCostado = !!h.figura.gesto && esLargo(h.figura.gesto);
    j.render.objetos.add(h.figura.objeto);
    const charla: Interactuable = { radio: 0.7, nombre, rotulo: `Hablar con ${nombre}`, centro: () => p.centro, alUsar: (juego) => {
      if (p.animo === 'duerme') return juego.avisar(`${nombre} duerme. Mejor volver de día.`, 2500);
      p.atender();
      v.voz(h.cara);
      const { dice, opciones } = this.propio(juego, h), l = h.rol.dice;
      v.charlar(juego, nombre, { dice: dice ?? pueblosVecinos.comenta?.(this.ciudad.clave, nombre) ?? l[Math.floor(Math.random() * l.length)]!, opciones: opciones ?? [], oficio: h.rol.oficio });
    }, persona: { id: `ciudad:${p.datos.id}`, semilla: h.cara, nino: !!h.rol.nino, get ocupado() { return p.animo === 'duerme'; }, atender: () => p.atender(), reaccionar: (r) => h.figura?.reaccionar(r) } };
    j.interactuables.add(charla);
  }
}
