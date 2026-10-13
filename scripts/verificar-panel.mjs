// Revisa que el panel (public/admin/config.yml) y los archivos de contenido coincidan.
// Si un archivo tiene un campo que el panel no conoce, Decap lo BORRARÍA al guardar esa entrada.
// Uso: npm run verificar-panel
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const raiz = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const config = parse(readFileSync(join(raiz, 'public/admin/config.yml'), 'utf8'));
const errores = [];
const CLAVES_CAMPO = new Set([
  'name', 'label', 'label_singular', 'widget', 'required', 'hint', 'pattern', 'default', 'fields', 'field',
  'collapsed', 'summary', 'min', 'max', 'options', 'multiple', 'value_type', 'collection', 'value_field',
  'search_fields', 'display_fields', 'filters', 'choose_url', 'media_folder', 'public_folder', 'media_library',
  'media_processing', 'format', 'date_format', 'time_format', 'picker_utc', 'buttons', 'editor_components',
  'allow_reorder', 'step', 'options_length', 'i18n', 'comment',
]);

/** Revisa las claves de cada definición de campo (detecta errores de YAML como comas sin comillas). */
function revisarDefinicion(campos, donde) {
  for (const c of campos ?? []) {
    if (!c || typeof c !== 'object' || !c.name || !c.widget) {
      errores.push(`${donde}: campo mal definido ${JSON.stringify(c)}`);
      continue;
    }
    for (const k of Object.keys(c)) {
      if (!CLAVES_CAMPO.has(k)) errores.push(`${donde} → ${c.name}: opción desconocida "${k}" (¿falta entrecomillar la etiqueta?)`);
    }
    if (c.widget === 'list' && (('min' in c) !== ('max' in c))) errores.push(`${donde} → ${c.name}: las listas necesitan min y max juntos`);
    if (c.widget === 'number' && c.value_type !== 'int' && c.value_type !== 'float') errores.push(`${donde} → ${c.name}: falta value_type`);
    if (c.fields) revisarDefinicion(c.fields, `${donde} → ${c.name}`);
  }
}

/** Revisa que todas las claves del contenido existan en el panel. */
function revisarDatos(datos, campos, donde) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return;
  const porNombre = new Map((campos ?? []).map((c) => [c.name, c]));
  for (const [k, v] of Object.entries(datos)) {
    const campo = porNombre.get(k);
    if (!campo) {
      errores.push(`${donde}: el campo "${k}" no existe en el panel (Decap lo borraría al guardar)`);
      continue;
    }
    if (campo.widget === 'object') revisarDatos(v, campo.fields, `${donde} → ${k}`);
    if (campo.widget === 'list' && Array.isArray(v) && campo.fields) {
      v.forEach((item, i) => revisarDatos(item, campo.fields, `${donde} → ${k}[${i + 1}]`));
    }
  }
}

const nombres = new Set(config.collections.map((c) => c.name));
for (const col of config.collections) {
  if (col.folder) {
    revisarDefinicion(col.fields, col.name);
    const carpeta = join(raiz, col.folder);
    if (!existsSync(carpeta)) {
      errores.push(`${col.name}: no existe la carpeta ${col.folder}`);
      continue;
    }
    for (const archivo of readdirSync(carpeta).filter((f) => f.endsWith('.yml'))) {
      revisarDatos(parse(readFileSync(join(carpeta, archivo), 'utf8')), col.fields, `${col.folder}/${archivo}`);
    }
  }
  for (const f of col.files ?? []) {
    revisarDefinicion(f.fields, `${col.name}/${f.name}`);
    const ruta = join(raiz, f.file);
    if (!existsSync(ruta)) errores.push(`${col.name}/${f.name}: no existe ${f.file}`);
    else revisarDatos(parse(readFileSync(ruta, 'utf8')), f.fields, f.file);
  }
}

// Las relaciones deben apuntar a colecciones que existen.
const relaciones = [];
const buscar = (campos, donde) =>
  (campos ?? []).forEach((c) => {
    if (c.widget === 'relation') relaciones.push({ donde: `${donde} → ${c.name}`, coleccion: c.collection });
    buscar(c.fields, `${donde} → ${c.name}`);
  });
for (const col of config.collections) {
  buscar(col.fields, col.name);
  (col.files ?? []).forEach((f) => buscar(f.fields, `${col.name}/${f.name}`));
}
for (const r of relaciones) if (!nombres.has(r.coleccion)) errores.push(`${r.donde}: la colección "${r.coleccion}" no existe`);

if (errores.length) {
  console.error(`\n✗ ${errores.length} problema(s) entre el panel y el contenido:\n`);
  errores.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
console.log(`✓ Panel y contenido coinciden (${config.collections.length} secciones, ${relaciones.length} relaciones).`);
