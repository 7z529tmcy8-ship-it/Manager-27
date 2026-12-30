// "Bauen" für das Hosting (Vercel): kein echter Build-Schritt – die Dateien werden nur nach dist/ kopiert.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const f of ['index.html', 'style.css', 'manifest.webmanifest', 'sw.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'assets', 'src', 'vendor', 'nobile']) cpSync(f, `dist/${f}`, { recursive: true });
console.log('dist/ fertig');
