# Dónde publicar el sitio de la SRC: Netlify, Cloudflare o GitHub Pages

**Para:** vicepresidencia de la SRC · **Fecha:** 12 de octubre de 2026
**Base:** cuatro reportes de investigación de hoy (Netlify, Cloudflare, GitHub Pages, y login y vistas previas de Decap), más una revisión del proyecto local `C:\dev\web-SRC` y de `PROPUESTA-ARQUITECTURA.md`.

> **Decisión (13 de octubre de 2026): Cloudflare.** La transferencia del dominio a Cloudflare se coordina con quien
> administra la cuenta de Ecolohosting, antes del 15 de diciembre de 2026. Configuración: [DESPLIEGUE-CLOUDFLARE.md](DESPLIEGUE-CLOUDFLARE.md);
> plan B: [PLAN-B-GITHUB-PAGES.md](PLAN-B-GITHUB-PAGES.md). La organización real de GitHub es `Sociedad-de-Robotica-CETYS`.
>
> **Verificación independiente (12 de octubre de 2026).** Dos revisores volvieron a comprobar contra fuentes
> oficiales los límites, los precios, el login de Decap, el DNS y las redirecciones. **El orden de la
> recomendación se mantiene.** Correcciones al texto de abajo:
>
> **Refuerzan la recomendación**
> - **Netlify y la regla de "2 owners con 2FA":** los planes Free y Personal permiten **un solo owner**, y
>   exigir 2FA al equipo **solo es posible en Pro o superior**. Esa regla solo se cumple con Pro ($20 al mes).
> - **Netlify, avisos por correo de deploy fallido:** solo en Pro y Enterprise. En Free y Personal, el aviso
>   es el estado del commit en GitHub (los logs de un repo público son públicos por defecto).
> - **Cloudflare Free sí permite varios Super Administrators** (control de roles incluido en todos los planes
>   desde 2022). Que el plan Free permita **exigir** 2FA no está confirmado explícitamente: revisarlo en el panel.
> - **Ningún plan gratis tiene SLA** (confirmado para los tres).
> - **Cloudflare Workers y el dominio raíz:** es más estricto de lo escrito. Workers **no** admite ningún dominio
>   cuyos nameservers no administre Cloudflare, ni siquiera en planes de pago. Mover los nameservers es obligatorio.
>
> **Cambian detalles de la implementación**
> - **Avisos de publicación fallida en GitHub Actions:** GitHub solo manda correo a quien disparó la ejecución
>   (el integrante que presionó "Publicar"), no a los owners. Y mencionar a un equipo (`@Sociedad-de-Robotica-CETYS/mesa-directiva`)
>   desde un issue creado con el token de Actions probablemente no avisa a nadie. Solución: que el issue de
>   "La publicación falló" **asigne** a los owners por nombre de usuario, y probarlo una vez.
> - **`sveltia-cms-auth` (login en Cloudflare):** solo es seguro desde el commit `95745c8` (18 de agosto de 2026)
>   y **con `ALLOWED_DOMAINS` configurado**; sin esa variable entrega el token a cualquier página. El fork debe
>   partir de ese commit o uno posterior. No tiene versiones ni avisos de seguridad: hay que vigilar sus commits.
> - **Redirecciones con `?p=123`** (URLs viejas de WordPress): `_redirects` de Cloudflare no las cubre. Se hacen
>   con reglas "Single Redirect" de la zona (10 gratis por zona). Las rutas como `/wp-content/uploads/*` sí funcionan.
> - **Regla de protección de `main`:** no exigir el estado `deploy/vista-previa` (bloquearía los PR que no vienen
>   de Decap); exigir el *check* del job de vista previa, que cuenta como aprobado cuando se salta.
> - **Resueltos dos pendientes:** la redirección de `www` al dominio raíz se hace con una regla "Single Redirect"
>   (gratis), y el dominio se conecta en `wrangler.jsonc` con `routes: [{ "pattern": "srcetystj.com", "custom_domain": true }]`.
> - **Login en GitHub Pages:** el proxy de login no tiene que estar en Cloudflare (hay opciones para otros
>   servidores), aunque Cloudflare sigue siendo la opción más simple y gratuita.
>
> **Correcciones menores**
> - Netlify Personal: el paquete extra es de **500 créditos por $5** (el "200 por $5" era la tarifa anterior).
> - Netlify Free/Personal: si se pueden invitar "reviewers" se contradice en su propia documentación; no contar con ello.
> - GitHub Pages: la documentación no dice que primero llegue un correo; al exceder límites "puede no servir el
>   sitio o enviar un correo", y existe límite de peticiones (HTTP 429).
> - Cloudflare Pages Free: el límite está redactado como "500 deploys al mes"; las vistas previas subidas desde
>   Actions podrían contar. Aun así, el sitio queda muy por debajo.
> - Workers Previews: no hay fuente oficial de que esté en "beta"; sigue sin documentarse para un Worker sin código,
>   así que la opción A (proyecto aparte de Pages para las vistas previas) sigue siendo la más segura.
> - `_headers` de Cloudflare: si dos reglas aplican a una ruta, se suman sus encabezados y un encabezado repetido
>   se une con coma (dos CSP se aplican las dos). Cada línea admite hasta 2,000 caracteres.

---


**Etiquetas usadas en el documento:**

- **[docs]**: documentación oficial, código fuente o página de estado.
- **[issue/forum]**: foro, issue o fuente de terceros.
- **[inferred]**: deducción a partir de lo documentado.
- **[unverified]**: no se pudo confirmar.
- **[repo]**: lo revisé en el proyecto local.

Los códigos (N3, C4, G2, D1…) remiten a la lista de fuentes del final.

---

## 0. Resumen

1. **Recomendación:**
   1. **Cloudflare.** El sitio se sirve como un *Worker de solo archivos estáticos* y se publica desde GitHub Actions.
   2. **GitHub Pages.**
   3. **Netlify, solo en un plan de pago.**

   **Netlify gratis con publicación nocturna no cumple "que el sitio nunca se caiga".**

2. **Por qué se descarta Netlify gratis:**
   - Si se agotan los 300 créditos, se pausa todo el sitio hasta el siguiente ciclo, es decir, hasta unos 30 días [docs N3 N4 N5].
   - En el plan gratis no se pueden comprar créditos [docs N1 N2].
   - Treinta builds nocturnos ya cuestan 450 créditos [inferred].
   - En Cloudflare y en GitHub Pages, un sitio estático no se pausa por consumo [docs C4 G2].

3. **Ningún hosting garantiza el "nunca":**
   - Ninguno tiene SLA en su plan gratis [docs G12; unverified para N y C].
   - Los tres tuvieron incidentes de minutos a horas en 2025–2026 [docs N19 C20 G13].
   - Lo que sí podemos evitar son las caídas *largas*: pausas por consumo, y errores propios con el dominio, el DNS o las cuentas.

4. **Condición de Cloudflare:** los nameservers de srcetystj.com tienen que pasar a Cloudflare [docs C14 C15]. Si quien controla el DNS no lo permite, **GitHub Pages pasa al primer lugar**.

5. **Costo:**
   - Opciones 1 y 2: $0.
   - Netlify: $9 al mes en Personal (un solo owner) o $20 al mes en Pro (necesario para tener 2 o más owners) [docs N1].

6. **Qué cambia en la arquitectura aprobada:**
   - **Salen:** `netlify.toml`, los créditos, `[skip netlify]` y la publicación nocturna.
   - **Entran:** `wrangler.jsonc`, `public/_redirects`, `public/_headers`, dos workflows de GitHub Actions y un Worker para el login de Decap.
   - "Publicar" en Decap vuelve a ser inmediato: el cambio sale en 2 a 5 minutos [inferred].

