/* Mọi finisher, theo thứ tự hiện trong Cài đặt. name luôn là tiếng Anh. load: gói của nó, tên tệp phải trùng với id (tools/vite-game.ts dựa vào đó).
   random: false thì không vào danh sách ngẫu nhiên; options: id khối tuỳ chọn riêng trong Cài đặt. Phần còn lại khai trong addFinisher() của từng đòn */
export interface FinisherCard { id: string; name: string; random?: false; options?: string; load?: () => Promise<unknown> }
export const CATALOG: FinisherCard[] = [
  { id: 'none', name: 'Straight Punch', random: false }, // nằm sẵn trong phần chính: straight.ts
  { id: 'punch', name: 'Punch Seriously', options: 'lineOpts', load: () => import('./punch/punch.ts') },
  { id: 'kame', name: 'Hyperblast', load: () => import('./kame.ts') },
  { id: 'rush', name: 'Godspeed Barrage', load: () => import('./rush.ts') },
  { id: 'purple', name: 'Hollow Purple', load: () => import('./purple.ts') },
  { id: 'blaze', name: 'Blazing Cyclone', load: () => import('./blaze.ts') },
  { id: 'spear', name: 'Thunder Spear', load: () => import('./spear.ts') },
  { id: 'palms', name: 'Sixty-Four Strikes', load: () => import('./palms.ts') },
  { id: 'orbital', name: 'Orbital Energy Sphere', load: () => import('./orbital/orbital.ts') },
  { id: 'serpent', name: 'Aqua Serpent', load: () => import('./serpent/serpent.ts') },
  { id: 'inferno', name: 'Infernal Arrow', load: () => import('./inferno/inferno.ts') },
];
