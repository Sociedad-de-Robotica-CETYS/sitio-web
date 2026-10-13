// Título, descripción e imagen para buscadores y redes sociales (sección 3.11).
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import ogPorDefecto from '../assets/marca/og-por-defecto.png';
import type { Idioma } from '../i18n/ui';
import { unica } from './contenido';
import { textoPlano } from './markdown';
import { tr } from './traduccion';

/** Bloque `seo` tal como viene del panel. */
export interface BloqueSeo {
  titulo?: string;
  titulo_en?: string;
  descripcion?: string;
  descripcion_en?: string;
  imagen?: ImageMetadata;
  imagen_alt?: string;
  imagen_alt_en?: string;
}

export interface EntradaSeo {
  lang: Idioma;
  /** Título de la página (sin el nombre del sitio). Vacío = solo el nombre del sitio. */
  titulo?: string;
  /** Texto para la descripción (se recorta a 155 caracteres). */
  descripcion?: string;
  /** Imagen propia de la entrada (foto principal, portada…). */
  imagen?: ImageMetadata;
  imagenAlt?: string;
  /** Bloque `seo` del panel; tiene prioridad sobre lo anterior. */
  seo?: BloqueSeo;
}

export interface MetaSeo {
  titulo: string;
  descripcion: string;
  imagen: string;
  imagenAlt: string;
  ancho: number;
  alto: number;
}

/** Calcula los metadatos finales con la cadena de respaldos. */
export async function metadatos(e: EntradaSeo, sitio: URL): Promise<MetaSeo> {
  const general = (await unica('general')).data;
  const { lang, seo } = e;
  const nombreSitio = general.nombre_corto;
  const tituloPagina = tr(lang, seo?.titulo, seo?.titulo_en) ?? e.titulo;
  const titulo = tituloPagina ? `${tituloPagina} | ${nombreSitio}` : `${tr(lang, general.nombre_completo, general.en.nombre_completo)} | ${nombreSitio}`;
  const descripcion = textoPlano(
    tr(lang, seo?.descripcion, seo?.descripcion_en) ?? e.descripcion ?? tr(lang, general.descripcion, general.en.descripcion),
    155,
  );
  // Las redes no aceptan SVG: esas imágenes se saltan y se usa la siguiente de la cadena.
  const usable = (img?: ImageMetadata) => (img && img.format !== 'svg' ? img : undefined);
  const opciones = [
    { img: usable(seo?.imagen), alt: tr(lang, seo?.imagen_alt, seo?.imagen_alt_en) },
    { img: usable(e.imagen), alt: e.imagenAlt },
    { img: usable(general.imagen_compartir), alt: tr(lang, general.imagen_compartir_alt, general.en.imagen_compartir_alt) },
  ];
  const elegida = opciones.find((o) => o.img);
  const fuente = elegida?.img ?? ogPorDefecto;
  const imagenAlt = elegida?.alt ?? tr(lang, general.nombre_completo, general.en.nombre_completo);
  // 1200×630 en JPG: el formato que mejor aceptan WhatsApp, Facebook, LinkedIn y X.
  const og = await getImage({ src: fuente, width: 1200, height: 630, format: 'jpg', fit: 'cover' });
  return {
    titulo,
    descripcion,
    imagen: new URL(og.src, sitio).href,
    imagenAlt,
    ancho: Number(og.attributes.width ?? 1200),
    alto: Number(og.attributes.height ?? 630),
  };
}
