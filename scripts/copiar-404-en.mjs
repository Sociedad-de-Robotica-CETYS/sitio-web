// Después del build: copia la página 404 en inglés a dist/en/404.html.
// Astro la genera como dist/en/404/index.html, pero Cloudflare (not_found_handling: "404-page")
// busca el archivo literal 404.html en cada carpeta. Así /en/ruta-inexistente muestra el 404 en inglés.
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), 'dist');
const origen = join(dist, 'en', '404', 'index.html');
if (existsSync(origen)) {
  copyFileSync(origen, join(dist, 'en', '404.html'));
  console.log('✓ dist/en/404.html');
}
