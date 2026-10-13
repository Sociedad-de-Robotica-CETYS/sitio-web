// Convierte los textos largos del panel (Markdown) en HTML.
// El HTML escrito a mano se muestra como texto: así nadie puede insertar <script> desde el panel.
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';

let procesador: ReturnType<typeof createSatteriMarkdownProcessor> | undefined;
const cache = new Map<string, Promise<string>>();

function escaparHtml(md: string): string {
  return md
    .replace(/<br\s*\/?>/gi, '  \n') // salto de línea que a veces escribe el editor
    .replace(/</g, '&lt;');
}

/** HTML de un texto en Markdown. */
export function markdownAHtml(md: string | undefined): Promise<string> {
  if (!md || !md.trim()) return Promise.resolve('');
  let resultado = cache.get(md);
  if (!resultado) {
    procesador ??= createSatteriMarkdownProcessor();
    resultado = procesador.then((p) => p.render(escaparHtml(md))).then((r) => r.code);
    cache.set(md, resultado);
  }
  return resultado;
}

/** Texto plano (sin Markdown) recortado a `max` caracteres en un límite de palabra. */
export function textoPlano(md: string | undefined, max = 155): string {
  if (!md) return '';
  const plano = md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#~|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (plano.length <= max) return plano;
  const corte = plano.slice(0, max - 1);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(' '), max * 0.6)).trimEnd()}…`;
}
