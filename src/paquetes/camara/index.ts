import type { Juego } from '../../motor/juego';
import type { Paquete } from '../../motor/tipos';
import { Fisico, type Niveles } from '../fisico/reglas';
import { actual, leer } from '../poderes/reglas';
import { TRAJES } from '../poderes/trajes';
import type { Persona } from '../habitantes/persona';
import { vestir } from '../ropa/figura';
import { alDia, atuendoDe, type Guardado } from '../ropa/prendas';
import { ropaDe } from '../ropa/viva';
import { CuerpoEntero } from './cuerpo';
import type { CamaraViva } from './viva';

/** En Las Brasas y en el fondo del mar la ropa duerme: se arma con lo que quedó guardado. */
function deLoGuardado(j: Juego): Persona {
  const g = alDia((j.deDormido('ropa') ?? {}) as Partial<Guardado>), p = leer(j.deDormido('poderes'));
  return vestir(atuendoDe(g), g.aspecto, p.activo && p.puesto && actual(p)?.titulo ? TRAJES[p.activo] : undefined, new Fisico((j.deDormido('fisico') ?? {}) as Partial<Niveles>).niveles);
}

/** Quien juega, de cuerpo entero, cuando la cámara está afuera. La cámara la mueve `render/vista.ts`. */
export default {
  id: 'camara',
  requiere: ['base'],
  instalar(r) {
    let cuerpo: CuerpoEntero | null = null;
    r.sistema({
      id: 'camara',
      iniciar(j: Juego) {
        if (typeof document === 'undefined') return;
        // Al cambiar de mundo ya se tiró lo que había.
        cuerpo?.olvidar();
        cuerpo ??= new CuerpoEntero();
        cuerpo.objeto.visible = false;
        j.render.objetos.add(cuerpo.objeto);
        const yo = cuerpo;
        j.datos.camara = { punta: () => (j.render.vista.afuera ? yo.punta() : null) } satisfies CamaraViva;
      },
      actualizar(j, dt) {
        const ropa = ropaDe(j);
        if (!cuerpo) return;
        // Se hace recién cuando se la va a ver, y ahí se la mantiene al día.
        if ((cuerpo.objeto.visible = j.render.vista.afuera)) cuerpo.vestir(ropa?.version ?? 0, () => ropa?.figura() ?? deLoGuardado(j));
        if (cuerpo.objeto.visible) cuerpo.actualizar(j, dt);
      },
    });
  },
} satisfies Paquete;
