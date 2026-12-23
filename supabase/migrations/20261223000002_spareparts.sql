-- Spare Parts demo, ported from PHP + MySQL. Every visitor works on a private copy
-- of the sample data, so nobody can see or damage another visitor's records.
create schema if not exists spareparts;
revoke all on schema spareparts from public;
grant usage on schema spareparts to authenticated;

create table spareparts.suppliers (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  location text not null check (char_length(btrim(location)) between 2 and 80),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index on spareparts.suppliers (owner_id);

create table spareparts.products (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  price numeric(10, 2) not null check (price >= 0),
  stock integer not null check (stock between 0 and 1000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index on spareparts.products (owner_id);

create table spareparts.product_supplier (
  product_id bigint not null,
  supplier_id bigint not null,
  owner_id uuid not null default auth.uid(),
  primary key (product_id, supplier_id),
  -- Including owner_id makes a link between two visitors' records impossible.
  foreign key (product_id, owner_id) references spareparts.products (id, owner_id) on delete cascade,
  foreign key (supplier_id, owner_id) references spareparts.suppliers (id, owner_id) on delete cascade
);
create index on spareparts.product_supplier (supplier_id);

alter table spareparts.suppliers enable row level security;
alter table spareparts.products enable row level security;
alter table spareparts.product_supplier enable row level security;

create policy "own suppliers" on spareparts.suppliers for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "own products" on spareparts.products for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "own links" on spareparts.product_supplier for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

grant select, delete on spareparts.suppliers, spareparts.products, spareparts.product_supplier to authenticated;
grant insert (name, location, email), update (name, location, email) on spareparts.suppliers to authenticated;
grant insert (name, description, price, stock), update (name, description, price, stock) on spareparts.products to authenticated;
grant insert (product_id, supplier_id) on spareparts.product_supplier to authenticated;

create function spareparts.before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if tg_op = 'INSERT' then
    execute format('select count(*) from spareparts.%I where owner_id = $1', tg_table_name)
      into v_count using new.owner_id;
    if v_count >= 200 then
      raise exception 'This demo holds up to 200 records of each kind.' using errcode = 'P0001';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger before_write before insert or update on spareparts.suppliers
  for each row execute function spareparts.before_write();
create trigger before_write before insert or update on spareparts.products
  for each row execute function spareparts.before_write();

-- Saves a product and its suppliers together, so a failure cannot leave half of it behind.
create function spareparts.save_product(
  p_id bigint, p_name text, p_description text, p_price numeric, p_stock integer, p_suppliers bigint[]
) returns bigint language plpgsql security invoker set search_path = '' as $$
declare v_id bigint := p_id;
begin
  if v_id is null then
    insert into spareparts.products (name, description, price, stock)
      values (btrim(p_name), p_description, p_price, p_stock) returning id into v_id;
  else
    update spareparts.products set name = btrim(p_name), description = p_description,
      price = p_price, stock = p_stock where id = v_id;
    if not found then raise exception 'This product no longer exists.' using errcode = 'P0001'; end if;
    delete from spareparts.product_supplier where product_id = v_id;
  end if;
  insert into spareparts.product_supplier (product_id, supplier_id)
    select v_id, s from (select distinct unnest(p_suppliers) s) x;
  return v_id;
end $$;

-- Gives the visitor a fresh copy of the sample data. Also used by "Reset demo data".
create function spareparts.reset_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_me::text, 0));
  delete from spareparts.products where owner_id = v_me;
  delete from spareparts.suppliers where owner_id = v_me;
  insert into spareparts.suppliers (owner_id, name, location, email) values
    (v_me, 'Ravi Auto Traders', 'Lahore', 'sales@ravi-auto.example'),
    (v_me, 'Clifton Motor Parts', 'Karachi', 'orders@clifton-motor.example'),
    (v_me, 'Margalla Spares', 'Islamabad', 'hello@margalla-spares.example'),
    (v_me, 'Chenab Bearings', 'Faisalabad', 'info@chenab-bearings.example');
  insert into spareparts.products (owner_id, name, description, price, stock) values
    (v_me, 'Brake pad set', 'Front axle, ceramic', 34.50, 42),
    (v_me, 'Oil filter', 'Spin-on, 3/4-16 thread', 6.90, 180),
    (v_me, 'Spark plug', 'Iridium, 14 mm', 9.25, 96),
    (v_me, 'Timing belt', '113 teeth', 27.00, 4),
    (v_me, 'Alternator', '12 V, 90 A, remanufactured', 118.00, 3),
    (v_me, 'Wheel bearing', 'Front hub, sealed', 22.75, 25),
    (v_me, 'Air filter', 'Panel type', 8.40, 0),
    (v_me, 'Headlight bulb', 'H4, 60/55 W', 5.10, 210);
  insert into spareparts.product_supplier (product_id, supplier_id, owner_id)
    select p.id, s.id, v_me from (values
      ('Brake pad set', 'Ravi Auto Traders'), ('Brake pad set', 'Clifton Motor Parts'),
      ('Oil filter', 'Ravi Auto Traders'), ('Spark plug', 'Clifton Motor Parts'),
      ('Timing belt', 'Margalla Spares'), ('Alternator', 'Margalla Spares'),
      ('Wheel bearing', 'Chenab Bearings'), ('Air filter', 'Ravi Auto Traders')) l (p, s)
    join spareparts.products p on p.name = l.p and p.owner_id = v_me
    join spareparts.suppliers s on s.name = l.s and s.owner_id = v_me;
end $$;

revoke execute on all functions in schema spareparts from public, anon, authenticated;
grant execute on function spareparts.save_product(bigint, text, text, numeric, integer, bigint[]),
  spareparts.reset_demo() to authenticated;
