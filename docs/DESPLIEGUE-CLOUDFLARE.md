# Despliegue en Cloudflare

**Decisión (13 de octubre de 2026):** el sitio se publica en **Cloudflare**, como un Worker de solo archivos
estáticos, desde GitHub Actions. Motivos y comparación: [COMPARACION-HOSTING.md](COMPARACION-HOSTING.md).
Plan B: [PLAN-B-GITHUB-PAGES.md](PLAN-B-GITHUB-PAGES.md).

**Dominio:** el expresidente que administra la cuenta de Ecolohosting está coordinando la transferencia de
srcetystj.com a Cloudflare, a nombre de la sociedad, **antes del 15 de diciembre de 2026**.
**Hasta entonces no se toca nada del dominio ni del DNS.** El sitio nuevo vive en una dirección temporal
de `workers.dev`, con el banner de "Sitio de prueba" y sin indexarse.

Quién hace cada paso: **owner** = un owner de la organización de GitHub o un Super Administrator de Cloudflare.
Las credenciales de las cuentas compartidas y los códigos de recuperación del 2FA se guardan en el
**doc privado del Drive de la SRC** que se entrega en cada relevo.

---

## Piezas

| Pieza | Dónde vive | Qué hace |
|---|---|---|
| Sitio | Worker `sitio-src` (solo archivos de `dist/`), configurado en `wrangler.jsonc` | Sirve el sitio. Sin código: peticiones gratis e ilimitadas |
| Publicación | `.github/workflows/publicar.yml` | En cada cambio de `main`: build estricto y `wrangler deploy`. Si falla, abre el issue "La publicación del sitio falló" |
| Vistas previas | `.github/workflows/vista-previa.yml` + proyecto de Pages `src-previas` | Cada borrador del panel se publica en una URL de prueba y Decap muestra "Ver vista previa" |
| Login del panel | Worker `decap-auth` (fork de `sveltia-cms-auth`) + OAuth App de GitHub | Inicia sesión con GitHub en `/admin` |
| Redirecciones y encabezados | `public/_redirects` y `public/_headers` | 301 del WordPress; política de seguridad (CSP) del sitio y del panel |

---

## 1. Cuenta de Cloudflare (owner, una vez)

1. Crear la cuenta en https://dash.cloudflare.com/sign-up con **soc.robotica.tij@cetys.edu.mx**.
2. Activar la verificación en dos pasos y guardar los códigos de recuperación en el doc privado del Drive de la SRC.
3. *Manage Account → Members*: invitar como **Super Administrator** al mentor docente, a la presidencia y a la
   vicepresidencia (cada uno con su propio correo y su 2FA). Siempre al menos dos.
4. Si está disponible en el plan gratis: *Manage Account → Members → 2FA Enforcement* → activar.
5. *Workers & Pages*: elegir el subdominio de la cuenta (`<subdominio>.workers.dev`). Anotarlo en la bitácora del README.
6. Copiar el **Account ID** (*Workers & Pages → Overview*, columna derecha).

## 2. Tokens de API (owner, una vez)

*My Profile → API Tokens → Create Token → Create Custom Token*. Dos tokens, **cada uno con un solo permiso**:

| Token | Permiso | Uso |
|---|---|---|
| `sitio-src-produccion` | Account → **Workers Scripts → Edit** | Publicar el sitio |
| `sitio-src-previas` | Account → **Cloudflare Pages → Edit** | Subir las vistas previas |

Restringirlos a la cuenta de la sociedad. No guardarlos en ningún archivo del repositorio.

Crear el proyecto de Pages para las vistas previas (una vez, desde Git Bash con el token de previas):

```bash
CLOUDFLARE_API_TOKEN=<token-previas> CLOUDFLARE_ACCOUNT_ID=<account-id> npx wrangler pages project create src-previas --production-branch=main
```

## 3. GitHub: entornos, secretos y variables (owner, una vez)

En **Sociedad-de-Robotica-CETYS/sitio-web → Settings**:

1. **Environments → New environment → `produccion`**
   - *Deployment branches and tags*: **Selected branches** → `main`.
   - *Environment secrets*: `CLOUDFLARE_API_TOKEN` = token `sitio-src-produccion`.
2. **Environments → New environment → `previas`**
   - *Environment secrets*: `CLOUDFLARE_API_TOKEN` = token `sitio-src-previas`.
   - Así, aunque alguien modifique un workflow en una rama de borrador, no puede tocar producción.