---

## 1. Tabla comparativa

Cómo se leen las columnas:

- **Netlify:** cuenta nueva, que por fecha ya usa créditos. Se evalúa el plan Free con publicación nocturna, con notas sobre Personal y Pro.
- **Cloudflare:** Worker de solo archivos estáticos, publicado desde GitHub Actions.
- **GitHub Pages:** publicado con GitHub Actions.

| Tema | Netlify | Cloudflare | GitHub Pages |
|---|---|---|---|
| **Riesgo de que el sitio se pause o caiga** | **Alto en meses intensos.** Al agotar los créditos se pausan *todos* los proyectos del equipo ("Site not available") hasta el siguiente ciclo o hasta subir de plan. No hay periodo de gracia documentado [docs N3 N4 N5]. Hay reportes de sitios que siguieron pausados después del reinicio del ciclo, y de un indicador atascado que bloquea deploys desde julio de 2026 [issue/forum N20]. Los equipos nuevos son privados por defecto: si producción se queda privada, el público ve un muro de login [docs N13; inferred] | **Muy bajo.** Las peticiones a archivos estáticos son gratis, ilimitadas y no cuentan contra ninguna cuota [docs C4]. No hay tope de ancho de banda documentado [docs C4]. Los términos permiten limitar el uso abusivo de archivos grandes [docs C23], algo improbable con un PDF de 5 MB [inferred]. Riesgo que queda: incidentes de toda la plataforma (2025-11-18, unas 3 h; 2025-12-05, 25 min) [docs C20 C21] | **Muy bajo.** No hay créditos ni cobro. Los límites son "suaves" y lo primero que llega es un correo [docs G2]. El uso estimado es del 10 al 15 % del ancho de banda [inferred]. Riesgo que queda: incidentes parciales, como el del 2026-04-13 (10–13 % de errores 500 durante unas 1.5 h) [docs G13]. No hay SLA [docs G12] |
| **Límites del plan gratis que importan** | 300 créditos al mes, como tope duro. Costos: deploy de producción, 15; vista previa o branch deploy, 0; deploy fallido, 0; 20 por GB; 2 por cada 10 mil peticiones. Formularios gratis. No se cobran minutos de build. Un build a la vez [docs N1 N3 N4 N23] | Archivos estáticos ilimitados. 20,000 archivos por versión y 25 MiB por archivo. 2,000 redirecciones estáticas más 100 dinámicas, y 100 reglas de encabezados [docs C4 C5 C12]. Solo los Workers *con código* (el del login) tienen 100,000 peticiones al día por cuenta [docs C5]. La cuota de builds no aplica si se compila en Actions (Workers Builds: 3,000 min al mes; Pages: 500 builds al mes) [docs C6 C7] | Sitio publicado de hasta 1 GB. 100 GB al mes de ancho de banda (límite suave). El deploy tiene 10 minutos como máximo. El repositorio idealmente pesa menos de 1 GB (menos de 5 GB "muy recomendado"). Actions es gratis en repositorios públicos [docs G2 G7 G22] |
| **Qué pasa al llegar al límite** | El sitio se pausa por completo y en Free no se puede comprar nada. Se reanuda en el nuevo ciclo, que empieza en la fecha en que se creó el equipo, o al subir de plan [docs N4 N5]. Hay avisos al 50, 75 y 100 %; otra página de Netlify dice que también al 90 % [docs N6 vs N4, se contradicen] | Para los archivos estáticos no hay límite que alcanzar [docs C4]. Si el Worker del login pasa de su límite, da error 1027, pero solo en el login [docs C5]. Qué pasa al agotar la cuota de builds no está documentado; el sitio debería seguir arriba [unverified / inferred] | Los límites dicen "we may not be able to serve your site" o que llegará un correo con sugerencias. Hay suspensión por abuso [docs G2 G6]. No encontramos ningún caso de un sitio pequeño dado de baja por ancho de banda [issue/forum: ninguno] |
| **Costo si hay que pagar** | **Personal:** $9 al mes, 1,000 créditos y un solo owner. Los paquetes extra son de 500 créditos por $5, aunque otra página de Netlify dice 200 por $5 [docs N1 N7, se contradicen]. **Pro:** desde $20 al mes, 3,000 créditos y miembros ilimitados [docs N1 N8] | $0 para este sitio [docs C4]. No investigamos el precio del plan de pago de Workers [unverified] | $0. Ningún plan de pago mejora Pages para un repositorio público; el SLA de 99.9 % es solo para Enterprise Cloud [docs G12] |
| **Login de Decap (qué piezas hay y quién las mantiene)** | Proveedor OAuth de Netlify. Se crea una OAuth App de GitHub en la organización con el callback `https://api.netlify.com/auth/done`, y luego se usa "Install Provider" en el proyecto [docs N17]. En la configuración basta `name: github`, `repo` y `auth_scope: public_repo` [docs D2 D6]. **Lo mantiene Netlify, sin código propio.** Si el equipo se pausa, `/admin` también se cae [docs N4] | Un **Worker propio, `sveltia-cms-auth`**. Es compatible con Decap y valida el estado CSRF, la lista `ALLOWED_DOMAINS` y el origen [issue/forum D7]. Requiere una OAuth App de la organización con el callback `<worker>/callback` y `base_url` en la configuración. **Lo mantenemos nosotros**: no tiene releases, así que hay que actualizarlo de vez en cuando [inferred]. Cuesta $0, porque cada login hace unas 2 peticiones [docs C5; inferred]. Hay que evitar `decap-proxy`, que no valida `state` ni el origen [docs D8; inferred] | **Igual que Cloudflare.** Pages no tiene servidor, así que hace falta el mismo Worker u otro proxy [docs D14]. **O sea, de todos modos se necesita una cuenta de Cloudflare** |
| **Vistas previas de borradores para la mesa** | **Funcionan sin código extra.** Netlify publica un commit status `deploy/netlify` y Decap muestra "Ver vista previa" [docs N21 D1]. Cuestan 0 créditos [docs N3]. En equipos nuevos son privadas, y en Free y Personal solo el owner las ve, así que hay que hacerlas públicas (llevan `X-Robots-Tag: noindex`) [docs N13] | **No funcionan solas.** Cloudflare reporta check runs y comentarios, no commit statuses, y Decap solo lee statuses [docs C10 D4; issue/forum D10]. La solución es que el workflow de Actions compile el borrador, lo suba y publique el status `deploy/vista-previa` [docs C11; inferred]. Las previas son públicas, con noindex en `*.workers.dev` y `*.pages.dev` [docs C8 C9] | **No existen.** La opción `preview` de deploy-pages está en alfa y no es pública [docs G9]. Habría que mandarlas a otro host, como Cloudflare, y publicar un status [inferred] |
| **Redirecciones 301 del WordPress** | Sí, con `_redirects` o `netlify.toml` [docs N15] | Sí, con `_redirects`. Hay que escribir `301` explícito, porque el valor predeterminado es 302 [docs C12] | **No hay 301 del servidor.** Astro genera páginas HTML con meta refresh. Google lo toma como permanente, pero otros rastreadores ven un 200 [docs G10; inferred]. No se pueden redirigir los PDF ni las imágenes de `/wp-content/uploads/`, ni las URL con `?p=123` [inferred] |
| **Encabezados (CSP, noindex)** | `_headers` o `netlify.toml` [docs N15]. Las previas llevan noindex [docs N13] | `_headers`, con hasta 100 reglas [docs C12]. El noindex automático solo aplica a las previas en `workers.dev` [docs C31] | **No hay.** La CSP solo puede ir como `<meta>`, sin `frame-ancestors` y sin modo report-only [docs G11]. El noindex solo puede ir como `<meta>`, así que no sirve para el PDF [docs G10]. `Cache-Control: max-age=600` es fijo, sin caché inmutable en `/_astro/` [inferred, prueba con curl] |
| **404 en inglés** | `/en/* /en/404/index.html 404` en `_redirects`. Solo aplica a rutas que no existen [docs N15] | `not_found_handling: "404-page"` sirve el `404.html` más cercano con estado 404 [docs C13]. Necesita el archivo literal `dist/en/404.html` [inferred] | Solo se usa el `404.html` de la raíz [issue/forum G18]. La salida es un 404 bilingüe sin JavaScript [inferred] |
| **Dominio raíz srcetystj.com: ¿hay que mover el DNS?** | **No.** Basta un ALIAS, ANAME o CNAME aplanado a `apex-loadbalancer.netlify.com`, o un registro A a `75.2.60.5`. El dominio raíz no recibe el enrutamiento de la CDN y Netlify recomienda usar `www` como principal [docs N16] | **Sí.** Los nameservers tienen que pasar a una zona de Cloudflare, que es gratis [docs C14 C15]. La configuración por CNAME solo existe en los planes Business y Enterprise [docs C15]. Pages podría servir solo `www` por CNAME desde otro DNS [docs C3 C14] | **No.** Bastan 4 registros A y 4 AAAA en el dominio raíz, más un CNAME de `www` a `sociedad-de-robotica-cetys.github.io`, en cualquier proveedor [docs G3]. El dominio se verifica con un registro TXT [docs G4] |
| **Errores de build visibles para la mesa** | En Free solo el owner ve el panel [docs N1]. Los logs de un repositorio público pueden hacerse públicos [docs N14]. Hay correo cuando un deploy falla (D9). Con la publicación nocturna, el error ocurre de madrugada y lejos de quien publicó [inferred] | Los logs son públicos en la pestaña Actions del repositorio [inferred]. GitHub manda un correo cuando un workflow falla, si cada persona lo activa [docs G14]. Un paso `if: failure()` puede abrir un issue que mencione al equipo [inferred]. Decap no muestra el error, solo "Ver vista previa" o "Buscar vista previa" [docs D13] | Igual que Cloudflare con Actions [docs G14] |
| **Cuentas y asientos para 2+ owners con 2FA** | Free y Personal permiten **un solo Team Owner**, con reviewers ilimitados. **La regla de dos owners solo se cumple en Pro ($20)** [docs N1 N2]. No investigamos si Netlify puede exigir 2FA [unverified] | Puede haber varios Super Administrators y existe "2FA Enforcement" [docs C16]. Que ambas cosas estén disponibles en el plan Free no está confirmado [unverified]. **La mesa no necesita cuenta de Cloudflare; solo los owners** [inferred] | Todo vive en la organización de GitHub, que ya tendrá 2 o más owners y 2FA obligatorio [inferred]. Cloudflare solo se usaría para el login y las vistas previas |
| **Complejidad del relevo anual** | En Free hay que traspasar *una cuenta compartida* (correo de la sociedad y códigos de 2FA), lo que deja todo en manos de quien tenga esas credenciales [inferred]. Además hay que vigilar los créditos cada mes y el tope de deploys nocturnos [inferred] | Se invita y se quita a los Super Administrators de Cloudflare, y se actualiza la organización de GitHub. No hay tareas mensuales [inferred]. Para la mesa no cambia nada: solo usa GitHub y Decap | Para el hosting es lo más simple, porque todo está en GitHub. La cuenta de Cloudflare del login y de las previas se mantiene igual [inferred] |

