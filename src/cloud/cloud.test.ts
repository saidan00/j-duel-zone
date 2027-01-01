/* The account against a pretend Supabase that can lose a request before it arrives or the answer on its way back, at any call */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createCloud } from './cloud.ts';
import { linkOf } from './merge.ts';
import { SAVE_VERSION } from '../core/save.ts';
import { win } from '../bosses/progress.ts';
import type { Env, Session } from './cloud.ts';
import type { SaveData } from '../core/save.ts';
import type { Progress } from '../bosses/progress.ts';

const V = SAVE_VERSION, copy = <T>(x: T): T => x === undefined ? x : JSON.parse(JSON.stringify(x));
type Cut = '' | 'before' | 'after' | 'down' | 'wifi';
function server() {
  const rows = new Map<string, { data: any; rev: number }>(), users = new Map<string, string>(), tokens = new Map<string, { user: string; nonce: string }>(), access = new Map<string, string>(), refresh = new Map<string, { user: string; next?: any }>();
  let n = 0, time = 1e9;
  const grant = (user: string) => { const a = 'access-' + ++n, r = 'refresh-' + n; access.set(a, user); refresh.set(r, { user }); return { access_token: a, refresh_token: r, expires_in: 3600, user: { id: user, email: user.replace(/\d+$/, '') + '@example.invalid' } } };
  const answer = (path: string, method: string, body: any, token?: string): [number, unknown] => {
    const u = new URL(path), q = u.searchParams;
    if (u.pathname === '/auth/v1/token' && q.get('grant_type') === 'id_token') { const t = tokens.get(body.id_token); return t && body.provider === 'google' && createHash('sha256').update(body.nonce).digest('hex') === t.nonce ? [200, grant(t.user)] : [400, { error: 'invalid request' }] }
    if (u.pathname === '/auth/v1/token') { const r = refresh.get(body.refresh_token); return r && users.has(r.user) ? [200, r.next ??= grant(r.user)] : [400, { code: 'refresh_token_not_found' }] } // the one before the newest still works, as at Supabase
    if (u.pathname === '/auth/v1/logout') { access.delete(token!); return [204, null] }
    const me = access.get(token ?? ''); if (!me) return [401, { code: 'PGRST301' }];
    if (u.pathname === '/rest/v1/rpc/delete_account') { users.delete(me); rows.delete(me); return [204, null] }
    const row = rows.get(me);
    if (method === 'GET') return [200, row ? [copy(row)] : []];
    if (method === 'POST') { if (!users.has(me)) return [409, { code: '23503' }]; if (row) return [409, { code: '23505' }]; rows.set(me, { data: body.data, rev: 1 }); return [201, [{ rev: 1 }]] }
    if (!row || 'eq.' + row.rev !== q.get('rev')) return [200, []];
    if (body.data.v < row.data.v) return [409, { code: 'PT409' }];
    row.data = body.data; row.rev++; return [200, [{ rev: row.rev }]];
  };
  return { rows, users, access, refresh, calls: [] as string[], get time() { return time }, pass(ms: number) { time += ms },
    google(user: string, url: string) { users.set(user, user); const t = 'token' + ++n, q = new URL(url).searchParams; tokens.set(t, { user, nonce: q.get('nonce')! }); return [t, q.get('state')!] as const }, answer };
}
class Device {
  box: Record<string, unknown> = {}; d: SaveData = { v: V }; free = true; reloads = 0; shown = 0; cut: (n: number) => Cut = () => ''; n = 0; during: (() => void) | null = null;
  s; cloud;
  constructor(s: ReturnType<typeof server>, name: string) {
    this.s = s; let ids = 0;
    const env: Env = {
      fetch: (async (url: string, o: RequestInit) => {
        const how = this.cut(this.n++); s.calls.push(o.method + ' ' + new URL(url).pathname); if (how === 'before') throw new TypeError('no network');
        if (how === 'down') return new Response('<h1>paused</h1>', { status: 540 }); if (how === 'wifi') return new Response('<h1>welcome to our wifi</h1>');
        const [status, body] = s.answer(url, o.method!, o.body ? JSON.parse(o.body as string) : null, (o.headers as Record<string, string>).authorization?.slice(7));
        if (how === 'after') throw new TypeError('connection lost'); const f = this.during; this.during = null; f?.();
        return new Response(status === 204 ? null : JSON.stringify(body), { status });
      }) as typeof fetch,
      now: () => s.time, id: () => name + ids++, get: k => copy(this.box[k] ?? null), set: (k, v) => { if (v === null) delete this.box[k]; else this.box[k] = copy(v) },
      read: () => copy(this.d), write: d => { this.d = copy(d) }, free: () => this.free, changed: () => { this.shown++ }, reload: () => { this.reloads++ }, lock: f => f(),
    };
    this.cloud = createCloud(env);
  }
  async in(user: string) { return this.cloud.finish(...this.s.google(user, await this.cloud.start('https://x/'))) }
  win(boss = 'wooden') { this.d = { ...this.d, progress: win((this.d.progress ?? {}) as Progress, boss, 'B', 60).progress } }
  set(o: object) { this.d = { ...this.d, opts: { ...this.d.opts, ...o } } }
  get wins() { return ((this.d.progress ?? {}) as Progress).wooden?.wins ?? 0 }
  get session() { return this.box.session as Session | undefined }
}
const two = async () => { const s = server(), a = new Device(s, 'a'), b = new Device(s, 'b'); assert.equal(await a.in('u'), 'ok'); assert.equal(await b.in('u'), 'ok'); return { s, a, b } };

