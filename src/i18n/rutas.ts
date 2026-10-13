// URLs por idioma. Las rutas en inglés usan los mismos segmentos en español:
// /robots/titan/ y /en/robots/titan/ (decisión P5).
import { getRelativeLocaleUrl } from 'astro:i18n';
import type { Idioma } from './ui';

/** URL de una ruta (sin idioma, p. ej. 'robots/titan' o '' para el inicio) en el idioma pedido. */
export function url(lang: Idioma, ruta = ''): string {
  return getRelativeLocaleUrl(lang, ruta.replace(/^\/+|\/+$/g, ''));
}

/** URL de la misma ruta en ambos idiomas. */
export function alternas(ruta = ''): Record<Idioma, string> {
  return { es: url('es', ruta), en: url('en', ruta) };
}

/** Las secciones del menú, en orden. */
export const SECCIONES = [
  { clave: 'nav.nosotros', ruta: 'nosotros' },
  { clave: 'nav.robots', ruta: 'robots' },
  { clave: 'nav.competencias', ruta: 'competencias' },
  { clave: 'nav.noticias', ruta: 'noticias' },
  { clave: 'nav.unete', ruta: 'unete' },
  { clave: 'nav.patrocinadores', ruta: 'patrocinadores' },
  { clave: 'nav.contacto', ruta: 'contacto' },
] as const;
