// Xem tools/vite-game.ts. --mode test: thêm cửa cho bộ kiểm tra (src/test-hook.ts)
import {defineConfig} from 'vite';
import {game} from './tools/vite-game.ts';

export default defineConfig(({mode})=>({
  appType:'mpa', // 'custom' thì vite preview không trả index.html
  publicDir:false,
  plugins:[game({test:mode==='test'})],
  optimizeDeps:{noDiscovery:true,include:[]}, // đừng quét index.html ở gốc (là bản đã build)
  server:{watch:{ignored:['**/.claude/**','**/tests/.out/**','**/tests/.profile*/**']}}
}));
