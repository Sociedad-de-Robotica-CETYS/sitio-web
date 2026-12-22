// Colecciones de contenido del sitio de la SRC.
// Cada entrada es un archivo YAML que la mesa directiva edita desde /admin (Decap CMS).
// El modelo completo está en docs/PROPUESTA-ARQUITECTURA.md, sección 3.
// IMPORTANTE: si cambias un campo aquí, cámbialo también en public/admin/config.yml.
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import {
  anio,
  correo,
  correoOpc,
  ejemplo,
  enlaceOpc,
  enteroOpc,
  fecha,
  fechaOpc,
  galeria,
  imagenOpc,
  lista,
  objeto,
  orden,
  refOpc,
  seo,
  siNo,
  texto,
  textoOpc,
  vacio,
} from './lib/esquemas';
import { AMBITOS, ESTADOS_ROBOT, LUGARES, MODOS_CATEGORIA, ROLES, TIPOS_APOYO } from './lib/valores';

/** Una carpeta con un archivo por entrada; el id es el nombre del archivo. */
const carpeta = (nombre: string) => glob({ pattern: '*.yml', base: `./src/content/${nombre}` });

/** Un solo archivo (páginas y configuración); el id es el nombre del archivo. */
const archivo = (carpetaBase: string, nombre: string) =>
  glob({ pattern: `${nombre}.yml`, base: `./src/content/${carpetaBase}` });

// ---------------------------------------------------------------------------
// Colecciones con varias entradas
// ---------------------------------------------------------------------------

const robots = defineCollection({
  loader: carpeta('robots'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      nombre: texto(),
      categorias: z.array(reference('categorias')).min(1, { error: 'Elige al menos una categoría' }),
      estado: z.enum(ESTADOS_ROBOT),
      anio_construccion: anio(),
      destacado: siNo(false),
      resumen: texto(),
      descripcion: textoOpc(),
      foto_principal: image(),
      foto_principal_alt: texto(),
      galeria: galeria(image),
      specs: objeto({
        peso: textoOpc(),
        dimensiones: textoOpc(),
        controlador: textoOpc(),
        motores: textoOpc(),
        sensores: textoOpc(),
        bateria: textoOpc(),
      }),
      especificaciones_extra: lista(z.object({ etiqueta: texto(), etiqueta_en: textoOpc(), valor: texto() })),
      video_url: enlaceOpc(),
      seo: seo(image),
      en: objeto({ resumen: textoOpc(), descripcion: textoOpc(), foto_principal_alt: textoOpc() }),
    }),
});

const categorias = defineCollection({
  loader: carpeta('categorias'),
  schema: z.object({
    ejemplo: ejemplo(),
    nombre: texto(),
    modo: z.enum(MODOS_CATEGORIA),
    peso_maximo: textoOpc(),
    descripcion: textoOpc(),
    reglamento_url: enlaceOpc(),
    orden: orden(),
    en: objeto({ nombre: textoOpc(), descripcion: textoOpc() }),
  }),
});

const competencias = defineCollection({
  loader: carpeta('competencias'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      nombre: texto(),
      anio: anio(),
      fecha_inicio: fechaOpc(),
      fecha_fin: fechaOpc(),
      sede: textoOpc(),
      organizador: textoOpc(),
      ambito: z.enum(AMBITOS),
      rol: z.preprocess(vacio, z.enum(ROLES).optional()).transform((v) => v ?? 'participamos'),
      sitio_url: enlaceOpc(),
      resumen: textoOpc(),
      foto_principal: imagenOpc(image),
      foto_principal_alt: textoOpc(),
      resultados: lista(
        z.object({
          categoria: reference('categorias'),
          categoria_torneo: textoOpc(),
          robot: refOpc('robots'),
          lugar: z.enum(LUGARES),
          lugar_compartido: siNo(false),
          nota: textoOpc(),
          nota_en: textoOpc(),
        }),
      ),
      galeria: galeria(image),
      destacado: siNo(false),
      seo: seo(image),
      en: objeto({ nombre: textoOpc(), resumen: textoOpc(), foto_principal_alt: textoOpc() }),
    }),
});

