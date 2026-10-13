// Estado del registro de nuevos integrantes (página Únete y aviso superior).
import type { CollectionEntry } from 'astro:content';

export interface EstadoRegistro {
  abierto: boolean;
  url?: string;
  /** Último día para registrarse (incluido), si se definió. */
  cierra?: Date;
}

/** Abierto = marcado como abierto, con link de registro, y sin pasar la fecha de cierre. */
export function estadoRegistro(unete: CollectionEntry<'unete'>, hoy = new Date()): EstadoRegistro {
  const c = unete.data.convocatoria;
  const cierra = c.registro_cierra;
  const vencido = cierra ? hoy.getTime() > cierra.getTime() + 24 * 60 * 60 * 1000 - 1 : false;
  return { abierto: c.registro_abierto && !!c.registro_url && !vencido, url: c.registro_url, cierra };
}

/** Fecha AAAA-MM-DD para el script que cierra el registro sin volver a publicar. */
export const isoDia = (f: Date) => f.toISOString().slice(0, 10);
