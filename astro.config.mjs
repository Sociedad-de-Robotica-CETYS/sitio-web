// @ts-check
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';

// Carpeta del proyecto, para revisar archivos de public/ (p. ej. el kit PDF) durante el build.
process.env.RAIZ_PROYECTO = fileURLToPath(new URL('.', import.meta.url));

// Configuración del sitio de la SRC. Ver docs/PROPUESTA-ARQUITECTURA.md (D2).
export default defineConfig({
  site: 'https://srcetystj.com',
  // Todas las URL terminan en "/" (así las sirve Cloudflare sin redirecciones extra).
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Astro 7 usa 'jsx' por defecto y elimina espacios entre elementos en línea.
  compressHTML: true,
  // Un id de contenido o una ruta duplicados detienen el build en vez de solo avisar.
  prerenderConflictBehavior: 'error',
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    // Español en "/", inglés en "/en/".
    routing: { prefixDefaultLocale: false },
    // Sin `fallback`: el de Astro trabaja por archivo de ruta, no por entrada.
    // El respaldo a español se hace en src/lib/traduccion.ts.
  },
  // La CSP (public/_headers) solo permite scripts en archivo: ninguno debe quedar incrustado en el HTML.
  vite: { build: { assetsInlineLimit: 0 } },
  image: { layout: 'constrained', responsiveStyles: true },
});
