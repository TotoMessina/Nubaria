import { describe, expect, it } from 'vitest';
import type { Persona } from '../src/motor/tipos';
import { respuesta } from '../src/paquetes/trato/frases';
import { ACCIONES, CARACTERES, caracterDe, chance, corazonesDe, humorDe, nuevo, POR_DIA, posibles, relacionDe, tratar, type Accion, type Caracter } from '../src/paquetes/trato/reglas';

const YO = { animo: 0.5, sucio: 0 }, TODAS = Object.keys(ACCIONES) as Accion[];
const con = (c: Caracter): number => { for (let s = 1; ; s++) if (caracterDe(s) === c) return s; };
const persona = (mas: Partial<Persona> = {}): Persona => ({ id: 'x', semilla: con('alegre'), ...mas });

describe('trato con la gente', () => {
  it('hay de todos los caracteres, y cada quien tiene siempre el mismo', () => {
    const cuenta = new Map<string, number>();
    for (let s = 0; s < 1200; s++) { const c = caracterDe(s * 37); expect(caracterDe(s * 37)).toBe(c); cuenta.set(c, (cuenta.get(c) ?? 0) + 1); }
    expect(cuenta.size).toBe(Object.keys(CARACTERES).length);
    for (const n of cuenta.values()) expect(n).toBeGreaterThan(120);
  });
  it('lo que gusta depende del carácter', () => {
    const g = nuevo(), k = (a: Accion, c: Caracter) => { const p = persona({ id: c, semilla: con(c) }), r = relacionDe(g, c); r.humor = 'normal'; return chance(a, p, r, 1, YO); };
    expect(k('chiste', 'alegre')).toBeGreaterThan(k('chiste', 'grunon'));
    expect(k('escuchar', 'timido')).toBeGreaterThan(k('chiste', 'timido'));
    expect(k('discutir', 'grunon')).toBeGreaterThan(k('discutir', 'timido'));
  });
  it('repetir cansa, el olor molesta y a quien está mal le sirve que lo escuchen', () => {
    const p = persona(), r = relacionDe(nuevo(), 'x');
    r.humor = 'normal';
    const antes = chance('chiste', p, r, 1, YO);
    r.hizo = ['chiste', 'chiste'];
    expect(chance('chiste', p, r, 1, YO)).toBeLessThan(antes);
    expect(chance('elogio', p, r, 1, { ...YO, sucio: 1 })).toBeLessThan(chance('elogio', p, r, 1, YO));
    r.humor = 'triste'; const triste = chance('escuchar', p, r, 1, YO);
    r.humor = 'normal'; expect(triste).toBeGreaterThan(chance('escuchar', p, r, 1, YO));
  });
  it('el romance es sólo con adultos sin pareja', () => {
    const r = relacionDe(nuevo(), 'x'), de = (p: Persona) => posibles(p, r).map((x) => x.accion);
    r.puntos = 100; r.chispa = 100;
    for (const p of [persona(), persona({ nino: true }), persona({ nino: true, disponible: true }), persona({ nino: true, pareja: true })]) { expect(de(p)).not.toContain('coqueteo'); expect(de(p)).not.toContain('beso'); }
    expect(de(persona({ disponible: true }))).toContain('beso');
    r.chispa = 0;
    expect(de(persona({ disponible: true }))).toContain('coqueteo');
    expect(de(persona({ disponible: true, pareja: true }))).toContain('beso');
  });
  it('sin confianza no se abraza', () => {
    const r = relacionDe(nuevo(), 'x');
    expect(posibles(persona(), r).find((x) => x.accion === 'abrazo')!.falta).toBeTruthy();
    r.puntos = 40;
    expect(posibles(persona(), r).find((x) => x.accion === 'abrazo')!.falta).toBeUndefined();
  });
  it('la amistad sube con tope por día, y pelear la baja sin pasar de cero', () => {
    const g = nuevo(), p = persona(), r = relacionDe(g, 'x');
    for (let k = 0; k < 40; k++) tratar(TODAS[k % 5]!, p, g, YO, () => 0);
    expect(r.puntos).toBe(POR_DIA);
    g.dia++;
    tratar('elogio', p, g, YO, () => 0);
    expect(r.puntos).toBeGreaterThan(POR_DIA);
    for (let k = 0; k < 20; k++) tratar('discutir', p, g, YO, () => 0.999);
    expect(r.puntos).toBe(0);
    expect(humorDe(p, r, g.dia)).toBe('enojado');
  });
  it('si la amistad la lleva el pueblo, se suma ahí', () => {
    let puntos = 50;
    const g = nuevo(), p: Persona = { id: 'v', semilla: 3, get amistad() { return puntos; }, querer: (k) => { puntos += k; } };
    const e = tratar('elogio', p, g, YO, () => 0);
    expect(puntos).toBe(50 + e.puntos);
    expect(relacionDe(g, 'v').puntos).toBe(0);
    expect(corazonesDe(p, relacionDe(g, 'v'))).toBe(2);
  });
  it('siempre hay algo para contestar', () => {
    for (const a of TODAS) for (const r of ['encanta', 'bien', 'mal'] as const) for (const x of [persona(), persona({ nino: true }), persona({ pena: 'hambre' })]) for (const t of [0, 0.5, 0.999]) expect(respuesta(a, r, x, 1, () => t).length, `${a} ${r}`).toBeGreaterThan(3);
  });
});
