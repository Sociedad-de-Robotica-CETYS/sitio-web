// Piezas reutilizables para los esquemas de src/content.config.ts.
//
// Reglas (ver docs/PROPUESTA-ARQUITECTURA.md, sección 3.0):
// - Decap escribe '' o null cuando alguien borra un campo: aquí eso significa "sin valor".
// - Las longitudes máximas se validan en el panel (config.yml). Aquí no son error, para que
//   un texto largo nunca detenga la publicación; se recorta al mostrarlo.
// - Los enlaces sin "https://" se corrigen solos.
import { reference, type ImageFunction } from 'astro:content';
import { z } from 'astro/zod';

/** Convierte '' (o solo espacios) y null en undefined. */
export const vacio = (v: unknown) =>
  v == null || (typeof v === 'string' && v.trim() === '') ? undefined : v;

/** Texto obligatorio (no vacío). */
export const texto = () => z.string().trim().min(1, { error: 'No puede quedar vacío' });

/** Texto opcional. */
export const textoOpc = () => z.preprocess(vacio, z.string().trim().optional());

/** Enlace opcional; agrega https:// si falta. Acepta rutas internas que empiezan con "/". */
export const enlaceOpc = () =>
  z.preprocess((v) => {
    const x = vacio(v);
    if (typeof x !== 'string') return x;
    const limpio = x.trim();
    return /^(https?:\/\/|\/|mailto:)/i.test(limpio) ? limpio : `https://${limpio}`;
  }, z.string().optional());

/** Correo obligatorio. */
export const correo = () => z.preprocess((v) => (typeof v === 'string' ? v.trim() : v), z.email({ error: 'Correo no válido' }));

/** Correo opcional. */
export const correoOpc = () => z.preprocess(vacio, z.email({ error: 'Correo no válido' }).optional());

/** Número entero opcional ('' y null cuentan como vacío). */
export const enteroOpc = () => z.preprocess(vacio, z.coerce.number().int().optional());

/** Año (obligatorio). */
export const anio = () => z.coerce.number().int().min(2000).max(2100);

/** Fecha obligatoria (acepta fecha YAML o texto AAAA-MM-DD). */
export const fecha = () => z.coerce.date();

/** Fecha opcional. */
export const fechaOpc = () => z.preprocess(vacio, z.coerce.date().optional());

/** Sí/no con valor por defecto. Acepta null/'' como "no marcado". */
export const siNo = (porDefecto: boolean) => z.preprocess(vacio, z.boolean().optional()).transform((v) => v ?? porDefecto);

/** Campo "Contenido de EJEMPLO". */
export const ejemplo = () => siNo(false);

/** Orden en listas (opcional, 100 por defecto). */
export const orden = () => enteroOpc().transform((v) => v ?? 100);

/** Imagen opcional (ruta relativa al archivo YAML). */
export const imagenOpc = (image: ImageFunction) => z.preprocess(vacio, image().optional());

/** Referencia opcional a otra colección. */
export const refOpc = <C extends Parameters<typeof reference>[0]>(coleccion: C) =>
  z.preprocess(vacio, reference(coleccion).optional());

/** Lista: null o ausente equivale a lista vacía. `min` exige un mínimo de elementos. */
export const lista = <T extends z.ZodType>(item: T, min = 0) =>
  z.preprocess(
    (v) => (v == null || v === '' ? [] : v),
    z.array(item).min(min, { error: `Agrega al menos ${min}` }),
  );

/** Galería de fotos con texto alternativo. */
export const galeria = (image: ImageFunction) =>
  lista(z.object({ imagen: image(), alt: texto(), alt_en: textoOpc() }));

/** Objeto opcional: null o ausente equivale a {}. */
export const objeto = <T extends z.ZodRawShape>(forma: T) =>
  z.preprocess((v) => (v == null || v === '' ? {} : v), z.object(forma));

/** Bloque "Para redes y buscadores" (sección 3.11). */
export const seo = (image: ImageFunction) =>
  objeto({
    titulo: textoOpc(),
    titulo_en: textoOpc(),
    descripcion: textoOpc(),
    descripcion_en: textoOpc(),
    imagen: imagenOpc(image),
    imagen_alt: textoOpc(),
    imagen_alt_en: textoOpc(),
  });