**Por qué Workers y no Cloudflare Pages:**

- Cloudflare y Astro recomiendan Workers para proyectos nuevos [docs C1 C2].
- En la caída de almacenamiento del 2025-06-12, Pages llegó a casi 100 % de errores, mientras que los archivos estáticos de Workers subieron solo alrededor de 0.06 % [docs C19].
- Pages sigue existiendo y no tiene fecha de retiro [docs C1; issue/forum C24].
- Su única ventaja aquí es que puede servir `www` por CNAME desde un DNS externo [docs C3].

---

## 2. Netlify con publicación nocturna: presupuesto de créditos

**Supuestos de tráfico** [inferred]:

- Cada visita desde celular pesa entre 1 y 2 MB y hace de 30 a 50 peticiones.
- Los bots y monitores suman de 20 mil a 50 mil peticiones y de 0.3 a 1 GB al mes.
- El PDF pesa 4.5 MB.

**Tarifas** [docs N3 N4]: deploy de producción, 15 créditos; vista previa, 0; GB, 20; cada 10 mil peticiones, 2.

| Mes | Publicaciones de la mesa | Builds de producción (noches con cambios + "Publicar ahora") | Créditos por deploys | Visitas | Créditos por tráfico | **Total** | % de Free (300) |
|---|---|---|---|---|---|---|---|
| Mejor | 2 | 2 | 30 | ~1,000 | ~40 | **~70** | 23 % |
| Típico | ~12 | ~8 + 1 | 135 | ~3,000 | ~120 (interpolado) | **~255** | **85 %** |
| Intenso (lanzamiento o competencias) | 40 | 30 + 3 | 495 | ~5,000 | ~200 | **~695** | 232 % |
| Peor (pico tras competencia) | 40 | 30 + 3 | 495 | ~10,000 | ~557 | **~1,050** | 350 % |

Fuente de las cifras de tráfico y del peor caso: reporte de Netlify [inferred, con las tarifas de docs N3].

**Cómo se lee:**

- **Mes típico:** ya dispara el aviso del 75 % y deja unos 45 créditos de margen, es decir, unos 2 GB. Una publicación de Instagram que se haga viral bastaría para pausar el sitio [inferred].
- **Peor mes en Free:** el sitio se pausaría alrededor del **día 9** y seguiría así hasta que empiece el siguiente ciclo [inferred].
- **Free con tope de 8 deploys** (120 créditos):
  - En el mes intenso sale 120 + 200 = 320, así que se pausa igual, hacia el día 28.
  - En el peor mes sale 120 + 557 = 677, y se pausa hacia el día 13.
  - **El tope no salva los meses de competencia** [inferred].
- **Personal ($9) con recarga automática:**
  - El peor mes (~1,050) necesita un paquete de $5, así que costaría unos $14 ese mes [inferred].
  - Sin recarga automática también se pausaría [inferred].
  - Hay un reporte de un equipo Personal que no pudo reanudar sus sitios ni comprando paquetes [issue/forum N20, hilo 163212].
- **Pro ($20, 3,000 créditos):** el peor mes usa el 35 %. **Ya no hace falta agrupar publicaciones** [inferred].

**Protecciones mínimas si de todos modos se elige Netlify con publicación agrupada:**

1. **Cancelar los builds de `main` que dispara Git**, poniendo esto en `netlify.toml`:

   ```
   ignore = "node -e \"process.exitCode = process.env.BRANCH === 'main' ? 0 : 1\""
   ```

   - El `ignore` no cancela los builds que llegan por build hook [docs N10].
   - Las previas siguen funcionando [docs N10].
   - **El plan anterior con `[skip netlify]` no sirve.** Decap publica con un merge cuyo mensaje es fijo ("Automatically generated. Merged on Decap CMS."), y Netlify solo lee la marca en el último commit [docs D17 N12; inferred]. Así, cada "Publicar" costaría 15 créditos.
   - Los builds ignorados pueden aparecer como checks fallidos en GitHub [issue/forum].
