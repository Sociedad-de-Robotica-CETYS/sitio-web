// Revisión del contenido antes de publicar (D6 y D9).
//
// - En modo PRUEBA (vista previa de un borrador) los problemas se muestran en el banner rojo,
//   para que la mesa los vea ANTES de publicar.
// - En modo ESTRICTO (producción) los errores detienen el build con un mensaje en español y
//   Netlify/Cloudflare siguen mostrando la versión anterior del sitio.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';
import { ID_UNICO, type Coleccion, type Unica } from './contenido';
import { modoEstricto } from './entorno';

export interface Problema {
  /** 'error' detiene la publicación; 'aviso' solo se muestra en la vista previa. */
  nivel: 'error' | 'aviso';
  /** Dónde está, como lo ve la mesa en el panel. */
  donde: string;
  mensaje: string;
}

const MARCA = '[EJEMPLO]';

const NOMBRE_COLECCION: Record<Coleccion, string> = {
  robots: 'Robots',
  categorias: 'Categorías',
  competencias: 'Competencias',
  noticias: 'Noticias',
  consejo: 'Consejo',
  patrocinadores: 'Empresas patrocinadoras',
  niveles: 'Niveles de patrocinio',
};

const NOMBRE_UNICA: Record<Unica, string> = {
  inicio: 'Páginas del sitio → Inicio',
  nosotros: 'Páginas del sitio → Nosotros',
  paginaRobots: 'Páginas del sitio → Robots',
  paginaCompetencias: 'Páginas del sitio → Competencias',
  paginaNoticias: 'Páginas del sitio → Noticias',
  unete: 'Páginas del sitio → Únete',
  paginaPatrocinadores: 'Páginas del sitio → Patrocinadores',
  contacto: 'Páginas del sitio → Contacto',
  general: 'Configuración general',
  mentores: 'Mentores',
};

/** Nombre visible de una entrada. */
function titulo(e: { id: string; data: Record<string, unknown> }): string {
  const d = e.data;
  return String(d.nombre ?? d.titulo ?? d.periodo ?? e.id);
}

/** Busca la marca [EJEMPLO] en cualquier texto de la entrada. Devuelve la ruta del primer campo. */
function buscarMarca(valor: unknown, ruta = ''): string | undefined {
  if (typeof valor === 'string') return valor.includes(MARCA) ? ruta || '(texto)' : undefined;
  if (Array.isArray(valor)) {
    for (let i = 0; i < valor.length; i++) {
      const r = buscarMarca(valor[i], `${ruta}[${i + 1}]`);
      if (r) return r;
    }
  } else if (valor && typeof valor === 'object' && !(valor instanceof Date) && !('src' in valor)) {
    for (const [k, v] of Object.entries(valor)) {
      const r = buscarMarca(v, ruta ? `${ruta}.${k}` : k);
      if (r) return r;
    }
  }
  return undefined;
}

