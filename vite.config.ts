// dev: trang ghép tại chỗ, sửa gì trong src/ thì tải lại cả trang. build: ra dist/. Xem tools/vite-game.ts
import {defineConfig} from 'vite';
import {game} from './tools/vite-game.ts';

export default defineConfig({
  appType:'mpa', // 'custom' thì vite preview không trả index.html
  publicDir:false,
  plugins:[game()],
  optimizeDeps:{noDiscovery:true,include:[]}, // đừng quét index.html ở gốc (là bản đã build)
  server:{watch:{ignored:['**/.claude/**','**/tests/.out/**','**/tests/.profile*/**']}}
});
