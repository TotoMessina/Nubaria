import { Recetario, type Patron } from './crafteo';
import type { DefForma } from './formas';
import type { DefLiquido, Nivel, Tipo } from './liquidos';
import type { Bloque, Contador, DefBioma, DefBloque, DefDimension, DefLugares, DefProceso, DefReceta, EtapaGeneracion, Ficha, Mando, Nota, Paquete, Sistema } from './tipos';

/** Cuántos bloques distintos puede haber. El dibujo usa 10 bits para el número (ver `render/mallador.ts`). */
export const BLOQUES = 1024;

/** Todo el contenido del juego. Los paquetes escriben acá y el motor sólo lee. */
export class Registro {
  /** El índice es el número de bloque; 0 es aire. */
  readonly bloques: (Bloque | null)[] = [null];
  readonly recetas: DefReceta[] = [];
  private patrones: Patron[] = [];
  private quizas: DefReceta[] = [];
  private haceres: (() => DefProceso[])[] = [];
  /** Se arma en `validar`, cuando ya están todas las recetas. */
  recetario = new Recetario([], []);
  readonly biomas: DefBioma[] = [];
  /** Los que sólo salen en otros archipiélagos. */
  readonly lejanos: DefBioma[] = [];
  /** Los que sólo salen en el Mundo Cosido. */
  readonly cosidos: DefBioma[] = [];
  /** Los que sólo salen en los confines, lo de más afuera de cada archipiélago. */
  readonly confines: DefBioma[] = [];
  readonly etapas: EtapaGeneracion[] = [];
  readonly dimensiones: DefDimension[] = [];
  /** Paquetes que no andan en la dimensión en la que se está: lo que muestran en pantalla y en el mapa queda vacío. Lo llena el juego. */
  readonly dormidos = new Set<string>();
  /** El paquete que se está instalando, y de cuál es cada bloque y cada sistema. */
  private paquete = '';
  private deBloque: string[] = [];
  private deSistema = new Map<string, string>();
  readonly sistemas: Sistema[] = [];
  readonly contadores: Contador[] = [];
  readonly notas: Nota[] = [];
  readonly mandos: Mando[] = [];
  readonly lugares: DefLugares[] = [];
  readonly fichas: Ficha[] = [];
  readonly inicio: Record<string, number> = {};
  /** 1 si el bloque frena el paso. */
  readonly solidos = new Uint8Array(BLOQUES);
  /** 1 si se dibuja como un cubo que tapa lo de atrás, 0 si es aire o tiene forma propia. */
  readonly cubos = new Uint8Array(BLOQUES);
  /** Los que no llenan su celda pero se dibujan como los cubos. */
  readonly formas: (DefForma | undefined)[] = [];
  /** Qué líquido es cada bloque y cuánto, y la lista de los que hay. */
  readonly niveles: (Nivel | undefined)[] = [];
  readonly liquidos: Tipo[] = [];
  /** 1 si frena el paso pero deja pasar la luz del cielo. */
  readonly claros = new Uint8Array(BLOQUES);
  /** 1 si no se trepa caminando. */
  readonly cercas = new Uint8Array(BLOQUES);
  private porId = new Map<string, number>();

