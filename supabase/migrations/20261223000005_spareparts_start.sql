alter table spareparts.products add constraint price_is_a_number check (price <> 'NaN');

-- Make the record limit hold under parallel requests.
create or replace function spareparts.before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
    execute format('select count(*) from spareparts.%I where owner_id = $1', tg_table_name)
      into v_count using new.owner_id;
    if v_count >= 200 then
      raise exception 'This demo holds up to 200 records of each kind.' using errcode = 'P0001';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Remembers who already got the sample data, so a visitor who deletes everything is not
-- given it again, and one whose first request was cut off still gets it.
create table spareparts.started (owner_id uuid primary key references auth.users on delete cascade);
alter table spareparts.started enable row level security;

-- Safe to call on every page load.
create function spareparts.start_demo() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  insert into spareparts.started (owner_id) values (auth.uid()) on conflict do nothing;
  if found then perform spareparts.reset_demo(); end if;
end $$;
revoke execute on function spareparts.start_demo() from public, anon;
grant execute on function spareparts.start_demo() to authenticated;

-- Demo visitors are deleted after a day, with their data. Only anonymous accounts, never real ones.
-- The project is shared by several demos, so each repo schedules the same job under the same name.
create extension if not exists pg_cron;
select cron.schedule('delete-demo-visitors', '17 * * * *',
  $$delete from auth.users where is_anonymous and created_at < now() - interval '24 hours'$$);
