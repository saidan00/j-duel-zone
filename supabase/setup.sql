/* j Duel Zone: the cloud save. Paste all of it into the SQL Editor of the Supabase project and press Run.
   Safe to run again: it never touches the saves that are already there. Afterwards run check.sql.

   One row per player, holding what sync() in src/cloud/merge.ts sends. The key inside the page is public, so the rules in this file are the only protection of the data.

   How the game writes (step L3):
     first time   insert { data }                          409 when a row is already there: read it and merge again
     later        update { data } where rev = <rev it read>  no row comes back when another device was faster: same */

create table if not exists public.saves (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  data       jsonb not null,
  rev        integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint saves_shape check ((jsonb_typeof(data) = 'object' and jsonb_typeof(data -> 'v') = 'number') is true),
  constraint saves_size check (octet_length(data::text) <= 32768) -- a real save is 2 to 5 KB
);

-- rev and the time are counted here, a player cannot set them. An old game cannot overwrite the save of a newer one
create or replace function public.saves_stamp() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then new.rev := 1; return new; end if;
  if (new.data ->> 'v')::numeric < (old.data ->> 'v')::numeric then
    raise exception 'save_newer' using errcode = 'PT409'; -- PostgREST answers with HTTP 409
  end if;
  new.rev := old.rev + 1;
  return new;
end $$;
create or replace trigger saves_stamp before insert or update on public.saves for each row execute function public.saves_stamp();

-- Who may do what at all: nobody without signing in, and a signed-in player may only write the column `data`
revoke all on table public.saves from public, anon, authenticated;
grant select, insert (data), update (data) on table public.saves to authenticated;

-- Which rows: only their own
alter table public.saves enable row level security;
drop policy if exists "read own save" on public.saves;
drop policy if exists "create own save" on public.saves;
drop policy if exists "change own save" on public.saves;
create policy "read own save" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "create own save" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own save" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- "Delete my account". Runs with the rights of the owner, so it takes no argument: it can only ever delete whoever calls it. The save goes with the account
create or replace function public.delete_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_account() from public, anon;
revoke execute on function public.saves_stamp() from public, anon, authenticated;
grant execute on function public.delete_account() to authenticated;
