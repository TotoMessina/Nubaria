import { esquina, TROZO } from '../motor/mundo';
import { Regiones } from './regiones';

/** Metros que hay que moverse, o que tiene que cambiar el alcance, para volver a elegir. */
const PASO = 4;

/** Los trozos que faltan armar y se llegan a ver, del más cercano al más lejano. */
export class Cola {
  private van: number[] = [];
  /** Desde dónde y con qué alcance se eligieron, y cuántos faltaban en todo el mundo la última vez que se miró. */
  private desde: [x: number, z: number, alcance: number] = [Infinity, 0, 0];
  private faltaban = 0;

  get quedan(): boolean { return this.van.length > 0; }
  vaciar(): void { this.van = []; this.desde = [Infinity, 0, 0]; this.faltaban = 0; }

  /** Arma los que tocan y los saca de `sucios`. `sigue`: si alcanza el tiempo para otro, que está a esos metros. El primero va siempre. */
  avanzar(sucios: Set<number>, x: number, z: number, alcance: number, sigue: (lejos: number) => boolean, armar: (k: number) => void): void {
    if (!sucios.size) { this.van = []; this.faltaban = 0; return; }
    const lejos = (k: number) => { const [a, b] = esquina(k); return Math.hypot(a + TROZO / 2 - x, b + TROZO / 2 - z); }, [vx, vz, va] = this.desde;
    if (this.faltaban !== sucios.size || Math.abs(alcance - va) > PASO || Math.hypot(x - vx, z - vz) > PASO) {
      const l: [k: number, d: number][] = [];
      for (const k of sucios) if (Regiones.lejos(k, x, z) < alcance) l.push([k, lejos(k)]);
      this.van = l.sort((a, b) => a[1] - b[1]).map(([k]) => k);
      // Sólo al elegir: si se anotara en cada cuadro, caminando nunca se juntarían los metros y lo nuevo quedaría sin armar.
      this.desde = [x, z, alcance];
    }
    let n = 0;
    for (const k of this.van) {
      if (n && !sigue(lejos(k))) break;
      armar(k);
      sucios.delete(k);
      n++;
    }
    this.van.splice(0, n);
    this.faltaban = sucios.size;
  }
}
