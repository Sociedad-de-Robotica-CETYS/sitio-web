# Propuesta de arquitectura: sitio web de la SRC (v2)

> **Estado al 12 de octubre de 2026: implementada** en este repositorio, con estos ajustes respecto al texto de abajo:
>
> - **Aprobado por la vicepresidencia:** P1 (sin i18n de Decap), P3 (organización `Sociedad-de-Robotica-CETYS`; owners: mentor,
>   presidencia y vicepresidencia; mínimo dos; 2FA obligatorio), P4 (datos ya publicados como contenido real, con
>   [lista de verificación](VERIFICACION-DATOS-SEMBRADOS.md)) y P5 (segmentos en español también en `/en/`).
> - **P2 resuelta (13 de octubre de 2026): Cloudflare** (Worker de solo archivos estáticos + GitHub Actions). Lo que
>   dice D9 sobre Netlify (créditos, `netlify.toml`, cuenta de un solo asiento) ya no aplica: ver
>   [DESPLIEGUE-CLOUDFLARE.md](DESPLIEGUE-CLOUDFLARE.md) y el plan B [PLAN-B-GITHUB-PAGES.md](PLAN-B-GITHUB-PAGES.md).
>   La organización real es `Sociedad-de-Robotica-CETYS` y el repositorio `sitio-web`. Las credenciales compartidas y
>   los códigos de 2FA se guardan en un doc privado del Drive de la SRC que se entrega en cada relevo.
>   El mensaje de subida de medios usa `[skip ci]` en lugar de `[skip netlify]`.
> - En Astro, cada página es su propia colección (17 colecciones en total); los archivos son los mismos de la sección 3.
> - El sitemap es un endpoint propio (`src/pages/sitemap.xml.ts`) que solo incluye las páginas en inglés traducidas.
> - El proyecto está en `C:\dev\web-SRC`.
> - **Verificaciones del día 1 ya hechas (sección 6):** 1 (carpeta por entrada con entradas nuevas: funciona),
>   2 (`image()` con `../../assets/…` en YAML: funciona), 4 (foto de 3000 px convertida a WebP de 2000 px en el
>   navegador) y 6 (`/admin/` con `astro dev`: hay que abrir `/admin/index.html`). Ver el README.

**Estado:** para revisión. Todavía no se ha escrito código.
**Fecha:** 12 de octubre de 2026.

**Cómo se preparó:**

- Se consultaron la documentación y el código fuente actuales de **Astro 7.3** y **Decap CMS 3.16**, además del sitio actual srcetystj.com.
- Con eso se escribió un borrador, que revisaron dos críticos independientes:
  - Uno **técnico**, que recorrió 8 escenarios reales de principio a fin.
  - Otro desde el punto de vista de **la mesa directiva, un patrocinador y un alumno de nuevo ingreso**.
- Esta versión ya incluye sus correcciones.

Las afirmaciones que todavía hay que comprobar con el proyecto funcionando llevan la marca **[verificar]**. Todas tienen una alternativa prevista en la sección 6.

---

## 0. Resumen

1. **Stack:** Astro 7.3 (sitio estático, TypeScript, Content Collections), Decap CMS 3.16.3 en `/admin` con backend de GitHub, y Netlify. Usaremos CSS propio, sin Tailwind ni frameworks de UI.
2. **Contenido:** cada robot, noticia o competencia vive en **un solo archivo YAML**.
   - El español es obligatorio.
   - El inglés es opcional y va en un bloque plegable llamado "Inglés (opcional)".
   - **No usamos el i18n de Decap**, porque tiene bugs abiertos que rompen imágenes y relaciones y crean archivos vacíos (ver D1).
3. **Rutas:** usan el i18n nativo de Astro. El español va en `/` y el inglés en `/en/`, con los mismos nombres de URL en ambos idiomas. El botón ES/EN lleva a la misma página en el otro idioma.
4. **Fallback a español:** lo hacemos por entrada y por campo.
   - Toda página en español tiene su versión `/en/`. Si falta la traducción, se muestra el español con un aviso. Nunca hay un 404 ni una página vacía.
   - El `fallback` propio de Astro solo funciona por archivo de ruta y no por entrada, así que no sirve para esto.
5. **Una sola fuente de verdad:** los resultados se capturan solo en Competencias. Los logros de cada robot, las cifras del inicio y los logros destacados se calculan solos.
6. **Todo lo visible se edita en el panel.** Esto incluye títulos e introducciones de los listados, mensajes de "sin contenido", pie de página y SEO. En el código solo quedan el menú, las etiquetas de botones y los avisos del sistema.
7. **EJEMPLO a prueba de errores:** el **modo estricto es el predeterminado**. Cualquier build que no sea claramente de prueba oculta los ejemplos y se niega a publicar si queda alguno en páginas o textos.
8. **La mesa ve los errores antes de publicar:** la vista previa de cada borrador muestra el banner "Esto fallará al publicar: …" con la entrada y el campo exactos.
9. **El relevo anual es un solo paso:** el consejo se guarda en un archivo por periodo, y las cuentas viven en una organización de GitHub, no en cuentas personales.
10. **Antes de empezar:** instalar Node 24 LTS y trabajar fuera de OneDrive, en `C:\dev\web-SRC`.

---

## 1. Decisiones clave

### D1. Cómo se guarda el contenido bilingüe