3. **Secrets and variables → Actions → Variables** (del repositorio):

   | Variable | Valor antes del lanzamiento | Valor al lanzar |
   |---|---|---|
   | `CLOUDFLARE_ACCOUNT_ID` | el Account ID | igual |
   | `URL_PRODUCCION` | `https://sitio-src.<subdominio>.workers.dev` | `https://srcetystj.com` |
   | `PERMITIR_EJEMPLOS` | `true` (muestra el sitio de prueba) | **borrarla** |
   | `RESPONSABLES_AVISOS` | usuarios de GitHub de los owners, separados por coma (ej. `usuario1,usuario2`) | actualizar en cada relevo |
   | `PROYECTO_PREVIAS` | (opcional) si el proyecto de Pages no se llama `src-previas` | |

4. **Actions → General → Workflow permissions**: dejar "Read repository contents" (cada workflow pide solo lo que necesita).
5. **Rules → Rulesets → New branch ruleset** para `main`: activar **Restrict deletions** y **Block force pushes**.
   (Opcional: *Require status checks to pass* con el check **Vista previa**. En PR que no vienen del panel ese
   check se salta y cuenta como aprobado; no exigir el estado `deploy/vista-previa`, porque bloquearía esos PR.)
6. **Organización → Settings → Member privileges → Repository visibility change**: solo owners
   (si el repositorio se volviera privado, las vistas previas y el login dejarían de funcionar).

**Primera publicación:** *Actions → Publicar sitio → Run workflow*. Al terminar, el sitio de prueba queda en
`https://sitio-src.<subdominio>.workers.dev` (con banner rojo y `noindex`).

## 4. Inicio de sesión del panel (owner, una vez)

Decap necesita un pequeño servicio que haga el inicio de sesión con GitHub. Usamos **`sveltia-cms-auth`**
(compatible con Decap), en un Worker de la cuenta de la sociedad.

1. **OAuth App en la organización** (no en una cuenta personal; si la persona se va, nadie podría entrar):
   GitHub → **Sociedad-de-Robotica-CETYS → Settings → Developer settings → OAuth Apps → New OAuth App**.
   - *Application name*: `Panel del sitio SRC`
   - *Homepage URL*: `https://srcetystj.com`
   - *Authorization callback URL*: `https://decap-auth.<subdominio>.workers.dev/callback`
     (al lanzar se agrega `https://auth.srcetystj.com/callback`; una OAuth App admite hasta 10).
   - Generar un *client secret* y guardarlo en el doc privado del Drive de la SRC.
2. **Fork de `sveltia-cms-auth`** a la organización (`Sociedad-de-Robotica-CETYS/decap-auth`).
   - ⚠️ Debe incluir el commit **`95745c8`** (18 de agosto de 2026, "Enforce ALLOWED_DOMAINS and secure token release")
     o uno posterior. Las versiones anteriores entregan el token a cualquier página.
   - No tiene versiones ni avisos de seguridad: revisar sus commits cada semestre y sincronizar el fork.
3. **Publicar el Worker** desde el fork (Git Bash, en la carpeta del fork):
   ```bash
   npx wrangler deploy --name decap-auth
   npx wrangler secret put GITHUB_CLIENT_ID --name decap-auth
   npx wrangler secret put GITHUB_CLIENT_SECRET --name decap-auth
   npx wrangler secret put ALLOWED_DOMAINS --name decap-auth
   ```
   `ALLOWED_DOMAINS` es **obligatorio** (sin él, el token se entrega a cualquier origen):
   `sitio-src.<subdominio>.workers.dev, srcetystj.com, www.srcetystj.com`
4. **En este repositorio**, `public/admin/config.yml`: cambiar `base_url: https://pendiente.invalid` por
   `https://decap-auth.<subdominio>.workers.dev`.
5. **En `public/_headers`**, regla `/admin/*`: cambiar `https://*.workers.dev` del `connect-src` por la URL exacta
   del Worker de login.
6. Publicar y probar: `https://sitio-src.<subdominio>.workers.dev/admin/` → **Iniciar sesión con GitHub**.

## 5. Probar en tu computadora (opcional)

```bash
npm run build:prueba   # o npm run build para el modo estricto
npm run sitio:local    # sirve dist/ con el mismo motor de Cloudflare en http://localhost:8787
```

Verificado el 13 de octubre de 2026 con `wrangler dev`: CSP del sitio y del panel, 301 de `/sample-page/`,
307 de `/robots` a `/robots/`, 404 en español y en inglés, y caché de un año en `/_astro/`.
El panel necesita `'unsafe-eval'` en su CSP (sin él, Decap no carga su configuración).