async function calcular(): Promise<Problema[]> {
  const problemas: Problema[] = [];
  const error = (donde: string, mensaje: string) => problemas.push({ nivel: 'error', donde, mensaje });
  const aviso = (donde: string, mensaje: string) => problemas.push({ nivel: 'aviso', donde, mensaje });

  // --- Colecciones con varias entradas ---
  const colecciones = Object.keys(NOMBRE_COLECCION) as Coleccion[];
  const todas = Object.fromEntries(
    await Promise.all(colecciones.map(async (c) => [c, await getCollection(c)] as const)),
  ) as { [C in Coleccion]: CollectionEntry<C>[] };
  const indice = Object.fromEntries(
    colecciones.map((c) => [c, new Map(todas[c].map((e) => [e.id, e as { data: { ejemplo: boolean } }]))]),
  ) as Record<Coleccion, Map<string, { data: { ejemplo: boolean } }>>;

  for (const c of colecciones) {
    for (const e of todas[c] as { id: string; data: Record<string, unknown> & { ejemplo: boolean } }[]) {
      const donde = `${NOMBRE_COLECCION[c]} → ${titulo(e)}`;
      const campoMarcado = buscarMarca(e.data);
      if (e.data.ejemplo) {
        if (!campoMarcado) {
          aviso(donde, 'Está marcada como EJEMPLO pero no tiene el texto [EJEMPLO]. Si es contenido real, desmarca "Contenido de EJEMPLO" o no se publicará.');
        }
        continue;
      }
      if (e.id.startsWith('ejemplo-')) {
        error(donde, 'Es una entrada de EJEMPLO editada (su dirección web empieza con "ejemplo-"). Crea una entrada nueva con el contenido real y marca esta como EJEMPLO.');
      }
      if (campoMarcado) {
        error(donde, `Todavía dice ${MARCA} en el campo "${campoMarcado}". Cámbialo por el texto real o marca la entrada como EJEMPLO.`);
      }
    }
  }

  // Referencias: el contenido real no puede apuntar a algo que no existe o que es EJEMPLO.
  const revisarRef = (donde: string, coleccion: Coleccion, id: string | undefined, que: string) => {
    if (!id) return;
    const destino = indice[coleccion].get(id);
    if (!destino) error(donde, `${que} "${id}" no existe. Elige otro en el panel.`);
    else if (destino.data.ejemplo) error(donde, `${que} "${id}" es de EJEMPLO. Elige uno real.`);
  };
  for (const r of todas.robots.filter((e) => !e.data.ejemplo)) {
    for (const cat of r.data.categorias) revisarRef(`Robots → ${r.data.nombre}`, 'categorias', cat.id, 'La categoría');
  }
  for (const comp of todas.competencias.filter((e) => !e.data.ejemplo)) {
    const donde = `Competencias → ${comp.data.nombre} (${comp.data.anio})`;
    comp.data.resultados.forEach((res) => {
      revisarRef(donde, 'categorias', res.categoria.id, 'La categoría');
      revisarRef(donde, 'robots', res.robot?.id, 'El robot');
    });
    if (comp.data.fecha_inicio && comp.data.fecha_inicio.getUTCFullYear() !== comp.data.anio) {
      aviso(donde, `El año (${comp.data.anio}) no coincide con la fecha de inicio (${comp.data.fecha_inicio.getUTCFullYear()}).`);
    }
  }
  for (const p of todas.patrocinadores.filter((e) => !e.data.ejemplo)) {
    revisarRef(`Empresas patrocinadoras → ${p.data.nombre}`, 'niveles', p.data.nivel.id, 'El nivel');
  }
  for (const n of todas.noticias.filter((e) => !e.data.ejemplo)) {
    if (n.data.portada && !n.data.portada_alt) {
      aviso(`Noticias → ${n.data.titulo}`, 'La portada no tiene descripción; se usará el título. Agrega "Describe la portada".');
    }
  }
  if (!todas.consejo.some((e) => !e.data.ejemplo)) {
    aviso('Consejo', 'No hay ningún periodo del consejo con contenido real; la sección no se mostrará.');
  }

  // --- Páginas y configuración general: no se pueden ocultar, así que EJEMPLO detiene la publicación ---
  for (const c of Object.keys(ID_UNICO) as Unica[]) {
    const lista = await getCollection(c);
    const e = lista.find((x) => x.id === ID_UNICO[c]);
    if (!e) {
      error(NOMBRE_UNICA[c], 'Falta el archivo. Restáuralo desde GitHub.');
      continue;
    }
    const data = e.data as Record<string, unknown> & { ejemplo: boolean };
    if (c === 'mentores') {
      if (data.ejemplo) aviso(NOMBRE_UNICA[c], 'La lista de mentores sigue marcada como EJEMPLO; la sección no se mostrará.');
      else if (buscarMarca(data)) error(NOMBRE_UNICA[c], `Todavía dice ${MARCA} en "${buscarMarca(data)}".`);
      continue;
    }
    if (data.ejemplo) {
      error(NOMBRE_UNICA[c], 'Sigue marcada como contenido de EJEMPLO. Revisa sus textos y desmarca "Contenido de EJEMPLO".');
    } else {
      const campo = buscarMarca(data);
      if (campo) error(NOMBRE_UNICA[c], `Todavía dice ${MARCA} en el campo "${campo}".`);
    }
  }

  // Únete: registro abierto sin enlace.
  const [unete] = await getCollection('unete');
  if (unete?.data.convocatoria.registro_abierto && !unete.data.convocatoria.registro_url) {
    aviso(NOMBRE_UNICA.unete, 'El registro está marcado como abierto pero falta el link de registro; se mostrará como cerrado.');
  }

  // Kit de patrocinio: el PDF debe existir y no ser de EJEMPLO.
  const [patro] = await getCollection('paginaPatrocinadores');
  for (const campo of ['kit_pdf', 'kit_pdf_en'] as const) {
    const ruta = patro?.data[campo];
    if (!ruta) continue;
    if (!existsSync(join(process.env.RAIZ_PROYECTO ?? process.cwd(), 'public', ruta))) {
      error(NOMBRE_UNICA.paginaPatrocinadores, `El archivo del kit "${ruta}" no existe. Vuelve a subir el PDF.`);
    } else if (/ejemplo/i.test(ruta) && !patro.data.ejemplo) {
      error(NOMBRE_UNICA.paginaPatrocinadores, `El kit "${ruta}" es el PDF de EJEMPLO. Sube el kit real.`);
    }
  }

  return problemas;
}

let memo: Promise<Problema[]> | undefined;

/** Lista de problemas del contenido (se calcula una vez por build). */
export function revision(): Promise<Problema[]> {
  memo ??= calcular();
  return memo;
}

/** En modo estricto, detiene el build si hay errores. */
export async function verificarPublicacion(): Promise<Problema[]> {
  const problemas = await revision();
  const errores = problemas.filter((p) => p.nivel === 'error');
  if (modoEstricto && errores.length) {
    const lista = errores.map((p, i) => `  ${i + 1}. ${p.donde}: ${p.mensaje}`).join('\n');
    throw new Error(
      `\n\nNO SE PUBLICÓ: hay ${errores.length} problema(s) en el contenido. ` +
        'El sitio sigue mostrando la versión anterior.\n' +
        `${lista}\n\nCorrígelos en /admin y vuelve a publicar.\n`,
    );
  }
  return problemas;
}
