-- =====================================================================
-- Silkora database for a NEW Supabase project.
-- Supabase Dashboard > SQL Editor > paste this whole file > Run.
-- Then run 02_demo_data.sql the same way.
-- =====================================================================
begin;

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  country text not null default '',
  role text not null default 'traveller' check (role in ('traveller','seller','agency','admin')),
  host_mode boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references public.profiles(id) on delete cascade,
  name text not null,
  phone text not null default '',
  telegram text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.sellers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references public.profiles(id) on delete cascade,
  shop_name text not null,
  location text not null default '',
  phone text not null default '',
  telegram text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.tours (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  title text not null check (length(title) between 1 and 200),
  country text not null,
  days int not null check (days between 1 and 90),
  price_usd numeric(10,2) not null check (price_usd > 0),
  seasons text[] not null default '{}',
  climate text not null default 'moderate' check (climate in ('warm','moderate','cold')),
  family_policy text not null default 'both' check (family_policy in ('both','family','adults')),
  includes text[] not null default '{}',
  image_path text,
  is_published boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  seller_id uuid not null references public.sellers(id) on delete cascade,
  title text not null check (length(title) between 1 and 200),
  price_usd numeric(10,2) not null check (price_usd > 0),
  description text not null default '',
  location text,
  category text not null default 'Other',
  image_path text,
  is_published boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  title text not null,
  category text not null check (category in ('Food','Craft','Culture','Festival','Adventure')),
  est_price_usd numeric(10,2) not null check (est_price_usd > 0),
  hours numeric(4,1) not null check (hours > 0),
  description text not null default '',
  image_path text,
  created_at timestamptz not null default now()
);