---

## 6. Lanzamiento (después de la transferencia del dominio; antes del 15 de diciembre de 2026)

### 6.1 Antes de mover el dominio
1. Revisar completa [VERIFICACION-DATOS-SEMBRADOS.md](VERIFICACION-DATOS-SEMBRADOS.md).
2. Editar en el panel las páginas marcadas como EJEMPLO (Inicio, Únete, Patrocinadores, Mentores) y desmarcarlas.
3. `npm run limpiar-ejemplos` → revisar → `npm run limpiar-ejemplos -- --borrar` → commit.
4. Borrar la variable `PERMITIR_EJEMPLOS` y correr *Publicar sitio*. **Debe salir en verde en modo estricto**
   en `workers.dev`. Si falla, el issue dice qué corregir.
5. **Inventario del DNS actual** (en Ecolohosting): exportar todos los registros (A del WordPress, MX y TXT del
   correo si los hay, verificaciones de otros servicios, CAA). Guardarlo en el Drive de la SRC.

### 6.2 Dominio en Cloudflare (lo coordina quien tiene la cuenta de Ecolohosting)
1. Agregar `srcetystj.com` a la cuenta de Cloudflare de la sociedad (plan Free, configuración completa).
   Revisar a mano que estén todos los registros del inventario.
2. Desactivar DNSSEC en el registrador actual.
3. Cambiar los nameservers a los dos que indique Cloudflare y esperar a que la zona quede **Active** (hasta 24 h).
   Comprobar que el correo del dominio, si existe, sigue funcionando.
4. Transferir el registro del dominio a Cloudflare Registrar a nombre de la sociedad (requiere el código de
   autorización de Ecolohosting y que el dominio esté desbloqueado). Activar la renovación automática.

### 6.3 Conectar el sitio
1. En `wrangler.jsonc`, agregar `"routes": [{ "pattern": "srcetystj.com", "custom_domain": true }]`.
   Cloudflare crea el registro DNS y el certificado. **Antes**, borrar el registro A/CNAME del WordPress para
   `srcetystj.com` (un dominio personalizado no se puede conectar a un nombre que ya tiene CNAME).
2. Cambiar la variable `URL_PRODUCCION` a `https://srcetystj.com` y correr *Publicar sitio*.
3. **www → dominio raíz:** *Rules → Redirect Rules → Single Redirect*: `www.srcetystj.com/*` → `https://srcetystj.com/${1}`,
   301. El nombre `www` necesita un registro A o AAAA proxied con dirección de relleno (p. ej. `192.0.2.1`).
4. **URLs viejas con `?p=123`** (si aparecen en Search Console o en enlaces): una regla *Single Redirect* por cada una
   (10 gratis por zona).
5. **Login:** conectar el Worker `decap-auth` a `auth.srcetystj.com` (dominio personalizado), agregar
   `https://auth.srcetystj.com/callback` a la OAuth App, cambiar `base_url` en `config.yml` y el `connect-src` en
   `_headers` a `https://auth.srcetystj.com`, y dejar `ALLOWED_DOMAINS` en `srcetystj.com, www.srcetystj.com`.
6. Volver a activar DNSSEC (en Cloudflare).
7. Verificar: inicio, `/en/`, una ficha de robot, `/sample-page/` (301), una URL inexistente (404), `/admin/` y login.
8. Dar de alta el sitio en Google Search Console (verificación por DNS) y enviar `https://srcetystj.com/sitemap.xml`.
9. Mantener el hosting del WordPress unas semanas por si hay que regresar los registros.

---

## 7. Operación

- **Rollback** (owner): *Workers & Pages → sitio-src → Deployments* → elegir una versión anterior → *Rollback*
  (o `npx wrangler rollback`). La siguiente publicación vuelve a desplegar `main`.
- **Publicación fallida:** el issue "La publicación del sitio falló" se asigna a `RESPONSABLES_AVISOS` y se cierra
  solo cuando la siguiente publicación sale bien.
- **Volver a publicar sin cambios:** *Actions → Publicar sitio → Run workflow*.
- **Cada semestre:** revisar los commits de `sveltia-cms-auth` y sincronizar el fork; revisar que los tokens de
  Cloudflare y la OAuth App sigan en cuentas de la sociedad.
- **Cada relevo:** actualizar Super Administrators de Cloudflare, owners de GitHub, `RESPONSABLES_AVISOS`, la
  bitácora del README y el doc privado del Drive de la SRC.
