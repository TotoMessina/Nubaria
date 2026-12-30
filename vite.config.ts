import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

/** Cambia si cambia algo del código. Con eso el juego sabe si el mundo que dejó guardado lo hizo esta misma versión (ver `src/motor/copia.ts`). */
const huella = (): string => {
  const h = createHash('sha1');
  for (const f of readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).sort()) h.update(f).update(readFileSync(`src/${f}`));
  return h.digest('hex').slice(0, 16);
};

export default defineConfig(({ command }) => ({
  // La compilación deja un único dist/index.html que se abre con doble clic.
  base: './', plugins: [viteSingleFile()],
  define: command === 'build' ? { 'import.meta.env.VITE_HUELLA': JSON.stringify(huella()) } : {},
  // Varias pruebas arman mundos enteros, que con la computadora ocupada tardan más que los 5 segundos de siempre.
  test: { testTimeout: 90_000 },
}));
