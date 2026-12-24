import { frente, FUENTES, HACIA, mas, OYEN } from './clases';
import type { Vec3 } from '../../motor/tipos';
import type { Puesta } from './taller';

/** Cables unidos: o tienen señal todos, o ninguno. */
export interface Tendido { on: boolean; fuentes: Puesta[] }
/** Un cable también sube y baja un escalón. */
const CABLE: readonly Vec3[] = [...HACIA, ...([1, -1] as const).flatMap((y): Vec3[] => [[1, y, 0], [-1, y, 0], [0, y, 1], [0, y, -1]])];

/** Qué está prendido. Un inversor tarda un paso en darse cuenta, y por eso dos o tres en círculo hacen un reloj. */
export class Senales {
  private tendidos: Tendido[] = [];
  private fuentes: Puesta[] = [];
  private oyentes: { p: Puesta; tendidos: Tendido[]; fuentes: Puesta[] }[] = [];
  private inversores: { p: Puesta; de: Puesta | undefined }[] = [];
  private cables = new Map<Puesta, Tendido>();

  /** Vuelve a unir todo. `en` es qué pieza hay en un lugar. */
  armar(piezas: Iterable<Puesta>, en: (p: Vec3) => Puesta | undefined): void {
    this.tendidos = []; this.fuentes = []; this.oyentes = []; this.inversores = []; this.cables.clear();
    const lista = [...piezas];
    for (const c of lista) {
      if (c.tipo !== 'cable' || this.cables.has(c)) continue;
      const t: Tendido = { on: false, fuentes: [] }, cola = [c];
      this.tendidos.push(t);
      this.cables.set(c, t);
      for (const q of cola) for (const d of CABLE) { const o = en(mas(q.pos, d)); if (o?.tipo === 'cable' && !this.cables.has(o)) { this.cables.set(o, t); cola.push(o); } }
    }
    const llega = (f: Puesta, p: Puesta) => f.tipo !== 'inversor' || mas(f.pos, frente(f.rumbo)).join() === p.pos.join();
    for (const p of lista) {
      if (FUENTES.has(p.tipo)) this.fuentes.push(p);
      if (p.tipo === 'inversor') { const f = frente(p.rumbo); this.inversores.push({ p, de: en([p.pos[0] - f[0], p.pos[1], p.pos[2] - f[2]]) }); }
      const t = this.cables.get(p), oye = OYEN.has(p.tipo);
      if (!t && !oye) continue;
      const vecinas = HACIA.flatMap((d) => en(mas(p.pos, d)) ?? []), fuentes = vecinas.filter((v) => FUENTES.has(v.tipo) && llega(v, p));
      if (t) t.fuentes.push(...fuentes);
      else this.oyentes.push({ p, fuentes, tendidos: [...new Set(vecinas.flatMap((v) => this.cables.get(v) ?? []))] });
    }
  }

  /** Un paso. `prendida` dice si una fuente está dando señal; de los inversores se ocupa esto. */
  paso(prendida: (p: Puesta) => boolean): void {
    for (const f of this.fuentes) if (f.tipo !== 'inversor') f.activa = prendida(f);
    for (const t of this.tendidos) t.on = t.fuentes.some((f) => f.activa);
    const nuevos = this.inversores.map(({ p, de }) => {
      const hay = de && (this.cables.get(de)?.on || (FUENTES.has(de.tipo) && de.activa && (de.tipo !== 'inversor' || mas(de.pos, frente(de.rumbo)).join() === p.pos.join())));
      return !hay;
    });
    for (const o of this.oyentes) o.p.activa = o.tendidos.some((t) => t.on) || o.fuentes.some((f) => f.activa);
    for (const [c, t] of this.cables) c.activa = t.on;
    this.inversores.forEach(({ p }, i) => { p.activa = nuevos[i]!; });
  }
}
