// Runs supabase/setup.sql and supabase/check.sql in a real Postgres inside Node (PGlite), then lets two devices sync through it. No network, no browser, no account.
// Only the few things Supabase brings along are imitated: its roles, auth.users, auth.uid(), and the default rights on new tables it used to hand out (the worst case for us).
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { signIn, sync } from '../src/cloud/merge.ts';
import { SAVE_VERSION as V } from '../src/core/save.ts';

const sql = f => readFileSync(new URL('../supabase/' + f, import.meta.url), 'utf8'), setup = sql('setup.sql'), check = sql('check.sql');
const SUPABASE = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  create schema auth; grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;`;
const start = async () => { const db = new PGlite(); await db.exec(SUPABASE); return db };
const run = async (db, text = check) => (await db.exec(text)).at(-1).rows;
const show = rows => rows.map(r => `  ${r.result.padEnd(6)}${r.what}${r.result === 'ok' ? '' : `   expected ${r.expected}, got ${r.got}`}`).join('\n');

const db = await start(); await db.exec(setup); await db.exec(setup); // twice: it must be safe to run again
const rows = await run(db); console.log(show(rows));
assert.ok(rows.length >= 26 && rows.every(r => r.result === 'ok'), 'check.sql found something wrong');
assert.deepEqual((await db.query('select (select count(*) from auth.users)::int u, (select count(*) from public.saves)::int s')).rows, [{ u: 0, s: 0 }]);

// Two devices of one player, with the real merge rules, the way step L3 will write
const me = '11111111-1111-4111-8111-111111111111'; await db.query('insert into auth.users values ($1, $2)', [me, 'x@example.invalid']);
const as = f => db.transaction(async t => { await t.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: me })]); await t.exec('set local role authenticated'); return f(t) });
const read = () => as(async t => (await t.query('select data, rev from public.saves')).rows[0]);
const write = (data, rev) => as(async t => (rev ? await t.query('update public.saves set data = $1 where rev = $2 returning rev', [data, rev]) : await t.query('insert into public.saves (data) values ($1) returning rev', [data])).rows[0]?.rev);
const full = async d => { const row = await read(), r = sync(d, row?.data ?? null); if (r.send) assert.ok(await write(r.send, row?.rev)); return r.save };
let a = signIn({ v: V, opts: { lang: 'en', fins: ['punch', 'kame', 'blaze'] }, progress: { wooden: { wins: 2, rank: 'B', time: 61.5 } } }, me, 'a'), b = signIn({ v: V, best: 30, progress: { wooden: { wins: 1, rank: 'S', time: 80 } } }, me, 'b');
a = await full(a); b = await full(b); a = await full(a);
assert.deepEqual(a.progress, { wooden: { wins: 3, rank: 'S', time: 61.5 } }); assert.deepEqual(b.progress, a.progress); assert.equal(b.opts.lang, 'en');
const before = (await read()).rev; a = await full(a); b = await full(b); assert.equal((await read()).rev, before, 'nothing new, nothing written');
const old = await read(); a.best = 50; a = await full(a); // b read `old` and comes too late
b.opts.lang = 'vi'; assert.equal(await write(sync(b, old.data).send, old.rev), undefined); b = await full(b); assert.equal(b.best, 50); assert.equal(b.opts.lang, 'vi');
assert.equal((await run(db)).every(r => r.result === 'ok'), true); assert.equal((await read()).data.best, 50); // the check leaves a real save alone
console.log('  ok    two devices sync through the table, the slower one merges again');

// The check itself: every rule taken away must be noticed
const broken = [
  ['row level security off', 'alter table public.saves disable row level security'],
  ['everybody may read', 'create policy x on public.saves for select to authenticated using (true)'],
  ['everybody may change', 'create policy x on public.saves for select to authenticated using (true); create policy y on public.saves for update to authenticated using (true)'],
  ['a save in any name', 'create policy x on public.saves for insert to authenticated with check (true); grant insert on public.saves to authenticated'],
  ['rights for visitors', 'grant select on public.saves to anon'],
  ['visitors may call delete_account', 'grant execute on function public.delete_account() to anon'],
  ['no size limit', 'alter table public.saves drop constraint saves_size'],
  ['no stamp', 'drop trigger saves_stamp on public.saves'],
  ['delete_account deletes everybody', "create or replace function public.delete_account() returns void language sql security definer set search_path = '' as $$ delete from auth.users $$"],
  ['another open table', 'create table public.scores (n int)'],
];
for (const [what, text] of broken) { const d = await start(); await d.exec(setup); await d.exec(text); const bad = (await run(d)).filter(r => r.result !== 'ok'); assert.ok(bad.length, 'not noticed: ' + what); console.log(`  ok    noticed: ${what} (${bad.length})`); await d.close() }
await db.close(); console.log('cloud-sql: all passed');
