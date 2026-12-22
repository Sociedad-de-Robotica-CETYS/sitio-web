// Logros y cifras calculados a partir de Competencias (única fuente de verdad, D4).
import type { CollectionEntry } from 'astro:content';
import { competenciasOrdenadas, porId, unica } from './contenido';
import { LUGARES, PODIOS, type Lugar } from './valores';

type Competencia = CollectionEntry<'competencias'>;
type Resultado = Competencia['data']['resultados'][number];

export interface Logro {
  competencia: Competencia;
  resultado: Resultado;
  categoria?: CollectionEntry<'categorias'>;
  robot?: CollectionEntry<'robots'>;
}

const rango = (l: Lugar) => LUGARES.indexOf(l);
export const esPodio = (l: Lugar) => PODIOS.includes(l);

/** Todos los resultados visibles, con su competencia, categoría y robot ya resueltos. */
export async function todosLosResultados(): Promise<Logro[]> {
  const [competencias, categorias, robots] = await Promise.all([
    competenciasOrdenadas(),
    porId('categorias'),
    porId('robots'),
  ]);
  return competencias.flatMap((competencia) =>
    competencia.data.resultados.map((resultado) => ({
      competencia,
      resultado,
      categoria: categorias.get(resultado.categoria.id),
      robot: resultado.robot ? robots.get(resultado.robot.id) : undefined,
    })),
  );
}

/** Resultados de una competencia, del mejor al peor lugar. */
export async function resultadosDe(competencia: Competencia): Promise<Logro[]> {
  const [categorias, robots] = await Promise.all([porId('categorias'), porId('robots')]);
  return [...competencia.data.resultados]
    .sort((a, b) => rango(a.lugar) - rango(b.lugar))
    .map((resultado) => ({
      competencia,
      resultado,
      categoria: categorias.get(resultado.categoria.id),
      robot: resultado.robot ? robots.get(resultado.robot.id) : undefined,
    }));
}

/** Logros de un robot (los resultados que lo nombran), del más reciente al más antiguo. */
export async function logrosDeRobot(idRobot: string): Promise<Logro[]> {
  return (await todosLosResultados()).filter((l) => l.resultado.robot?.id === idRobot);
}

/** El mejor resultado de una competencia (para tarjetas). */
export function mejor(logros: Logro[]): Logro | undefined {
  return [...logros].sort((a, b) => rango(a.resultado.lugar) - rango(b.resultado.lugar))[0];
}

/** Cifras automáticas para el inicio y la página de patrocinadores. */
export async function cifras() {
  const [competencias, resultados, nosotros] = await Promise.all([
    competenciasOrdenadas(),
    todosLosResultados(),
    unica('nosotros'),
  ]);
  const anioActual = new Date().getUTCFullYear();
  return {
    anios: Math.max(1, anioActual - nosotros.data.anio_fundacion),
    torneos: competencias.length,
    podios: resultados.filter((r) => esPodio(r.resultado.lugar)).length,
    internacionales: competencias.filter((c) => c.data.ambito === 'internacional').length,
  };
}

/**
 * Logros destacados: primero las competencias marcadas como "destacado";
 * si son menos de `cuantos`, se completan con las más recientes que tengan al menos un podio.
 */
export async function destacados(cuantos = 3): Promise<Logro[]> {
  const resultados = await todosLosResultados();
  const porCompetencia = new Map<string, Logro[]>();
  for (const r of resultados) {
    const lista = porCompetencia.get(r.competencia.id) ?? [];
    lista.push(r);
    porCompetencia.set(r.competencia.id, lista);
  }
  const competencias = await competenciasOrdenadas();
  const marcadas = competencias.filter((c) => c.data.destacado);
  const conPodio = competencias.filter(
    (c) => !c.data.destacado && (porCompetencia.get(c.id) ?? []).some((l) => esPodio(l.resultado.lugar)),
  );
  return [...marcadas, ...conPodio]
    .map((c) => mejor(porCompetencia.get(c.id) ?? []))
    .filter((l): l is Logro => !!l)
    .slice(0, cuantos);
}

/** Cuántos resultados de una competencia comparten el mejor lugar (p. ej. "3 podios"). */
export function contarPodios(logros: Logro[]) {
  return logros.filter((l) => esPodio(l.resultado.lugar)).length;
}

/** Temporada más reciente con resultados: sus torneos, del más reciente al más antiguo. */
export async function temporada() {
  const competencias = (await competenciasOrdenadas()).filter((c) => c.data.resultados.length > 0);
  const anio = Math.max(...competencias.map((c) => c.data.anio));
  const torneos = await Promise.all(
    competencias.filter((c) => c.data.anio === anio).map(async (competencia) => ({ competencia, resultados: await resultadosDe(competencia) })),
  );
  return { anio, torneos };
}