  bloque(def: DefBloque): void {
    if (this.porId.has(def.id)) throw Error(`El bloque "${def.id}" ya existe.`);
    const num = this.bloques.length;
    if (num >= BLOQUES) throw Error(`El mundo admite hasta ${BLOQUES - 1} bloques distintos.`);
    this.porId.set(def.id, num);
    this.deBloque[num] = this.paquete;
    this.formas[num] = def.forma;
    this.cubos[num] = def.modelo || def.forma || def.liquido ? 0 : 1;
    const moja = def.enAgua && this.liquidos.find((l) => l.def.id === def.enAgua)?.def;
    this.niveles[num] = def.liquido ?? (moja ? { def: moja, clase: 'fuente', valor: moja.alcance + 1 } : undefined);
    this.solidos[num] = (def.modelo && !def.choca) || def.liquido ? 0 : 1;
    this.cercas[num] = def.cerca ? 1 : 0;
    this.claros[num] = def.claro ? 1 : 0;
    this.bloques.push({ lado: def.arriba, dureza: 0.5, brillo: 0, rebote: 0, agarre: 1, pisada: 'blanda', colocable: true, ...def, num, texturas: typeof def.textura === 'object' ? def.textura : [def.textura ?? 'liso', def.textura ?? 'liso'] });
  }
  /** Un líquido: un bloque para la fuente, otro para lo que cae y uno por cada nivel de lo que corre. */
  liquido(def: DefLiquido): void {
    const comun = { nombre: def.nombre, arriba: def.color, brillo: def.brillo ?? 0, luz: def.luz, colocable: false, dureza: Infinity, suelta: {} }, lleno = def.alcance + 1;
    this.bloque({ ...comun, id: def.id, liquido: { def, clase: 'fuente', valor: lleno } });
    this.bloque({ ...comun, id: `${def.id}-cae`, liquido: { def, clase: 'cae', valor: lleno } });
    for (let v = 1; v <= def.alcance; v++) this.bloque({ ...comun, id: `${def.id}-${v}`, liquido: { def, clase: 'corre', valor: v } });
    this.liquidos.push({ def, fuente: this.num(def.id), cae: this.num(`${def.id}-cae`), corre: Array.from({ length: def.alcance }, (_, i) => this.num(`${def.id}-${i + 1}`)) });
  }
  receta(def: DefReceta): void { this.recetas.push(def); }
  /** Receta con cosas de otros paquetes: sólo queda si, ya cargados todos, existe lo que usa. Así no hace falta requerirlos. */
  recetaSiHay(def: DefReceta): void { this.quizas.push(def); }
  /** El dibujo de una receta en la tabla. Se ignora si no lleva lo mismo que pide la receta, que entonces vale en cualquier orden. */
  patron(def: Patron): void { this.patrones.push(def); }
  /** Lo que se hace en una máquina o al fuego. Se pide recién al mostrarlo, cuando están todos los paquetes. */
  proceso(lista: () => DefProceso[]): void { this.haceres.push(lista); }
  get procesos(): DefProceso[] {
    return this.haceres.flatMap((f) => f()).map((p) => ({ ...p, pide: p.pide.map((x) => ({ ...x, ids: x.ids.filter((id) => this.existe(id)) })) }))
      .filter((p) => [p.en, ...Object.keys(p.da)].every((id) => this.existe(id)) && p.pide.every((x) => x.ids.length));
  }
  bioma(def: DefBioma): void { (def.cosido ? this.cosidos : def.confin ? this.confines : def.desde ? this.lejanos : this.biomas).push(def); }
  /** Todos: los de casa, los de lejos, los de los confines y los del Mundo Cosido. */
  get tierras(): DefBioma[] { return [...this.biomas, ...this.lejanos, ...this.confines, ...this.cosidos]; }
  etapa(def: EtapaGeneracion): void { this.etapas.push(def); this.etapas.sort((a, b) => a.orden - b.orden); }
  sistema(def: Sistema): void { this.sistemas.push(def); this.deSistema.set(def.id, this.paquete); }
  dimension(def: DefDimension): void { this.dimensiones.push(def); }
  /** El paquete de un sistema o de un bloque. */
  duenoDe(que: string | number): string { return (typeof que === 'string' ? this.deSistema.get(que) : this.deBloque[que]) ?? ''; }
  /** Los paquetes que duermen en esa dimensión. Los que no tienen sistemas no hacen nada solos, así que siguen. */
  duermenEn(d: DefDimension): Set<string> { return new Set([...this.deSistema.values()].filter((p) => !d.despiertos.includes(p))); }
  nota(def: Nota): void { const { paquete } = this; this.notas.push({ id: def.id, renglones: (j) => (this.dormidos.has(paquete) ? [] : def.renglones(j)) }); }
  mando(def: Mando): void { this.mandos.push(def); }
  lugar(def: DefLugares): void { const { paquete } = this; this.lugares.push({ id: def.id, lista: (j) => (this.dormidos.has(paquete) ? [] : def.lista(j)) }); }
  ficha(...defs: Ficha[]): void { this.fichas.push(...defs); }
  contador(def: Contador): void { const { paquete } = this; this.contadores.push({ ...def, valor: (j) => (this.dormidos.has(paquete) ? '' : def.valor(j)) }); }
  /** Cosas con las que arranca una partida nueva. */
  darAlInicio(id: string, cantidad: number): void { this.inicio[id] = (this.inicio[id] ?? 0) + cantidad; }

