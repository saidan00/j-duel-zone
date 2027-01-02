import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bots.ts';
import type { Bot, Report } from './bots.ts';
import type { AttackType } from './events.ts';

const HIT: AttackType[] = ['fast', 'heavy'], ALL: AttackType[] = [...HIT, 'grab'];
const many = (bot: Bot, n = 60): Report[] => Array.from({ length: n }, (_, i) => play(bot, i + 1));
const wins = (r: Report[]) => r.filter(x => x.win).length / r.length;
const mean = (r: Report[], f: (x: Report) => number) => r.reduce((a, x) => a + f(x), 0) / r.length;
const right: Bot = { parry: HIT, dodge: ['grab'], error: 0.07, miss: 0.05, punch: 'read' };

test('the right answer to every attack wins, even played sloppily', () => {
  const a = many(right), b = many({ ...right, error: 0.13, miss: 0.15 });
  assert.ok(wins(a) > 0.97, `careful ${wins(a)}`);
  assert.ok(wins(b) > 0.75, `sloppy ${wins(b)}`);
  const t = mean(a, r => r.time); assert.ok(t > 25 && t < 60, `takes ${t} seconds`);
});
test('doing one thing over and over loses', () => {
  for (const [name, bot] of Object.entries<Bot>({
    'guard mashed': { spam: 'guard', punch: 'open' }, 'dodge mashed': { spam: 'dodge', punch: 'open' }, 'guard held': { hold: true, punch: 'open' },
    'punches mashed': { punch: 'mash' }, 'quick punches mashed': { punch: 'quick' }, 'guard held, punches mashed': { hold: true, punch: 'mash' }, 'dodge and punches mashed': { spam: 'dodge', punch: 'mash' },
  })) assert.ok(wins(many(bot)) < 0.15, `${name} wins ${wins(many(bot))}`);
});
test('dodging everything loses, a heavy attack follows; dodging the rest is safe but slower than parrying; never dodging costs health', () => {
  assert.ok(wins(many({ dodge: ALL, error: 0.07, miss: 0.05, punch: 'open' })) < 0.15);
  const good = many(right), dodges = many({ parry: ['heavy'], dodge: ['fast', 'grab'], error: 0.07, miss: 0.05, punch: 'open' }), never = many({ ...right, parry: ALL, dodge: [] });
  assert.ok(mean(dodges, r => r.time) > 1.08 * mean(good, r => r.time), `${mean(dodges, r => r.time)} against ${mean(good, r => r.time)}`);
  assert.ok(mean(never, r => r.health) < mean(good, r => r.health) - 0.1, `${mean(never, r => r.health)} against ${mean(good, r => r.health)}`);
});
test('the boss guards once or twice, and the player meets a grab', () => {
  const r = many(right);
  for (const x of r) { const g = x.events['guard-up'] ?? 0; assert.ok(g <= 2, `${g} guards`) }
  assert.ok(mean(r, x => x.events['guard-up'] ?? 0) >= 0.95);
  assert.ok(mean(r, x => (x.results['dodged!'] ?? 0) + (x.results.dodged ?? 0)) > 1.5);
});
