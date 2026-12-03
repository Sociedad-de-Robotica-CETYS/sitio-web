# Plan B: publicar en GitHub Pages

**Cuándo usarlo:** si la transferencia de srcetystj.com a Cloudflare no se concreta (por ejemplo, si no se pueden
cambiar los nameservers) o si Cloudflare deja de ser viable. GitHub Pages **no obliga a mover el DNS**: basta con
registros A/AAAA en el proveedor actual. Tampoco se pausa por consumo (límites suaves: 100 GB al mes, sitio de 1 GB).

**Qué se pierde frente a Cloudflare** (ver [COMPARACION-HOSTING.md](COMPARACION-HOSTING.md)):

| | Cloudflare | GitHub Pages |
|---|---|---|
| Redirecciones 301 del WordPress | `public/_redirects` | **No hay 301 del servidor**: páginas con redirección por `meta refresh` |
| Encabezados (CSP, caché, noindex del panel) | `public/_headers` | **No hay**: la CSP solo como `<meta>` (sin `frame-ancestors`); caché fija de 10 min |
| 404 en inglés | `dist/en/404.html` | Solo el `404.html` de la raíz |
| Vistas previas de borradores | proyecto de Pages `src-previas` | No existen en GitHub Pages: **se siguen subiendo a Cloudflare Pages** (mismo workflow) |
| Login del panel | Worker `decap-auth` | **Igual** (el Worker de login sigue en Cloudflare, o en otro servidor) |

---

## Pasos para cambiar a GitHub Pages

1. **Workflow:** copiar [`docs/plan-b/publicar-github-pages.yml`](plan-b/publicar-github-pages.yml) a
   `.github/workflows/` y **borrar** `.github/workflows/publicar.yml` (no deben correr los dos).
   `vista-previa.yml` se queda igual.
2. **GitHub → Settings → Pages:** *Source* = **GitHub Actions**. *Custom domain* = `srcetystj.com`, y activar
   **Enforce HTTPS** cuando aparezca disponible. (Con Actions, el archivo `CNAME` no tiene efecto.)
3. **Verificar el dominio en la organización** (evita que alguien más lo tome): *Organización → Settings → Pages →
   Add a domain* → registro TXT `_github-pages-challenge-sociedad-de-robotica-cetys.srcetystj.com` en el DNS.
4. **DNS** (en el proveedor actual, con el inventario de registros hecho antes):
   - `srcetystj.com`: registros **A** `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
     y **AAAA** `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`.
   - `www`: **CNAME** a `sociedad-de-robotica-cetys.github.io`.
   - Revisar que ningún registro CAA bloquee a Let's Encrypt.
5. **Redirecciones del WordPress:** agregar a `astro.config.mjs` la opción `redirects` (genera páginas con
   `meta refresh`, que Google trata como permanentes):
   ```js
   redirects: {
     '/home': '/',
     '/inicio': '/competencias/',
     '/sample-page': '/nosotros/',
     '/consejo': '/nosotros/',
     '/mentores': '/nosotros/',
     '/2016-2': '/competencias/',
     '/galeria-de-imagenes': '/',
     // … y los álbumes numerados: ver public/_redirects (misma lista)
   },
   ```
6. **Seguridad:** agregar en `src/layouts/Base.astro` una CSP como `<meta http-equiv="Content-Security-Policy">`
   con el mismo contenido de la regla `/*` de `public/_headers` **sin** `frame-ancestors`, y en `public/admin/index.html`
   la del panel. `public/_redirects` y `public/_headers` se pueden quedar: GitHub Pages los ignora.
7. **404 en inglés:** GitHub Pages solo usa `dist/404.html`. Opcional: hacer ese 404 bilingüe.
8. **Login:** el Worker `decap-auth` sigue funcionando igual (`base_url` en `config.yml`); actualizar su
   `ALLOWED_DOMAINS` y la OAuth App si cambia el dominio del panel.
9. **Variables:** el workflow usa `URL_PRODUCCION`, `PERMITIR_EJEMPLOS` y `RESPONSABLES_AVISOS` como el de Cloudflare.
   No necesita tokens de Cloudflare.
10. *Actions → Publicar sitio (GitHub Pages) → Run workflow* y verificar inicio, `/en/`, una ficha, `/admin/` y login.

**Limitaciones a recordar:** el repositorio debe seguir **público** (si se vuelve privado en el plan gratuito, el
sitio se despublica) y el sitio no puede pasar de 1 GB (las fotos se reducen en el panel antes de subirse).