2. **Workflow nocturno**, con cron fuera de la hora en punto, más un botón "Publicar ahora" (`workflow_dispatch`). Ambos pasan por el mismo contador:
   1. Si el SHA de `main` es igual al commit publicado, no hace nada.
   2. Cuenta los deploys de producción exitosos desde el inicio del ciclo con la API de Netlify. Si ya llegó al tope (6 a 8 en Free), se niega y abre un issue [inferred].
   3. Llama al build hook, que está guardado como secreto. Los hooks no piden autenticación, así que si alguien obtiene la URL, cada llamada cuesta 15 créditos [docs N9]. Si se filtra, se rota.
3. **No usar "Stop builds"**, porque los hooks necesitan que los builds estén activos [docs N10].
4. **Vigilar los workflows programados.**
   - Pueden retrasarse o perderse.
   - En repositorios públicos se desactivan después de 60 días sin actividad, por ejemplo en vacaciones [docs G8].
   - Hay que anotarlo en la GUIA.
5. **No poner un monitor de disponibilidad cada minuto**, porque genera unas 43 mil peticiones al mes [inferred]. Para el PDF conviene limitar la velocidad con las reglas de firewall incluidas en Free [docs N1].
6. **Hacer públicos producción y las previas** después del primer deploy [docs N13].
7. **Revisar los correos de consumo.** Los datos pueden ir atrasados: hubo un incidente de "Delayed Credit Usage Updates" el 2026-05-03 [docs N19].

---

## 3. Formas en que el sitio público puede quedar caído o desactualizado

Cada falla se clasifica así:

- **Caído:** el público no puede ver el sitio.
- **Desactualizado:** el sitio sigue arriba, pero no se puede publicar.
- **Sin edición:** el sitio sigue arriba, pero la mesa no puede entrar al panel.

### 3.1 Comunes a los tres

| Falla | Efecto | Probabilidad | Mitigación |
|---|---|---|---|
| El dominio vence o se pierde el acceso al registrador | Caído, total | **Media**: hoy no sabemos quién lo controla [inferred] | Identificar el registrador, activar la renovación automática, ponerlo en la cuenta de la sociedad y anotarlo en la bitácora de accesos |
| Error al cambiar el DNS (se pierden los MX/TXT del correo, DNSSEC sigue activo, un CAA bloquea el certificado) | Caído, o sin HTTPS o sin correo | Baja a media, una sola vez | Inventariar los registros, bajar el TTL antes, revisar CAA [docs C15 G5 N16] |
| Se publica contenido equivocado | Página incorrecta, no caída | Media | Vista previa con banner y rollback [docs N14 C18 G19] |
| El build falla | Desactualizado; la versión anterior sigue en línea | Media | Banner "Esto fallará al publicar" y aviso por correo o issue [docs N14 C18; inferred para G] |
| GitHub o Actions tienen incidentes | Desactualizado o sin edición; en GitHub Pages también puede afectar al sitio | Media: varias veces al mes en 2026 [docs G13] | Reintentar; el sitio sigue sirviendo |
| Se pierden las cuentas de los owners (egresan o pierden el 2FA) | No se puede arreglar ni publicar | Baja a media | 2 o más owners, códigos de recuperación en la unidad compartida de CETYS |
| La OAuth App queda en una cuenta personal | Sin edición cuando esa persona se va | Baja si se registra en la organización | Las apps de la organización se aprueban solas [docs G16] |
| El Worker o proveedor de login se cae | Sin edición | Baja | El sitio no se afecta [inferred] |

### 3.2 Netlify

| Falla | Efecto | Probabilidad | Mitigación |
|---|---|---|---|
| **Se agotan los créditos en Free** | **Caído, total, hasta unos 30 días, en todos los proyectos del equipo** | **Alta sin tope; media a alta con tope en meses de competencia** [inferred] | Pagar Personal o Pro, o no usar Netlify |
| El sitio no se reanuda después del reinicio del ciclo | Caído, por más tiempo | Desconocida; hay reportes de junio a septiembre de 2026 [issue/forum N20] | Soporte; no depende de nosotros |
| Indicador de "operational credits" atascado | Desactualizado durante semanas | Desconocida; hay reportes desde julio de 2026 sin respuesta del personal [issue/forum N20] | Ninguna documentada |
| Producción se queda privada (equipos nuevos) | Muro de login, que en la práctica es una caída | Media al lanzar | "Make public" después del primer deploy [docs N13] |
| Se filtra el build hook, hay abuso del PDF o bots | Consumen créditos y terminan en pausa | Baja a media | Secreto, rotación y límite de velocidad [docs N9 N1] |
| Incidente de la plataforma | Caído o parcial: 9 incidentes en 2026, de 6 minutos a unas 5.5 horas [docs N19] | Varias veces al año | Ninguna en planes baratos |
| Problemas de cobro (compras y recargas, 2026-04-09) | Riesgo de pausa en planes de pago | Baja [docs N19] | Revisar los correos |
| Un solo owner en Free y Personal | No se puede reaccionar si esa persona no está | Media | Pro, o credenciales compartidas |

### 3.3 Cloudflare (Worker de solo archivos estáticos + Actions)

| Falla | Efecto | Probabilidad | Mitigación |
|---|---|---|---|
| Incidente de toda la plataforma | Caído, total o parcial. 2025-11-18: unas 3 h; 2025-12-05: 25 min. En esos incidentes también fallaron el panel y el login [docs C20 C21] | Unas cuantas horas al año | Ninguna en Free. Cloudflare terminó en 2026 su programa "Code Orange: Fail Small" [docs C22] |
| Las cuentas Free reciben primero los cambios del runtime de Workers | Más exposición a errores nuevos | Baja | Aceptarlo [docs C22] |
| Alguien agrega `main` o `run_worker_first` al Worker del sitio | El sitio queda sujeto a 100 mil peticiones al día; al pasarlas da error 1027 o 429 sin caer a los archivos | Baja | Revisión en CI de que `wrangler.jsonc` no tenga `main` [docs C5 C4; inferred] |
| Error al migrar los nameservers (DNSSEC activo, faltan MX o TXT) | Caído, o se pierde el correo | Baja a media, una sola vez | Lista de la sección 5.8 [docs C15] |
| Token de API vencido, revocado o creado por alguien que ya se fue | Desactualizado | Baja a media | Crear el token desde la cuenta de la sociedad y anotarlo en la bitácora [inferred] |
| Cloudflare renombra subdominios `workers.dev` | Se rompe el login si usa `workers.dev` | Baja | Usar `auth.srcetystj.com` después de mover el DNS [docs C23] |
| Cambios en las Previews de Workers (beta desde septiembre de 2026) | Solo afecta a las previas | Baja | Usar un proyecto aparte de Pages para las previas (5.5) [docs C8; unverified] |
| Términos sobre archivos grandes | Posible limitación | Muy baja | Un PDF de 5 MB e imágenes optimizadas están muy por debajo [docs C23; inferred] |

### 3.4 GitHub Pages

