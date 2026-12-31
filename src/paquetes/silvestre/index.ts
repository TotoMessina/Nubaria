import type { Juego } from '../../motor/juego';
import { crearFondo, sonar } from '../../motor/sonido';
import type { Paquete } from '../../motor/tipos';
import type { Cosido } from '../cosido/tejido';
import { Flota } from './aire';
import { abierto, type Claros, conocer } from './entorno';
import { Prado } from './prado';
import { Rodar } from './rodar';
import { SECTORES, type Sector } from './sectores';
import { suelo, type Suelos } from './siembra';

/** Metros sin nada grande alrededor de una ciudad. */
const CIUDAD = 40;

/** El campo abierto del Mundo Cosido: lo que crece, flota y suena en cada dominio. Se dibuja cerca de quien juega y no se guarda nada. */
export default {
  id: 'silvestre',
  requiere: ['base', 'cosido'],
  instalar(r) {
    const cosido = (j: Juego) => (j.dimension ? undefined : (j.datos.cosido as Cosido | undefined)), fondo = crearFondo('bandpass');
    let suelos: Suelos | null = null, prado: Prado | null = null, flota: Flota | null = null, rueda: Rodar | null = null, oyendo = false, mira = 0, claros: Claros | undefined, sector: Sector | null = null, voz = 6, luz = 1;
    const soltar = (j: Juego): void => { prado?.liberar(); rueda?.liberar(); if (flota) j.render.objetos.remove(flota.objeto); prado = null; rueda = null; flota = null; sector = null; fondo(0, 400); };
    r.sistema({
      id: 'silvestre',
      iniciar(j) {
        // Lo dibujado se fue con el mundo anterior.
        prado = null; rueda = null; flota = null; sector = null; mira = 0; voz = 6; luz = 1;
        suelos ??= conocer(r);
        if (oyendo) return;
        oyendo = true;
        j.eventos.on('bloque:poner', ({ pos }) => prado?.tocar(pos[0], pos[2]));
        j.eventos.on('bloque:romper', ({ pos }) => prado?.tocar(pos[0], pos[2]));
        j.eventos.on('estado', (e) => { if (e !== 'juego') fondo(0, 400); });
      },
      actualizar(j, dt) {
        const c = cosido(j);
        if (!c) { if (prado) soltar(j); return; }
        if (prado && j.datos.claros !== claros) soltar(j);
        if (!prado) { const l = (claros = j.datos.claros as Claros | undefined); prado = new Prado(j, suelos!, j.semilla, abierto(j, c, CIUDAD), l && ((x, z) => l.some(([a, b, q]) => Math.hypot(a - x, b - z) < q))); flota = new Flota(); j.render.objetos.add(flota.objeto); }
        prado.actualizar(dt);
        const [x, y, z] = j.jugador.pos, a = Math.floor(x), b = Math.floor(z), adentro = j.jugador.sumergido || !j.mundo.dentro(a, 0, b) || y < j.mundo.techo[j.mundo.columna(a, b)]! - 14;
        if ((mira -= dt) <= 0) {
          mira = 0.5;
          const q = SECTORES[c.biomaEn(x, z)?.id ?? ''] ?? null;
          if (q !== sector) { sector = q; rueda?.liberar(); rueda = q?.rueda ? new Rodar(j, q.rueda, prado.objeto) : null; }
        }
        luz += ((j.esNoche ? 0.3 : 1) - luz) * Math.min(1, dt * 0.5);
        flota!.actualizar(dt, j.render.camara.position, adentro ? null : sector?.aire ?? null, luz, window.innerHeight);
        const [vx, , vz] = j.jugador.viento;
        rueda?.actualizar(dt, Math.hypot(vx, vz) > 0.1 ? Math.atan2(vz, vx) : 0.4, (p, q) => { const s = suelo(j.mundo, suelos!, Math.floor(p), Math.floor(q)); return !!s && SECTORES[s.bioma] === sector; });
        if (j.estado !== 'juego') return;
        const s = adentro ? null : sector?.sonido;
        fondo(s ? s.volumen * (0.8 + 0.2 * Math.sin(j.hora * 700)) : 0, s?.tono ?? 400);
        if (!s || (voz -= dt) > 0) return;
        const l = s.voces.filter((v) => v.noche === undefined || v.noche === j.esNoche), v = l[Math.floor(Math.random() * l.length)], tono = 0.92 + Math.random() * 0.16;
        voz = s.cada[0] + Math.random() * (s.cada[1] - s.cada[0]);
        for (const n of v?.notas ?? []) sonar({ ...n, tono: n.tono * tono, hasta: (n.hasta ?? n.tono) * tono });
      },
    });
  },
} satisfies Paquete;
