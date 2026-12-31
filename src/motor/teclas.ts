const CLAVE = 'nubaria-teclas';

/** Lo que se puede hacer con el teclado, con su nombre en el menú y la tecla de fábrica. */
export const ACCIONES = {
  avanzar: ['Avanzar', 'KeyW'],
  atras: ['Retroceder', 'KeyS'],
  izquierda: ['Ir a la izquierda', 'KeyA'],
  derecha: ['Ir a la derecha', 'KeyD'],
  saltar: ['Saltar y planear', 'Space'],
  correr: ['Correr', 'KeyR'],
  agacharse: ['Agacharse', 'ShiftLeft'],
  tirar: ['Tirar (mantener: todo)', 'KeyQ'],
  mochila: ['Mochila', 'KeyE'],
  mapa: ['Mapa y cuaderno', 'KeyM'],
  guia: ['Guía: qué se puede hacer', 'KeyG'],
  habilidades: ['Habilidades', 'KeyH'],
  deseos: ['Deseos y sueños', 'KeyJ'],
  personaje: ['Tu personaje', 'KeyC'],
  magia: ['Elegir hechizo', 'KeyF'],
  poder: ['Tu poder (mantener)', 'KeyV'],
  camara: ['Cambiar la cámara', 'KeyT'],
  orden: ['Dar una orden en batalla', 'KeyX'],
} as const;
export type Accion = keyof typeof ACCIONES;
const TODAS = Object.keys(ACCIONES) as Accion[];

/** Atajos que se suman mientras nadie use esa tecla para otra cosa. */
const EXTRAS: Record<string, Accion> = { ControlLeft: 'correr', KeyI: 'mochila', Tab: 'mochila' };
/** Tienen un uso fijo en el juego, en los menús o en el sistema. */
const RESERVADAS = /^(Escape|Enter|NumpadEnter|Tab|Digit[1-9]|Arrow.*|F\d+|Meta.*|OS.*|ContextMenu|PrintScreen|)$/;
/** Para una acción nueva cuya tecla de fábrica ya se estaba usando para otra cosa. */
const LIBRES = ['KeyN', 'KeyB', 'KeyK', 'KeyL', 'KeyJ', 'KeyH', 'KeyU', 'KeyO', 'KeyP', 'KeyZ', 'KeyX'];
const NOMBRES: Record<string, string> = {
  Space: 'Espacio', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', CapsLock: 'Bloq Mayús', Backspace: 'Borrar', Delete: 'Supr', Insert: 'Insert',
  Home: 'Inicio', End: 'Fin', PageUp: 'Re Pág', PageDown: 'Av Pág',
};

/** Las dos teclas Shift (o Ctrl, o Alt) son la misma. */
export const normal = (code: string) => code.replace(/^(Shift|Control|Alt)Right$/, '$1Left');

/** Qué tecla hace qué. Queda guardado en el navegador. */
export class Teclas {
  private mapa = this.fabrica();
  /** Letras según el teclado conectado; vacío si el navegador no lo dice. */
  private letras = new Map<string, string>();

  constructor() {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Record<string, unknown>;
      const m = this.fabrica(), elegidas = new Set<Accion>();
      for (const a of TODAS) { const c = g?.[a]; if (typeof c === 'string' && !RESERVADAS.test(c)) { m[a] = normal(c); elegidas.add(a); } }
      // Lo guardado es de antes de que existiera esta acción: que no le saque la tecla a otra.
      if (elegidas.size) for (const n of ['mapa', 'guia', 'habilidades', 'deseos', 'personaje', 'magia', 'poder', 'camara', 'orden'] as const) if (!elegidas.has(n)) m[n] = [ACCIONES[n][1], ...LIBRES].find((c) => TODAS.every((a) => a === n || m[a] !== c))!;
      // Si lo guardado dejó dos acciones en una tecla, se vuelve a las de fábrica.
      if (new Set(Object.values(m)).size === TODAS.length) this.mapa = m;
    } catch { /* sin almacenamiento o datos rotos */ }
  }
  private fabrica(): Record<Accion, string> { return Object.fromEntries(TODAS.map((a) => [a, ACCIONES[a][1]])) as Record<Accion, string>; }

  de(a: Accion): string { return this.mapa[a]; }
  accion(code: string): Accion | undefined {
    const c = normal(code);
    return TODAS.find((a) => this.mapa[a] === c) ?? EXTRAS[c];
  }
  /** Si la tecla ya era de otra acción, las intercambia. Devuelve false si no se puede usar. */
  asignar(a: Accion, code: string): boolean {
    const c = normal(code);
    if (RESERVADAS.test(c)) return false;
    const otra = TODAS.find((o) => this.mapa[o] === c);
    if (otra) this.mapa[otra] = this.mapa[a];
    this.mapa[a] = c;
    this.guardar();
    return true;
  }
  restablecer(): void { this.mapa = this.fabrica(); this.guardar(); }
  private guardar(): void { try { localStorage.setItem(CLAVE, JSON.stringify(this.mapa)); } catch { /* vale sólo por ahora */ } }

  async leerTeclado(): Promise<void> {
    try { this.letras = new Map(await (navigator as { keyboard?: { getLayoutMap?(): Promise<Map<string, string>> } }).keyboard?.getLayoutMap?.() ?? []); } catch { /* se usan los nombres comunes */ }
  }
  nombre(a: Accion): string {
    const c = this.mapa[a];
    return NOMBRES[c] ?? (this.letras.get(c)?.toUpperCase() || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '));
  }
}