create table public.event_interest (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.event_claims (
  event_id uuid primary key references public.events(id) on delete cascade,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  starts_at timestamptz not null,
  price_usd numeric(10,2) not null check (price_usd > 0),
  capacity int not null check (capacity between 1 and 1000),
  phone text not null,
  telegram text not null default '',
  created_at timestamptz not null default now()
);

create table public.hosts (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  owner_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  country text not null,
  city text not null,
  room_type text not null check (room_type in ('private_room','apartment','traditional_house','yurt','cabin','family_guest_room')),
  room_label text not null default '',
  offer text not null default '',
  offer_tags text[] not null default '{}',
  price_per_night numeric(8,2) not null default 0 check (price_per_night between 0 and 50),
  price_note text not null default '',
  availability_text text not null default '',
  months int[] not null default '{}',
  contact_handle text,
  description text,
  condition text,
  facilities text[] not null default '{}',
  requirements text[] not null default '{}',
  requirements_note text,
  max_guests int not null default 2 check (max_guests between 1 and 30),
  languages text,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.host_photos (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts(id) on delete cascade,
  path text not null,
  sort_order int not null default 0
);

create table public.stay_requests (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts(id) on delete cascade,
  traveller_id uuid not null references public.profiles(id) on delete cascade,
  traveller_name text,
  arrival_date date not null,
  nights int not null check (nights between 1 and 365),
  guests int not null check (guests between 1 and 30),
  message text not null default '' check (length(message) <= 2000),
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now()
);

create sequence public.order_no_seq start 10001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('SK-' || nextval('public.order_no_seq')),
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  payee_id uuid references public.profiles(id) on delete set null,
  item_type text not null check (item_type in ('tour','event','product')),
  tour_id uuid references public.tours(id),
  product_id uuid references public.products(id),
  event_id uuid references public.events(id),
  item_title text not null,
  quantity int not null check (quantity between 1 and 8),
  total_usd numeric(10,2) not null,
  platform_fee_usd numeric(10,2) not null,
  payee_amount_usd numeric(10,2) not null,
  status text not null default 'paid' check (status in ('paid','completed','cancelled')),
  created_at timestamptz not null default now()
);

-- Test payments only: never store a full card number or CVV here.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  card_brand text not null default 'Card',
  card_last4 text not null check (card_last4 ~ '^[0-9]{4}$'),
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_path text not null,
  media_type text not null check (media_type in ('image','video')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create table public.photo_room_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_path text,
  media_type text check (media_type in ('image','video')),
  note text,
  created_at timestamptz not null default now()
);

create table public.user_data (
  user_id uuid not null references public.profiles(id) on delete cascade,
  key text not null check (key in ('trip','phrases','history')),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create index on public.tours (agency_id);
create index on public.products (seller_id);
create index on public.host_photos (host_id);
create index on public.stay_requests (host_id);
create index on public.stay_requests (traveller_id);
create index on public.orders (buyer_id);
create index on public.orders (payee_id);
create index on public.orders (event_id);

-- ---------- helper checks (security definer avoids policy recursion) ----------
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

create function public.owns_agency(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.agencies where id = p and owner_id = auth.uid()) $$;

create function public.owns_seller(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.sellers where id = p and owner_id = auth.uid()) $$;

create function public.owns_host(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.hosts where id = p and owner_id = auth.uid()) $$;

-- ---------- sign-up: the browser may ask for seller or agency, never admin ----------
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as
$$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  r text := case when m->>'role' in ('seller','agency') then m->>'role' else 'traveller' end;
  n text := left(coalesce(nullif(trim(m->>'full_name'), ''), split_part(new.email, '@', 1), 'User'), 120);
  c text := left(coalesce(m->>'country', ''), 80);
begin
  insert into public.profiles (id, full_name, email, country, role, host_mode)
  values (new.id, n, coalesce(new.email, ''), c, r, r = 'traveller' and coalesce(m->>'host_mode', '') = 'true');
  if r = 'agency' then insert into public.agencies (owner_id, name) values (new.id, n);
  elsif r = 'seller' then insert into public.sellers (owner_id, shop_name, location) values (new.id, n, c);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- values the browser is not trusted to set ----------
create function public.guard_listing() returns trigger language plpgsql security definer set search_path = '' as
$$
declare ok boolean;
begin
  if auth.uid() is null then return new; end if;      -- SQL editor / seeding
  if tg_table_name = 'tours' then
    select status = 'approved' into ok from public.agencies where id = new.agency_id;
  else
    select status = 'approved' into ok from public.sellers where id = new.seller_id;
  end if;
  new.is_published := new.is_published and coalesce(ok, false);
  new.is_demo := false;
  new.code := null;
  return new;
end $$;
create trigger guard_tour before insert on public.tours for each row execute function public.guard_listing();
create trigger guard_product before insert on public.products for each row execute function public.guard_listing();

create function public.guard_host() returns trigger language plpgsql set search_path = '' as
$$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then new.is_demo := false; new.code := null;
  else new.is_demo := old.is_demo; new.code := old.code; new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
create trigger guard_host before insert or update on public.hosts for each row execute function public.guard_host();

create function public.fill_stay_request() returns trigger language plpgsql security definer set search_path = '' as
$$
begin
  if auth.uid() is null then return new; end if;
  new.status := 'pending';
  new.traveller_name := (select full_name from public.profiles where id = new.traveller_id);
  return new;
end $$;
create trigger fill_stay_request before insert on public.stay_requests for each row execute function public.fill_stay_request();

-- ---------- permissions: nothing for visitors, only what the app needs for members ----------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.profiles, public.agencies, public.sellers, public.tours, public.products, public.events,
  public.hosts, public.host_photos, public.stay_requests, public.orders, public.payments, public.reviews,
  public.stories, public.photo_room_items, public.user_data to authenticated;
grant update (full_name, country, host_mode) on public.profiles to authenticated;
grant update (phone, telegram) on public.agencies to authenticated;
grant update (phone, telegram) on public.sellers to authenticated;
grant insert, delete on public.tours, public.products to authenticated;
grant update (is_published) on public.tours, public.products to authenticated;
grant insert, update, delete on public.hosts to authenticated;
grant insert, delete on public.host_photos to authenticated;
grant insert on public.stay_requests to authenticated;
grant update (status) on public.stay_requests to authenticated;
grant insert, delete on public.stories, public.photo_room_items to authenticated;
grant insert, update on public.user_data to authenticated;

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.agencies enable row level security;
alter table public.sellers enable row level security;
alter table public.tours enable row level security;
alter table public.products enable row level security;
alter table public.events enable row level security;
alter table public.event_interest enable row level security;
alter table public.event_claims enable row level security;
alter table public.hosts enable row level security;
alter table public.host_photos enable row level security;
alter table public.stay_requests enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.stories enable row level security;
alter table public.photo_room_items enable row level security;
alter table public.user_data enable row level security;

create policy read_own on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy edit_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy read on public.agencies for select to authenticated using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy edit_own on public.agencies for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy read on public.sellers for select to authenticated using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy edit_own on public.sellers for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy read on public.tours for select to authenticated using (is_published or public.owns_agency(agency_id) or public.is_admin());
create policy add_own on public.tours for insert to authenticated with check (public.owns_agency(agency_id));
create policy remove on public.tours for delete to authenticated using (public.owns_agency(agency_id) or public.is_admin());
create policy admin_publish on public.tours for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy read on public.products for select to authenticated using (is_published or public.owns_seller(seller_id) or public.is_admin());
create policy add_own on public.products for insert to authenticated with check (public.owns_seller(seller_id));
create policy remove on public.products for delete to authenticated using (public.owns_seller(seller_id) or public.is_admin());
create policy admin_publish on public.products for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy read on public.events for select to authenticated using (true);
-- event_interest and event_claims are reached only through the functions below.

create policy read on public.hosts for select to authenticated using (is_active or owner_id = auth.uid() or public.is_admin());
create policy add_own on public.hosts for insert to authenticated with check (owner_id = auth.uid());
create policy edit_own on public.hosts for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy remove_own on public.hosts for delete to authenticated using (owner_id = auth.uid());
create policy read on public.host_photos for select to authenticated using (exists (select 1 from public.hosts h where h.id = host_id));
create policy add_own on public.host_photos for insert to authenticated with check (public.owns_host(host_id));
create policy remove_own on public.host_photos for delete to authenticated using (public.owns_host(host_id));

create policy read on public.stay_requests for select to authenticated using (traveller_id = auth.uid() or public.owns_host(host_id) or public.is_admin());
create policy add_own on public.stay_requests for insert to authenticated with check (traveller_id = auth.uid());
create policy host_answers on public.stay_requests for update to authenticated using (public.owns_host(host_id)) with check (public.owns_host(host_id));

create policy read on public.orders for select to authenticated using (buyer_id = auth.uid() or payee_id = auth.uid() or public.is_admin());
create policy read on public.payments for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and (o.buyer_id = auth.uid() or public.is_admin())));
create policy read on public.reviews for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));

