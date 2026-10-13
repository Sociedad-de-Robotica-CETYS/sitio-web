// Valores fijos de las listas de opciones. Sus etiquetas visibles (es/en) están en src/i18n/ui.ts.
// Si agregas un valor aquí, agrégalo también en public/admin/config.yml y en ui.ts.
export const ESTADOS_ROBOT = ['activo', 'en_desarrollo', 'retirado'] as const;
export const MODOS_CATEGORIA = ['autonomo', 'radiocontrol', 'otro'] as const;
export const LUGARES = ['primero', 'segundo', 'tercero', 'finalista', 'mencion', 'participacion'] as const;
export const AMBITOS = ['interno', 'regional', 'estatal', 'nacional', 'internacional'] as const;
export const ROLES = ['participamos', 'organizamos'] as const;
export const TIPOS_APOYO = ['economico', 'especie', 'servicios', 'institucional'] as const;

export type Lugar = (typeof LUGARES)[number];
/** Lugares que cuentan como podio. */
export const PODIOS: readonly Lugar[] = ['primero', 'segundo', 'tercero'];
