import { build } from 'vite';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { payload } from '../src/game.js';
import { createTape, encodeWav } from '../src/tape.js';

// Build a second, self-contained artifact for the file:// protocol.
const result = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    modulePreload: false,
    assetsInlineLimit: 100000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const file = (type) => result.output.find((f) => f.fileName.endsWith(type));
const data = (name, mime) =>
  'data:' + mime + ';base64,' + readFileSync('public/' + name).toString('base64');
const files = {};
for (const name of readdirSync('public')) {
  if (name.endsWith('.webp')) files[name] = data(name, 'image/webp');
  if (name.endsWith('.pcm')) files[name] = data(name, 'application/octet-stream');
  if (name.endsWith('.glb')) files[name] = data(name, 'model/gltf-binary');
}
const licenses = readFileSync('public/third-party.txt', 'utf8');
let html = file('.html')
  .source.replace(/<script[^>]+src="[^"]+"[^>]*><\/script>/, '')
  .replace(/<link[^>]+rel="stylesheet"[^>]+>/, () => '<style>' + file('.css').source + '</style>')
  .replace(/<link[^>]+rel="preload"[^>]+>/g, '')
  .replaceAll('/mark.svg', data('mark.svg', 'image/svg+xml'))
  .replace(
    '</body>',
    () =>
      '<script>window.museumFiles=' +
      JSON.stringify(files) +
      '</script>\n' +
      '<script type="module">' +
      file('.js').code.replace(/<\/script/gi, '<\\/script') +
      '</script>\n' +
      '<!--\n' +
      licenses +
      '\n-->\n</body>',
  );
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Computer Museum.html', html);
writeFileSync('dist/Star Run.wav', encodeWav(createTape(payload)));
console.log('Open dist/Computer Museum.html in a browser. No server required.');