create policy own on public.stories for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.photo_room_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on public.user_data for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- events ----------
create function public.events_overview()
returns table (id uuid, interest_count int, i_am_interested boolean, claimed boolean, claimed_by_me boolean,
               price_usd numeric, starts_at timestamptz, capacity int, seats_left int)
language sql stable security definer set search_path = '' as
$$
  select e.id,
    (select count(*)::int from public.event_interest i where i.event_id = e.id),
    exists (select 1 from public.event_interest i where i.event_id = e.id and i.user_id = auth.uid()),
    c.event_id is not null,
    coalesce(a.owner_id = auth.uid(), false),
    c.price_usd, c.starts_at, c.capacity,
    case when c.event_id is null then null else greatest(0, c.capacity -
      (select coalesce(sum(o.quantity), 0)::int from public.orders o where o.event_id = e.id and o.status <> 'cancelled')) end
  from public.events e
  left join public.event_claims c on c.event_id = e.id
  left join public.agencies a on a.id = c.agency_id
  where auth.uid() is not null
$$;

create function public.toggle_interest(p_event uuid) returns void language plpgsql security definer set search_path = '' as
$$
begin
  if auth.uid() is null then raise exception 'Please log in.'; end if;
  delete from public.event_interest where event_id = p_event and user_id = auth.uid();
  if not found then insert into public.event_interest (event_id, user_id) values (p_event, auth.uid()); end if;
