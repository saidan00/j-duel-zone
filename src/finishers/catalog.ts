/* Every finisher, in the order shown in Settings. name is always English. load: its package, the file name must match the id (tools/vite-game.ts relies on that).
   random: false keeps it out of the random list; options: id of its own options block on the Skill screen. The rest is declared in each move's addFinisher() */
export interface FinisherCard { id: string; name: string; random?: false; options?: string; load?: () => Promise<unknown> }
export const CATALOG: FinisherCard[] = [
  { id: 'none', name: 'Straight Punch', random: false }, // already inside the main part: straight.ts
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
