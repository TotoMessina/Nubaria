import { crearAzar, hashTexto } from '../../motor/azar';
import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import type { ContextoGeneracion, DefBioma } from '../../motor/tipos';

export const BIOMA_INICIAL = 'bosque';

/** Reparte como un mazo: no repite un bioma hasta que salieron todos. */
export function asignarBiomas({ islas, biomas, azar }: ContextoGeneracion): void {
  let mazo: DefBioma[] = [];
  const barajar = () => {
    // Primero uno de cada uno; las copias extra por peso van después.
    const unos = [...biomas], extra = biomas.flatMap((b) => Array<DefBioma>(Math.max(0, (b.peso ?? 1) - 1)).fill(b));
    for (const m of [unos, extra]) for (let i = m.length - 1; i > 0; i--) {
      const k = Math.floor(azar() * (i + 1));
      [m[i], m[k]] = [m[k]!, m[i]!];
    }
    return [...unos, ...extra];
  };
  for (const I of islas) {
    if (I.tipo === 'central') { I.bioma = biomas.find((b) => b.id === BIOMA_INICIAL)!; continue; }
    if (!mazo.length) mazo = barajar();
    I.bioma = mazo.shift()!;
  }
}

export function decorar(ctx: ContextoGeneracion): void {
  ctx.islas.forEach((I, i) => I.bioma!.decorar({ ...ctx, azar: crearAzar(ctx.semilla ^ hashTexto(`${I.bioma!.id}/${i}`)) }, I));
}

/** Bioma de la isla donde está quien juega, si hay una. */
export function biomaActual(j: Juego): DefBioma | undefined {
  const [x, y, z] = j.jugador.pos, cosido = j.datos.cosido as { biomaEn(x: number, z: number): DefBioma | undefined } | undefined;
  if (cosido) return cosido.biomaEn(x, z);
  return j.islas.find((i) => Math.hypot(i.x - x, i.z - z) < i.r * 1.2 && Math.abs(i.y - y) < 20)?.bioma;
}

/** Avisa al pisar un bioma por primera vez, los cuenta y tiñe el aire. */
export function descubrimientos(r: Registro): void {
  let vistos = new Set<string>(), espera = 0, cargado = false;
  r.contador({ id: 'biomas', discreto: true, etiqueta: 'biomas', color: '#ffa08a', valor: () => `${r.biomas.filter((b) => vistos.has(b.id)).length}/${r.biomas.length}` });
  r.sistema({
    id: 'descubrimientos',
    cargar(_, datos) { vistos = new Set((datos as string[]).filter((id) => r.tierras.some((b) => b.id === id))); cargado = true; },
    viaja: true,
    guardar: () => [...vistos],
    iniciar(j) {
      if (!cargado) vistos = new Set();
      cargado = false;
      vistos.add(BIOMA_INICIAL);
      j.render.particulas.aire = biomaActual(j)?.aire ?? '#ffedb8';
    },
    actualizar(j, dt) {
      if ((espera -= dt) > 0) return;
      espera = 0.3;
      const b = biomaActual(j);
      if (!b) return;
      j.render.particulas.aire = b.aire;
      if (!j.jugador.enSuelo || vistos.has(b.id)) return;
      vistos.add(b.id);
      // Los dominios ya se presentan solos.
      if (!b.cosido) j.avisar(`Descubriste ${b.nombre}.`, 4000);
      j.eventos.emitir('contadores', undefined);
    },
  });
}
