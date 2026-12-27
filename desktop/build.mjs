// Puts everything the app needs in build/.
import { execFileSync } from 'node:child_process';
import { cp, mkdir, rm } from 'node:fs/promises';

import electron from 'electron';
import { build } from 'esbuild';

const FONTS = {
  'heading.ttf': 'oxanium/700Bold/Oxanium_700Bold.ttf',
  'body.ttf': 'chakra-petch/600SemiBold/ChakraPetch_600SemiBold.ttf',
};
const copyFonts = (to) =>
  Promise.all(Object.entries(FONTS).map(([name, from]) => cp(`../node_modules/@expo-google-fonts/${from}`, `${to}/${name}`)));

await rm('build', { recursive: true, force: true });
await mkdir('build');
await build({
  entryPoints: ['src/main.ts', 'src/preload.ts'],
  outdir: 'build',
  bundle: true,
  platform: 'node',
  external: ['electron'],
});
await build({ entryPoints: ['src/box.ts'], outdir: 'build', bundle: true, platform: 'browser' });
await cp('src/box.html', 'build/box.html');
await cp('src/box.css', 'build/box.css');
await cp('resources/icon.png', 'build/icon.png');
await copyFonts('build');

// The pictures of the installer, which don't belong in the app.
if (process.argv.includes('--installer')) {
  const to = 'build-installer';
  await rm(to, { recursive: true, force: true });
  await mkdir(to);
  await build({ entryPoints: ['installer/draw.ts'], outfile: `${to}/draw.js`, bundle: true, platform: 'node', external: ['electron'] });
  await build({ entryPoints: ['installer/screens.ts'], outdir: to, bundle: true, platform: 'browser' });
  await cp('installer/screens.html', `${to}/screens.html`);
  await copyFonts(to);
  execFileSync(electron, [...(process.platform === 'linux' ? ['--no-sandbox'] : []), `${to}/draw.js`], { stdio: 'inherit' });
}