| | Decap i18n: carpeta por idioma | Decap i18n: un archivo con ambos idiomas | **Elegida: un archivo, ES + bloque EN** |
|---|---|---|---|
| Relación competencia → robot | **Se rompe sin avisar.** Astro genera ids `es/titan`, pero Decap guarda `titan` | Funciona | Funciona |
| Rutas de imágenes | Bug #4781, abierto desde 2020 | Funcionan | Funcionan |
| ¿Se puede dejar el inglés vacío? | Sí, pero Decap **siempre** crea un archivo EN casi vacío (#6932) | Sí | Sí. Los campos EN son opcionales y Decap lo respeta |
| Galería y especificaciones | No se pueden compartir entre idiomas (#7332) | Igual | Se comparten |
| Cómo se ve el panel | Paneles lado a lado, con controles en inglés | Igual | Un solo formulario en español |
| Texto largo | Nativo de Markdown | Dentro de un campo | Dentro de un campo `richtext`; un solo helper lo convierte a HTML |

**Lo que aceptamos a cambio:**

- No hay vista lado a lado.
- Los formularios son un poco más largos.
- El texto largo no lleva imágenes dentro. Las fotos van en "Portada" o "Galería", donde se optimizan y el texto alternativo es obligatorio.

**Cumple el brief:** cada colección tiene campos en ambos idiomas, y Astro hace el i18n de rutas.

**Salida si después hace falta:**

- Si la mesa traduce muchas noticias largas y pide vista lado a lado, se migra solo Noticias a la estructura `multiple_files` de Decap.
- Sveltia CMS acepta la misma configuración y maneja mejor el i18n, pero sigue en versión 0.x.

### D2. Rutas y selector ES/EN

```js
// astro.config.mjs (extracto)
export default defineConfig({
  site: 'https://srcetystj.com',
  compressHTML: true,                 // Astro 7 usa 'jsx' por defecto y se come espacios entre elementos en línea
  prerenderConflictBehavior: 'error', // un id duplicado detiene el build en lugar de solo avisar
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: false },   // es en "/", en en "/en/"
    // Sin `fallback`: el de Astro funciona por archivo de ruta, no por entrada (ver D3)
  },
  image: { layout: 'constrained', responsiveStyles: true },
});
```

**Envoltorios delgados**

- Cada página existe dos veces: `src/pages/x.astro` y `src/pages/en/x.astro`. Cada archivo tiene unas 6 líneas, llama a una **vista compartida** en `src/views/` y le pasa `lang`.
- Así no se duplica la lógica.
- Evita los bugs conocidos de las rutas `[...lang]` (#13614 y páginas basura como `/en/en/...`).

**Mismos segmentos en ambos idiomas**

- Ejemplo: `/robots/titan/` y `/en/robots/titan/`, o `/patrocinadores/` y `/en/patrocinadores/`.
- El selector solo cambia el prefijo con `getRelativeLocaleUrl`, sin un mapa de rutas.
- Traducir los segmentos (por ejemplo `/en/sponsors/`) es posible después, pero obliga a mantener un mapa de rutas (pregunta P5).

**Selector de idioma**

- El layout recibe un mapa `{ es, en }`. De ese mapa leen tanto el botón ES/EN como las etiquetas `hreflang`.
- Como toda página ES tiene su página EN, el botón nunca lleva a un 404.

### D3. Fallback de principio a fin

**Rutas:** `getStaticPaths` recorre siempre las entradas en español y genera la URL ES y la URL EN de cada una. No hay entradas solo en inglés.

**Contenido:** la función `tr(lang, es, en)` usa el inglés si existe y, si no, el español. Cuando hubo fallback, ese bloque lleva `lang="es"` para que el lector de pantalla pronuncie bien.

| Colección | Regla | Cuándo cuenta como "traducida" |
|---|---|---|
| Noticias | **Todo o nada.** Si faltan el título o el cuerpo en inglés, toda la noticia se muestra en español, tanto la tarjeta como la página | `en.titulo` y `en.cuerpo` |
| Robots, competencias y páginas | Por campo | El texto principal en inglés (ver sección 4) |
| Listados | Por campo en cada tarjeta | Siempre, porque la interfaz sí está en inglés |

**Si una página EN no está traducida:**

- Muestra el aviso "This content is not yet available in English. Showing the Spanish version."
- Su `canonical` apunta a la URL en español.
- No lleva `hreflang` y **no aparece en el sitemap**.

**Si está traducida:** cada página lleva un `canonical` propio y `hreflang` recíproco (`es-MX`, `en` y `x-default` hacia ES).

### D4. Relaciones y una sola fuente de verdad

**Relaciones del panel.** Usan el widget `relation` de Decap, que guarda el id, y en Astro se leen con `reference()`:

| Desde | Hacia | ¿Obligatoria? |
|---|---|---|
| `competencias.resultados[].robot` | robots | No: los resultados de 2016–2019 no nombran robots |
| `competencias.resultados[].categoria` y `robots.categorias` | categorías | Sí |
| `patrocinadores.nivel` | niveles | Sí |

Los selectores del panel **no muestran entradas de EJEMPLO** (`filters: ejemplo = false`).

**Logros del robot.** Se **calculan** a partir de los resultados que lo nombran. No existe un campo "logros" que haya que capturar dos veces.

**Cifras automáticas.** Años desde 2016, torneos, podios y torneos internacionales. Se suman a las cifras manuales que capture la mesa, por ejemplo "40+ integrantes".

**Referencias rotas.** Astro no da error cuando una referencia apunta a algo que no existe; devuelve `undefined` (#13268). Nuestro helper `resolver()` hace lo siguiente:

- En la vista previa, muestra el problema en el banner.
- En producción, detiene el build con un mensaje en español, por ejemplo: "La competencia '2024-robogames' enlaza al robot 'x', que no existe o es de EJEMPLO."
- Netlify sigue mostrando la última versión buena del sitio.

**Nada se borra desde el panel, salvo Noticias.**

- El borrado en Decap es inmediato y se salta la revisión.
- En lugar de borrar, se marca: robot "Retirado", patrocinador "Ya no patrocina" o periodo anterior del consejo.

**Orden al capturar.** Las relaciones solo muestran entradas ya publicadas. La GUIA lo explica: primero se publica el robot y después se liga desde Competencias.

### D5. Imágenes y archivos

**Dónde quedan las fotos**

- Van a una carpeta **por entrada**: `src/assets/<colección>/<id>/`, por ejemplo `src/assets/robots/titan/frente.webp`.
- Así dos fotos `IMG_1234` de robots distintos no chocan.
- Esto importa porque, si un nombre se repite, el "¿Reemplazar?" de Decap **borra el otro archivo directamente en producción**. **[verificar]**

**Ruta que escribe Decap**

- Es relativa al YAML: `../../assets/robots/titan/frente.webp`.
- El helper `image()` de Astro la resuelve y genera WebP responsivo con `loading="lazy"`.
- Si el archivo no existe, el build falla.

**En el navegador, antes de subir** (`media_processing`)

- Convierte a WebP, con un ancho máximo de 2000 px y calidad 80.
- **Quita los metadatos**, incluida la ubicación GPS de las fotos de alumnos.
- No hay límite de peso para fotos. Decap revisa el límite *antes* de procesar, así que bloquearía las fotos de celular de 12 MB.
- Los logos y los PDF sí tienen límite, de 2 a 5 MB.
- Formatos aceptados: JPG, PNG, WebP, más SVG solo en logos. HEIC no se acepta; la GUIA explica cómo convertirlo.
- No se pueden pegar URLs externas (`choose_url: false`).

**Texto alternativo**

- Junto a cada imagen hay un campo obligatorio "Describe la foto"; la versión en inglés es opcional.
- Hay dos casos automáticos:
  - Logo de patrocinador: usa el nombre de la empresa.
  - Foto de un integrante: usa "Foto de {nombre}".

**Kit de patrocinio (PDF)**

- Se guarda en `public/docs/` y se sirve tal cual.
- La versión en inglés es opcional. Si falta, se ofrece la de español.

**Imagen para redes (Open Graph)**

- Se genera en 1200×630 JPG.
- Se usa la primera disponible de esta cadena: la imagen de SEO de la página, la foto principal de la entrada, la imagen de Configuración general y, al final, una imagen de marca guardada en el código.

**Regla para la mesa:** **nunca borrar ni reemplazar archivos desde "Medios"**; la foto se cambia dentro de la entrada. Borrar desde "Medios" sí dispara un build, para que un error se note enseguida y no días después.

### D6. Contenido de EJEMPLO

**Cuatro marcas**

1. Todas las entradas y páginas tienen el campo `ejemplo`, con la etiqueta "Contenido de EJEMPLO (no se publica)". Viene apagado por defecto, así que lo nuevo es real.
2. Los textos de ejemplo empiezan con `[EJEMPLO]`, y los archivos sembrados se llaman `ejemplo-*`.
3. Las imágenes de ejemplo son SVG con "EJEMPLO" en grande, guardadas en `src/assets/ejemplos/`.
4. En el panel, el resumen de cada entrada empieza con `[EJEMPLO]`, y cada colección tiene el filtro "Solo EJEMPLO".

**Modos de build. Por defecto es estricto.**

| Dónde | Modo | Qué se ve |
|---|---|---|
| `npm run dev`, vistas previas de borradores, `npm run build:prueba` | Prueba | Todo, incluidos los EJEMPLO con insignia. Banner rojo "Sitio de prueba" con la lista "Esto fallará al publicar: …". `noindex` |
| Producción **antes del lanzamiento**, con `PERMITIR_EJEMPLOS=true` y solo en `*.netlify.app` | Prueba | Igual |
| **Cualquier otro build** (producción, `npm run build`, otro hosting) | **Estricto** | Sin ejemplos |

En el borrador anterior esto estaba al revés: un build sin la variable `CONTEXT` de Netlify publicaba ejemplos. Ya se corrigió.

**Qué hace el modo estricto**

- Oculta las entradas con `ejemplo: true`.
- **Detiene la publicación** con la lista de pendientes si encuentra cualquiera de estos casos:
  - una página o la configuración general sigue marcada como ejemplo;
  - algún texto contiene `[EJEMPLO]`;
  - una referencia apunta a un ejemplo;
  - existe un PDF `public/docs/ejemplo-*`;
  - hay una **inconsistencia**: un id `ejemplo-…` con `ejemplo: false`, o `ejemplo: true` sin `[EJEMPLO]` en el texto. Este caso detecta cuando alguien usa "Duplicar" sobre un ejemplo para crear algo real.
- Si la publicación se detiene, Netlify conserva la versión anterior del sitio.

**Lanzamiento, en este orden**

1. `node scripts/limpiar-ejemplos.mjs` lista las entradas con `ejemplo: true`, que se revisan y luego se borran. Selecciona **por la marca, no por el nombre de archivo**. Además, cada página se desmarca cuando ya tiene su contenido real.
2. Quitar `PERMITIR_EJEMPLOS` en Netlify.
3. "Trigger deploy" y confirmar un build estricto **verde** en `*.netlify.app`.
4. **Solo entonces** conectar el dominio srcetystj.com.
5. Hacer otro "Trigger deploy", para que los `canonical` y las imágenes OG usen el dominio.

### D7. Qué se edita y dónde

- **Páginas del sitio**, un archivo por página: Inicio, Nosotros, Robots, Competencias, Noticias, Únete, Patrocinadores y Contacto. Cada una tiene sus textos, sus mensajes de "vacío" y su SEO.
- **Configuración general:** lo que aparece en todas las páginas, como correo, redes, aviso superior, pie de página e imagen para compartir.
- **Lo único que queda en el código** (`src/i18n/ui.ts`):
  - Menú.
  - Botones ("Únete", "Patrocina", "Leer más").
  - Títulos de sección fijos ("Logros destacados").
  - Etiquetas de valores fijos ("1.er lugar"/"1st place").
  - Avisos del sistema.
  - Logo, colores y redirecciones del WordPress anterior.
- **Cambio respecto al brief:** "texto del inicio" y "link de registro" pasan a sus páginas (Inicio y Únete) en vez de Configuración general, para que se editen donde se ven (pregunta P8).

### D8. Relevo anual, cuentas y privacidad

**Consejo.** Hay **un archivo por periodo**, por ejemplo `consejo/2026-2027.yml`, con la lista de integrantes.

- El relevo es una sola entrada, un borrador y una publicación.
- El **consejo actual** es el periodo más reciente publicado.
- Los periodos anteriores se muestran plegados, con nombre y puesto y sin foto.

**Mentores.** Es una sola lista. Para quitar a alguien, se borra de la lista.

**Cuentas**

- **Organización de GitHub** (por ejemplo `Sociedad-de-Robotica-CETYS`):
  - Al menos 2 owners: el mentor docente y la presidencia.
  - Un equipo "Mesa directiva" con permiso Write.
  - Repositorio público.
- **La OAuth App se registra bajo la organización**, no en la cuenta de un alumno. Si estuviera en una cuenta personal y esa persona se va, nadie podría entrar al panel.
- `auth_scope: public_repo`: el panel no pide acceso a los repos privados de cada alumno.
- **Netlify**, con el correo institucional `soc.robotica.tij@cetys.edu.mx`. El plan gratis tiene un solo asiento. Los códigos de recuperación de 2FA se guardan en una unidad compartida de CETYS.

**Bitácora de accesos (sin contraseñas).** Va en el README y en la GUIA. Registra:

- los owners de GitHub y de Netlify;
- dónde está la OAuth App;
- el registrador del dominio, su fecha de renovación y quién la paga;
- quién recibe los avisos de errores.

Se revisa en cada relevo.

**Relevo en la GUIA**, como lista con capturas de pantalla:

1. Crear cuenta de GitHub y activar 2FA.
2. Aceptar la invitación a la organización. Vence en 7 días.
3. Primer ingreso al panel.
4. Capturar el consejo nuevo.
5. Quitar a los salientes.
6. Actualizar el correo de avisos.
7. Revisar si toca renovar el dominio.

**Privacidad**

- No se guardan correos personales.
- La foto de un integrante es opcional y requiere consentimiento. El texto de consentimiento debe decir que queda en un repositorio público.
- Para menores de edad se usan iniciales.
- El README explica cómo atender una solicitud de retiro.

### D9. Publicar en Netlify: créditos, visibilidad y errores

**Flujo editorial de Decap.**

- Los estados son Borrador → En revisión → Listo.
- Cada borrador tiene una **vista previa gratuita**.
- "Publicar" equivale a un deploy de producción.

**Créditos.** Aplica a cuentas de Netlify creadas desde septiembre de 2025, en el plan gratis.

- Hay 300 créditos al mes.
- Cada publicación cuesta 15.
- El tráfico también cuesta: 20 créditos por GB.
- **Si se acaban los créditos, el sitio se pausa** hasta el mes siguiente. Ver la pregunta P2.
- Las subidas de fotos llevan `[skip netlify]`, así que no generan builds.
- Meta de peso: el inicio debe pesar menos de 500 KB en celular.

**Visibilidad.** En los equipos de Netlify creados desde el 28 de julio de 2026, los proyectos son **privados por defecto**.

- Hay que poner Producción y Vistas previas en "Public".
- Si no, ni siquiera `/admin` carga para la mesa.
- Las vistas previas van en modo prueba y con `noindex`, así que hacerlas públicas no tiene riesgo.

**Errores visibles para la mesa.** En el plan gratis solo el dueño de la cuenta ve los logs. Por eso hay cuatro canales:

1. Banner en las vistas previas: "Esto fallará al publicar: …".
2. Insignia de estado del último deploy dentro de `/admin`. **[verificar]**
3. Aviso de deploy fallido al correo institucional **y** a un miembro de la mesa. Se actualiza en cada relevo.
4. Sección "Publiqué y no cambió" en la GUIA.

**El panel y el build validan lo mismo.**

- Las longitudes, `https://` y el formato de correo se validan en el panel con `pattern` y mensajes en español.
- Lo que el panel no puede validar, el build no lo rechaza: lo corrige (agrega `https://`, recorta un texto largo al mostrarlo) o lo avisa en el banner.
- **Solo detienen la publicación** los problemas que romperían páginas (foto inexistente, referencia rota) y el contenido EJEMPLO en producción.

### D10. CSS y accesibilidad

- **CSS propio con variables.** No hay dependencias. Los estilos de cada componente quedan aislados, y un alumno que llegue después lee CSS normal.
- **Colores, tomados del logo:**
  - `--marino: #003263` (contraste 12.8:1 sobre blanco).
  - `--gris: #5F6870` (5.7:1, pasa AA).
  - Blanco, y un fondo suave.
- **Más variables:**
  - `--foco`, con un contraste de al menos 3:1 sobre blanco y sobre marino.
  - `--acento` para los botones "Únete" y "Patrocina", con su par de contraste ya revisado.
  - Pares de colores para insignias de oro, plata y bronce, con al menos 4.5:1. El color nunca va solo, siempre con texto.
- **Celular primero:**
  - Cortes en 40rem y 64rem.
  - Áreas táctiles de al menos 44 px.
  - Menú móvil con `<details>`, sin JavaScript.
- **Tipografía del sistema**, que es rápida, con títulos condensados en mayúsculas para la estética de equipo competitivo.
- **Ayuda en el panel para el texto alternativo:** "Describe la foto: la leen los lectores de pantalla y aparece si la imagen no carga."

### D11. Entorno de trabajo

1. **Node 24 LTS:** `winget install OpenJS.NodeJS.LTS`. Astro 7 pide 22.12 o más, y en versión par.
2. **Trabajar fuera de OneDrive**, en `C:\dev\web-SRC`.
   - La ruta actual tiene espacios y una coma.
   - OneDrive bloquea archivos de `node_modules`.
   - GitHub será el respaldo.
3. **PowerShell:** en esta computadora la política de ejecución es *Restricted*, así que `npm` falla en Windows PowerShell 5.1. Hay dos opciones:
   - usar Git Bash, o
   - que tú ejecutes `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
4. **`.gitattributes` con `eol=lf`**, para que no haya diferencias de fin de línea entre Windows y los commits que hace Decap.
5. **Edición local:** `npx decap-server`, con versión fija y solo en localhost. En modo local no existe el flujo editorial.

---

## 2. Estructura de carpetas

```
C:\dev\web-SRC\                          ← fuera de OneDrive
├── .gitattributes                       # * text=auto eol=lf
├── .gitignore                           # node_modules/, dist/, .astro/, .env
├── .nvmrc                               # 24
├── astro.config.mjs                     # D2
├── netlify.toml                         # build, Node 24, 404 en inglés, redirecciones del WordPress, headers
├── package.json                         # astro 7.3.x, @astrojs/sitemap, @astrojs/markdown-satteri, decap-server (dev)
├── tsconfig.json                        # strict
├── README.md                            # técnico: instalación, modos, lanzamiento, bitácora de accesos
├── GUIA-EDICION.md                      # para la mesa directiva (sin tecnicismos)
├── docs/
│   └── PROPUESTA-ARQUITECTURA.md        # este documento
├── scripts/
│   └── limpiar-ejemplos.mjs             # lista o borra entradas con ejemplo: true (por marca, no por nombre)
├── public/
│   ├── admin/
│   │   ├── index.html                   # carga decap-cms@3.16.3, insignia de estado del deploy
│   │   └── config.yml                   # colecciones del panel (sección 3)
│   ├── docs/                            # PDFs subidos desde el panel (kit de patrocinio)
│   │   └── ejemplo-kit-patrocinio.pdf   # EJEMPLO: el modo estricto falla si sigue aquí
│   ├── favicon.svg
│   └── apple-touch-icon.png
└── src/
    ├── content.config.ts                # 11 colecciones (sección 3)
    ├── content/
    │   ├── robots/                      # ejemplo-titan.yml, ejemplo-finderbot-alfa.yml
    │   ├── categorias/                  # minisumo.yml, sumobot-20kg-rc.yml, … (datos reales)
    │   ├── competencias/                # 2018-torneo-nacional-utt.yml (real, si apruebas P4)
    │   │                                #   ejemplo-2026-tnrya-utt.yml
    │   ├── noticias/                    # ejemplo-2026-10-bienvenida.yml
    │   ├── consejo/                     # ejemplo-2026-2027.yml   (un archivo por periodo)
    │   ├── mentores/                    # mentores.yml            (un solo archivo con la lista)
    │   ├── patrocinadores/              # taller-industrial-munoz.yml (real, si P4), ejemplo-empresa-principal.yml
    │   ├── niveles/                     # ejemplo-principal.yml, ejemplo-oro.yml, …
    │   ├── paginas/                     # inicio, nosotros, robots, competencias, noticias,
    │   │                                #   unete, patrocinadores, contacto (.yml)
    │   └── ajustes/                     # general.yml
    ├── assets/
    │   ├── marca/                       # logo-src.svg, logo-src-blanco.svg, og-por-defecto.png
    │   ├── ejemplos/                    # imágenes de EJEMPLO (se borran al lanzar)
    │   └── robots/<id>/  competencias/<id>/  noticias/<id>/  consejo/<periodo>/
    │       mentores/  patrocinadores/<id>/  paginas/  ajustes/      # subidas desde el panel
    ├── i18n/
    │   ├── ui.ts                        # textos de interfaz es/en, etiquetas de opciones, avisos
    │   └── rutas.ts                     # alternates(ruta), canonical, hreflang
    ├── lib/
    │   ├── esquemas.ts                  # helpers de validación (3.0)
    │   ├── entorno.ts                   # modo prueba / estricto (D6)
    │   ├── contenido.ts                 # publicas(), pagina(), resolver(), rutas de cada colección
    │   ├── revision.ts                  # lista de "Esto fallará al publicar" (EJEMPLO, referencias, avisos)
    │   ├── traduccion.ts                # tr(), traducida()
    │   ├── logros.ts                    # logrosDeRobot(), cifras(), destacados()
    │   ├── markdown.ts                  # texto largo → HTML
    │   └── seo.ts                       # título, descripción, imagen OG 1200×630
    ├── layouts/
    │   └── Base.astro                   # <html lang>, SEO, OG, hreflang, banner de prueba, encabezado, pie
    ├── components/                      # Encabezado, SelectorIdioma, MenuMovil, PiePagina, AvisoSuperior,
    │                                    #   BannerPrueba, AvisoTraduccion, Boton, Markdown, Galeria, Vacio,
    │                                    #   Cifras, LogroDestacado, InsigniaLugar, LineaTiempo, TarjetaRobot,
    │                                    #   FichaSpecs, TarjetaNoticia, TarjetaPersona, LogosPatrocinadores,
    │                                    #   NivelPatrocinio, BarraPatrocinio
    ├── views/                           # el cuerpo de cada página; reciben lang
    │   └── Inicio, Nosotros, Robots, Robot, Competencias, Noticias, Noticia,
    │       Unete, Patrocinadores, Contacto, NoEncontrado (.astro)
    ├── pages/                           # solo envoltorios de unas 6 líneas
    │   ├── index, nosotros, competencias, unete, patrocinadores, contacto, 404 (.astro)
    │   ├── robots/index.astro, robots/[robot].astro
    │   ├── noticias/index.astro, noticias/[noticia].astro
    │   ├── robots.txt.ts
    │   └── en/                          # los mismos envoltorios con lang="en"
    └── styles/
        ├── tokens.css                   # colores, espacios, tipografía (D10)
        └── global.css
```

**`netlify.toml`, en resumen:**

- Build: `npm run build`, carpeta `dist`, `NODE_VERSION = "24"`.
- **Redirecciones 301 del WordPress:**
  - `/sample-page/` → `/nosotros/`.
  - `/consejo/` y `/mentores/` → `/nosotros/#…`.
  - `/2016-2/`, `/inicio/` y los álbumes → `/competencias/`.
  - `/galeria-de-imagenes/` → `/`.
  - `/patrocinadores/` conserva la misma URL.
- **404 en inglés:** `/en/*` → `/en/404/index.html`, con estado 404.
- **Headers:**
  - `X-Robots-Tag: noindex` en `/admin/*`.
  - Política de seguridad de contenido (CSP), que protege la sesión del panel ante un SVG malicioso.
  - Caché inmutable en `/_astro/*`.

---

## 3. Modelo de datos

### 3.0 Convenciones

- **Archivo e id.** Cada entrada es `src/content/<colección>/<id>.yml`.
  - Decap genera el id a partir del nombre en español, en minúsculas ASCII y sin acentos.
  - **El id y la URL no cambian nunca.** El nombre visible sí se puede corregir.
- **Nombres de campo:** en español, sin acentos y en `snake_case`. Ningún campo se llama `slug`, porque en Astro reemplazaría el id.
- **Columna "Inglés"** de las tablas:
  - `—`: un solo valor para ambos idiomas.
  - `bloque`: la versión inglesa va en el bloque plegable `en`, con etiqueta "… en inglés".
  - `_en`: un campo hermano dentro de una lista u objeto.
  - **Todo lo inglés es opcional.**
- **Campo `ejemplo`** en todas las entradas y páginas. Viene apagado por defecto (D6).
- **Valores vacíos.** Decap escribe `''` o `null` al borrar un campo, y el esquema lo trata como "sin valor". Esto evita que un campo vaciado rompa el build.
- **Detalles de Decap:**
  - Los sí/no de primer nivel llevan valor por defecto.
  - **Dentro de listas no llevan**, porque si no Decap crea una fila fantasma.
  - Los números se guardan como enteros.
  - Las fechas usan el formato `AAAA-MM-DD`.
  - Los valores de las listas de opciones nunca son números.
- **Texto largo:** `richtext` sin botón de imagen.

```ts
// src/lib/esquemas.ts (Zod 4 vía 'astro/zod'), extracto
const vacio = (v: unknown) =>
  v == null || (typeof v === 'string' && v.trim() === '') ? undefined : v;
export const texto    = () => z.string().trim().min(1);                       // longitud: se valida en el panel
export const textoOpc = () => z.preprocess(vacio, z.string().trim().optional());
export const enlaceOpc = () => z.preprocess(v => {                            // agrega https:// si falta
  const x = vacio(v); return typeof x === 'string' && !/^(https?:\/\/|\/)/.test(x) ? `https://${x}` : x;
}, z.url().optional());
export const numeroOpc = () => z.preprocess(vacio, z.number().int().optional());
export const fechaOpc  = () => z.preprocess(vacio, z.coerce.date().optional());
export const imagenOpc = (image) => z.preprocess(vacio, image().optional());
export const refOpc    = (col) => z.preprocess(vacio, reference(col).optional());
export const ejemplo   = z.boolean().default(false);
```

### 3.1 `robots`

- **Archivo:** `src/content/robots/<id>.yml`.
- **En el panel:** se pueden crear. **No se borran**: se marca el estado "Retirado".
- **Fotos:** `src/assets/robots/<id>/`.

| campo | etiqueta en el panel | tipo | oblig. | inglés | notas |
|---|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO (no se publica) | sí/no | sí | — | |
| nombre | Nombre del robot | texto ≤60 | sí | — | genera el id y la URL |
| categorias | Categorías en las que compite | relación → categorías, 1 a 5 | sí | — | |
| estado | Estado | opción: Activo / En desarrollo / Retirado | sí | — | |
| anio_construccion | Año en que se construyó | número | sí | — | |
| destacado | Mostrar en el inicio | sí/no | sí | — | si no hay ninguno, se muestran los activos |
| resumen | Resumen (1–2 frases) | texto ≤220 | sí | bloque | tarjetas y descripción para buscadores |
| descripcion | Historia y descripción | texto largo | no | bloque | |
| foto_principal | Foto principal (horizontal) | imagen | sí | — | también para redes |
| foto_principal_alt | Describe la foto principal | texto ≤160 | sí | bloque | |
| galeria | Más fotos | lista {imagen, alt, alt_en}, máx. 12 | no | `_en` | |
| specs | Especificaciones clave | objeto {peso, dimensiones, controlador, motores, sensores, bateria} | no | — | valores técnicos ("480 g", "ESP32") |
| especificaciones_extra | Otras especificaciones | lista {etiqueta, etiqueta_en, valor}, máx. 8 | no | `_en` | |
| video_url | Video (YouTube o Instagram) | enlace | no | — | se muestra como enlace, sin reproductor pesado |
| seo | Para redes y buscadores | objeto (3.11) | no | `_en` | plegado |
| en | Inglés (opcional) | bloque {resumen, descripcion, foto_principal_alt} | no | | plegado |
| *(calculado)* | Logros | — | — | — | salen de Competencias |

```yaml
# src/content/robots/ejemplo-titan.yml   ← EJEMPLO: no publicar
ejemplo: true
nombre: "[EJEMPLO] Titán"
categorias: [minisumo]
estado: activo
anio_construccion: 2026
destacado: true
resumen: "[EJEMPLO] Minisumo autónomo de 500 g diseñado y maquinado por estudiantes de Mecatrónica."
descripcion: |
  [EJEMPLO] Reemplaza este texto con la historia real del robot: **qué problema resolvieron**,
  qué aprendieron y quién lo construyó.
foto_principal: ../../assets/ejemplos/ejemplo-robot.svg
foto_principal_alt: "[EJEMPLO] Robot minisumo negro sobre un dohyo blanco con borde negro"
galeria: []
specs: { peso: "495 g", dimensiones: "10 × 10 × 4 cm", controlador: "ESP32", bateria: "LiPo 2S 7.4 V" }
especificaciones_extra: []
en:
  resumen: "[EJEMPLO] 500 g autonomous minisumo designed and machined by Mechatronics students."
```

### 3.2 `categorias` (datos reales)

- **Archivo:** `src/content/categorias/<id>.yml`.
- **En el panel:** se pueden crear y no se borran. Aparece al final, como "Categorías (avanzado)".

| campo | etiqueta | tipo | oblig. | inglés |
|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO | sí/no | sí | — |
| nombre | Nombre de la categoría | texto ≤60 | sí | bloque |
| modo | Modo | opción: Autónomo / Radiocontrol / Otro | sí | — |
| peso_maximo | Peso o tamaño máximo | texto ≤20 | no | — |
| descripcion | Descripción breve | texto ≤300 | no | bloque |
| reglamento_url | Reglamento de referencia | enlace | no | — |
| orden | Orden | número | no | — |

**Lista inicial.** Son las categorías en las que la SRC ha competido según sus resultados públicos, más FinderBot por el curso:

- Minisumo
- Sumobot 3 kg autónomo
- Sumobot 3 kg RC
- Sumobot 20 kg RC
- Combate autónomo 3 lb
- Seguidor de línea
- Hockeybot
- Bumperbot
- FinderBot
- Otra

### 3.3 `competencias`

- **Archivo:** `src/content/competencias/<año>-<id>.yml`.
- **En el panel:** se pueden crear y no se borran. Se agrupan por año.

| campo | etiqueta | tipo | oblig. | inglés | notas |
|---|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO | sí/no | sí | — | |
| nombre | Nombre del torneo | texto ≤100 | sí | bloque | |
| anio | Año | número | sí | — | el historial 2016–2019 solo tiene año |
| fecha_inicio / fecha_fin | Fechas | fecha | no | — | si el año no coincide con `anio`, sale un aviso |
| sede | Ciudad y país | texto | no | — | |
| organizador | Organizador | texto | no | — | |
| ambito | Alcance | opción: Interno / Regional / Estatal / Nacional / Internacional | sí | — | alimenta "torneos internacionales" |
| rol | Participación de la SRC | opción: Participamos / Organizamos | sí | — | |
| sitio_url | Sitio del torneo | enlace | no | — | |
| resumen | Reseña breve | texto ≤600 | no | bloque | |
| foto_principal / _alt | Foto para la tarjeta / descríbela | imagen / texto | no | bloque (alt) | la usa el logro destacado |
| resultados | Resultados | lista, máx. 30 | no | — | sin resultados se muestra "Participamos" |
| ↳ categoria | Categoría | relación → categorías | sí | — | |
| ↳ categoria_torneo | Nombre de la categoría en este torneo | texto | no | — | p. ej. "MinisumoBot 500 g" |
| ↳ robot | Robot | relación → robots | no | — | alimenta los logros del robot |
| ↳ lugar | Resultado | opción: 1.er lugar / 2.º / 3.er / Finalista / Mención / Participación | sí | — | dos podios en la misma categoría van en dos filas |
| ↳ lugar_compartido | ¿Lugar compartido? | sí/no (sin valor por defecto) | no | — | |
| ↳ nota / nota_en | Nota (premio especial) | texto ≤120 | no | `_en` | |
| galeria | Fotos del torneo | lista {imagen, alt, alt_en} | no | `_en` | plegada en la línea de tiempo |
| destacado | Logro destacado (inicio y patrocinadores) | sí/no | sí | — | si no hay ninguno, los 3 podios más recientes |
| seo / en | | | no | | |

```yaml
# src/content/competencias/ejemplo-2026-tnrya-utt.yml   ← EJEMPLO: no publicar
ejemplo: true
nombre: "[EJEMPLO] Torneo Nacional de Robótica y Aeronáutica (UTT)"
anio: 2026
fecha_inicio: 2026-04-17
fecha_fin: 2026-04-18
sede: "Tijuana, México"
organizador: "Universidad Tecnológica de Tijuana"
ambito: nacional
rol: participamos
resumen: "[EJEMPLO] Reseña de ejemplo del torneo."
resultados:
  - categoria: minisumo
    categoria_torneo: "MinisumoBot 500 g"
    robot: ejemplo-titan
    lugar: primero
  - categoria: finderbot
    lugar: participacion
destacado: true
en:
  nombre: "[EJEMPLO] National Robotics and Aeronautics Tournament (UTT)"
```

### 3.4 `noticias`

- **Archivo:** `src/content/noticias/<aaaa>-<mm>-<id>.yml`.
- **En el panel:** es la única colección que **se puede borrar**.

| campo | etiqueta | tipo | oblig. | inglés | notas |
|---|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO | sí/no | sí | — | |
| titulo | Título | texto ≤120 | sí | bloque | |
| fecha | Fecha de publicación | fecha (hoy por defecto) | sí | — | |
| resumen | Resumen (aparece en la lista y al compartir) | texto ≤220 | sí | bloque | |
| portada | Imagen de portada | imagen | no | — | sin portada se usa la imagen por defecto |
| portada_alt | Describe la portada | texto ≤160 | no* | bloque | *si hay portada y falta, se usa el título y sale un aviso |
| cuerpo | Texto de la noticia | texto largo | sí | bloque | las fotos van en Galería |
| galeria | Fotos | lista {imagen, alt, alt_en} | no | `_en` | |
| video_url | Video | enlace | no | — | |
| seo / en | | | no | | traducida = `en.titulo` y `en.cuerpo` |

### 3.5 `consejo`: un archivo por periodo

- **Archivo:** `src/content/consejo/<periodo>.yml`.
- **En el panel:** se crea un archivo por año y no se borran.

| campo | etiqueta | tipo | oblig. | inglés | notas |
|---|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO | sí/no | sí | — | |
| periodo | Periodo (ej. 2026-2027) | texto con formato `2026-2027` | sí | — | genera el id |
| foto_grupo / _alt | Foto del consejo / descríbela | imagen / texto | no | bloque (alt) | |
| integrantes | Integrantes | lista de 1 a 20, se reordena arrastrando | sí | — | |
| ↳ nombre | Nombre completo | texto ≤80 | sí | — | |
| ↳ puesto / puesto_en | Puesto | texto ≤60 | sí | `_en` | texto libre; la ayuda sugiere Presidencia, Tesorería… |
| ↳ carrera / carrera_en | Carrera | texto | no | `_en` | |
| ↳ foto | Foto (opcional, con permiso de la persona) | imagen | no | — | sin foto se muestran iniciales; el alt es automático |

```yaml
# src/content/consejo/ejemplo-2026-2027.yml   ← EJEMPLO: no publicar
ejemplo: true
periodo: "2026-2027"
integrantes:
  - nombre: "[EJEMPLO] Nombre Apellido"
    puesto: "Presidencia"
    puesto_en: "President"
    carrera: "Ingeniería Mecatrónica"
    carrera_en: "Mechatronics Engineering"
    foto: ../../assets/ejemplos/ejemplo-persona.svg
  - nombre: "[EJEMPLO] Nombre Apellido"
    puesto: "Tesorería"
```

### 3.6 `mentores`: un solo archivo

- **Archivo:** `src/content/mentores/mentores.yml`.
- **En el panel:** es un archivo único.

Campos:

- `ejemplo`.
- `mentores`: lista que se reordena arrastrando. Cada mentor tiene:
  - `nombre` (obligatorio).
  - `cargo`, con su versión `cargo_en`, por ejemplo "Docente de Ingeniería Mecatrónica" (obligatorio).
  - `foto` (opcional).

### 3.7 `patrocinadores` (empresas)

- **Archivo:** `src/content/patrocinadores/<id>.yml`.
- **En el panel:** se pueden crear y no se borran. Para retirar una empresa se marca "Ya no patrocina", y pasa a la sección "Nos han apoyado".

| campo | etiqueta | tipo | oblig. | inglés | notas |
|---|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO | sí/no | sí | — | |
| nombre | Nombre de la empresa | texto ≤80 | sí | — | también es el alt del logo |
| logo | Logo (PNG, WebP o SVG, máx. 2 MB) | imagen | no | — | sin logo se muestra el nombre como texto |
| sitio_url | Sitio web | enlace | no | — | |
| nivel | Nivel de patrocinio | relación → niveles | sí | — | |
| activo | ¿Patrocina actualmente? | sí/no (sí por defecto) | sí | — | |
| desde | Patrocinador desde (año) | número | no | — | |
| tipo_apoyo | Tipo de apoyo | opción: Económico / En especie / Servicios / Institucional | no | — | |
| apoyo | Qué aporta (1 frase) | texto ≤140 | no | bloque | p. ej. "Maquinado CNC de chasis" |
| orden | Orden dentro de su nivel | número | no | — | |

### 3.8 `niveles` (de patrocinio)

- **Archivo:** `src/content/niveles/<id>.yml`.
- **En el panel:** se pueden crear y no se borran.

| campo | etiqueta | tipo | oblig. | inglés |
|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO | sí/no | sí | — |
| nombre | Nombre del nivel | texto ≤40 | sí | bloque |
| orden | Orden (1 = el más alto) | número | sí | — |
| aporte | Aporte sugerido | texto ≤120 | no | bloque |
| beneficios | Beneficios | lista {texto, texto_en}, de 1 a 10 | sí | `_en` |

Niveles iniciales, que quedan como EJEMPLO hasta tener el kit: Principal, Oro, Plata, Aliado e Institucional (CETYS).

### 3.9 Páginas del sitio

- **Archivos:** `src/content/paginas/<página>.yml`.
- **En el panel:** no se crean ni se borran.
- Todas tienen `ejemplo` (sembrado en `true` hasta que la mesa revise), `seo` y el bloque `en`.

| Página | Campos |
|---|---|
| **Inicio** | `hero_titulo` ≤80 · `hero_texto` ≤240 · `hero_imagen` + alt · `que_hacemos` (texto largo) · `pilares`: lista de hasta 4 {titulo, texto, con `_en`} · `cta_unete_texto` · `cta_patrocina_texto` · `mostrar_cifras` |
| **Nosotros** | `intro` ≤400 · `historia` (texto largo) · `anio_fundacion` (2016) · `mision` · `vision` · `foto_grupo` + alt · `prensa` ("En los medios"): lista {medio, titulo, url, fecha} · `mostrar_consejos_anteriores` |
| **Robots** (listado) | `titulo` · `intro` · `mensaje_vacio` |
| **Competencias** (listado) | `titulo` · `intro` · `mensaje_vacio` |
| **Noticias** (listado) | `titulo` · `intro` · `mensaje_vacio` |
| **Únete** | `intro` · `para_quien` · `convocatoria` (ver abajo) · `pasos`: lista de 1 a 8 {titulo, cuando, texto, con `_en`} · `finderbot_texto` (texto largo) · `finderbot_imagen` + alt · `requisitos`: lista · `preguntas`: lista {pregunta, respuesta, con `_en`} · `registro_cerrado_texto` |
| **Patrocinadores** (página) | `intro` ≤600 · `cifras_extra`: lista de hasta 4 {valor, etiqueta, etiqueta_en}, p. ej. "40+ integrantes" · `razones`: lista de hasta 6 · `kit_pdf` · `kit_pdf_en` · `correo_patrocinios` (si está vacío, se usa el correo general) · `asunto_correo` · `contacto_texto` · `mensaje_sin_patrocinadores` |
| **Contacto** | `intro` · `ubicacion` (texto) · `mapa_url` (es un botón, sin mapa incrustado) |

**`convocatoria` de Únete**

Campos: `registro_abierto` (sí/no), `registro_url`, `registro_cierra` (fecha), `inicio_curso` (fecha), `lugar`, `horario` y `costo` (los tres con `_en`).

- El registro se muestra **abierto** solo si se cumplen tres cosas: `registro_abierto` está activado, la fecha de hoy es igual o anterior a `registro_cierra`, y existe `registro_url`.
- La fecha se revisa en el build y también con un script de 5 líneas, así que la convocatoria se cierra sola aunque nadie vuelva a publicar.
- Mientras el registro está abierto, el aviso superior del sitio dice automáticamente "Registro abierto hasta …".

**Orden de la página de Patrocinadores** ("el minuto del patrocinador"):

1. Frase de valor.
2. Cifras.
3. Los 3 logros con insignia.
4. Barra fija "Descarga el kit / Escríbenos".
5. Niveles.
6. Logos actuales.
7. "Nos han apoyado".

### 3.10 Configuración general: `src/content/ajustes/general.yml`

| campo | etiqueta | tipo | oblig. | inglés |
|---|---|---|---|---|
| ejemplo | Contenido de EJEMPLO | sí/no | sí | — |
| nombre_corto | Nombre corto (va al final de cada título) | texto ≤40 | sí | — |
| nombre_completo | Nombre completo | texto ≤80 | sí | bloque |
| descripcion | Descripción para buscadores | texto ≤160 | sí | bloque |
| correo | Correo del grupo (nunca personal) | correo | sí | — |
| instagram_url … youtube_url | Instagram, Facebook, TikTok, LinkedIn, YouTube | enlace | no | — |
| imagen_compartir / _alt | Imagen al compartir en redes (1200×630) | imagen / texto | no | bloque (alt) |
| aviso | Aviso arriba del sitio | objeto {activo, texto, texto_en, url} | no | `_en` |
| pie_texto | Texto del pie de página | texto ≤200 | no | bloque |
| aviso_privacidad_url | Aviso de privacidad | enlace | no | — |

### 3.11 Objeto `seo` (plegado y opcional)

Aparece en las páginas, los robots, las competencias y las noticias.

**Campos:**

- `titulo` ≤60, con `titulo_en`.
- `descripcion` ≤160, con `descripcion_en`.
- `imagen` (1200×630), con `imagen_alt` e `imagen_alt_en`.

**De dónde sale cada valor si el campo está vacío:**

- **Título:** `seo.titulo`, si no, el nombre o título de la entrada, más " | SRC CETYS Tijuana".
- **Descripción:** `seo.descripcion`, si no, el resumen o el texto principal recortado a 155 caracteres, y si no, la descripción general.
- **Imagen:** la cadena de D5.
- Se agrega un JSON-LD de tipo `Organization` (nombre, logo y redes) en el inicio.

### 3.12 Cómo se ve en el panel

**Orden de las secciones:**

1. Noticias
2. Robots
3. Competencias y resultados
4. Empresas patrocinadoras
5. Consejo (por periodo)
6. Mentores
7. Páginas del sitio
8. Configuración general
9. Niveles de patrocinio
10. Categorías (avanzado)

Cada sección tiene una descripción corta con sus reglas, por ejemplo: "No se borran: si un robot ya no compite, cambia su Estado a Retirado. Para publicar un robot nuevo, publícalo primero y luego lígalo en Competencias."

```yaml
# public/admin/config.yml (extracto)
backend:
  name: github
  repo: Sociedad-de-Robotica-CETYS/sitio-web        # pendiente (P3)
  branch: main
  auth_scope: public_repo
  squash_merges: true
  commit_messages:
    uploadMedia: '[skip netlify] Subir "{{path}}"'
publish_mode: editorial_workflow
local_backend: true
locale: es
media_folder: src/assets/general
public_folder: ../../assets/general
slug: { encoding: ascii, clean_accents: true, sanitize_replacement: '-' }
editor: { preview: false }
collections:
  - name: robots
    label: Robots
    label_singular: Robot
    folder: src/content/robots
    format: yml
    extension: yml
    create: true
    delete: false
    identifier_field: nombre
    media_folder: '/src/assets/robots/{{slug}}'     # [verificar]
    public_folder: '../../assets/robots/{{slug}}'
    summary: "{{ejemplo | ternary('[EJEMPLO] ','')}}{{nombre}}"
    view_filters: [{ label: 'Solo EJEMPLO', field: ejemplo, pattern: true }]
    fields:
      - { name: ejemplo, label: 'Contenido de EJEMPLO (no se publica)', widget: boolean, default: false }
      - name: nombre
        label: Nombre del robot
        widget: string
        hint: 'La dirección web se crea con el primer nombre que guardes. Puedes corregir el nombre después; la dirección no cambia.'
        pattern: ['^.{1,60}$', 'Máximo 60 caracteres']
      - name: categorias
        label: Categorías en las que compite
        widget: relation
        collection: categorias
        value_field: '{{slug}}'
        search_fields: [nombre]
        display_fields: [nombre]
        multiple: true
        min: 1
        max: 5
        filters: [{ field: ejemplo, values: [false] }]
      # … resto según la tabla 3.1
      - name: en
        label: Inglés (opcional)
        widget: object
        collapsed: true
        required: false
        hint: 'Si dejas un campo vacío, la versión en inglés mostrará el texto en español.'
        fields:
          - { name: resumen, label: Resumen en inglés, widget: text, required: false }
```

---

## 4. De dónde lee cada página

Cada página existe en español y en inglés (`/x/` y `/en/x/`), y el fallback a español aplica siempre.

| Página | Qué lee | Si falta contenido |
|---|---|---|
| Inicio | Inicio, Configuración general, competencias (cifras y destacados), robots destacados, 3 noticias recientes, patrocinadores activos | Cada sección vacía se oculta completa. Los botones "Únete" y "Patrocina" siempre aparecen |
| Nosotros | Nosotros, consejo (periodo más reciente y anteriores), mentores | Si no hay mentores, la sección se oculta |
| Robots | Página Robots, robots (activos primero), categorías | Muestra el `mensaje_vacio` de la página y un botón a Únete |
| Ficha de robot | El robot, sus categorías y sus logros calculados | Sin logros, specs o galería, esa sección se oculta |
| Competencias | Página Competencias, competencias por año, categorías, robots | Muestra `mensaje_vacio`. Un torneo sin resultados dice "Participamos" |
| Noticias / noticia | Página Noticias, noticias por fecha | Muestra `mensaje_vacio` y un enlace a Instagram |
| Únete | Únete, Configuración general | Con el registro cerrado, muestra `registro_cerrado_texto` y "Síguenos en Instagram" |
| Patrocinadores | Página Patrocinadores, empresas por nivel, niveles, cifras, destacados | Sin kit, no aparece el botón. Sin empresas, muestra `mensaje_sin_patrocinadores` |
| Contacto | Contacto, Configuración general | Las redes vacías y el mapa sin URL no se muestran |

---

## 5. Preguntas para ti

Cada pregunta trae la opción que recomendamos.

| # | Pregunta | Recomendación |
|---|---|---|
| P1 | ¿Apruebas guardar el contenido bilingüe **sin el i18n de Decap**, con un archivo por entrada y el inglés en un bloque opcional (D1)? | Sí |
| P2 | **Publicación y créditos de Netlify.** (a) Publicación inmediata y revisión mensual del consumo. (b) Publicación agrupada: los cambios salen cada noche, o al momento con un botón. (c) Plan de pago. ¿Ya tienen una cuenta de Netlify creada **antes de septiembre de 2025**? Esas no usan créditos | (a) al lanzar, con la carga inicial hecha en un solo commit. Pasar a (b) si algún mes supera unas 12 publicaciones |
| P3 | **Cuentas.** ¿Nombre de la organización y del repositorio en GitHub? ¿Quiénes serán owners? ¿Cada miembro de la mesa puede tener cuenta de GitHub con 2FA? La alternativa sin GitHub es Decap Turbo, a €19 al mes por 5 editores | Organización `Sociedad-de-Robotica-CETYS`, owners = mentor docente + presidencia, cuentas individuales |
| P4 | **¿Sembramos como contenido real lo que la SRC ya publicó?** Resultados 2016–2019 y 2024, patrocinadores 2024–2025 (sin logos individuales, solo el nombre), misión, visión, historia, correo y redes. El resto (robots, consejo, Únete, niveles) quedaría como EJEMPLO | Sí, como contenido real para que la mesa lo revise antes del lanzamiento. Así la página de patrocinadores no arranca vacía |
| P5 | ¿URLs en inglés con los segmentos en español (`/en/patrocinadores/`)? | Sí, por simplicidad. Se pueden traducir después |
| P6 | Nombres de los niveles de patrocinio | Principal, Oro, Plata, Aliado e Institucional, con aportes "por definir" |
| P7 | **Fotos del consejo:** solo el consejo actual, con consentimiento; los anteriores sin foto; iniciales para menores | Aprobar |
| P8 | Mover "texto del inicio" y "link de registro" de Configuración general a sus páginas (Inicio y Únete) | Aprobar |
| P9 | ¿Quién controla el dominio y el DNS de srcetystj.com? No hace falta ahora, sí para el lanzamiento | Identificar al responsable desde ya |

---

## 6. Verificaciones del primer día

Cada una tiene una alternativa lista.

| # | Qué verificar | Si falla |
|---|---|---|
| 1 | Carpeta de fotos por entrada (`{{slug}}`) con entradas nuevas que aún no se guardan | Usar una carpeta por colección, con la regla de nombres únicos en la GUIA |
| 2 | `image()` con rutas `../../assets/...` en archivos YAML (el código fuente indica que funciona) | Usar el alias `@assets/` en tsconfig |
| 3 | `pattern` en campos de imagen para bloquear HEIC | Explicarlo en la GUIA y mostrar un aviso en el banner |
| 4 | Foto de 12 MB desde iPhone y Android: ¿se convierte a WebP antes de subirse? | Ajustar `media_processing` |
| 5 | Insignia de estado del deploy dentro de `/admin` | Poner el enlace en la descripción de cada colección |
| 6 | `/admin/` con `astro dev` + `decap-server` en Windows | Usar Git Bash |
| 7 | 404 en inglés en `/en/404/index.html` | Usar un endpoint `en/404.html.ts` |
| 8 | Si se elige P2(b): `[skip netlify]` en el título del merge de Decap | Hacer el build programado con un webhook en vez de la etiqueta |

---

## 7. Siguientes pasos, después de tu aprobación

1. Instalar Node 24, crear `C:\dev\web-SRC`, `git init` y `.gitattributes`.
2. Crear el proyecto Astro 7 (`minimal`) y configurar `astro.config.mjs` y `netlify.toml`.
3. Escribir `content.config.ts` y `lib/esquemas.ts`, y sembrar el contenido: EJEMPLO, más el contenido real si apruebas P4.
4. Crear los envoltorios es/en, las vistas, el layout con SEO y hreflang, el selector ES/EN y los tokens CSS.
5. Escribir `public/admin/index.html` y `config.yml`, y probarlos con `npx decap-server`.
6. Correr las verificaciones de la sección 6.
7. Escribir `GUIA-EDICION.md`, que cubrirá:
   - entrar al panel;
   - agregar una noticia y agregar un robot;
   - fotos y texto alternativo;
   - el inglés opcional;
   - borrador y publicar;
   - qué hacer en "Publiqué y no cambió";
   - nunca duplicar ni editar un EJEMPLO;
   - no borrar desde "Medios";
   - el relevo anual.

   También el `README.md`, con la lista de lanzamiento y la bitácora de accesos.
