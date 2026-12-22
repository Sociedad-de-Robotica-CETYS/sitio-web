# Inicio de sesión del panel (`decap-auth`)

Worker de Cloudflare que permite entrar a `/admin` con GitHub.

- `src/index.js` es una **copia sin cambios** de [`sveltia/sveltia-cms-auth`](https://github.com/sveltia/sveltia-cms-auth)
  (licencia MIT, `LICENSE.txt`), commit `9b51c2d61a35fac2e432cda4414ea4d9159f06ea` (8 de diciembre de 2026).
- No usar versiones anteriores al commit `95745c8` (18 de agosto de 2026): entregan el acceso a cualquier página.
- **Para actualizarlo:** revisar los cambios del proyecto original, copiar su `src/index.js`, anotar aquí el commit
  y probar el inicio de sesión.
- Configuración: `wrangler.jsonc` y [docs/DESPLIEGUE-CLOUDFLARE.md](../docs/DESPLIEGUE-CLOUDFLARE.md), sección 4.