test('a guest sends nothing', async () => { const s = server(), a = new Device(s, 'a'); a.win(); assert.equal(await a.cloud.sync(), 'guest'); assert.equal(s.calls.length, 0) });
test('the address for Google: our page to come back to, the nonce only as a hash', async () => {
  const a = new Device(server(), 'a'), q = new URL(await a.cloud.start('https://x/game/')).searchParams;
  assert.equal(q.get('redirect_uri'), 'https://x/game/'); assert.equal(q.get('response_type'), 'id_token'); assert.match(q.get('nonce')!, /^[0-9a-f]{64}$/); assert.ok(![...q.values()].includes((a.box.signin as { nonce: string }).nonce)); assert.equal(q.get('state'), (a.box.signin as { state: string }).state);
});
test('sign in, play, sync, sign in on a second device', async () => {
  const { s, a, b } = await two(); a.win(); a.set({ lang: 'en' }); assert.ok(a.cloud.unsent()); assert.equal(await a.cloud.sync(), 'ok'); assert.ok(!a.cloud.unsent());
  assert.equal(await b.cloud.sync(), 'ok'); assert.equal(b.wins, 1); assert.equal(b.d.opts!.lang, 'en'); assert.equal(b.shown, 1); assert.equal(a.shown, 0);
  const n = s.rows.get('u')!.rev; await a.cloud.sync(); await b.cloud.sync(); assert.equal(s.rows.get('u')!.rev, n);
  assert.ok(!JSON.stringify(s.rows.get('u')).match(/access-|refresh-|example/), 'no tokens and no email in the save');
});
test('a wrong token, one made for somebody else, one nobody asked for: still a guest, nothing lost', async () => {
  const s = server(), a = new Device(s, 'a'), b = new Device(s, 'b'), ok = () => { assert.equal(a.session, undefined); assert.equal(a.wins, 1); assert.equal(linkOf(a.d), null) }; a.win();
  const [foreign, state] = s.google('v', await b.cloud.start('https://x/')); assert.equal(await a.cloud.finish(foreign, state), 'guest'); assert.equal(s.calls.length, 0); ok(); // a link somebody sent
  const mine = new URL(await a.cloud.start('https://x/')).searchParams.get('state'); assert.equal(await a.cloud.finish(foreign, state), 'guest'); assert.equal(s.calls.length, 0); ok();
  assert.equal(await a.cloud.finish(foreign, mine), 'guest'); ok(); await a.cloud.start('https://x/'); assert.equal(await a.cloud.finish('nope', (a.box.signin as { state: string }).state), 'guest'); ok();
});
test('no network, a paused project, the sign-in page of a wifi: the game keeps its save', async () => {
  const { a, s } = await two(); a.win(); for (const c of ['before', 'down', 'wifi', 'after'] as const) { a.cut = () => c; assert.equal(await a.cloud.sync(), 'wait'); assert.equal(a.wins, 1); assert.ok(a.session) }
  a.cut = () => ''; assert.equal(await a.cloud.sync(), 'ok'); assert.equal(s.rows.get('u')!.data.progress.wooden.wins, 1);
});
test('an old session is renewed first; a wrong clock is noticed', async () => {
  const { s, a } = await two(), t = a.session!.refresh; s.pass(4e6); assert.equal(await a.cloud.sync(), 'ok'); assert.notEqual(a.session!.refresh, t);
  s.access.clear(); assert.equal(await a.cloud.sync(), 'ok');
});
test('the session has ended: the save stays, the same player goes on where they were', async () => {
  const { s, a } = await two(); await a.cloud.sync(); a.win(); s.refresh.clear(); s.access.clear(); assert.equal(await a.cloud.sync(), 'again'); assert.equal(await a.cloud.sync(), 'again'); assert.equal(a.wins, 1); a.win();
  assert.equal(await a.in('u'), 'ok'); assert.equal(a.wins, 2); assert.equal(s.rows.get('u')!.data.progress.wooden.wins, 2); assert.equal(a.reloads, 0);
});
test('the session has ended and somebody else signs in: nothing mixes, nothing is lost', async () => {
  const { s, a, b } = await two(); a.win(); s.access.clear(); s.refresh.clear(); await a.cloud.sync();
  await a.in('other'); assert.equal(a.reloads, 1); assert.equal(a.wins, 0); a.win(); a.win(); a.win(); assert.equal(await a.cloud.sync(), 'ok'); assert.equal(s.rows.get('other')!.data.progress.wooden.wins, 3);
  await a.cloud.leave(); assert.equal(await a.in('u'), 'ok'); assert.equal(a.wins, 1); assert.equal(a.box.parked, undefined); await b.in('u'); await b.cloud.sync(); assert.equal(b.wins, 1);
});
test('signing out: an empty guest save, the token is given back', async () => {
  const { s, a } = await two(); a.win(); a.set({ aa: false, sound: false }); await a.cloud.leave();
  assert.equal(a.session, undefined); assert.equal(a.wins, 0); assert.deepEqual(a.d.opts, { aa: false }); assert.equal(a.reloads, 1); assert.equal(a.box.parked, undefined); assert.equal(s.rows.get('u')!.data.progress.wooden.wins, 1); assert.ok(s.calls.includes('POST /auth/v1/logout'));
});
test('signing out without a network: kept on the device, sent at the next sign-in, guest wins join', async () => {
  const { s, a } = await two(); a.win(); a.win(); a.cut = () => 'before'; await a.cloud.leave(); assert.equal(a.wins, 0); assert.ok(a.box.parked); a.cut = () => ''; a.win();
  assert.equal(await a.in('u'), 'ok'); assert.equal(a.wins, 3); assert.equal(s.rows.get('u')!.data.progress.wooden.wins, 3); assert.equal(a.box.parked, undefined);
});
test('a win during a sync is not overwritten', async () => { const { s, a, b } = await two(); b.win(); await b.cloud.sync(); a.during = () => a.win(); assert.equal(await a.cloud.sync(), 'ok'); assert.equal(a.wins, 2); assert.equal(s.rows.get('u')!.data.progress.wooden.wins, 2) });
test('another device writes in between: merged again', async () => { const { s, a, b } = await two(); a.win(); b.win(); const other = copy(s.rows.get('u')!); a.during = () => { const r = s.rows.get('u')!; r.data = { ...other.data, best: 70 }; r.rev++ }; assert.equal(await a.cloud.sync(), 'ok'); assert.equal(a.d.best, 70); assert.equal(a.wins, 1); await b.cloud.sync(); assert.equal(b.wins, 2) });
test('a fight has started in the meantime: nothing changes under the player', async () => {
  const { a, b } = await two(); b.win(); await b.cloud.sync(); a.free = false; assert.equal(await a.cloud.sync(), 'later'); assert.equal(a.wins, 0); assert.equal(a.shown, 0);
  a.win(); a.free = true; assert.equal(await a.cloud.sync(), 'ok'); assert.equal(a.wins, 2);
});
test('a newer game wrote the save', async () => { const { s, a } = await two(); s.rows.get('u')!.data.v = V + 1; a.win(); assert.equal(await a.cloud.sync(), 'old'); assert.equal(a.wins, 1); assert.equal(s.rows.get('u')!.data.v, V + 1) });
test('the account was deleted elsewhere', async () => { const { s, a } = await two(); s.users.delete('u'); s.rows.delete('u'); a.win(); assert.equal(await a.cloud.sync(), 'again'); assert.equal(a.wins, 1); assert.equal(a.session, undefined) });

