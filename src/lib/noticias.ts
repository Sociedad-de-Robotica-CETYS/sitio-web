import type { CollectionEntry } from 'astro:content';
import { traducida } from './traduccion';

/** Una noticia está traducida solo si tiene título Y cuerpo en inglés (todo o nada, D3). */
export const noticiaTraducida = (n: CollectionEntry<'noticias'>) => traducida(n.data.en, ['titulo', 'cuerpo']);
