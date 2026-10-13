// ¿Cuándo cuenta una página como "traducida"? (D3)
// Lo usan las vistas (canonical, hreflang y aviso) y el sitemap, para que siempre coincidan.
import type { CollectionEntry } from 'astro:content';
import { noticiaTraducida } from './noticias';
import { traducida } from './traduccion';

export const traduccion = {
  inicio: (e: CollectionEntry<'inicio'>) => traducida(e.data.en, ['hero_titulo', 'hero_texto', 'que_hacemos']),
  nosotros: (e: CollectionEntry<'nosotros'>) => traducida(e.data.en, ['intro', 'historia']),
  unete: (e: CollectionEntry<'unete'>) => traducida(e.data.en, ['intro']),
  patrocinadores: (e: CollectionEntry<'paginaPatrocinadores'>) => traducida(e.data.en, ['intro']),
  contacto: (e: CollectionEntry<'contacto'>) => traducida(e.data.en, ['intro']),
  robot: (e: CollectionEntry<'robots'>) => traducida(e.data.en, ['resumen']),
  noticia: noticiaTraducida,
  /** Los listados siempre cuentan como traducidos: su interfaz está en inglés. */
  listado: () => true,
};