| Falla | Efecto | Probabilidad | Mitigación |
|---|---|---|---|
| Incidentes parciales al servir el sitio: 2025-03-20 (~2 %, 1 h 20 min); 2026-04-13 (10–13 %, ~1.5 h); 2026-09-13 (~2 h degradado). En 2026-02-02 (5 h 53 min) no queda claro si afectó al sitio o a los builds | Caído parcialmente | Unas cuantas veces al año [docs G13] | Ninguna; no hay SLA [docs G12] |
| El repositorio se vuelve privado | **El sitio se despublica** en el plan Free [docs G1] | Baja | Restringir el cambio de visibilidad a los owners [docs G15] |
| Pages se desactiva o el repositorio se borra | Caído, y riesgo de que alguien tome el dominio | Baja | Verificar el dominio en la organización [docs G4] |
| El sitio pasa de 1 GB o el repositorio crece por las fotos | La publicación falla | Media a largo plazo [inferred] | Compresión en el navegador (D5) y vigilar el tamaño de `dist/` |
| `deploy-pages` falla durante más de una hora (julio de 2026) | Desactualizado | Media [issue/forum G17] | Reintentar |
| Ventana sin HTTPS al conectar el dominio | Avisos de certificado hasta por ~1 h | Una vez [docs G5] | TTL bajo y hora tranquila |
| Caché del navegador de 10 minutos | Desactualizado hasta 10 minutos | Alta, pero irrelevante [inferred] | Ninguna |

---

## 4. Recomendación

### 1.º Cloudflare: Worker de solo archivos estáticos, publicado desde GitHub Actions, con el DNS en Cloudflare

**Frente a "que nunca se caiga":**

- Elimina la caída más larga que tenía el plan anterior, la pausa por créditos de hasta unos 30 días [docs C4 vs N4 N5].
- Lo que queda son incidentes de la plataforma, de minutos a pocas horas al año [docs C20 C21].
- En la caída de 2025 que tumbó a Pages, el modo Worker con archivos estáticos casi no se vio afectado [docs C19].
- No hay nada que vigilar cada mes [inferred].

**Frente a la mantenibilidad:**

- La mesa solo usa GitHub y Decap. No necesita cuenta de Cloudflare, y las previas y los logs son públicos [inferred].
- "Publicar" vuelve a ser inmediato y no hace falta explicar en la GUIA que "sale mañana" [inferred].
- Recupera lo que GitHub Pages no tiene: 301 reales, `_headers` con CSP completa, 404 por idioma y caché inmutable [docs C12 C13].

**Costo:**

- Hay tres piezas propias: dos workflows y el Worker del login. Las tres se configuran una vez y las mantienen los owners.
- La migración de nameservers se hace una sola vez y tiene que planearse bien.

### 2.º GitHub Pages, con el Worker del login y las previas en Cloudflare

- Tampoco tiene pausas [docs G2], y **no obliga a mover el DNS** [docs G3].
- Pierde varias cosas:
  - 301 reales, que se sustituyen por meta refresh [docs G10].
  - Encabezados [inferred].
  - 404 en inglés [issue/forum G18].
  - Caché inmutable [inferred].
- Además tuvo más incidentes al servir sitios en 2026 [docs G13 G20].
- Aun así necesita Cloudflare para el login [docs D14], así que no reduce el número de plataformas.

### 3.º Netlify, solo en un plan de pago (Pro, $20 al mes, si se quiere cumplir la regla de dos owners)

- Es la integración más sencilla con Decap: login y "Ver vista previa" funcionan sin código [docs N17 N21].
- **Free con publicación nocturna queda descartado**: incluso con tope, los meses de competencia lo pausan [inferred, sección 2].
- Pagar baja el riesgo, pero no lo elimina:
  - Hay reportes de 2026 de sitios que no se reanudaron y de deploys bloqueados por error de cobro [issue/forum N20].
  - Obliga a la sociedad a sostener una tarjeta y un pago mensual a través de los relevos [inferred].

### Qué cambiaría la recomendación

| Si… | Entonces |
|---|---|
| Quien controla el DNS **no permite delegar los nameservers** (por ejemplo, TI de CETYS) | **GitHub Pages pasa al 1.º** (registros A y AAAA en cualquier DNS), con login y previas en Cloudflare. La alternativa de Cloudflare Pages sirviendo solo `www` por CNAME, más una redirección del dominio raíz en el registrador, es frágil [docs C14; inferred] |
| La sociedad consigue un presupuesto estable y prefiere no tener código propio | Netlify Pro sube al 2.º. Free sigue descartado |
| Netlify aprueba el plan Open Source ("Sites remain active even if credits run out") | Netlify se vuelve competitivo. Es poco probable: el plan es para sitios de software libre y no comerciales [docs N18; inferred] |
| En el plan Free de Cloudflare no se pueden tener varios Super Administrators ni exigir 2FA | Se puede trabajar con la cuenta de la sociedad y códigos de recuperación, pero queda más débil, y GitHub Pages gana terreno [unverified C16] |
| Los integrantes de la mesa no pueden tener cuenta de GitHub | Cambia el login, no el hosting: Decap Turbo (€19 al mes, versión beta 3.17) o DecapBridge [docs D11 D12] |

---

## 5. Cambios en la arquitectura aprobada (Cloudflare)

### 5.1 Archivos que salen o cambian

- **Se elimina `netlify.toml`**, junto con todo lo de D9: créditos, `[skip netlify]`, visibilidad privada y build hooks.
- En `PROPUESTA-ARQUITECTURA.md` hay que actualizar:
  - el Resumen (punto 1);
  - D6, donde `*.netlify.app` pasa a `*.workers.dev` y cambian los pasos de lanzamiento;
  - D8, donde la cuenta de Netlify pasa a ser la cuenta de Cloudflare;
  - D9, que se reescribe;
  - la estructura de carpetas;
  - las verificaciones 5, 7 y 8;
  - P2 queda resuelta y **P9 se vuelve crítica**.
- `.nvmrc` ya dice `24` [repo]. `package-lock.json` ya incluye `@img/sharp-linux-x64` y `@img/sharp-libvips-linux-x64` [repo], así que `npm ci` en Ubuntu debería instalar sharp sin el problema de lockfiles entre sistemas operativos [docs S1; inferred].

### 5.2 `wrangler.jsonc` (nuevo, en la raíz)

```jsonc
// Worker de SOLO archivos estáticos: sin "main" y sin "run_worker_first".
{
  "name": "sitio-src",
  "compatibility_date": "2026-10-01",        // [verificar]
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page",        // 404.html más cercano, con estado 404
    "html_handling": "auto-trailing-slash"
  }
  // El dominio se conecta al lanzar (5.8), en el panel o con "routes" [verificar].
}
```

- Las claves `assets.directory`, `not_found_handling` y `html_handling` están documentadas [docs C2 C13 C28].
- No se agrega `@astrojs/cloudflare`: un sitio estático no lo necesita, y su prerender no es compatible con sharp [docs C2 C25].
- Conviene un paso de CI que falle si aparece `"main"` en este archivo [inferred].

### 5.3 `astro.config.mjs`

- Agregar `trailingSlash: 'always'` y `build: { format: 'directory' }`.
- Motivo: Workers responde a `/carpeta` con una redirección **307** a `/carpeta/` [docs C13]. Con esta configuración los enlaces, los canonical, los hreflang y el sitemap nunca pasan por esa redirección [inferred].
- Lo mismo aplica al `preview_path` de Decap: debe terminar en `/`.

### 5.4 Redirecciones, encabezados y 404

`public/_redirects`:

```
# 301 del WordPress anterior (con y sin diagonal final)
/sample-page/           /nosotros/            301
/sample-page            /nosotros/            301
/consejo/               /nosotros/#consejo    301
/mentores/              /nosotros/#mentores   301
/2016-2/                /competencias/        301
/inicio/                /competencias/        301
/galeria-de-imagenes/   /                     301
# /patrocinadores/ conserva su URL, así que no lleva regla.
```

