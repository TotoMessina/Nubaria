import { FiguraRes } from '../granja/figuras';
import type { Oveja } from './logicas';
import type { Vivo } from './vivo';

export { FiguraBuho, FiguraGrulla } from './aves';
export { FiguraCangrejo, FiguraCaracol, FiguraLagarto, FiguraRobot, FiguraSalamandra, FiguraTortuga } from './bajos';
export { FiguraCiervito, FiguraGato, FiguraMono, FiguraPastor, FiguraZorro } from './peludos';
export { FiguraGarabato, FiguraNube } from './planos';

/** La oveja de la granja, suelta en el campo. */
export class FiguraOveja extends FiguraRes {
  constructor(i: number) { super('ovejas', i === 3 ? 3 : 0); }
  actualizar(l: Vivo, dt: number): void { const { r } = l as Oveja; this.mover({ cuerpo: l.cuerpo, animo: l.duerme ? 'duerme' : r.alarma > 0 ? 'mira' : 'come' } as unknown as Parameters<FiguraRes['mover']>[0], { especie: 'ovejas', rinde: 1, edad: 1e9, tam: 0.92 + ((l as Oveja).i % 3) * 0.07, falta: 0 } as unknown as Parameters<FiguraRes['mover']>[1], dt); }
}