end $$;

create function public.claim_event(p_event uuid, p_starts timestamptz, p_price numeric, p_cap int, p_phone text, p_tg text)
returns json language plpgsql security definer set search_path = '' as
$$
declare ag uuid; n int;
begin
  select a.id into ag from public.agencies a where a.owner_id = auth.uid() and a.status = 'approved';
  if ag is null then raise exception 'Only an approved agency can organise events.'; end if;
  if p_starts <= now() then raise exception 'Choose a date in the future.'; end if;
  insert into public.event_claims (event_id, agency_id, starts_at, price_usd, capacity, phone, telegram)
  values (p_event, ag, p_starts, p_price, p_cap, left(p_phone, 40), left(coalesce(p_tg, ''), 60))
  on conflict (event_id) do nothing;
  get diagnostics n = row_count;
  return json_build_object('claimed', n = 1);
end $$;

-- ---------- orders (prices always come from the database) ----------
create function public.place_order(p_type text, p_item uuid, p_qty int, p_brand text, p_last4 text)
returns json language plpgsql security definer set search_path = '' as
$$
declare
  price numeric; title text; payee uuid; payee_name text; phone text; tg text;
  cap int; sold int; total numeric; fee numeric; oid uuid; ono text;
begin
  if auth.uid() is null then raise exception 'Please log in.'; end if;
  if p_qty is null or p_qty < 1 or p_qty > 8 then raise exception 'Choose between 1 and 8.'; end if;
  if p_type = 'tour' then
    select t.price_usd, t.title, a.owner_id, a.name, a.phone, a.telegram into price, title, payee, payee_name, phone, tg
    from public.tours t join public.agencies a on a.id = t.agency_id where t.id = p_item and t.is_published;
  elsif p_type = 'product' then
    select p.price_usd, p.title, s.owner_id, s.shop_name, s.phone, s.telegram into price, title, payee, payee_name, phone, tg
    from public.products p join public.sellers s on s.id = p.seller_id where p.id = p_item and p.is_published;
  elsif p_type = 'event' then
    select c.price_usd, e.title, a.owner_id, a.name, c.phone, c.telegram, c.capacity into price, title, payee, payee_name, phone, tg, cap
    from public.event_claims c join public.events e on e.id = c.event_id join public.agencies a on a.id = c.agency_id
    where c.event_id = p_item for update of c;      -- one buyer at a time, so seats cannot be oversold
    if price is not null then
      select coalesce(sum(quantity), 0) into sold from public.orders where event_id = p_item and status <> 'cancelled';
      if sold + p_qty > cap then raise exception 'Not enough seats left.'; end if;
    end if;
  else raise exception 'Unknown item type.';
  end if;
  if price is null then raise exception 'This item is not available.'; end if;
  total := price * p_qty; fee := round(total * 0.10, 2);
  insert into public.orders (buyer_id, payee_id, item_type, tour_id, product_id, event_id, item_title, quantity, total_usd, platform_fee_usd, payee_amount_usd)
  values (auth.uid(), payee, p_type,
          case when p_type = 'tour' then p_item end, case when p_type = 'product' then p_item end, case when p_type = 'event' then p_item end,
          title, p_qty, total, fee, total - fee)
  returning id, order_no into oid, ono;
  insert into public.payments (order_id, card_brand, card_last4) values (oid, left(coalesce(p_brand, 'Card'), 20), p_last4);
  return json_build_object('order_no', ono, 'payee', payee_name, 'phone', phone, 'telegram', tg);
end $$;