  existe(id: string): boolean { return this.porId.has(id); }
  num(id: string): number {
    const n = this.porId.get(id);
    if (n === undefined) throw Error(`No existe el bloque "${id}". ¿Falta un paquete en "requiere"?`);
    return n;
  }
  def(n: number): Bloque {
    const b = this.bloques[n];
    if (!b) throw Error(`No hay un bloque número ${n}.`);
    return b;
  }

  /** Todo lo que se puede llevar. Lo que sólo existe puesto en el mundo (brotes, faros) queda afuera. */
  get catalogo(): number[] {
    const materiales = new Set(this.recetas.flatMap((r) => [r.da, ...Object.keys(r.pide)]));
    return this.bloques.flatMap((b) => (b && (b.colocable || materiales.has(b.id)) ? [b.num] : []));
  }

  instalar(p: Paquete): void { this.paquete = p.id; p.instalar(this); this.paquete = ''; }

  /** Detecta errores de tipeo al arrancar y no en medio de la partida. */
  validar(): void {
    this.recetas.push(...this.quizas.splice(0).filter((r) => [r.da, ...Object.keys(r.pide)].every((id) => this.existe(id))));
    for (const r of this.recetas) [r.da, ...Object.keys(r.pide)].forEach((id) => this.num(id));
    this.recetario = new Recetario(this.recetas, this.patrones);
    for (const b of this.bloques) Object.keys(b?.suelta ?? {}).forEach((id) => this.num(id));
    for (const { def } of this.liquidos) if (def.endurece) { this.num(def.endurece.con); this.num(def.endurece.queda); if (def.endurece.quieta && !this.existe(def.endurece.quieta)) delete def.endurece.quieta; }
    Object.keys(this.inicio).forEach((id) => this.num(id));
    for (const f of this.fichas) if (f.objeto) this.num(f.objeto);
    for (const b of this.tierras) [...Object.values(b.suelo), ...(b.capas ?? [])].forEach((id) => this.num(id));
    for (const lista of [this.tierras, this.etapas, this.sistemas, this.contadores, this.notas, this.dimensiones, this.mandos, this.lugares, this.fichas]) {
      const vistos = new Set<string>();
      for (const { id } of lista) { if (vistos.has(id)) throw Error(`"${id}" está registrado dos veces.`); vistos.add(id); }
    }
  }
}

/** Ordena los paquetes para que cada uno se instale después de los que requiere. */
export function ordenar(paquetes: Paquete[]): Paquete[] {
  const mapa = new Map(paquetes.map((p) => [p.id, p]));
  const listos: Paquete[] = [], abiertos = new Set<string>();
  const visitar = (p: Paquete) => {
    if (listos.includes(p)) return;
    if (abiertos.has(p.id)) throw Error(`Los paquetes se requieren en círculo: ${[...abiertos, p.id].join(' → ')}`);
    abiertos.add(p.id);
    for (const id of p.requiere ?? []) {
      const q = mapa.get(id);
      if (!q) throw Error(`El paquete "${p.id}" requiere "${id}", que no está.`);
      visitar(q);
    }
    abiertos.delete(p.id);
    listos.push(p);
  };
  [...paquetes].sort((a, b) => a.id.localeCompare(b.id)).forEach(visitar);
  return listos;
}

export function crearRegistro(paquetes: Paquete[]): Registro {
  const r = new Registro();
  for (const p of ordenar(paquetes)) r.instalar(p);
  r.validar();
  return r;
}
