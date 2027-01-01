/* All stances, in the order shown in the picker. name is always English, icon: a 24x24 line drawing on the stance button. load: its package, the file name must match the id. look: this is only another look of that stance, see bring.ts.
   The rest is declared in each stance's addStance() */
export interface StanceCard { id: string; name: string; icon: string; look?: string; load?: () => Promise<unknown> }
export const CATALOG: StanceCard[] = [
  { id: 'boxing', name: 'Boxing', // built into the main part: held for the time being while the chosen stance's package has not arrived
    icon: 'M8 20h8.5v-3.4c2.2-1.3 3.5-3.5 3.5-6.3C20 6.5 17.3 4 13.5 4 9.9 4 7.7 5.7 7.3 8.6 5.2 8.5 4 9.7 4 11.4c0 2.2 1.7 3.5 4 3.9zM8 16.6h8.5M7.3 8.6c.2 1.9 1.5 2.9 3.7 2.9' },
  { id: 'knuckle', name: 'Bare Knuckle', look: 'boxing', load: () => import('./knuckle.ts'),
    icon: 'M5 12V7.5a1.75 1.75 0 0 1 3.5 0V11M8.5 7.5V6a1.75 1.75 0 0 1 3.5 0v5M12 6a1.75 1.75 0 0 1 3.5 0v5M15.5 7.5a1.75 1.75 0 0 1 3.5 0V13c0 2.4-.9 4-2.5 5.2v2.3M9.5 14.5H12a1.75 1.75 0 0 0 0-3.5H7a2 2 0 0 0-2 2v1c0 2 .9 3.4 2.5 4.4v2.1' },
  { id: 'weaving', name: 'Spirit Weaving', load: () => import('./weaving/weaving.ts'),
    icon: 'M8.7 20.5c-2.3-1.2-3.7-3.4-3.7-6v-2.2a1.5 1.5 0 0 1 3 0M8 13V4.5a1.5 1.5 0 0 1 3 0V11M11 11V3.5a1.5 1.5 0 0 1 3 0V12M14 12.5a1.5 1.5 0 0 1 3 0v2.5c0 2.3-1 4.3-2.8 5.5M19.5 3v4M17.5 5h4' },
];
