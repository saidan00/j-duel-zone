/* Proves the rules of setup.sql on the real project: paste into the SQL Editor and press Run. Every line of the result must say "ok".
   It makes two pretend players, lets each try to get at the save of the other, and undoes everything: no player and no save is left behind or changed */

-- Runs one command the way the page would: who = null is somebody who has not signed in. Answers with the number of rows, or the error code
create or replace function pg_temp.as_player(who uuid, cmd text) returns text language plpgsql as $$
declare me text := current_user; n bigint; answer text;
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', who, 'role', case when who is null then 'anon' else 'authenticated' end)::text, true);
    execute case when who is null then 'set local role anon' else 'set local role authenticated' end;
    execute cmd; get diagnostics n = row_count; answer := n || ' rows';
  exception when others then answer := sqlstate;
  end;
  execute format('set local role %I', me);
  return answer;
end $$;

create or replace function pg_temp.check_saves() returns table (result text, what text, expected text, got text) language plpgsql as $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); log text[] := '{}'; r record; t text;
begin
  begin
    insert into auth.users (id, email) values (a, a || '@example.invalid'), (b, b || '@example.invalid');
    for r in select * from (values
      (1,  'a player creates a save',                            a, 'insert into public.saves (data) values (''{"v":2,"best":5}'')', '1 rows'),
      (2,  'a second save for the same player is refused',       a, 'insert into public.saves (data) values (''{"v":2}'')', '23505'),
      (3,  'the player reads it',                                a, 'select 1 from public.saves', '1 rows'),
      (4,  'the player changes it',                              a, 'update public.saves set data = ''{"v":2,"best":6}'' where rev = 1', '1 rows'),
      (5,  'a change based on an old copy does nothing',         a, 'update public.saves set data = ''{"v":2,"best":1}'' where rev = 1', '0 rows'),
      (6,  'an older game cannot overwrite a newer save',        a, 'update public.saves set data = ''{"v":1}'' where rev = 2', 'PT409'),
      (7,  'ANOTHER PLAYER sees nothing',                        b, 'select 1 from public.saves', '0 rows'),
      (8,  'ANOTHER PLAYER asks for that very row',              b, format('select 1 from public.saves where user_id = %L', a), '0 rows'),
      (9,  'ANOTHER PLAYER changes that row',                    b, format('update public.saves set data = ''{"v":9}'' where user_id = %L', a), '0 rows'),
      (10, 'ANOTHER PLAYER deletes that row',                    b, 'delete from public.saves', '42501'),
      (11, 'ANOTHER PLAYER creates a save in that name',         b, format('insert into public.saves (user_id, data) values (%L, ''{"v":2}'')', a), '42501'),
      (12, 'a player gives their save to somebody else',         a, format('update public.saves set user_id = %L', b), '42501'),
      (13, 'a player sets rev by hand',                          a, 'update public.saves set rev = 99', '42501'),
      (14, 'NOT SIGNED IN: read',                                null, 'select 1 from public.saves', '42501'),
      (15, 'NOT SIGNED IN: write',                               null, 'insert into public.saves (data) values (''{"v":2}'')', '42501'),
      (16, 'NOT SIGNED IN: delete an account',                   null, 'select public.delete_account()', '42501'),
      (17, 'a save that is too big is refused',                  b, 'insert into public.saves (data) values (jsonb_build_object(''v'', 2, ''x'', repeat(''x'', 40000)))', '23514'),
      (18, 'something that is not a save is refused',            b, 'insert into public.saves (data) values (''[1]'')', '23514'),
      (19, 'a save without a version is refused',                b, 'insert into public.saves (data) values (''{"best":5}'')', '23514'),
      (20, 'the list of accounts cannot be read',                b, 'select 1 from auth.users', '42501'),
      (21, 'the other player has a save too',                    b, 'insert into public.saves (data) values (''{"v":2}'')', '1 rows'),
      (22, 'that player deletes their account',                  b, 'select public.delete_account()', '1 rows')
    ) as x (n, what, who, cmd, expected) order by n loop
      t := pg_temp.as_player(r.who, r.cmd);
      log := log || array[r.what, r.expected, t];
    end loop;
    log := log || array['deleting an account takes its save along, and nobody else''s', 'first player only',
      case when (select array_agg(user_id) from public.saves where user_id in (a, b)) = array[a] and (select array_agg(id) from auth.users where id in (a, b)) = array[a] then 'first player only' else 'something else' end];
    log := log || array['after all of that the save is the one the player wrote', '{"v": 2, "best": 6}', (select data::text from public.saves where user_id = a)];
    raise exception 'undo' using errcode = 'UNDO0';
  exception when sqlstate 'UNDO0' then null; -- everything since "begin" is gone, `log` is not
  end;
  log := log || array['every table in public has row level security', 'none without', coalesce((select string_agg(relname, ', ') from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity), 'none without')];
  log := log || array['the pretend players are gone', '0', (select count(*)::text from auth.users where id in (a, b))];
  for i in 1 .. array_length(log, 1) / 3 loop
    what := log[i * 3 - 2]; expected := log[i * 3 - 1]; got := log[i * 3]; result := case when got = expected then 'ok' else 'WRONG' end;
    return next;
  end loop;
end $$;

select * from pg_temp.check_saves();
