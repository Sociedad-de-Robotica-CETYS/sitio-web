// Lista (y opcionalmente borra) el contenido de EJEMPLO antes del lanzamiento.
// Selecciona por la marca `ejemplo: true`, NUNCA por el nombre del archivo: así no se borra
// contenido real que alguien haya creado a partir de un ejemplo.
//
// Uso:
//   npm run limpiar-ejemplos            → solo muestra la lista (no cambia nada)
//   npm run limpiar-ejemplos -- --borrar → borra las entradas de EJEMPLO, sus imágenes y el PDF de ejemplo
//
// Las páginas del sitio, la configuración general y la lista de mentores NO se borran (el sitio las
// necesita): se listan para que alguien reemplace sus textos y desmarque "Contenido de EJEMPLO".
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const raiz = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const borrar = process.argv.includes('--borrar');
const contenido = join(raiz, 'src/content');
const SE_BORRAN = ['robots', 'categorias', 'competencias', 'noticias', 'consejo', 'patrocinadores', 'niveles'];
const SE_EDITAN = ['paginas', 'ajustes', 'mentores'];

const leer = (ruta) => parse(readFileSync(ruta, 'utf8')) ?? {};
const aBorrar = [];
const aEditar = [];
const conMarca = [];

for (const carpeta of [...SE_BORRAN, ...SE_EDITAN]) {
  const dir = join(contenido, carpeta);
  if (!existsSync(dir)) continue;
  for (const archivo of readdirSync(dir).filter((f) => f.endsWith('.yml'))) {
    const ruta = join(dir, archivo);
    const texto = readFileSync(ruta, 'utf8');
    const datos = leer(ruta);
    const relativo = `src/content/${carpeta}/${archivo}`;
    if (datos.ejemplo === true) (SE_BORRAN.includes(carpeta) ? aBorrar : aEditar).push(relativo);
    else if (texto.includes('[EJEMPLO]')) conMarca.push(relativo);
  }
}

// Las entradas reales no deben usar imágenes de la carpeta de ejemplos.
const usanEjemplos = [];
for (const carpeta of [...SE_BORRAN, ...SE_EDITAN]) {
  const dir = join(contenido, carpeta);
  if (!existsSync(dir)) continue;
  for (const archivo of readdirSync(dir).filter((f) => f.endsWith('.yml'))) {
    const ruta = join(dir, archivo);
    if (leer(ruta).ejemplo !== true && readFileSync(ruta, 'utf8').includes('assets/ejemplos/')) {
      usanEjemplos.push(`src/content/${carpeta}/${archivo}`);
    }
  }
}

const docs = join(raiz, 'public/docs');
const pdfs = existsSync(docs) ? readdirSync(docs).filter((f) => /^ejemplo-/i.test(f)).map((f) => `public/docs/${f}`) : [];

const lista = (titulo, items) => {
  console.log(`\n${titulo} (${items.length})`);
  items.forEach((i) => console.log(`  - ${i}`));
};
lista('Entradas de EJEMPLO que se borrarán', aBorrar);
lista('Páginas y configuración marcadas como EJEMPLO (editarlas en el panel y desmarcar)', aEditar);
lista('Archivos REALES que todavía dicen [EJEMPLO] (corregir el texto)', conMarca);
lista('Archivos REALES que usan imágenes de ejemplo (subir la foto real)', usanEjemplos);
lista('PDF de ejemplo que se borrará', pdfs);

if (!borrar) {
  console.log('\nNo se cambió nada. Para borrar las entradas de EJEMPLO: npm run limpiar-ejemplos -- --borrar\n');
  process.exit(0);
}

if (usanEjemplos.length) {
  console.error('\n✗ No se borró nada: hay contenido real que usa imágenes de ejemplo. Corrígelo primero.\n');
  process.exit(1);
}
for (const r of [...aBorrar, ...pdfs]) rmSync(join(raiz, r));
const imagenes = join(raiz, 'src/assets/ejemplos');
if (existsSync(imagenes) && aEditar.length === 0) rmSync(imagenes, { recursive: true });
console.log(`\n✓ Borrados ${aBorrar.length + pdfs.length} archivos de EJEMPLO.`);
if (aEditar.length) {
  console.log('  La carpeta src/assets/ejemplos se conserva porque todavía hay páginas de EJEMPLO que la usan.');
  console.log('  Vuelve a correr este comando cuando las hayas editado.');
}
console.log('  Revisa los cambios con "git status" antes de hacer commit.\n');
