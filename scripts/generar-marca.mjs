// Genera los archivos de marca a partir del logo oficial de la SRC (PNG con fondo transparente).
// Uso: node scripts/generar-marca.mjs ruta/al/logo.png
// Solo hace falta volver a correrlo si cambia el logo.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const origen = process.argv[2];
if (!origen) {
  console.error('Uso: node scripts/generar-marca.mjs ruta/al/logo.png');
  process.exit(1);
}
const MARINO = { r: 0, g: 50, b: 99, alpha: 1 }; // #003263
const marca = 'src/assets/marca';
mkdirSync(marca, { recursive: true });

// Logo completo, recortando el margen transparente.
const logo = await sharp(origen).trim().png().toBuffer();
await sharp(logo).toFile(`${marca}/logo-src.png`);

// Versión blanca: misma silueta (canal alfa) rellena de blanco.
const blanco = async (buf) => {
  const { width, height } = await sharp(buf).metadata();
  const alfa = await sharp(buf).ensureAlpha().extractChannel('alpha').toBuffer();
  return sharp({ create: { width, height, channels: 3, background: '#ffffff' } })
    .joinChannel(alfa)
    .png()
    .toBuffer();
};
await sharp(await blanco(logo)).toFile(`${marca}/logo-src-blanco.png`);

// Emblema (solo el círculo): la parte superior del logo, que es casi cuadrada.
const { width: w } = await sharp(logo).metadata();
const emblema = await sharp(logo).extract({ left: 0, top: 0, width: w, height: w }).trim().png().toBuffer();
await sharp(emblema).toFile(`${marca}/emblema.png`);
await sharp(await blanco(emblema)).toFile(`${marca}/emblema-blanco.png`);

// Imagen por defecto para compartir en redes (1200×630): fondo marino y logo blanco.
const logoBlancoOg = await sharp(await blanco(logo)).resize({ height: 520 }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: MARINO } })
  .composite([{ input: logoBlancoOg, gravity: 'centre' }])
  .png()
  .toFile(`${marca}/og-por-defecto.png`);

// Íconos del navegador.
const icono = (size, fondo) =>
  sharp(emblema)
    .resize(Math.round(size * 0.84), Math.round(size * 0.84), { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: Math.round(size * 0.08), bottom: Math.round(size * 0.08), left: Math.round(size * 0.08), right: Math.round(size * 0.08), background: fondo })
    .resize(size, size)
    .png();
await icono(48, { r: 0, g: 0, b: 0, alpha: 0 }).toFile('public/favicon.png');
await icono(180, { r: 255, g: 255, b: 255, alpha: 1 }).flatten({ background: '#ffffff' }).toFile('public/apple-touch-icon.png');
await sharp(emblema).resize(256).png().toFile('public/admin/logo-src.png');

console.log('Listo: archivos de marca en src/assets/marca y public/');
