// See tools/vite-game.ts. --mode test: adds a door for the test suite (src/test-hook.ts). --mode one, --mode test-one: packs everything into a single index.html
import {defineConfig} from 'vite';
import {game} from './tools/vite-game.ts';

export default defineConfig(({mode})=>({
  appType:'mpa', // with 'custom', vite preview does not serve index.html
  publicDir:false,
  plugins:[game({test:mode.startsWith('test'),one:mode.endsWith('one')})],
  optimizeDeps:{noDiscovery:true,include:[]}, // do not scan the root index.html (it is the built version)
  server:{watch:{ignored:['**/.claude/**','**/tests/.out/**','**/tests/.profile*/**']}}
}));
