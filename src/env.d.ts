// Variables de entorno que el sitio lee al construirse (todas opcionales).
interface ImportMetaEnv {
  /** 'prueba' o 'estricto' para forzar el modo (ver src/lib/entorno.ts). */
  readonly MODO?: string;
  /** 'true' para mostrar EJEMPLO en producción antes del lanzamiento. */
  readonly PERMITIR_EJEMPLOS?: string;
  /** Netlify: production | deploy-preview | branch-deploy | dev. */
  readonly CONTEXT?: string;
  /** Netlify: URL principal del sitio. */
  readonly URL?: string;
  /** Cloudflare Pages: '1' cuando el build corre en Cloudflare. */
  readonly CF_PAGES?: string;
  /** Cloudflare Pages: rama que se está construyendo. */
  readonly CF_PAGES_BRANCH?: string;
  /** Cloudflare Pages: URL de este despliegue. */
  readonly CF_PAGES_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

