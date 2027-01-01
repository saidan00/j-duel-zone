// Nạp mọi phần của game theo đúng thứ tự này. Tệp nào cần tên của tệp đứng SAU nó thì lấy qua đây, và chỉ được dùng bên trong hàm, không dùng ngay lúc nạp.
// Mỗi chỗ lấy qua đây là một mối phụ thuộc ngược cần gỡ dần; tools/check.mjs đếm và không cho tăng.
// Finisher, thế đánh (trừ Boxing) và boss không nằm ở đây: mỗi cái là một gói tải riêng, xem engine/packs.ts
export * from './core/base.ts';
export * from './ui/actions.ts';
export * from './core/lang.ts';
export * from './engine/bake.ts';
export * from './core/math.ts';
export * from './engine/webgl.ts';
export * from './engine/view.ts';
export * from './target/target.ts';
export * from './target/bag.ts';
export * from './target/damage.ts';
export * from './stances/barehand.ts';
export * from './stances/hands.ts';
export * from './stances/stance.ts';
export * from './stances/boxing.ts';
export * from './scenes/battle.ts';
export * from './scenes/game.ts';
export * from './scenes/scene.ts';
export * from './engine/fx.ts';
export * from './engine/audio.ts';
export * from './target/ko-sound.ts';
export * from './target/photo.ts';
export * from './ui/input.ts';
export * from './engine/render.ts';
export * from './finishers/finisher.ts';
export * from './target/bag-view.ts';
export * from './finishers/straight.ts';
export * from './ui/settings.ts';
export * from './ui/guide.ts';
export * from './scenes/loop.ts';
