// Puts everything the app needs in build/.
import { cp, mkdir, rm } from 'node:fs/promises';

import { build } from 'esbuild';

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
await cp('../assets/icon.png', 'build/icon.png');
await cp('../node_modules/@expo-google-fonts/oxanium/700Bold/Oxanium_700Bold.ttf', 'build/heading.ttf');
await cp('../node_modules/@expo-google-fonts/chakra-petch/600SemiBold/ChakraPetch_600SemiBold.ttf', 'build/body.ttf');