const noticias = defineCollection({
  loader: carpeta('noticias'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      titulo: texto(),
      fecha: fecha(),
      resumen: texto(),
      portada: imagenOpc(image),
      portada_alt: textoOpc(),
      cuerpo: texto(),
      galeria: galeria(image),
      video_url: enlaceOpc(),
      seo: seo(image),
      en: objeto({ titulo: textoOpc(), resumen: textoOpc(), cuerpo: textoOpc(), portada_alt: textoOpc() }),
    }),
});

const consejo = defineCollection({
  loader: carpeta('consejo'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      periodo: z.string().regex(/^\d{4}-\d{4}$/, { error: 'Usa el formato 2026-2027' }),
      foto_grupo: imagenOpc(image),
      foto_grupo_alt: textoOpc(),
      integrantes: lista(
        z.object({
          nombre: texto(),
          puesto: texto(),
          puesto_en: textoOpc(),
          carrera: textoOpc(),
          carrera_en: textoOpc(),
          foto: imagenOpc(image),
        }),
        1,
      ),
      en: objeto({ foto_grupo_alt: textoOpc() }),
    }),
});

const mentores = defineCollection({
  loader: archivo('mentores', 'mentores'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      mentores: lista(z.object({ nombre: texto(), cargo: texto(), cargo_en: textoOpc(), foto: imagenOpc(image) })),
    }),
});

const patrocinadores = defineCollection({
  loader: carpeta('patrocinadores'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      nombre: texto(),
      logo: imagenOpc(image),
      sitio_url: enlaceOpc(),
      nivel: reference('niveles'),
      activo: siNo(true),
      desde: enteroOpc(),
      tipo_apoyo: z.preprocess(vacio, z.enum(TIPOS_APOYO).optional()),
      apoyo: textoOpc(),
      orden: orden(),
      en: objeto({ apoyo: textoOpc() }),
    }),
});

const niveles = defineCollection({
  loader: carpeta('niveles'),
  schema: z.object({
    ejemplo: ejemplo(),
    nombre: texto(),
    orden: z.coerce.number().int(),
    aporte: textoOpc(),
    beneficios: lista(z.object({ texto: texto(), texto_en: textoOpc() })),
    en: objeto({ nombre: textoOpc(), aporte: textoOpc() }),
  }),
});

// ---------------------------------------------------------------------------
// Páginas del sitio (un archivo cada una) y configuración general
// ---------------------------------------------------------------------------

const textoPar = z.object({ titulo: texto(), titulo_en: textoOpc(), texto: textoOpc(), texto_en: textoOpc() });

const inicio = defineCollection({
  loader: archivo('paginas', 'inicio'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      hero_titulo: texto(),
      hero_texto: texto(),
      hero_imagen: imagenOpc(image),
      hero_imagen_alt: textoOpc(),
      que_hacemos: texto(),
      pilares: lista(textoPar),
      cta_unete_texto: textoOpc(),
      cta_patrocina_texto: textoOpc(),
      mostrar_cifras: siNo(true),
      seo: seo(image),
      en: objeto({
        hero_titulo: textoOpc(),
        hero_texto: textoOpc(),
        hero_imagen_alt: textoOpc(),
        que_hacemos: textoOpc(),
        cta_unete_texto: textoOpc(),
        cta_patrocina_texto: textoOpc(),
      }),
    }),
});

const nosotros = defineCollection({
  loader: archivo('paginas', 'nosotros'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      intro: texto(),
      historia: texto(),
      anio_fundacion: anio(),
      mision: texto(),
      vision: texto(),
      foto_grupo: imagenOpc(image),
      foto_grupo_alt: textoOpc(),
      prensa: lista(
        z.object({ medio: texto(), titulo: texto(), titulo_en: textoOpc(), url: enlaceOpc(), fecha: fechaOpc() }),
      ),
      mostrar_consejos_anteriores: siNo(true),
      seo: seo(image),
      en: objeto({
        intro: textoOpc(),
        historia: textoOpc(),
        mision: textoOpc(),
        vision: textoOpc(),
        foto_grupo_alt: textoOpc(),
      }),
    }),
});

/** Páginas de listado (Robots, Competencias, Noticias): mismos campos. */
const listado = (nombre: string) =>
  defineCollection({
    loader: archivo('paginas', nombre),
    schema: ({ image }) =>
      z.object({
        ejemplo: ejemplo(),
        titulo: texto(),
        intro: textoOpc(),
        mensaje_vacio: texto(),
        seo: seo(image),
        en: objeto({ titulo: textoOpc(), intro: textoOpc(), mensaje_vacio: textoOpc() }),
      }),
  });

