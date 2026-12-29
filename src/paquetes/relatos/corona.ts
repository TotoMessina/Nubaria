import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Interactuable, Vec3 } from '../../motor/tipos';
import type { Habitante } from '../ciudades/vida';
import { Estandarte } from './dibujo';
import { acorde, type Historia, medio, type Mesa, oficioDe, type Opciones, plano, puestoDe } from './historia';
import { HERMANAS, Izada, LISTA, ordenDe, TIRONES, versiones } from './reglas';
import { PANOS } from './textos';

const SE_VE = 90, SE_VA = 12;

/** Tres paños, tres versiones, y un estandarte que hay que izar contra el viento. */
export class Corona implements Historia {
  private izada = new Izada();
  private alza: { asta: Estandarte; soga: Interactuable | null } | null = null;
  private antes = 'calma';
  constructor(private m: Mesa) {}
  empieza(): void {
    // Si falta quien guarde un paño, ése lo tiene la reina.
    const g = this.m.g();
    g.panos = [0, 1, 2].filter((i) => !g.gente.corona[i]);
  }
  private faltan(): number[] { const { panos } = this.m.g(); return [0, 1, 2].filter((i) => !panos.includes(i)); }
  /** Lo más alto que haya en pie: la torre, la terraza del castillo, o la plaza. */
  private asta(j: Juego): Vec3 | null { const c = this.m.ciudad(j, 'corona'); return c ? c.lugares.torre?.[0] ?? c.lugares.mirador?.[0] ?? c.centro : null; }
  meta(j: Juego) {
    const g = this.m.g(), c = this.m.ciudad(j, 'corona'), p = g.pasos.corona;
    if (p === 1) { const i = this.faltan()[0], rol = i === undefined ? undefined : g.gente.corona[i], pos = puestoDe(c, rol); return pos ? { nombre: `El paño de ${HERMANAS[i!]!.nombre}`, detalle: `Lo guarda alguien de ${oficioDe(c, rol)}`, pos } : null; }
    const pos = p === 3 ? this.asta(j) : null;
    return pos ? { nombre: 'Donde va el estandarte', detalle: 'Tirá de la soga cuando no sople', pos } : null;
  }
  van(): string { const g = this.m.g(); return g.pasos.corona === 1 ? `${g.panos.length} de 3 paños` : g.pasos.corona === 3 ? 'arriba de todo' : 'con la reina'; }
  persona(j: Juego, h: Habitante): Opciones {
    const g = this.m.g(), i = g.gente.corona.indexOf(h.rol.id);
    if (i < 0 || !g.pasos.corona || g.pasos.corona > 2) return [];
    const dice = versiones(ordenDe(j.semilla))[i]!, tiene = g.panos.includes(i);
    return [{ texto: tiene ? 'Repetime lo del estandarte' : 'Preguntar por el estandarte', accion: () => {
      const primera = !g.panos.includes(i);
      if (primera) {
        g.panos.push(i);
        acorde(523, 659);
        if (g.panos.length === 3 && g.pasos.corona === 1) this.m.avanza(j, 'corona', 2); else this.m.anota(j, 'corona');
      }
      this.m.decir(j, 'corona', h.nombre, h.rol.oficio, [primera ? PANOS[i]! : '', `«${dice}»`, primera ? `Te da el paño de ${HERMANAS[i]!.nombre}, con ${HERMANAS[i]!.borda}. ${g.panos.length < 3 ? `Llevás ${g.panos.length} de 3.` : 'Ya están los tres: falta decirle a la reina en qué orden van.'}` : ''], [{ texto: 'Gracias' }]);
    } }];
  }
  senor(j: Juego, nombre: string, volver: () => void): Opciones {
    const g = this.m.g(), oficio = 'el primer estandarte', decir = (p: string[], o: Opciones) => this.m.decir(j, 'corona', nombre, oficio, p, o), orden = ordenDe(j.semilla), dichos = versiones(orden);
    if (g.pasos.corona !== 2) return [];
    const repasar = (): void => decir(['Lo que te dijeron:', ...dichos.map((d) => `«${d}»`)], [{ texto: 'Ya sé cómo van', accion: arriba }, { texto: 'Lo sigo pensando', accion: volver }]);
    const pano = (i: number) => `${HERMANAS[i]!.nombre}, con ${HERMANAS[i]!.borda}`;
    const arriba = (): void => decir(['Los tres paños están sobre la mesa.', '«A ver. ¿Cuál va arriba de todo?»'], [...[0, 1, 2].map((i) => ({ texto: `El de ${pano(i)}`, accion: () => enMedio(i) })), { texto: 'Repasar lo que me dijeron', accion: repasar }]);
    const enMedio = (a: number): void => decir([`Arriba, el de ${HERMANAS[a]!.nombre}.`, '«¿Y en el medio?»'], [...[0, 1, 2].filter((i) => i !== a).map((i) => ({ texto: `El de ${pano(i)}`, accion: () => probar(a, i) })), { texto: 'Repasar lo que me dijeron', accion: repasar }]);
    const probar = (a: number, b: number): void => {
      if (a !== orden[0] || b !== orden[1]) { sonar({ tono: 240, hasta: 170, dura: 0.3, onda: 'triangle', volumen: 0.09 }); return decir(['Los bordes no coinciden: las puntadas viejas quedan mirando para cualquier lado.', '«Así no. Mi abuela se levantaría para corregirte. Pensalo de nuevo.»'], [{ texto: 'Repasar lo que me dijeron', accion: repasar }, { texto: 'Probar otra vez', accion: arriba }]); }
      if (g.pasos.corona === 2) this.m.avanza(j, 'corona', 3);
      decir(['Las puntadas viejas calzan una por una, como si se hubieran estado esperando.', `«${HERMANAS[orden[0]]!.nombre}, ${HERMANAS[orden[1]]!.nombre} y ${HERMANAS[orden[2]]!.nombre}. Así era. Ahora hay que izarlo en lo más alto, y arriba sopla. Tirá de la soga en la calma. Cuando silbe, esperá.»`], [{ texto: 'Voy para arriba' }]);
    };
    return [{ texto: 'Ordenar los tres paños', accion: arriba }];
  }
  private tirar(j: Juego): void {
    if (this.m.g().pasos.corona !== 3) return;
    const q = this.izada.tirar(), a = this.asta(j)!;
    if (!q) return;
    if (q === 'baja') { sonar({ tono: 300, hasta: 130, dura: 0.3, onda: 'sawtooth', volumen: 0.05 }); return j.avisar('La ráfaga te ganó: el estandarte bajó un tirón.', 1800); }
    sonar({ tono: 300 + this.izada.van * 60, hasta: 340 + this.izada.van * 60, dura: 0.14, onda: 'triangle', volumen: 0.1 });
    if (!this.izada.arriba) return;
    this.m.tarjeta(null);
    for (const h of [1, 2, 3, 4]) j.render.particulas.estallar([a[0], a[1] + h, a[2]], { arriba: '#e0b24a', lado: '#a32a34' }, 24);
    acorde(392, 523, 659, 784, 1047);
    this.m.avanza(j, 'corona', LISTA);
    j.avisar('El estandarte de las tres hermanas está arriba. Abajo alguien empezó a aplaudir.', 6000);
  }
  actualizar(j: Juego, dt: number): void {
    const p = this.m.g().pasos.corona, a = p >= 3 ? this.asta(j) : null, cerca = a ? plano(medio(a), j.jugador.pos) : Infinity;
    if (!a || cerca > SE_VE) { if (this.alza) { this.alza.asta.objeto.removeFromParent(); if (this.alza.soga) j.interactuables.delete(this.alza.soga); this.alza = null; this.m.tarjeta(null); } return; }
    if (!this.alza) {
      const asta = new Estandarte(a, ordenDe(j.semilla), p >= LISTA ? TIRONES : this.izada.van);
      j.render.objetos.add(asta.objeto);
      this.alza = { asta, soga: null };
    }
    const x = this.alza, sube = p === 3;
    if (sube && !x.soga) { x.soga = { radio: 0.6, nombre: 'La soga', rotulo: 'Tirar de la soga', centro: () => medio(a, 1.2), alUsar: (q) => this.tirar(q) }; j.interactuables.add(x.soga); }
    if (!sube && x.soga) { j.interactuables.delete(x.soga); x.soga = null; }
    const { viento } = this.izada;
    x.asta.actualizar(dt, sube ? this.izada.van : TIRONES, viento === 'rafaga' ? 1 : viento === 'avisa' ? 0.4 : 0.1);
    this.izada.pasar(dt);
    if (!sube) return;
    const arriba = cerca < SE_VA && Math.abs(j.jugador.pos[1] - a[1]) < 4;
    if (!arriba) { if (this.izada.van) this.izada = new Izada(); this.m.tarjeta(null); return; }
    if (viento !== this.antes) { this.antes = viento; if (viento !== 'calma') sonar({ tono: viento === 'avisa' ? 500 : 200, hasta: viento === 'avisa' ? 900 : 120, dura: viento === 'avisa' ? 0.7 : 1.4, onda: 'sine', volumen: 0.05 }); }
    this.m.tarjeta({ titulo: viento === 'calma' ? 'Calma: tirá de la soga' : viento === 'avisa' ? 'Silba: se viene' : 'Ráfaga: esperá', grande: `${this.izada.van} de ${TIRONES}`, parte: this.izada.van / TIRONES, apura: viento !== 'calma' });
  }
  olvidar(): void { this.alza = null; this.izada = new Izada(); }
}