create function public.complete_order(p_order uuid) returns void language plpgsql security definer set search_path = '' as
$$
begin
  update public.orders set status = 'completed' where id = p_order and buyer_id = auth.uid() and status = 'paid';
  if not found then raise exception 'Order not found.'; end if;
end $$;

create function public.submit_review(p_order uuid, p_rating int, p_comment text) returns void language plpgsql security definer set search_path = '' as
$$
begin
  if not exists (select 1 from public.orders where id = p_order and buyer_id = auth.uid() and status = 'completed') then
    raise exception 'You can review only your own finished orders.';
  end if;
  insert into public.reviews (order_id, user_id, rating, comment) values (p_order, auth.uid(), p_rating, left(coalesce(p_comment, ''), 2000))
  on conflict (order_id) do update set rating = excluded.rating, comment = excluded.comment;
end $$;

-- ---------- admin ----------
create function public.admin_set_status(p_kind text, p_id uuid, p_status text) returns void language plpgsql security definer set search_path = '' as
$$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_status not in ('pending','approved','rejected') then raise exception 'Unknown status.'; end if;
  if p_kind = 'agency' then
    update public.agencies set status = p_status where id = p_id;
    if not found then raise exception 'Agency not found.'; end if;
    update public.tours set is_published = (p_status = 'approved') where agency_id = p_id;
  elsif p_kind = 'seller' then
    update public.sellers set status = p_status where id = p_id;
    if not found then raise exception 'Shop not found.'; end if;
    update public.products set is_published = (p_status = 'approved') where seller_id = p_id;
  else raise exception 'Unknown account type.';
  end if;
end $$;

create function public.admin_overview() returns json language plpgsql stable security definer set search_path = '' as
$$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'new_users_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'orders', (select count(*) from public.orders where status <> 'cancelled'),
    'revenue', (select coalesce(sum(total_usd), 0) from public.orders where status <> 'cancelled'),
    'platform_fee', (select coalesce(sum(platform_fee_usd), 0) from public.orders where status <> 'cancelled'),
    'payouts_due', (select coalesce(sum(payee_amount_usd), 0) from public.orders where status <> 'cancelled'),
    'avg_rating', (select round(avg(rating), 1) from public.reviews),
    'hosts_real', (select count(*) from public.hosts where is_active and not is_demo),
    'hosts_demo', (select count(*) from public.hosts where is_active and is_demo),
    'daily', (select json_agg(json_build_object('day', to_char(d, 'MM-DD'), 'revenue',
                (select coalesce(sum(total_usd), 0) from public.orders o where o.status <> 'cancelled' and o.created_at::date = d::date)) order by d)
              from generate_series(current_date - 29, current_date, interval '1 day') d),
    'top_items', (select coalesce(json_agg(x), '[]') from (select item_title as title, sum(total_usd) as revenue from public.orders where status <> 'cancelled' group by 1 order by 2 desc limit 5) x),
    'event_demand', (select coalesce(json_agg(x), '[]') from (select e.title, count(i.user_id) as interest_count from public.events e join public.event_interest i on i.event_id = e.id group by e.id, e.title order by 2 desc limit 6) x),
    'users_by_role', (select coalesce(json_object_agg(role, n), '{}') from (select role, count(*) n from public.profiles group by role) x),
    'stay_requests', (select coalesce(json_object_agg(status, n), '{}') from (select status, count(*) n from public.stay_requests group by status) x)
  );
end $$;

-- ---------- partner statistics (always limited to the signed-in partner) ----------
create function public.partner_daily() returns json language sql stable security definer set search_path = '' as
$$
  select json_agg(json_build_object('day', to_char(d, 'MM-DD'), 'earnings',
    (select coalesce(sum(payee_amount_usd), 0) from public.orders o where o.payee_id = auth.uid() and o.status <> 'cancelled' and o.created_at::date = d::date)) order by d)
  from generate_series(current_date - 29, current_date, interval '1 day') d
