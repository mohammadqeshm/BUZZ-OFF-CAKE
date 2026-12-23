// Builds the Playgama-ready version of BUZZ OFF CAKE.
//
//   node platforms/playgama/build.mjs
//
// Output:  platforms/playgama/build/                       (upload folder, index.html at its root)
//          platforms/playgama/buzz-off-cake-playgama.zip   (the same folder, zipped: upload THIS to Playgama)
//
// What differs from the normal web build (src/ is shared, nothing is forked):
//  - __PLATFORM__ = 'playgama'  -> src/game/platform.ts talks to the Playgama Bridge SDK v2
//    (initialize, Bridge storage instead of localStorage, pause/audio events, game_ready,
//     level_* messages, interstitials at natural pauses, rewarded "double your coins").
//  - playgama-bridge.js is bundled locally next to index.html (self-contained, works with a strict CSP).
//  - playgama-bridge-config.json is copied next to index.html.
//  - multi-file output with relative paths (base './') instead of one huge single-file html.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import playgamaBridge from '@playgama/bridge/vite';
import react from '@vitejs/plugin-react';
import { build } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const outDir = path.join(here, 'build');
const zipPath = path.join(here, 'buzz-off-cake-playgama.zip');

await build({
  root,
  configFile: false,
  base: './',
  mode: 'production',
  logLevel: 'info',
  plugins: [react(), tailwindcss(), playgamaBridge({ mode: 'local' })],
  resolve: { alias: { '@': path.join(root, 'src') } },
  define: { __PLATFORM__: JSON.stringify('playgama') },
  publicDir: path.join(root, 'public'),
  build: {
    outDir,
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: { manualChunks: { three: ['three'] } },
    },
  },
});

fs.copyFileSync(path.join(here, 'playgama-bridge-config.json'), path.join(outDir, 'playgama-bridge-config.json'));
// The PWA manifest / social-share image are useless inside a portal iframe
for (const f of ['manifest.webmanifest', 'og-image.png', 'apple-touch-icon.png']) {
  fs.rmSync(path.join(outDir, f), { force: true });
}
let html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
html = html.replace(/\s*<link rel="manifest"[^>]*>/g, '');
fs.writeFileSync(path.join(outDir, 'index.html'), html);

fs.rmSync(zipPath, { force: true });
try {
  execFileSync('zip', ['-r', '-q', '-X', zipPath, '.'], { cwd: outDir, stdio: 'inherit' });
  console.log(`\nPlaygama package ready: ${path.relative(root, zipPath)} (${(fs.statSync(zipPath).size / 1048576).toFixed(1)} MB)`);
} catch {
  console.log(`\n'zip' is not installed - zip the CONTENTS of ${path.relative(root, outDir)} yourself (index.html must be at the zip root).`);
}
