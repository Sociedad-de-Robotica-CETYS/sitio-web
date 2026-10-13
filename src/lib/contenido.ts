// Acceso al contenido: oculta los EJEMPLO en modo estricto y resuelve las relaciones.
import { getCollection, getEntry, type CollectionEntry, type CollectionKey } from 'astro:content';
import { modoPrueba } from './entorno';

/** Colecciones con varias entradas. */
export type Coleccion =
  | 'robots'
  | 'categorias'
  | 'competencias'
  | 'noticias'
  | 'consejo'
  | 'patrocinadores'
  | 'niveles';

/** Colecciones de un solo archivo y el id (nombre de archivo) de cada una. */
export const ID_UNICO = {
  inicio: 'inicio',
  nosotros: 'nosotros',
  paginaRobots: 'robots',
  paginaCompetencias: 'competencias',
  paginaNoticias: 'noticias',
  unete: 'unete',
  paginaPatrocinadores: 'patrocinadores',
  contacto: 'contacto',
  general: 'general',
  mentores: 'mentores',
} as const satisfies Partial<Record<CollectionKey, string>>;
export type Unica = keyof typeof ID_UNICO;

/** ¿Se puede mostrar esta entrada en este build? */
export const visible = (e: { data: { ejemplo: boolean } }) => modoPrueba || !e.data.ejemplo;

/** Entradas visibles de una colección (sin EJEMPLO en modo estricto). */
export async function publicas<C extends Coleccion>(coleccion: C): Promise<CollectionEntry<C>[]> {
  const todas = (await getCollection(coleccion)) as CollectionEntry<C>[];
  return todas.filter((e) => visible(e as { data: { ejemplo: boolean } }));
}

/** El archivo de una página o de la configuración general. */
export async function unica<C extends Unica>(coleccion: C): Promise<CollectionEntry<C>> {
  const entrada = await getEntry(coleccion, ID_UNICO[coleccion]);
  if (!entrada) {
    throw new Error(
      `Falta el archivo src/content/…/${ID_UNICO[coleccion]}.yml de "${coleccion}". ` +
        'Las páginas y la configuración general no se pueden borrar; restáuralo desde GitHub.',
    );
  }
  return entrada as CollectionEntry<C>;
}

/** Mapa id → entrada visible. */
export async function porId<C extends Coleccion>(coleccion: C): Promise<Map<string, CollectionEntry<C>>> {
  return new Map((await publicas(coleccion)).map((e) => [e.id, e]));
}

/** Resuelve una referencia ({ collection, id }) a una entrada visible, o undefined. */
export async function resolver<C extends Coleccion>(
  coleccion: C,
  ref: { id: string } | undefined,
): Promise<CollectionEntry<C> | undefined> {
  if (!ref) return undefined;
  return (await porId(coleccion)).get(ref.id);
}

// ---------------------------------------------------------------------------
// Consultas específicas
// ---------------------------------------------------------------------------

const ORDEN_ESTADO = { activo: 0, en_desarrollo: 1, retirado: 2 } as const;

/** Robots ordenados: activos, en desarrollo y retirados; dentro de cada grupo, los más nuevos primero. */
export async function robotsOrdenados() {
  return (await publicas('robots')).sort(
    (a, b) =>
      ORDEN_ESTADO[a.data.estado] - ORDEN_ESTADO[b.data.estado] ||
      b.data.anio_construccion - a.data.anio_construccion ||
      a.data.nombre.localeCompare(b.data.nombre, 'es'),
  );
}

/** Noticias de la más reciente a la más antigua. */
export async function noticiasOrdenadas() {
  return (await publicas('noticias')).sort((a, b) => b.data.fecha.getTime() - a.data.fecha.getTime());
}

/** Competencias de la más reciente a la más antigua. */
export async function competenciasOrdenadas() {
  const clave = (c: CollectionEntry<'competencias'>) => c.data.fecha_inicio?.getTime() ?? Date.UTC(c.data.anio, 0, 1);
  return (await publicas('competencias')).sort((a, b) => b.data.anio - a.data.anio || clave(b) - clave(a));
}

/** Categorías ordenadas. */
export async function categoriasOrdenadas() {
  return (await publicas('categorias')).sort((a, b) => a.data.orden - b.data.orden || a.data.nombre.localeCompare(b.data.nombre, 'es'));
}

/** Consejo actual (el periodo más reciente publicado) y los anteriores. */
export async function consejos() {
  const todos = (await publicas('consejo')).sort((a, b) => b.data.periodo.localeCompare(a.data.periodo));
  return { actual: todos[0], anteriores: todos.slice(1) };
}

/** Mentores (lista vacía si el archivo sigue siendo EJEMPLO en modo estricto). */
export async function listaMentores() {
  const archivo = await unica('mentores');
  return visible(archivo) ? archivo.data.mentores : [];
}

/** Patrocinadores agrupados por nivel (niveles en orden; activos e inactivos por separado). */
export async function patrocinadoresPorNivel() {
  const niveles = (await publicas('niveles')).sort((a, b) => a.data.orden - b.data.orden);
  const todos = (await publicas('patrocinadores')).sort(
    (a, b) => a.data.orden - b.data.orden || a.data.nombre.localeCompare(b.data.nombre, 'es'),
  );
  const activos = todos.filter((p) => p.data.activo);
  const grupos = niveles
    .map((nivel) => ({ nivel, patrocinadores: activos.filter((p) => p.data.nivel.id === nivel.id) }))
    .filter((g) => g.patrocinadores.length > 0);
  const idsNiveles = new Set(niveles.map((n) => n.id));
  const sinNivel = activos.filter((p) => !idsNiveles.has(p.data.nivel.id));
  return { niveles, grupos, sinNivel, activos, anteriores: todos.filter((p) => !p.data.activo) };
}

// ---------------------------------------------------------------------------
// Rutas de las páginas individuales (las mismas para es y en: la fuente es el español)
// ---------------------------------------------------------------------------

export async function rutasRobots() {
  return (await publicas('robots')).map((robot) => ({ params: { robot: robot.id }, props: { robot } }));
}

export async function rutasNoticias() {
  return (await publicas('noticias')).map((noticia) => ({ params: { noticia: noticia.id }, props: { noticia } }));
}
