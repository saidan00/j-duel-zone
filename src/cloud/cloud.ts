/* ───── The account and the cloud save ─────
   Talks to Supabase with plain fetch: signing in with Google, keeping the session alive, and one sync at a time. What becomes of two saves is decided in merge.ts, the table and its rules are in supabase/setup.sql.
   Loaded by ui/account.ts only for somebody who signs in, after the game has started. It knows nothing about the page or the game: everything comes in through Env, so cloud.test.ts can cut the network at any point.
   Google sends the player straight back to the game with a signed token, and Supabase turns that into a session. Going through Supabase's own address instead would make Google's page show that address, which nobody knows.
   The order is always: read the cloud, merge, write the cloud, and only then store on the device. Stopping anywhere in between is harmless, the next sync gives the same result */
import { linkOf, readCloud, same, signIn, signOut, sync } from './merge.ts';
import type { SaveData } from '../core/save.ts';

// All public: they are in the page of every player. The rules in supabase/setup.sql are what protects the saves
export const URL_ = 'https://vlaxuiufdszzjnzfotjn.supabase.co', KEY = 'sb_publishable_K3ukV9hgaeXFvREsHVvUtA_1n5B27HE';
export const GOOGLE = 'https://accounts.google.com/o/oauth2/v2/auth', CLIENT = '733385071918-slg2uqs9a0a8clreueerjbnfselsa2p8.apps.googleusercontent.com';

export interface Session { user: string; email: string; access: string; refresh: string; until: number }
/** ok: everything is in the cloud. later: this is no moment to change what is on the screen, or too much was going on. wait: the cloud cannot be reached. again: the session has ended. old: a newer game wrote the save. guest: nobody is signed in */
export type Outcome = 'ok' | 'later' | 'wait' | 'again' | 'old' | 'guest';
export interface Env {
  fetch: typeof fetch; now(): number; id(): string;
  get(k: 'session' | 'parked' | 'signin'): unknown; set(k: 'session' | 'parked' | 'signin', v: unknown): void; // v null: remove
  read(): SaveData; write(d: SaveData): void; // the save on this device
  free(): boolean;                            // may settings and progress change under the player right now?
  changed(): void;                            // the save now holds something from another device: show it
  reload(): void;                             // the save now belongs to somebody else: start over
  lock<T>(fn: () => Promise<T>): Promise<T>;  // one at a time over all tabs
}
class Stop extends Error { out: Outcome; constructor(out: Outcome) { super(out); this.out = out } }

const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), random = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const sessionOf = (x: unknown): Session | null => { const s = x as Session | null; return s && typeof s.user === 'string' && typeof s.refresh === 'string' ? s : null };

