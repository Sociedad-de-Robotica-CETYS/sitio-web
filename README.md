# Sitio web de la Sociedad de Robótica CETYS (SRC)

Sitio estático bilingüe (español en `/`, inglés en `/en/`) de la SRC, CETYS Universidad Campus Tijuana.
Hecho con **Astro 7** y editado por la mesa directiva con **Decap CMS** en `/admin`.

- **Para editar contenido:** lee [GUIA-EDICION.md](GUIA-EDICION.md). No necesitas este README.
- **Arquitectura y decisiones:** [docs/PROPUESTA-ARQUITECTURA.md](docs/PROPUESTA-ARQUITECTURA.md).
- **Antes del lanzamiento:** [docs/VERIFICACION-DATOS-SEMBRADOS.md](docs/VERIFICACION-DATOS-SEMBRADOS.md).

## Requisitos

- **Node.js 24 LTS** (Astro 7 pide 22.12 o más, versión par): `winget install OpenJS.NodeJS.LTS`.
- **Git.**
- **En Windows, usa Git Bash** para los comandos. En Windows PowerShell 5.1 con la política de ejecución
  predeterminada, `npm` falla. No hace falta cambiar esa política.
- Trabaja **fuera de OneDrive** (por ejemplo en `C:\dev\`): OneDrive bloquea archivos de `node_modules`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias (la primera vez) |
| `npm run dev` | Sitio en http://localhost:4321 (modo prueba: muestra los EJEMPLO con banner rojo) |
| `npm run cms` | Proxy de Decap para editar en local. Con `npm run dev` corriendo, abre http://localhost:4321/admin/index.html |
| `npm run build` | Build **estricto** (producción): oculta los EJEMPLO y **falla** si queda alguno en páginas o textos |
| `npm run build:prueba` | Build de prueba (como las vistas previas) |
| `npm run check` | Revisión de tipos de TypeScript |
| `npm run verificar-panel` | Revisa que `public/admin/config.yml` y los archivos de contenido coincidan campo por campo |
| `npm run sitio:local` | Sirve `dist/` con el motor de Cloudflare en http://localhost:8787 (encabezados, 301 y 404 como en producción) |
| `npm run limpiar-ejemplos` | Lista el contenido de EJEMPLO; con `-- --borrar` lo borra (por marca, no por nombre) |

> En local, `/admin/` (sin `index.html`) da 404 con `astro dev`; en producción sí funciona.
> El modo local de Decap no tiene flujo editorial: "Publicar" escribe directo en tus archivos y tú haces el commit.

## Estructura

```
src/
├── content.config.ts     # esquemas de las 17 colecciones (espejo de public/admin/config.yml)
├── content/              # el contenido (YAML), editado desde /admin
├── assets/               # imágenes: marca/, ejemplos/ (se borra al lanzar) y subidas por colección/entrada
├── lib/                  # contenido, traducción y respaldo a español, logros, revisión de EJEMPLO, SEO
├── i18n/                 # textos de interfaz (ui.ts) y rutas por idioma
├── layouts/ components/  # estructura y piezas visuales
├── views/                # el cuerpo de cada página; recibe `lang`
├── pages/ y pages/en/    # envoltorios de ~6 líneas por página e idioma
└── styles/               # tokens.css (colores con contraste verificado) y global.css
public/admin/             # Decap CMS: index.html + config.yml
scripts/                  # verificar-panel, limpiar-ejemplos, generar-marca
```

**Regla de oro:** si cambias un campo en `src/content.config.ts`, cámbialo también en
`public/admin/config.yml` y corre `npm run verificar-panel`. Si el panel no conoce un campo,
**Decap lo borra** del archivo al guardar.

## Idiomas

- Rutas con el i18n de Astro: `/robots/titan/` y `/en/robots/titan/` (mismos segmentos en ambos idiomas).
- El contenido tiene el español obligatorio y el inglés opcional en el bloque `en` (o campos `_en` en listas).
- **Diseño:** azul marino de la SRC, tipografía Archivo servida desde el propio sitio (`@fontsource-variable/archivo`,
  licencia OFL). Toda animación respeta "reducir movimiento" y las que se mueven solas tienen pausa.
- **Escenas:** cada pestaña tiene la suya en su encabezado. Los componentes están en `src/components/escenas/` (y
  `PistaFinderbot.astro`), los motores en `src/lib/escenas/` y los robots en `src/lib/modelos/`. Todas comparten el motor
  3D (`3d.ts`, canvas 2D, sin librerías) y el arranque, la pausa y el tamaño (`bucle.ts`).

  | Pestaña | Escena | De dónde sale |
  |---|---|---|
  | Inicio | Minisumo | Primera pelea: video de la UTT 2026 (`sumo-utt.ts`). Las demás, al azar. Tocar a Mini Lolazo la repite |
  | Nosotros | Huella | Trazos del emblema oficial (`src/lib/huella.ts`) |
  | Robots | Sala 3D | Modelos de Peque Lolazo MK3 (CAD) y Mini Lolazo (renders y videos) |
  | Competencias | Seguidor de línea | Pista de MECAMEX 2025, rectificada de un video (`pista-mecamex.ts`) |
  | Noticias | Sumo de 3 kg | Mismo motor del minisumo |
  | Únete | FinderBot | Pista del reglamento de la SRC. Tocar el robot (o escribir `mk3`) repite la corrida de 18 s de la UTT 2026 |
  | Patrocinadores | Hockeybot | Los logos de las bandas salen de Patrocinadores (los activos) |
  | Contacto | Mini Lolazo | Voltea hacia el cursor o el enlace enfocado |

  `peque-lolazo-casco.json` es la forma exterior simplificada del CAD; el STEP no está en el repositorio, que es público.
  Si se toca un motor, correr su prueba: `npm run probar-finderbot`, `npm run probar-sumo` o `npm run probar-hockey`.
- **Transición entre páginas** (`src/styles/global.css` y `public/js/transiciones.js`): entre pestañas se desliza en el
  sentido del menú; al abrir un robot o una noticia, su foto viaja a la ficha (`data-viaja`). Chrome y Edge preparan la
  página al apuntar al enlace (`public/especulacion.json`). En Firefox la página nueva solo aparece con un fundido.

## Idiomas

- Rutas con el i18n de Astro: `/robots/titan/` y `/en/robots/titan/` (mismos segmentos en ambos idiomas).
- El contenido tiene el español obligatorio y el inglés opcional en el bloque `en` (o campos `_en` en listas).
- **Diseño:** la base es la manta de la SRC (azul marino con el círculo del dohyo). Tipografía Archivo servida desde el
  propio sitio (`@fontsource-variable/archivo`, licencia OFL). El combate del inicio es `src/components/Dohyo.astro`.
  Toda animación respeta "reducir movimiento".
- **Simulación de FinderBot** (página Únete, `src/components/PistaFinderbot.astro`): la pista y los vasos son los del
  reglamento de la SRC. El motor está en `src/lib/finderbot.ts`, el dibujo 3D en `src/lib/dibujo-finderbot.ts` y el robot en
  `src/lib/robot-finderbot.ts`. `robot-casco.json` es la forma exterior simplificada del CAD de Peque Lolazo MK3 (el STEP no
  está en el repositorio, que es público); lo que el CAD no trae está hecho a mano en ese archivo.
  Easter egg: al tocar el robot, o escribir `mk3`, repite su corrida de 18 s en la UTT 2026 (`src/lib/corrida-utt.ts`,
  sacada del video). Si se toca el motor, correr `npm run probar-finderbot`: simula cientos de corridas y falla si el robot
  se cae, atraviesa una línea, no saca los 14 vasos en 2 minutos o la corrida de la UTT deja de coincidir.
- **Transición entre páginas:** la página nueva empuja a la anterior (`src/styles/global.css`, sentido en
  `public/js/transiciones.js`). Funciona en Chrome, Edge y Safari recientes; en Firefox la página nueva solo entra deslizándose.
- **Respaldo a español** (`src/lib/traduccion.ts`): toda página en español tiene su versión `/en/`; si falta la
  traducción, muestra el español con `lang="es"` y un aviso, y su `canonical` apunta a la versión en español.
  Las noticias se traducen completas o no se traducen (título y cuerpo).
- No se usa el i18n de Decap ni el `fallback` de Astro (ver la propuesta, D1 y D3).

## Modos de build: prueba y estricto

`src/lib/entorno.ts` decide. **Lo predeterminado es estricto.** Es de prueba solo si:

- `astro dev`, o `npm run build:prueba` (`--mode prueba`), o `MODO=prueba`;
- una vista previa de Netlify (`CONTEXT=deploy-preview|branch-deploy`) o de Cloudflare Pages (`CF_PAGES_BRANCH≠main`);
- `PERMITIR_EJEMPLOS=true` en producción **antes del lanzamiento** y fuera de srcetystj.com.

| | Prueba | Estricto |
|---|---|---|
| Entradas de EJEMPLO | Visibles con etiqueta roja | Ocultas |
| Problemas de contenido (`src/lib/revision.ts`) | Banner "Esto detendrá la publicación" | **El build falla** con la lista en español |
| Indexación | `noindex` | Normal |

## Lanzamiento (en este orden)

1. Revisar [docs/VERIFICACION-DATOS-SEMBRADOS.md](docs/VERIFICACION-DATOS-SEMBRADOS.md) completa.
2. Editar en el panel las páginas marcadas como EJEMPLO (Inicio y Patrocinadores) y desmarcarlas.
3. `npm run limpiar-ejemplos` → revisar la lista → `npm run limpiar-ejemplos -- --borrar` → commit.
4. Borrar la variable `PERMITIR_EJEMPLOS` en GitHub y publicar: debe salir **en verde en modo estricto** en `workers.dev`.
5. **Solo entonces** conectar srcetystj.com (con el inventario de DNS hecho de antemano).
6. Cambiar `URL_PRODUCCION` a `https://srcetystj.com` y volver a publicar, para que `canonical` y las imágenes para redes usen el dominio final.

Pasos detallados (dominio, login, www, DNSSEC): [docs/DESPLIEGUE-CLOUDFLARE.md](docs/DESPLIEGUE-CLOUDFLARE.md#6-lanzamiento-después-de-la-transferencia-del-dominio-antes-del-15-de-diciembre-de-2026).

## Hosting

**Cloudflare**: Worker de solo archivos estáticos, publicado desde GitHub Actions.
Por qué: [docs/COMPARACION-HOSTING.md](docs/COMPARACION-HOSTING.md). Configuración paso a paso:
[docs/DESPLIEGUE-CLOUDFLARE.md](docs/DESPLIEGUE-CLOUDFLARE.md). Plan B: [docs/PLAN-B-GITHUB-PAGES.md](docs/PLAN-B-GITHUB-PAGES.md).

| Archivo | Qué hace |
|---|---|
| `wrangler.jsonc` | Worker `sitio-src` que sirve `dist/` (sin código: peticiones gratis e ilimitadas) |
| `.github/workflows/publicar.yml` | En cada cambio de `main`: build estricto + `wrangler deploy`; si falla, abre un issue asignado a los responsables |
| `.github/workflows/vista-previa.yml` | En cada borrador del panel (`cms/…`): build de prueba + Cloudflare Pages + estado `deploy/vista-previa` para Decap |
| `login/` + `.github/workflows/publicar-login.yml` | Worker `decap-auth`: inicio de sesión con GitHub para `/admin` |
| `public/_redirects` | 301 de las páginas del WordPress anterior |
| `public/_headers` | Política de seguridad (CSP) del sitio y del panel, caché de `/_astro/` |
| `scripts/copiar-404-en.mjs` | Deja `dist/en/404.html` para el 404 en inglés |

**El dominio y el DNS no se han tocado.** La transferencia de srcetystj.com a Cloudflare (a nombre de la sociedad)
se coordina con quien administra la cuenta de Ecolohosting, con fecha objetivo antes del 15 de diciembre de 2026.
Mientras tanto el sitio vive en `https://sitio-src.soc-robotica-tij.workers.dev` como sitio de prueba.

## Verificado en el panel local (octubre de 2026)

- Decap 3.16.3 acepta `config.yml` (sin errores de esquema).
- Subir una foto de 3000 × 2000 px (1.1 MB, JPG) desde una entrada nueva la guarda en
  `src/assets/<colección>/<entrada>/`, la convierte a WebP de 2000 px (234 KB) y escribe la ruta relativa
  `../../assets/…`, que el `image()` de Astro procesa sin errores.
- Si se cambia el nombre de una entrada, las fotos nuevas van a una carpeta con el nombre nuevo, pero la ruta
  guardada sigue siendo correcta (no se rompe el build).
- Las fechas vaciadas se guardan como `""` y el esquema las acepta.
- En el panel, las miniaturas de las imágenes de EJEMPLO no se ven (Decap las busca en la carpeta de la
  entrada); en el sitio sí se ven. Desaparece al borrar los EJEMPLO.

## Bitácora de accesos

Sin contraseñas. Revisar en cada relevo de la mesa.

| Qué | Dónde / quién | Última revisión |
|---|---|---|
| Organización de GitHub `Sociedad-de-Robotica-CETYS` — owners (mínimo 2, con 2FA) | Mentor docente: ____ · Presidencia: ____ · Vicepresidencia: ____ | |
| Repositorio | `Sociedad-de-Robotica-CETYS/sitio-web` (público) | |
| OAuth App del login del panel | Registrada **en la organización** (no en una cuenta personal) · Worker `decap-auth` (carpeta `login/`) | |
| Cuenta de Cloudflare | Correo de la sociedad (soc.robotica.tij@cetys.edu.mx) · Super Administrators: ____ · subdominio workers.dev: `soc-robotica-tij` | |
| Tokens de API de Cloudflare | `sitio-src-produccion` (entorno `produccion`) y `sitio-src-previas` (entorno `previas`) en GitHub | |
| Credenciales de GitHub y Cloudflare y códigos de recuperación del 2FA | **Doc privado del Drive de la SRC** (se entrega en cada relevo): ____ | |
| Dominio srcetystj.com | Hoy en Ecolohosting (cuenta del expresidente) → transferir a Cloudflare a nombre de la sociedad antes del 15/12/2026 · vence: ____ · paga: ____ | |
| Avisos de publicación fallida | Issue asignado a la variable `RESPONSABLES_AVISOS`: ____ | |
