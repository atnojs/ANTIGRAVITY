import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

// Las pruebas leen texto.pdf e informe.docx: se copian a dist-test al compilar.
function copiarFixtures() {
  return {
    name: 'copiar-fixtures',
    closeBundle() {
      const origen = resolve(process.cwd(), 'test/fixtures');
      const destino = resolve(process.cwd(), 'dist-test/test/fixtures');
      mkdirSync(destino, { recursive: true });
      for (const file of readdirSync(origen)) copyFileSync(resolve(origen, file), resolve(destino, file));
    },
  };
}

// Configuración solo para pruebas locales: añade la página test/index.html.
export default defineConfig({
  plugins: [react(), copiarFixtures()],
  base: '/',
  build: {
    outDir: 'dist-test',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        test: resolve(process.cwd(), 'test/index.html'),
        app: resolve(process.cwd(), 'test/app.html'),
        audio: resolve(process.cwd(), 'test/audio.html'),
      },
    },
  },
});
