// Mapa del sitio para buscadores. Incluye todas las páginas en español y solo las páginas en inglés
// que están traducidas (las demás apuntan al español con su canonical, D3).
import type { APIRoute } from 'astro';
import { alternas } from '../i18n/rutas';
import { noticiasOrdenadas, robotsOrdenados, unica } from '../lib/contenido';
import { traduccion } from '../lib/traducidas';

export const GET: APIRoute = async ({ site }) => {
  const sitio = site ?? new URL('https://srcetystj.com');
  const paginas: { ruta: string; traducida: boolean; fecha?: Date }[] = [
    { ruta: '', traducida: traduccion.inicio(await unica('inicio')) },
    { ruta: 'nosotros', traducida: traduccion.nosotros(await unica('nosotros')) },
    { ruta: 'robots', traducida: traduccion.listado() },
    { ruta: 'competencias', traducida: traduccion.listado() },
    { ruta: 'noticias', traducida: traduccion.listado() },
    { ruta: 'unete', traducida: traduccion.unete(await unica('unete')) },
    { ruta: 'patrocinadores', traducida: traduccion.patrocinadores(await unica('paginaPatrocinadores')) },
    { ruta: 'contacto', traducida: traduccion.contacto(await unica('contacto')) },
    ...(await robotsOrdenados()).map((r) => ({ ruta: `robots/${r.id}`, traducida: traduccion.robot(r) })),
    ...(await noticiasOrdenadas()).map((n) => ({ ruta: `noticias/${n.id}`, traducida: traduccion.noticia(n), fecha: n.data.fecha })),
  ];

  const abs = (p: string) => new URL(p, sitio).href;
  const urls = paginas.flatMap(({ ruta, traducida, fecha }) => {
    const u = alternas(ruta);
    const enlaces = traducida
      ? [
          `<xhtml:link rel="alternate" hreflang="es-MX" href="${abs(u.es)}"/>`,
          `<xhtml:link rel="alternate" hreflang="en" href="${abs(u.en)}"/>`,
          `<xhtml:link rel="alternate" hreflang="x-default" href="${abs(u.es)}"/>`,
        ].join('')
      : '';
    const mod = fecha ? `<lastmod>${fecha.toISOString().slice(0, 10)}</lastmod>` : '';
    const lista = [`<url><loc>${abs(u.es)}</loc>${mod}${enlaces}</url>`];
    if (traducida) lista.push(`<url><loc>${abs(u.en)}</loc>${mod}${enlaces}</url>`);
    return lista;
  });

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    urls.join('\n') +
    '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
