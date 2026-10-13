// ¿Este build es de PRUEBA o ESTRICTO? (docs/PROPUESTA-ARQUITECTURA.md, D6)
//
// El modo ESTRICTO es el predeterminado. Solo es de prueba lo que se identifica claramente
// como prueba:
//   - `npm run dev` y `npm run build:prueba` (astro build --mode prueba);
//   - la variable MODO=prueba;
//   - una vista previa de borrador (el workflow vista-previa.yml usa npm run build:prueba;
//     también se reconocen las previas de Netlify y de Cloudflare Pages por sus variables);
//   - producción ANTES del lanzamiento con PERMITIR_EJEMPLOS=true (y nunca en srcetystj.com).
//
// En modo estricto se ocultan las entradas de EJEMPLO y el build se detiene si queda alguna
// página o texto de EJEMPLO. En modo prueba se muestra todo con un banner rojo.

const env = import.meta.env;
const RAMA_PRODUCCION = 'main';
const DOMINIO_FINAL = /(^|\.)srcetystj\.com$/i;

function nombreDeHost(url: unknown): string {
  try {
    return typeof url === 'string' && url ? new URL(url).hostname : '';
  } catch {
    return '';
  }
}

function calcularModo(): { prueba: boolean; motivo: string } {
  const modo = String(env.MODO ?? '').toLowerCase();
  if (modo === 'estricto') return { prueba: false, motivo: 'MODO=estricto' };
  if (modo === 'prueba') return { prueba: true, motivo: 'MODO=prueba' };
  if (env.DEV) return { prueba: true, motivo: 'servidor de desarrollo' };
  if (env.MODE === 'prueba') return { prueba: true, motivo: 'npm run build:prueba' };

  // Netlify
  const contexto = String(env.CONTEXT ?? '');
  if (contexto === 'deploy-preview' || contexto === 'branch-deploy') {
    return { prueba: true, motivo: `vista previa de Netlify (${contexto})` };
  }
  // Cloudflare Pages
  const ramaCf = String(env.CF_PAGES_BRANCH ?? '');
  if (env.CF_PAGES && ramaCf && ramaCf !== RAMA_PRODUCCION) {
    return { prueba: true, motivo: `vista previa de Cloudflare (${ramaCf})` };
  }
  // Producción antes del lanzamiento
  if (String(env.PERMITIR_EJEMPLOS ?? '') === 'true') {
    const host = nombreDeHost(env.URL) || nombreDeHost(env.CF_PAGES_URL);
    if (!DOMINIO_FINAL.test(host)) return { prueba: true, motivo: 'PERMITIR_EJEMPLOS=true (antes del lanzamiento)' };
  }
  return { prueba: false, motivo: 'predeterminado' };
}

const resultado = calcularModo();

/** true = build de prueba: se muestran los EJEMPLO, banner rojo y noindex. */
export const modoPrueba = resultado.prueba;
/** true = build estricto (producción): sin EJEMPLO; los problemas detienen el build. */
export const modoEstricto = !resultado.prueba;
/** Por qué se eligió el modo (se muestra en el banner de prueba). */
export const motivoModo = resultado.motivo;