test('deleting the account: nothing left online, the device keeps its save as a guest', async () => {
  const { s, a, b } = await two(); a.win(); await a.cloud.sync(); await b.cloud.sync(); assert.equal(await a.cloud.erase(), 'guest');
  assert.equal(s.rows.size, 0); assert.equal(s.users.size, 0); assert.equal(a.session, undefined); assert.equal(linkOf(a.d), null); assert.equal(a.wins, 1); assert.equal(await a.cloud.sync(), 'guest');
  b.win(); assert.equal(await b.cloud.sync(), 'again'); assert.equal(b.wins, 2); // the other device finds out, and keeps its save too
  assert.equal(await b.in('u2'), 'ok'); assert.equal(b.wins, 2); assert.equal(b.reloads, 0); assert.equal(s.rows.get('u2')!.data.progress.wooden.wins, 2); // same Google address, new account
});
test('deleting without a network, or when the answer is lost: says so, and works the second time', async () => {
  const { s, a } = await two(); a.win(); for (const c of ['before', 'down'] as const) { a.cut = () => c; assert.equal(await a.cloud.erase(), 'wait'); assert.ok(a.session); assert.equal(s.users.size, 1) }
  a.cut = () => 'after'; assert.equal(await a.cloud.erase(), 'wait'); assert.equal(s.users.size, 0); a.cut = () => ''; assert.equal(await a.cloud.erase(), 'guest'); assert.equal(a.wins, 1);
});

test('the network cut at every single call, before and after it arrives: always the same end', async () => {
  for (const how of ['before', 'after', 'down'] as const) for (let at = 0; at < 14; at++) {
    const s = server(), a = new Device(s, 'a'), b = new Device(s, 'b'); a.win(); a.cut = n => n === at ? how : '';
    for (let i = 0; i < 4 && !a.session; i++) await a.in('u'); // a lost answer: the player presses the button again
    b.win(); await b.in('u'); s.pass(4e6); a.win(); await a.cloud.sync(); b.win(); await b.cloud.sync(); await a.cloud.sync(); await a.cloud.leave(); a.win(); for (let i = 0; i < 3 && !a.session; i++) await a.in('u'); await a.cloud.sync(); await b.cloud.sync(); await a.cloud.sync();
    assert.deepEqual([a.wins, b.wins, s.rows.get('u')!.data.progress.wooden.wins], [5, 5, 5], `${how} ${at}`); assert.equal(a.box.parked, undefined);
  }
});
