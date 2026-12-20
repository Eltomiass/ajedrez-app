// Genera los íconos PNG de la app a partir de resources/king.svg (el rey "Sombrero de paja").
// Usa Microsoft Edge (o Chrome) en modo sin ventana para dibujar el SVG y guardar una captura.
// Uso (solo hace falta al cambiar el dibujo):  node scripts/render-icons.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'resources', 'king.svg'), 'utf8');
const king = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);

const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const browser = browsers.find((b) => existsSync(b));
if (!browser) throw new Error('No se encontró Edge ni Chrome para dibujar los íconos.');

/** size: lado en px; scale: tamaño del rey respecto al ícono; plain: solo color de fondo. */
const targets = [
  { file: 'resources/icon-1024.png', size: 1024, scale: 0.8 }, // ícono de la app de iPhone
  { file: 'resources/splash-2732.png', size: 2732, scale: 0.22, plain: true }, // pantalla de carga
  { file: 'public/icons/icon-192.png', size: 192, scale: 0.8 },
  { file: 'public/icons/icon-512.png', size: 512, scale: 0.8 },
  { file: 'public/icons/maskable-512.png', size: 512, scale: 0.62 }, // margen para recortes redondos
  { file: 'public/icons/apple-touch-icon.png', size: 180, scale: 0.8 },
  { file: 'public/icons/favicon-32.png', size: 32, scale: 0.95 },
];

const work = mkdtempSync(join(tmpdir(), 'iconos-'));
try {
  for (const t of targets) {
    const bg = t.plain ? '#1f2937' : 'radial-gradient(circle at 50% 38%, #3a5263 0%, #1f2937 72%)';
    const k = Math.round(t.size * t.scale);
    const html = `<!doctype html><html><body style="margin:0;width:${t.size}px;height:${t.size}px;
      background:${bg};display:grid;place-items:center;overflow:hidden">
      <img src="${king}" width="${k}" height="${k}" style="display:block"></body></html>`;
    const page = join(work, 'icono.html');
    writeFileSync(page, html);
    const out = join(root, t.file);
    mkdirSync(dirname(out), { recursive: true });
    execFileSync(browser, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      `--window-size=${t.size},${t.size}`, `--screenshot=${out}`, pathToFileURL(page).href,
    ], { stdio: 'ignore' });
    console.log('ícono generado:', t.file);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