$$;

create function public.partner_totals() returns table (orders bigint, quantity bigint, earnings numeric, platform_fee numeric, avg_rating numeric, by_item json)
language sql stable security definer set search_path = '' as
$$
  with mine as (select * from public.orders where payee_id = auth.uid() and status <> 'cancelled')
  select (select count(*) from mine), (select coalesce(sum(m.quantity), 0) from mine m),
    (select coalesce(sum(payee_amount_usd), 0) from mine), (select coalesce(sum(m.platform_fee_usd), 0) from mine m),
    (select round(avg(r.rating), 1) from public.reviews r join mine m on m.id = r.order_id),
    (select coalesce(json_agg(x), '[]') from (select item_title as title, sum(payee_amount_usd) as earnings from mine group by 1 order by 2 desc limit 6) x)
$$;

create function public.agency_stats() returns json language sql stable security definer set search_path = '' as
$$
  select json_build_object('orders', t.orders, 'guests', t.quantity, 'earnings', t.earnings, 'platform_fee', t.platform_fee,
    'avg_rating', t.avg_rating, 'by_item', t.by_item, 'daily', public.partner_daily(),
    'tours_published', (select count(*) from public.tours x join public.agencies a on a.id = x.agency_id where a.owner_id = auth.uid() and x.is_published),
    'event_demand', (select coalesce(json_agg(x), '[]') from (
      select e.title,
        (select count(*) from public.event_interest i where i.event_id = e.id) as interest,
        (select coalesce(sum(o.quantity), 0) from public.orders o where o.event_id = e.id and o.payee_id = auth.uid() and o.status <> 'cancelled') as booked,
        coalesce(a.owner_id = auth.uid(), false) as mine
      from public.events e left join public.event_claims c on c.event_id = e.id left join public.agencies a on a.id = c.agency_id
      where c.event_id is not null or exists (select 1 from public.event_interest i where i.event_id = e.id)
      order by 2 desc) x))
  from public.partner_totals() t
$$;

create function public.seller_stats() returns json language sql stable security definer set search_path = '' as
$$
  select json_build_object('orders', t.orders, 'units', t.quantity, 'earnings', t.earnings, 'platform_fee', t.platform_fee,
    'avg_rating', t.avg_rating, 'by_item', t.by_item, 'daily', public.partner_daily(),
    'products_published', (select count(*) from public.products x join public.sellers s on s.id = x.seller_id where s.owner_id = auth.uid() and x.is_published))
  from public.partner_totals() t
$$;

-- visitors cannot call any function; members can call only what the app uses
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin(), public.owns_agency(uuid), public.owns_seller(uuid), public.owns_host(uuid),
  public.events_overview(), public.toggle_interest(uuid), public.claim_event(uuid, timestamptz, numeric, int, text, text),
  public.place_order(text, uuid, int, text, text), public.complete_order(uuid), public.submit_review(uuid, int, text),
  public.admin_set_status(text, uuid, text), public.admin_overview(), public.agency_stats(), public.seller_stats()
  to authenticated;

-- ---------- file storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('tour-images', 'tour-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('host-photos', 'host-photos', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('stories', 'stories', false, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime']),
  ('photo-room', 'photo-room', false, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

-- members write only inside their own folder (the app uploads to "<user id>/file")
create policy silkora_upload on storage.objects for insert to authenticated
  with check (bucket_id in ('tour-images','product-images','host-photos','stories','photo-room') and (storage.foldername(name))[1] = auth.uid()::text);
create policy silkora_read_own on storage.objects for select to authenticated
  using (bucket_id in ('tour-images','product-images','host-photos','stories','photo-room') and (storage.foldername(name))[1] = auth.uid()::text);
create policy silkora_remove_own on storage.objects for delete to authenticated
  using (bucket_id in ('tour-images','product-images','host-photos','stories','photo-room') and (storage.foldername(name))[1] = auth.uid()::text);

commit;
