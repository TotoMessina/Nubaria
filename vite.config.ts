import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // La compilación deja un único dist/index.html que se abre con doble clic.
  base: './', plugins: [viteSingleFile()],
  // Varias pruebas arman mundos enteros, que con la computadora ocupada tardan más que los 5 segundos de siempre.
  test: { testTimeout: 30_000 },
});
