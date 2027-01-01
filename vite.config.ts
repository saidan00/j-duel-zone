// Xem tools/vite-game.ts. --mode test: thêm cửa cho bộ kiểm tra (src/test-hook.ts). --mode one, --mode test-one: gói tất cả vào một tệp index.html
import {defineConfig} from 'vite';
import {game} from './tools/vite-game.ts';

export default defineConfig(({mode})=>({
  appType:'mpa', // 'custom' thì vite preview không trả index.html
  publicDir:false,
  plugins:[game({test:mode.startsWith('test'),one:mode.endsWith('one')})],
  optimizeDeps:{noDiscovery:true,include:[]}, // đừng quét index.html ở gốc (là bản đã build)
  server:{watch:{ignored:['**/.claude/**','**/tests/.out/**','**/tests/.profile*/**']}}
}));