const unete = defineCollection({
  loader: archivo('paginas', 'unete'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      intro: texto(),
      para_quien: textoOpc(),
      convocatoria: objeto({
        registro_abierto: siNo(false),
        registro_url: enlaceOpc(),
        registro_cierra: fechaOpc(),
        reunion_fecha: fechaOpc(),
        lugar: textoOpc(),
        lugar_en: textoOpc(),
        horario: textoOpc(),
        horario_en: textoOpc(),
      }),
      costo: textoOpc(),
      areas: lista(textoPar),
      pasos: lista(
        z.object({
          titulo: texto(),
          titulo_en: textoOpc(),
          cuando: textoOpc(),
          cuando_en: textoOpc(),
          texto: textoOpc(),
          texto_en: textoOpc(),
        }),
      ),
      finderbot_texto: textoOpc(),
      finderbot_imagen: imagenOpc(image),
      finderbot_imagen_alt: textoOpc(),
      requisitos: lista(z.object({ texto: texto(), texto_en: textoOpc() })),
      preguntas: lista(
        z.object({ pregunta: texto(), pregunta_en: textoOpc(), respuesta: texto(), respuesta_en: textoOpc() }),
      ),
      registro_cerrado_texto: texto(),
      seo: seo(image),
      en: objeto({
        intro: textoOpc(),
        para_quien: textoOpc(),
        costo: textoOpc(),
        finderbot_texto: textoOpc(),
        finderbot_imagen_alt: textoOpc(),
        registro_cerrado_texto: textoOpc(),
      }),
    }),
});

const paginaPatrocinadores = defineCollection({
  loader: archivo('paginas', 'patrocinadores'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      intro: texto(),
      foto: imagenOpc(image),
      foto_alt: textoOpc(),
      cifras_extra: lista(z.object({ valor: texto(), etiqueta: texto(), etiqueta_en: textoOpc() })),
      razones: lista(textoPar),
      kit_pdf: textoOpc(),
      kit_pdf_en: textoOpc(),
      correo_patrocinios: correoOpc(),
      asunto_correo: textoOpc(),
      contacto_texto: texto(),
      mensaje_sin_patrocinadores: texto(),
      seo: seo(image),
      en: objeto({
        intro: textoOpc(),
        foto_alt: textoOpc(),
        asunto_correo: textoOpc(),
        contacto_texto: textoOpc(),
        mensaje_sin_patrocinadores: textoOpc(),
      }),
    }),
});

const contacto = defineCollection({
  loader: archivo('paginas', 'contacto'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      intro: texto(),
      ubicacion: texto(),
      mapa_url: enlaceOpc(),
      seo: seo(image),
      en: objeto({ intro: textoOpc(), ubicacion: textoOpc() }),
    }),
});

const general = defineCollection({
  loader: archivo('ajustes', 'general'),
  schema: ({ image }) =>
    z.object({
      ejemplo: ejemplo(),
      nombre_corto: texto(),
      nombre_completo: texto(),
      descripcion: texto(),
      correo: correo(),
      instagram_url: enlaceOpc(),
      facebook_url: enlaceOpc(),
      tiktok_url: enlaceOpc(),
      linkedin_url: enlaceOpc(),
      youtube_url: enlaceOpc(),
      imagen_compartir: imagenOpc(image),
      imagen_compartir_alt: textoOpc(),
      aviso: objeto({ activo: siNo(false), texto: textoOpc(), texto_en: textoOpc(), url: enlaceOpc() }),
      pie_texto: textoOpc(),
      aviso_privacidad_url: enlaceOpc(),
      en: objeto({
        nombre_completo: textoOpc(),
        descripcion: textoOpc(),
        imagen_compartir_alt: textoOpc(),
        pie_texto: textoOpc(),
      }),
    }),
});

export const collections = {
  robots,
  categorias,
  competencias,
  noticias,
  consejo,
  mentores,
  patrocinadores,
  niveles,
  inicio,
  nosotros,
  paginaRobots: listado('robots'),
  paginaCompetencias: listado('competencias'),
  paginaNoticias: listado('noticias'),
  unete,
  paginaPatrocinadores,
  contacto,
  general,
};
