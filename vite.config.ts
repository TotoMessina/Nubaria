import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// La compilación deja un único dist/index.html que se abre con doble clic.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