- Hay que escribir `301` explícito, porque sin código se usa 302. El límite es de 2,000 reglas estáticas [docs C12].
- Las reglas aplican "aunque exista el archivo" [docs C12], así que nunca hay que redirigir una ruta nueva del sitio.
- Antes del cambio conviene recorrer el sitemap del WordPress para completar esta lista [inferred].

`public/_headers`, con lo mismo que el plan ponía en `netlify.toml`:

```
/admin/*
  X-Robots-Tag: noindex
  Content-Security-Policy: <la CSP del panel definida en el plan>
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

- Hay un límite de 100 reglas [docs C12].
- No hay que repetir `Content-Security-Policy` en una regla `/*` que también coincida con `/admin/*`. No investigamos cómo se combinan dos reglas que aplican a la misma ruta [unverified].

**404:**

- `src/pages/404.astro` genera `dist/404.html`.
- `src/pages/en/404.astro` genera `dist/en/404/index.html` [inferred]. Con `"404-page"`, Cloudflare busca **`/en/404.html`** al subir por los directorios [docs C13].
- Para resolverlo hay dos opciones: un script `postbuild` (`scripts/copiar-404-en.mjs`) que copie `dist/en/404/index.html` a `dist/en/404.html`, o el endpoint `src/pages/en/404.html.ts`, que ya era la alternativa de la verificación 7 [inferred].
- La regla `/en/*` de Netlify ya no hace falta.

### 5.5 Vistas previas para la mesa (sin que Decap cambie)

**Cómo encuentra Decap la vista previa** [docs D4 D13 D1]:

1. Lee el commit status de la cabeza del PR, `pull.head.sha`.
2. Usa el primer status cuyo contexto contenga "deploy", o el que coincida exactamente con `preview_context`.
3. Toma su `target_url` y le agrega el `preview_path`.
4. Con estado `success` muestra "Ver vista previa"; con cualquier otro, "Buscar vista previa".

**Dónde se publican las previas:**

- **Opción A, recomendada por estabilidad:** un proyecto aparte de Cloudflare Pages, `src-previas`, subido con `wrangler pages deploy dist --project-name=src-previas --branch="$RAMA"` desde Actions [inferred; verificar].
  - Las previas de Pages son públicas y siempre llevan `X-Robots-Tag: noindex` [docs C9].
  - La URL de alias es la rama en minúsculas, con los caracteres que no sean letras o números convertidos en `-` [docs C9].
  - Falta verificar si los nombres largos se truncan [verificar].
  - Si Pages falla, solo se rompen las previas [inferred].
- **Opción B:** las Previews de Workers (`wrangler preview`), que son nuevas desde septiembre de 2026 y aún no están confirmadas para un Worker sin código [docs C8; unverified].

`.github/workflows/vista-previa.yml` (esbozo; hay que verificar las versiones de las acciones):

```yaml
name: Vista previa de borrador
on:
  pull_request:
    branches: [main]
permissions: { contents: read, statuses: write }
concurrency: { group: previa-${{ github.head_ref }}, cancel-in-progress: true }
jobs:
  previa:
    # Solo ramas de Decap del mismo repositorio (los forks no reciben secretos)
    if: startsWith(github.head_ref, 'cms/') && github.event.pull_request.head.repo.full_name == github.repository
    runs-on: ubuntu-latest
    environment: previas
    env:
      RAMA: ${{ github.head_ref }}          # siempre por env, nunca interpolado en el script
      SHA: ${{ github.event.pull_request.head.sha }}   # ¡no github.sha, que es el commit de merge!
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: npm }
      - run: npm ci
      - run: npm run build
        env: { MODO: prueba }
      - run: npx wrangler pages deploy dist --project-name=src-previas --branch="$RAMA" | tee salida.txt
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_TOKEN_PREVIAS }}
          CLOUDFLARE_ACCOUNT_ID: ${{ vars.CLOUDFLARE_ACCOUNT_ID }}
      # Paso final: createCommitStatus(sha: SHA, context: 'deploy/vista-previa',
      #   state: 'success', target_url: <URL de salida.txt>)
      # if: failure() → mismo status con state: 'failure' y target_url = URL de la ejecución
```

- Este workflow reemplaza al puente `check_run` [docs D4 D10].
- `pull_request` y `statuses: write` están documentados [docs G8].
- **Exponer `head_ref` por variable de entorno** evita inyecciones en el script [inferred].

### 5.6 Producción

`.github/workflows/publicar.yml` (esbozo):

```yaml
name: Publicar sitio
on:
  push: { branches: [main] }
  workflow_dispatch: {}                    # el antiguo "Trigger deploy"
permissions: { contents: read, issues: write }
concurrency: { group: produccion, cancel-in-progress: false }
jobs:
  publicar:
    runs-on: ubuntu-latest
    environment: produccion                # solo desde main
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: npm }
      - run: npm ci
      - run: npm run build                 # sin MODO, así entorno.ts decide (estricto por defecto)
        env:
          URL: ${{ vars.URL_PRODUCCION }}
          PERMITIR_EJEMPLOS: ${{ vars.PERMITIR_EJEMPLOS }}
      - run: npx wrangler deploy           # wrangler fijo como devDependency
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_TOKEN_PRODUCCION }}
          CLOUDFLARE_ACCOUNT_ID: ${{ vars.CLOUDFLARE_ACCOUNT_ID }}
      # if: failure() → abrir o actualizar el issue "La publicación falló", con @Sociedad-de-Robotica-CETYS/mesa-directiva
```

- El patrón de despliegue desde GitHub Actions con un token de API está documentado [docs C11].
- Actions es gratis en repositorios públicos [docs G7].
- Con `group` y `cancel-in-progress: false`, si hay varias publicaciones seguidas, la última versión de `main` siempre termina en línea [docs G21; inferred].
- **Secretos separados por entorno:** el token de producción, con permiso para editar Workers, vive solo en el entorno `produccion`, limitado a `main`. El de previas, con permiso solo para Pages, vive en `previas` [inferred; verificar los permisos exactos].
  - Así, una cuenta de la mesa que alguien comprometa y que modifique un workflow en una rama `cms/` no puede tocar producción [inferred].
- **Rollback**, solo para los owners: desde el panel de Cloudflare o con `wrangler rollback`, a cualquiera de las últimas 100 versiones [docs C18]. La siguiente publicación vuelve a desplegar `main` [inferred].

### 5.7 Detección del modo estricto o de prueba (`src/lib/entorno.ts`)

- **No hace falta cambiar la lógica:**
  - Las previas fijan `MODO=prueba`, que tiene prioridad.
  - Producción no fija `MODO`. Recibe `URL` y `PERMITIR_EJEMPLOS` de las variables del repositorio, así que se mantiene la regla actual: si `PERMITIR_EJEMPLOS=true` y la URL no es srcetystj.com, el build es de prueba; en cualquier otro caso es estricto [repo].
- **Cambios menores:**
  - Actualizar los comentarios que mencionan Netlify.
  - Opcionalmente, detectar `WORKERS_CI_BRANCH` distinta de `main` por si algún día se usa Workers Builds [docs C26].
- **Verificación del día 1**, en Git Bash:
  - `MODO=prueba npm run build` debe mostrar el banner rojo.
  - `PERMITIR_EJEMPLOS=true URL=https://srcetystj.com npm run build` debe ser estricto y fallar si queda algún EJEMPLO.
  - Esto confirma que Astro pasa las variables del shell a `import.meta.env` de la forma en que `entorno.ts` las lee (`const env = import.meta.env`) [inferred; verificar].
  - Si fallara, el resultado sería seguro: todo quedaría en modo estricto.
- **Pasos de lanzamiento de D6:**
  - "Quitar `PERMITIR_EJEMPLOS` en Netlify" pasa a ser **borrar la variable del repositorio** y cambiar `URL_PRODUCCION` a `https://srcetystj.com`.
  - "Trigger deploy" pasa a ser "Run workflow" en *Publicar sitio*.
  - Se confirma el build verde en `sitio-src.<subdominio>.workers.dev` y **solo después** se conecta el dominio.

### 5.8 Decap: `public/admin/config.yml` e `index.html`

```yaml
backend:
  name: github
  repo: Sociedad-de-Robotica-CETYS/sitio-web               # pendiente
  branch: main
  base_url: https://auth.srcetystj.com    # antes de mover el DNS: https://decap-auth.<subdominio>.workers.dev
  auth_endpoint: auth
  auth_scope: public_repo
  squash_merges: true
  preview_context: deploy/vista-previa
  commit_messages:
    uploadMedia: 'Subir "{{path}}"'       # ya no hace falta [skip netlify]
# En cada colección: preview_path, por ejemplo 'noticias/{{slug}}/' o 'robots/{{slug}}/'
```

- Las claves están documentadas: `base_url`, `auth_endpoint`, `auth_scope` (que solo acepta `repo` o `public_repo`), `preview_context` y `preview_path` [docs D2 D6 D1].
- No hace falta `site_domain`: Decap manda `location.hostname`, que es `srcetystj.com` [docs D5].
- En `localhost`, Decap 3.16 usa la app de demostración, así que el trabajo local sigue con `local_backend` [docs D5].

**Worker del login:**

1. Crear la **OAuth App en la organización `Sociedad-de-Robotica-CETYS`**.
   - Homepage: `https://srcetystj.com`.
   - Callback: `https://auth.srcetystj.com/callback` (antes del lanzamiento, el de `workers.dev`).
   - Una OAuth App permite hasta 10 callbacks [docs D-GH].
2. Hacer un fork de `sveltia-cms-auth` a `Sociedad-de-Robotica-CETYS/decap-auth` para fijar la versión.
3. Configurar sus variables:
   - `GITHUB_CLIENT_ID`.
   - `GITHUB_CLIENT_SECRET`, como secreto.
   - `ALLOWED_DOMAINS="srcetystj.com, www.srcetystj.com"`, más el host de `workers.dev` mientras dure la etapa previa [docs D7].
4. **No usar** el truco del "proyecto dummy" de Netlify. Los dos reportes no coinciden en si basta con `site_domain`, y ninguno pudo verificarlo en 2026 [inferred N17 vs issue/forum D9].

**Indicador de estado en `/admin`:**

- El indicador de Netlify se reemplaza por el de GitHub Actions: `https://github.com/Sociedad-de-Robotica-CETYS/sitio-web/actions/workflows/publicar.yml/badge.svg` [unverified]. Hay que permitirlo en el `img-src` de la CSP del panel.

### 5.9 GitHub y Cloudflare: cuentas y reglas

- **Ruleset en `main`:**
  - Exige PR y, de preferencia, que el check de *Vista previa* esté verde, **sin lista de excepciones**.
  - Motivo: si GitHub responde 405, Decap intenta forzar el merge, y un owner podría saltarse una protección clásica [docs D4; inferred].
  - Hay que agregar a la GUIA: "espera a ver 'Ver vista previa' antes de Publicar".
- **Solo los owners pueden cambiar la visibilidad del repositorio** [docs G15].
- **Cloudflare:**
  - La cuenta se crea con el **correo de la sociedad**.
  - Mentor, presidencia y vicepresidencia entran como Super Administrators, con 2FA obligatorio si el plan Free lo permite [docs C16; unverified en Free].
  - Los códigos de recuperación van a la unidad compartida de CETYS.
- **Bitácora de accesos (D8):** agregar dónde viven la cuenta de Cloudflare, los dos tokens, la OAuth App y el Worker del login.
- **Avisos de fallos:**
  - El issue automático menciona a `@Sociedad-de-Robotica-CETYS/mesa-directiva`.
  - Cada owner configura "Email" con "Only notify for failed workflows" [docs G14].

### 5.10 DNS, en orden

1. **Identificar el registrador y quién controla el DNS** (P9). Sin esto no se puede seguir [inferred].
2. **Exportar todos los registros actuales**: A del WordPress, MX, TXT (SPF, DKIM, DMARC y verificaciones) y CAA. El escaneo automático de Cloudflare "no garantiza" encontrarlos todos [docs C15].
3. **Bajar el TTL** en el DNS actual con 24 a 48 horas de anticipación [inferred].
4. **Agregar srcetystj.com a Cloudflare** en el plan Free, con configuración completa [docs C15]. Revisar los registros a mano. El WordPress sigue funcionando [inferred].
5. **Desactivar DNSSEC en el registrador** antes del cambio [docs C15].
6. **Cambiar los nameservers en el registrador** por los dos de Cloudflare y esperar hasta 24 horas [docs C15]. Comprobar que el correo sigue funcionando.
7. **Lanzamiento** (pasos de D6 adaptados en 5.7):
   - Ya con el build estricto en verde, quitar el registro A del WordPress y conectar `srcetystj.com` al Worker. Cloudflare crea el registro y el certificado [docs C14; inferred para Workers].
   - Revisar que ningún CAA bloquee el certificado [docs C14].
   - Correr *Publicar sitio* de nuevo.
8. **Después:**
   - Conectar `auth.srcetystj.com` al Worker del login y actualizar `base_url` y `ALLOWED_DOMAINS` [inferred].
   - Redirigir `www` al dominio raíz con 301. Eso requiere una regla de redirección de la zona que no investigamos [unverified].
   - Volver a activar DNSSEC [inferred].
   - Mantener el hosting del WordPress unas semanas por si hay que regresar los registros [inferred].

### 5.11 Si gana GitHub Pages (resumen de diferencias)

- En Settings › Pages, la fuente es "GitHub Actions" y el dominio se configura ahí. El archivo `CNAME` no tiene efecto [docs G3].
- El dominio se verifica con un TXT en `_github-pages-challenge-sociedad-de-robotica-cetys.srcetystj.com` [docs G4].
- Las redirecciones se hacen con `redirects` de Astro, con meta refresh [docs G10].
- La CSP va con `security.csp` como `<meta>` [docs G11].
- El 404 es único y bilingüe [issue/forum G18].
- Hay que usar `include-hidden-files` si existe `public/.well-known/` [docs G-upload].
- Las previas y el login se quedan igual que en 5.5 y 5.8, en Cloudflare.

---

## 6. Preguntas abiertas

1. **¿Quién controla el registrador y el DNS de srcetystj.com?** Necesitamos saber:
   - en qué registrador está;
   - a nombre de quién y con qué correo;
   - cuándo vence y quién paga;
   - si tiene DNSSEC.

   **¿Se pueden delegar los nameservers a Cloudflare?** Esto decide entre la opción 1 y la 2.
2. **¿El dominio tiene correo propio** (MX) o registros TXT de otros servicios? Si es así, la migración de DNS es más delicada.
3. **¿TI de CETYS tiene alguna política** sobre dominios o servicios externos para sitios de sociedades estudiantiles?
4. **¿El correo de la sociedad es un buzón compartido** al que tengan acceso el mentor y la presidencia? Ahí llegarán las recuperaciones de Cloudflare y de GitHub.
5. **¿Qué URL viejas del WordPress importan?** Por ejemplo, PDFs o imágenes en `/wp-content/uploads/` enlazados desde Instagram o por patrocinadores. Definen `_redirects`; en GitHub Pages no se pueden redirigir.
6. **¿Las previas pueden ser públicas?** Tendrían URL difícil de adivinar, noindex y banner rojo. La otra opción es restringirlas con Cloudflare Access, con el correo de cada integrante. Recomendamos que sean públicas.
7. **¿Dominio principal con o sin `www`?** El plan usa `https://srcetystj.com`.
8. **¿Hay presupuesto recurrente** y una persona que sostenga una tarjeta a través de los relevos? Solo importa si se reconsidera Netlify de pago.
9. **¿Quién recibe los avisos de publicación fallida** además de los owners?
10. **¿Se quiere un monitor externo de disponibilidad** que avise al correo de la sociedad? En Cloudflare y en GitHub Pages no cuesta nada [inferred].

---

## Fuentes

**Netlify**

- N1 https://www.netlify.com/pricing/
- N2 https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/
- N3 https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/
- N4 https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/
- N5 https://docs.netlify.com/manage/accounts-and-billing/billing/resume-paused-projects/
- N6 https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/monitor-usage-for-credit-based-plans/
- N7 https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/configure-auto-recharge
- N8 https://www.netlify.com/changelog/2026-07-14-pro-plan-credit-tiers/
- N9 https://docs.netlify.com/build/configure-builds/build-hooks/
- N10 https://docs.netlify.com/build/configure-builds/ignore-builds/
- N11 https://docs.netlify.com/deploy/deploy-types/deploy-previews/
- N12 https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/
- N13 https://www.netlify.com/changelog/2026-07-28-start-with-private-project-urls/ · https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/
- N14 https://docs.netlify.com/deploy/deploy-overview/
- N15 https://docs.netlify.com/build/configure-builds/file-based-configuration/ · https://docs.netlify.com/manage/routing/redirects/redirect-options/
- N16 https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/
- N17 https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/
- N18 https://www.netlify.com/legal/open-source-policy
- N19 https://www.netlifystatus.com/api/v2/incidents.json
- N20 Foro de Netlify:
  - https://answers.netlify.com/t/renovacion-de-sitio/163181
  - https://answers.netlify.com/t/netlify-bills-17-times-and-credits-14-times-then-pauses-my-sites-that-can-not-be-unpaused-erven-with-an-additional-credit-top-up/163212
  - https://answers.netlify.com/t/free-plan-run-out-of-credits-banner-with-30-30-credits-available-production-deploys-blocked-for-over-a-week/165287
  - https://answers.netlify.com/t/production-deploys-paused-stuck-operational-credits-flag-despite-available-credits/166850
- N21 https://docs.netlify.com/deploy/deploy-notifications/
- N23 https://www.netlify.com/changelog/2026-03-24-monitor-credit-usage-by-day

**Cloudflare**

- C1 https://developers.cloudflare.com/pages/
- C2 https://docs.astro.build/en/guides/deploy/cloudflare/
- C3 https://developers.cloudflare.com/workers/static-assets/compatibility-matrix/
- C4 https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ · https://developers.cloudflare.com/workers/platform/pricing/
- C5 https://developers.cloudflare.com/workers/platform/limits/
- C6 https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
- C7 https://developers.cloudflare.com/pages/platform/limits/
- C8 https://developers.cloudflare.com/workers/previews/
- C9 https://developers.cloudflare.com/pages/configuration/preview-deployments/
- C10 https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/
- C11 https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/
- C12 https://developers.cloudflare.com/workers/static-assets/redirects/ · https://developers.cloudflare.com/workers/static-assets/headers/
- C13 https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/ · https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/
- C14 https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ · https://developers.cloudflare.com/pages/configuration/custom-domains/
- C15 https://developers.cloudflare.com/dns/zone-setups/partial-setup/ · https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/
- C16 https://developers.cloudflare.com/fundamentals/manage-members/roles/ · https://developers.cloudflare.com/fundamentals/user-profiles/2fa/
- C18 https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/
- C19 https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/
- C20 https://blog.cloudflare.com/18-november-2025-outage/
- C21 https://blog.cloudflare.com/5-december-2025-outage/
- C22 https://blog.cloudflare.com/code-orange-fail-small-complete/
- C23 https://www.cloudflare.com/service-specific-terms-application-services/ · https://www.cloudflare.com/service-specific-terms-developer-platform/
- C24 https://news.ycombinator.com/item?id=45593275 · https://news.ycombinator.com/item?id=47715250
- C25 https://docs.astro.build/en/guides/integrations-guide/cloudflare/
- C26 https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- C28 https://developers.cloudflare.com/workers/wrangler/configuration/
- C31 https://developers.cloudflare.com/workers/previews/custom-domains/

**GitHub**

- G1 https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- G2 https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- G3 https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
- G4 https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages
- G5 https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/troubleshooting-custom-domains-and-github-pages
- G6 https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features · https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies
- G7 https://docs.github.com/en/billing/concepts/product-billing/github-actions
- G8 https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- G9 https://github.com/actions/deploy-pages
- G10 https://docs.astro.build/en/guides/routing/ · https://developers.google.com/search/docs/crawling-indexing/301-redirects
- G11 https://docs.astro.build/en/reference/configuration-reference/
- G12 https://github.com/customer-terms/github-online-services-sla
- G13 https://github.blog/news-insights/company-news/github-availability-report-april-2026/ · https://github.blog/news-insights/company-news/github-availability-report-february-2026/ · https://www.githubstatus.com/incidents/kpkc9bwsd42f · https://www.githubstatus.com/history.rss
- G14 https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs
- G15 https://docs.github.com/en/organizations/managing-organization-settings/restricting-repository-visibility-changes-in-your-organization
- G16 https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions
- G17 https://github.com/orgs/community/discussions/200883
- G18 https://github.community/t/adding-404-page-to-a-custom-path/11067
- G19 https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs
- G20 https://github.blog/news-insights/company-news/an-update-on-github-availability/
- G21 https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency
- G22 https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github
- G-upload https://github.com/actions/upload-pages-artifact
- D-GH https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app

**Decap y otros**

- D1 https://decapcms.org/docs/deploy-preview-links/
- D2 https://decapcms.org/docs/backends-overview/
- D4 https://github.com/decaporg/decap-cms/blob/decap-cms@3.16.3/packages/decap-cms-backend-github/src/API.ts
- D5 https://github.com/decaporg/decap-cms/blob/decap-cms@3.16.3/packages/decap-cms-backend-github/src/AuthenticationPage.js
- D6 https://github.com/decaporg/decap-cms/blob/decap-cms@3.16.3/packages/decap-cms-core/src/constants/configSchema.js
- D7 https://github.com/sveltia/sveltia-cms-auth
- D8 https://github.com/sterlingwes/decap-proxy
- D9 https://github.com/decaporg/decap-cms/issues/1890
- D10 https://github.com/decaporg/decap-cms/issues/5161
- D11 https://decapcms.org/turbo/ · https://decapcms.org/docs/turbo-billing/
- D12 https://decapbridge.com/
- D13 https://github.com/decaporg/decap-cms/blob/decap-cms@3.16.3/packages/decap-cms-core/src/components/Editor/EditorToolbar.js
- D14 https://decapcms.org/docs/external-oauth-clients/
- D17 https://raw.githubusercontent.com/decaporg/decap-cms/main/packages/decap-cms-lib-util/src/APIUtils.ts
- S1 https://sharp.pixelplumbing.com/install/

**Archivos del repositorio revisados**

- `src/lib/entorno.ts`
- `package-lock.json`
- `.nvmrc`
- `astro.config.mjs`
- `docs/PROPUESTA-ARQUITECTURA.md`
