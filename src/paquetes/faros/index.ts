import * as THREE from 'three';
import type { Juego } from '../../motor/juego';
import { ALTO, CENTRO } from '../../motor/mundo';
import { sonar } from '../../motor/sonido';
import type { ContextoGeneracion, Paquete, Vec3 } from '../../motor/tipos';

const CANTIDAD = 5, COSTO = 20;
const APAGADO = 'faros:apagado', ENCENDIDO = 'faros:encendido';

/** Los faros están sólo en casa. */
const lugares = (j: Juego) => (j.datos.faros as Vec3[] | undefined) ?? [];
/** Hasta dónde se ve en los demás archipiélagos. */
const VISTA_LEJOS = 150;
const encendidos = (j: Juego) => lugares(j).filter((p) => j.esBloque(p, ENCENDIDO)).length;

/** El objetivo del juego: encender los faros para que la bruma retroceda. */
export default {
  id: 'faros',
  requiere: ['base', 'archipielago'],
  instalar(r) {
    const haces = new Map<string, THREE.Mesh>();
    let festejado = false;

    const ponerHaz = (j: Juego, p: Vec3) => {
      const clave = p.join(), on = j.esBloque(p, ENCENDIDO), viejo = haces.get(clave);
      if (viejo) j.render.objetos.remove(viejo);
      const h = haz(on);
      h.position.set(p[0] + 0.5, p[1] + 36, p[2] + 0.5);
      haces.set(clave, h);
      j.render.objetos.add(h);
    };
    const despejar = (j: Juego) => { j.visibilidad = j.distancia ? VISTA_LEJOS : 58 + encendidos(j) * 26; };

    r.bloque({
      id: APAGADO, nombre: 'Faro apagado', arriba: '#4b4c55', lado: '#44454e', textura: 'cristal', dureza: Infinity, brillo: 0.05, colocable: false,
      alUsar(j, pos) {
        const moneda = j.registro.num('base:moneda');
        if (!j.inventario.gastar(moneda, COSTO)) {
          j.avisar(`Este faro pide ${COSTO} monedas. Tenés ${j.inventario.cuenta(moneda)}.`);
          return true;
        }
        j.ponerBloque(pos, ENCENDIDO);
        j.jugador.nacer = [...j.jugador.pos];
        j.render.particulas.estallar(pos, j.registro.def(j.registro.num(ENCENDIDO)), 50);
        [392, 494, 587, 784].forEach((tono, i) => sonar({ tono, dura: 0.7, volumen: 0.09, demora: i * 0.13 }));
        ponerHaz(j, pos);
        despejar(j);
        j.eventos.emitir('experiencia', { puntos: 30 });
        j.eventos.emitir('logro', { que: 'faro' });
        if (encendidos(j) === lugares(j).length && !festejado) {
          festejado = true;
          j.avisar('Encendiste los cinco faros. La bruma se abrió: el archipiélago es tuyo para construir.', 9000);
        } else j.avisar('Faro encendido. La bruma retrocede y ahora reaparecés acá.', 4500);
        j.guardar();
        return true;
      },
    });
    r.bloque({
      id: ENCENDIDO, nombre: 'Faro', arriba: '#ffe3a6', lado: '#ffd185', textura: 'cristal', dureza: Infinity, brillo: 1,
      luz: { color: [1, 0.8, 0.42], radio: 16 }, colocable: false, alUsar: () => true,
    });

    r.etapa({ id: 'islas-de-faro', cosido: 'no', orden: 10, generar: reservarIslas });
    r.etapa({ id: 'faros', orden: 60, generar: construir });
    r.contador({ id: 'faros', discreto: true, etiqueta: 'faros', color: '#ffc65c', valor: (j) => (j.distancia ? '' : `${encendidos(j)}/${lugares(j).length}`) });
    r.lugar({ id: 'faros', lista: (j) => lugares(j).map((p) => {
      const on = j.esBloque(p, ENCENDIDO);
      return { id: `faro:${p.join()}`, nombre: on ? 'Faro' : 'Faro apagado', ...(on ? {} : { detalle: `Se enciende con ${COSTO} monedas` }), pos: p, signo: 'faro', color: on ? '#ffc65c' : '#ff9f8a' };
    }) });
    r.sistema({
      id: 'faros',
      iniciar(j) {
        festejado = encendidos(j) === lugares(j).length;
        haces.clear();
        lugares(j).forEach((p) => ponerHaz(j, p));
        despejar(j);
      },
    });
  },
} satisfies Paquete;

function reservarIslas({ islas, azar }: ContextoGeneracion): void {
  const giro = azar() * Math.PI * 2, c = CENTRO;
  for (let i = 0; i < CANTIDAD; i++) {
    const a = giro + (i / CANTIDAD) * Math.PI * 2 + (azar() - 0.5) * 0.3;
    islas.push({ x: Math.round(c + Math.cos(a) * 55), z: Math.round(c + Math.sin(a) * 55), y: 26 + Math.floor(azar() * 13), r: 12 + azar() * 2, tipo: 'faro' });
  }
}

function construir({ islas, mundo, num, datos }: ContextoGeneracion): void {
  const ladrillo = num('base:ladrillo'), faros: Vec3[] = [];
  for (const I of islas.filter((i) => i.tipo === 'faro')) {
    // En el Mundo Cosido el suelo ya está parejo ahí: medir desde arriba lo dejaría sobre la copa de un árbol.
    const y0 = I.hecha ? I.y : mundo.cima(I.x, I.z);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      for (let y = y0 + 1; y < ALTO; y++) mundo.poner(I.x + dx, y, I.z + dz, 0);
      if (Math.abs(dx) + Math.abs(dz) < 4) for (let y = y0; y > y0 - 4; y--) mundo.poner(I.x + dx, y, I.z + dz, ladrillo);
    }
    mundo.poner(I.x, y0 + 1, I.z, ladrillo);
    mundo.poner(I.x, y0 + 2, I.z, num(APAGADO));
    faros.push([I.x, y0 + 2, I.z]);
  }
  datos.faros = faros;
}

/** Columna de luz que se desvanece hacia arriba. */
function haz(encendido: boolean): THREE.Mesh {
  const radio = encendido ? 0.7 : 0.2, g = new THREE.CylinderGeometry(radio, radio, 70, 12, 1, true);
  const p = g.getAttribute('position'), color = new THREE.Color(encendido ? '#ffdb80' : '#ff806b'), c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) c.set([color.r, color.g, color.b, p.getY(i) < 0 ? 0.13 : 0], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
}