export function createCloud(env: Env) {
  const session = () => sessionOf(env.get('session'));
  async function call(path: string, o: { method?: string; body?: unknown; token?: string; prefer?: string } = {}): Promise<{ status: number; body: any }> {
    let r: Response, text: string;
    try {
      r = await env.fetch(URL_ + path, { method: o.method ?? 'GET', cache: 'no-store', signal: AbortSignal.timeout(15000), ...o.body === undefined ? {} : { body: JSON.stringify(o.body) },
        headers: { apikey: KEY, 'content-type': 'application/json', ...o.token ? { authorization: 'Bearer ' + o.token } : {}, ...o.prefer ? { prefer: o.prefer } : {} } });
      text = await r.text();
    } catch { throw new Stop('wait') }
    if (r.status >= 500 || r.status === 429 || r.status === 408) throw new Stop('wait'); // busy, or the free project is paused
    try { return { status: r.status, body: text ? JSON.parse(text) : null } } catch { throw new Stop('wait') } // not Supabase: the sign-in page of some wifi
  }
  function keep(b: any): Session {
    const s: Session = { user: b.user.id, email: b.user.email ?? '', access: b.access_token, refresh: b.refresh_token, until: env.now() + b.expires_in * 1000 };
    env.set('session', s); return s;
  }
  async function renew(s: Session): Promise<Session> {
    const r = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } });
    if (r.status === 200 && r.body?.access_token) return keep(r.body);
    if (r.status === 401) throw new Stop('wait'); // about the key of the page, not about this player
    env.set('session', null); throw new Stop('again');
  }
  /** A call in the name of the player */
  async function mine(path: string, o: { method?: string; body?: unknown; prefer?: string } = {}) {
    let s = session(); if (!s) throw new Stop('guest');
    if (s.until - env.now() < 60000) s = await renew(s);
    let r = await call(path, { ...o, token: s.access });
    if (r.status === 401) { s = await renew(s); r = await call(path, { ...o, token: s.access }) } // the clock of the device may be wrong
    if (r.body?.code === '23503') { env.set('session', null); throw new Stop('again') } // the account was deleted elsewhere
    if (r.body?.code === 'PT409') throw new Stop('old');
    return r;
  }
  const table = (query: string, o?: Parameters<typeof mine>[1]) => mine('/rest/v1/saves?' + query, o);
  /** One round for one save. null: another device was faster, try again */
  async function round(d: SaveData, user: string): Promise<SaveData | null> {
    const got = await table(`select=data,rev&user_id=eq.${user}`); if (got.status !== 200 || !Array.isArray(got.body)) throw new Stop('wait');
    const row = got.body[0] as { data: unknown; rev: number } | undefined, r = sync(d, row?.data ?? null);
    if (r === 'newer') throw new Stop('old'); if (r === 'signed-out') throw new Stop('guest');
    if (!r.send) return r.save;
    const put = row ? await table(`user_id=eq.${user}&rev=eq.${row.rev}&select=rev`, { method: 'PATCH', body: { data: r.send }, prefer: 'return=representation' })
      : await table('select=rev', { method: 'POST', body: { data: r.send }, prefer: 'return=representation' });
    if (put.status === 409 || put.status === 200 && !put.body?.length) return null;
    if (put.status !== 200 && put.status !== 201) throw new Stop('wait');
    return r.save;
  }
  const parked = (): Record<string, SaveData> => { const p = env.get('parked'); return p && typeof p === 'object' ? { ...p as Record<string, SaveData> } : {} };
  const park = (user: string, d: SaveData | null) => { const p = parked(); delete p[user]; if (d) p[user] = d; env.set('parked', Object.keys(p).length ? p : null) };

  async function run(leaving = false): Promise<Outcome> {
    const s = session(); if (!s) return linkOf(env.read()) ? 'again' : 'guest';
    for (let i = 0; i < 6; i++) {
      const left = parked()[s.user]; // what this player did here before signing out without a network
      if (left) { if (await round(left, s.user)) park(s.user, null); continue }
      let d = env.read(); const link = linkOf(d);
      if (link && link.user !== s.user && link.mail !== s.email) { park(link.user, d); env.write(signIn(signOut(d), s.user, env.id(), s.email)); env.reload(); return 'later' } // somebody else signed in after a session had ended
      if (!link) { d = signIn(d, s.user, env.id(), s.email); env.write(d) }
      else if (link.user !== s.user || link.mail !== s.email) { d = { ...d, link: { ...link, user: s.user, mail: s.email } }; env.write(d) } // the same player with a new account, after the old one was deleted elsewhere
      const next = await round(d, s.user); if (!next || !same(env.read(), d)) continue; // something was done here in the meantime
      if (leaving) return 'ok';
      const news = !same({ ...next, link: 0 }, { ...d, link: 0 }); if (news && !env.free()) return 'later';
      env.write(next); if (news) env.changed(); return 'ok';
    }
    return 'later';
  }
  const safe = (fn: () => Promise<Outcome>) => env.lock(async () => { try { return await fn() } catch (e) { if (e instanceof Stop) return e.out; throw e } });

  return {
    /** The address of the Google sign-in. back: the page to return to, which must be in the list of the Google client, letter by letter.
        Two random values stay here: `state` comes back as it is and proves that this browser asked. `nonce` goes out hashed and ends up inside the token, so a token made for anybody else is worth nothing here */
    async start(back: string): Promise<string> {
      const state = random(), nonce = random(), hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)));
      env.set('signin', { state, nonce });
      return GOOGLE + '?' + new URLSearchParams({ client_id: CLIENT, redirect_uri: back, response_type: 'id_token', scope: 'openid email profile', state, nonce: hex(hash), prompt: 'select_account' });
    },
    /** Back from Google. 'guest': not accepted */
    finish: (token: string, state: string | null) => safe(async () => {
      const asked = env.get('signin') as { state?: unknown; nonce?: unknown } | null; if (!asked || typeof asked.nonce !== 'string' || asked.state !== state) return 'guest';
      const r = await call('/auth/v1/token?grant_type=id_token', { method: 'POST', body: { provider: 'google', id_token: token, nonce: asked.nonce } });
      env.set('signin', null); if (r.status !== 200 || !r.body?.user?.id) return 'guest';
      keep(r.body); return run();
    }),
    sync: () => safe(() => run()),
    /** Always works. Without a network the save is parked on this device, and sent when the same player signs in here again */
    leave: () => env.lock(async () => {
      let out: Outcome; try { out = await run(true) } catch (e) { if (!(e instanceof Stop)) throw e; out = e.out }
      const s = session(), d = env.read(), link = linkOf(d);
      if (link && out !== 'ok') park(link.user, d);
      if (s) { env.set('session', null); await call('/auth/v1/logout?scope=local', { method: 'POST', token: s.access }).catch(() => {}) }
      env.write(signOut(env.read())); env.reload();
    }),
    /** Deletes the account and everything stored online. What is on this device stays, as the save of a guest. 'guest': done. Asking twice is harmless */
    erase: () => safe(async () => {
      const s = session(), r = await mine('/rest/v1/rpc/delete_account', { method: 'POST', body: {} }); if (r.status >= 300) throw new Stop('wait');
      if (s) park(s.user, null); env.set('session', null); const { link, ...rest } = env.read(); env.write(rest); return 'guest';
    }),
    /** Anything on this device that the cloud does not have yet? */
    unsent(): boolean { const d = env.read(), l = linkOf(d); if (!l) return false; const base = readCloud(l.base); if (!base || base === 'newer') return true; const r = sync(d, base); return typeof r !== 'object' || !!r.send },
  };
}
export type CloudApi = ReturnType<typeof createCloud>;
