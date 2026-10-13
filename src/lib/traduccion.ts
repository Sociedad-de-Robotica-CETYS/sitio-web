// Respaldo a español (docs/PROPUESTA-ARQUITECTURA.md, D3).
// El español siempre existe; el inglés es opcional. Si falta, se muestra el español
// y se marca con lang="es" para que los lectores de pantalla lo pronuncien bien.
import type { Idioma } from '../i18n/ui';

export interface Texto {
  /** El texto a mostrar. */
  texto: string;
  /** Idioma real del texto (puede ser 'es' en una página en inglés). */
  lang: Idioma;
}

const conValor = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** Texto en el idioma pedido, o en español si no hay traducción. */
export function tr(lang: Idioma, es: string, en?: string): string;
export function tr(lang: Idioma, es: string | undefined, en?: string): string | undefined;
export function tr(lang: Idioma, es: string | undefined, en?: string): string | undefined {
  if (lang === 'en' && conValor(en)) return en;
  return es;
}

/** Igual que tr(), pero dice en qué idioma quedó el texto. */
export function trL(lang: Idioma, es: string, en?: string): Texto {
  if (lang === 'en' && conValor(en)) return { texto: en, lang: 'en' };
  return { texto: es, lang: 'es' };
}

/** Atributo lang para un bloque: solo se pone cuando difiere del idioma de la página. */
export function langSi(paginaLang: Idioma, textoLang: Idioma): Idioma | undefined {
  return paginaLang === textoLang ? undefined : textoLang;
}

/** ¿Tienen texto en inglés todos los campos indicados? */
export function traducida(en: Record<string, unknown> | undefined, campos: string[]): boolean {
  return !!en && campos.every((c) => conValor(en[c]));
}
