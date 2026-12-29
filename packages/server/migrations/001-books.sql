-- The books of several companies. Run by the owner of the database, never by the server, whose own
-- user (mustawfi_app) owns nothing: PostgreSQL skips row-level security for the owner of a table.
--
-- Every key and every reference starts with company_id. A reference is checked without row-level
-- security, so without the company in it one company could point at a row of another.
-- Money, prices, quantities and rates are numeric without a fixed scale, which keeps them exact.

create table companies (
  id uuid primary key,
  name text not null check (name <> '')
);

create table users (
  company_id uuid not null references companies,
  id uuid not null,
  username text not null unique,
  name text not null check (name <> ''),
  password text not null,
  primary key (company_id, id)
);

create table devices (
  company_id uuid not null references companies,
  number integer not null check (number >= 0), -- 0 is the setup of the company, not a real device
  registered_by uuid not null,
  registered_at timestamptz not null default now(),
  primary key (company_id, number),
  foreign key (company_id, registered_by) references users
);

-- Only a hash of the token is kept, so a copy of the database does not let anyone in.
create table sessions (
  token_hash bytea primary key,
  company_id uuid not null,
  user_id uuid not null,
  device integer not null,
  started_at timestamptz not null,
  seen_at timestamptz not null,
  ended_at timestamptz,
  foreign key (company_id, user_id) references users,
  foreign key (company_id, device) references devices
);

create table customers (
  company_id uuid not null,
  id uuid not null,
  name text not null check (name <> ''),
  whatsapp text check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  made_at timestamptz not null,
  user_id uuid not null,
  device integer not null,
  received_at timestamptz not null default now(),
  primary key (company_id, id),
  foreign key (company_id, user_id) references users,
  foreign key (company_id, device) references devices
);

create table items (
  company_id uuid not null,
  id uuid not null,
  name text not null check (name <> ''),
  unit text not null check (unit <> ''),
  price numeric not null check (price > 0),
  currency text not null check (currency in ('SYP', 'USD')),
  made_at timestamptz not null,
  user_id uuid not null,
  device integer not null,
  received_at timestamptz not null default now(),
  primary key (company_id, id),
  foreign key (company_id, user_id) references users,
  foreign key (company_id, device) references devices
);

-- A new rate is a new row, so the history and the author of each one stay.
create table rates (
  company_id uuid not null,
  id uuid not null,
  date date not null,
  rate numeric not null check (rate > 0),
  made_at timestamptz not null,
  -- made_at, corrected by the server if the clock of the device was wrong. The latest rate of a day
  -- is found with it.
  true_time timestamptz not null,
  user_id uuid not null,
  device integer not null,
  received_at timestamptz not null default now(),
  primary key (company_id, id),
  foreign key (company_id, user_id) references users,
  foreign key (company_id, device) references devices
);

-- What was refused because the device had a wrong clock. Sent again with the clock set right, it would
-- look like something that was made on that wrong day and sent late.
create table wrong_clock_refusals (
  company_id uuid not null references companies,
  id uuid not null,
  made_at timestamptz not null,
  primary key (company_id, id, made_at)
);

-- Legal wording changes by circular, so it is dated data. The same for every company.
create table legal_texts (
  key text not null,
  effective_from date not null,
  text text not null check (text <> ''),
  primary key (key, effective_from)
);
insert into legal_texts values ('dollar-warning', '2026-12-16',
  'بحسب تعاميم كانون الأول 2026، البيع داخل سوريا بالليرة حصرًا، والاستيراد والتصدير مستثنيان. يمكنك المتابعة، والمسؤولية على الشركة.');

create table bills (
  company_id uuid not null,
  id uuid not null,
  device integer not null check (device > 0),
  serial integer not null check (serial > 0),
  date date not null,
  customer_id uuid,
  currency text not null check (currency in ('SYP', 'USD')),
  rate numeric check (rate > 0),
  paid_syp numeric not null check (paid_syp >= 0),
  paid_usd numeric not null check (paid_usd >= 0),
  -- These four are in the bill's currency.
  total numeric not null check (total > 0),
  paid numeric not null,
  rounding numeric check (rounding <> 0),
  remainder numeric not null check (remainder >= 0),
  warning_key text generated always as ('dollar-warning') stored,
  warning_from date,
  warning_shown_at timestamptz,
  made_at timestamptz not null,
  true_time timestamptz not null,
  user_id uuid not null,
  received_at timestamptz not null default now(),
  primary key (company_id, id),
  unique (company_id, device, serial),
  foreign key (company_id, device) references devices,
  foreign key (company_id, user_id) references users,
  foreign key (company_id, customer_id) references customers,
  foreign key (warning_key, warning_from) references legal_texts,
  check (total = paid + coalesce(rounding, 0) + remainder),
  check (customer_id is not null or remainder = 0),
  check ((warning_from is null) = (warning_shown_at is null)),
  check (warning_from is not null or (currency = 'SYP' and paid_usd = 0)),
  check (rate is not null or (currency = 'SYP' and paid_usd = 0))
);

create table bill_lines (
  company_id uuid not null,
  bill_id uuid not null,
  position integer not null check (position > 0),
  item_id uuid not null,
  quantity numeric not null check (quantity > 0),
  unit_price numeric not null check (unit_price > 0),
  total numeric not null check (total > 0 and total = round(quantity * unit_price, 2)),
  primary key (company_id, bill_id, position),
  foreign key (company_id, bill_id) references bills,
  foreign key (company_id, item_id) references items
);

-- One row for each cancelled bill, with or without a replacement. The unique bill_id is what makes a
-- second reversal impossible, whatever the program does.
create table reversals (
  company_id uuid not null,
  id uuid not null,
  bill_id uuid not null,
  replacement_id uuid check (replacement_id = id and replacement_id <> bill_id),
  date date not null,
  reason text not null,
  made_at timestamptz not null,
  true_time timestamptz not null,
  user_id uuid not null,
  device integer not null,
  received_at timestamptz not null default now(),
  primary key (company_id, id),
  unique (company_id, bill_id),
  foreign key (company_id, bill_id) references bills,
  foreign key (company_id, replacement_id) references bills (company_id, id),
  foreign key (company_id, user_id) references users,
  foreign key (company_id, device) references devices
);

create table entries (
  company_id uuid not null,
  bill_id uuid not null,
  kind text not null check (kind in ('bill', 'reversal')),
  date date not null,
  primary key (company_id, bill_id, kind),
  foreign key (company_id, bill_id) references bills
);

create table entry_lines (
  company_id uuid not null,
  bill_id uuid not null,
  kind text not null,
  position integer not null check (position > 0),
  account text not null check (account in ('cash-syp', 'cash-usd', 'customers', 'sales', 'rounding')),
  customer_id uuid,
  side text not null check (side in ('debit', 'credit')),
  currency text not null check (currency in ('SYP', 'USD')),
  amount numeric not null check (amount > 0),
  rate numeric not null check (rate > 0),
  base numeric not null check (base = round(amount * rate, 2)),
  primary key (company_id, bill_id, kind, position),
  foreign key (company_id, bill_id, kind) references entries,
  foreign key (company_id, customer_id) references customers,
  check ((account = 'customers') = (customer_id is not null)),
  check (currency <> 'SYP' or rate = 1)
);

-- An entry that does not balance cannot be committed.
create function check_entry_balances() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  lines integer;
  difference numeric;
begin
  select count(*), coalesce(sum(case side when 'debit' then base else -base end), 0) into lines, difference
  from entry_lines
  where company_id = new.company_id and bill_id = new.bill_id and kind = new.kind;
  if lines < 2 or difference <> 0 then
    raise exception 'an entry does not balance' using errcode = 'check_violation';
  end if;
  return null;
end $$;
create constraint trigger entry_balances after insert on entries
  deferrable initially deferred for each row execute function check_entry_balances();
create constraint trigger entry_balances after insert on entry_lines
  deferrable initially deferred for each row execute function check_entry_balances();

-- Posted documents are reversed, never changed or erased, not even by the owner of the tables.
create function refuse_change() returns trigger language plpgsql as $$
begin
  raise exception 'rows of % are never changed or erased', tg_table_name;
end $$;
do $$
declare
  name text;
begin
  foreach name in array array['rates', 'legal_texts', 'bills', 'bill_lines', 'reversals', 'entries', 'entry_lines'] loop
    execute format('create trigger never_changed before update or delete or truncate on %I
      for each statement execute function refuse_change()', name);
  end loop;
end $$;

-- Nor does a posted document grow: its lines and its entry are written in the transaction that writes
-- the document itself. xmin is the transaction that wrote a row. A row written inside a savepoint has
-- an id of its own there, so a bill and its lines must not be split by one.
create function refuse_late_line() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  written xid;
begin
  if tg_table_name = 'entry_lines' then
    select xmin into written from entries where company_id = new.company_id and bill_id = new.bill_id and kind = new.kind;
  elsif tg_table_name = 'entries' and to_jsonb(new) ->> 'kind' = 'reversal' then
    select xmin into written from reversals where company_id = new.company_id and bill_id = new.bill_id;
  else
    select xmin into written from bills where company_id = new.company_id and id = new.bill_id;
  end if;
  if written is distinct from pg_current_xact_id()::xid then
    raise exception 'the document is already posted, or does not exist' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger same_transaction before insert on bill_lines for each row execute function refuse_late_line();
create trigger same_transaction before insert on entries for each row execute function refuse_late_line();
create trigger same_transaction before insert on entry_lines for each row execute function refuse_late_line();

-- What a bill or a reversal must be when it is committed, whatever the program did: the lines add up to
-- the total, the entry says exactly what the bill says, and a reversal is the entry with its sides
-- exchanged. It runs at the end for every row that was written.
create function check_document() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  bill bills;
  complete boolean;
begin
  select * into bill from bills
  where company_id = new.company_id and id = (to_jsonb(new) ->> case tg_table_name when 'bills' then 'id' else 'bill_id' end)::uuid;

  if tg_table_name = 'reversals' or to_jsonb(new) ->> 'kind' = 'reversal' then
    select exists (
        select from entries e join reversals r using (company_id, bill_id, date)
        where e.company_id = bill.company_id and e.bill_id = bill.id and e.kind = 'reversal')
      and not exists (
        select from (select * from entry_lines where company_id = bill.company_id and bill_id = bill.id and kind = 'bill') a
        full join (select * from entry_lines where company_id = bill.company_id and bill_id = bill.id and kind = 'reversal') b using (position)
        where (a.account, a.customer_id, a.currency, a.amount, a.rate, a.base) is distinct from (b.account, b.customer_id, b.currency, b.amount, b.rate, b.base)
          or a.side is not distinct from b.side)
    into complete;
  else
    select exists (
        select from entries where company_id = bill.company_id and bill_id = bill.id and kind = 'bill' and date = bill.date)
      and bill.total = (select sum(total) from bill_lines where company_id = bill.company_id and bill_id = bill.id)
      and not exists (
        select from (values
          ('cash-syp', 'SYP', bill.paid_syp),
          ('cash-usd', 'USD', bill.paid_usd),
          ('customers', bill.currency, bill.remainder),
          ('sales', bill.currency, -bill.total),
          ('rounding', bill.currency, coalesce(bill.rounding, 0))) as expected (account, currency, amount)
        full join (
          select account, currency, sum(case side when 'debit' then amount else -amount end) as amount
          from entry_lines where company_id = bill.company_id and bill_id = bill.id and kind = 'bill'
          group by account, currency) as written using (account, currency)
        where coalesce(expected.amount, 0) <> coalesce(written.amount, 0)
          -- What conversion left over on a dollar bill. That it is the right amount follows from the balance.
          and not (bill.currency = 'USD' and account = 'rounding' and currency = 'SYP'))
      and not exists (
        select from entry_lines where company_id = bill.company_id and bill_id = bill.id and kind = 'bill'
          and (currency = 'USD' and rate is distinct from bill.rate or account = 'customers' and customer_id is distinct from bill.customer_id))
    into complete;
  end if;
  if complete is not true then
    raise exception 'the document is incomplete or contradicts itself' using errcode = 'check_violation';
  end if;
  return null;
end $$;
create constraint trigger complete after insert on bills
  deferrable initially deferred for each row execute function check_document();
create constraint trigger complete after insert on bill_lines
  deferrable initially deferred for each row execute function check_document();
create constraint trigger complete after insert on reversals
  deferrable initially deferred for each row execute function check_document();
create constraint trigger complete after insert on entry_lines
  deferrable initially deferred for each row execute function check_document();

-- Company separation, the second layer. The server names the company at the start of each
-- transaction; without a name nothing is visible.
create function current_company() returns uuid language sql stable
  return nullif(current_setting('mustawfi.company', true), '')::uuid;
alter table companies enable row level security;
create policy own_company on companies using (id = current_company());
do $$
declare
  name text;
begin
  foreach name in array array['users', 'devices', 'sessions', 'customers', 'items', 'rates', 'bills', 'bill_lines',
                              'reversals', 'entries', 'entry_lines', 'wrong_clock_refusals'] loop
    execute format('alter table %I enable row level security', name);
    execute format('create policy own_company on %I using (company_id = current_company())', name);
  end loop;
end $$;

-- At sign-in the company is not known yet, so these two look across companies, one exact match each.
-- known_device: a device on which this same user has signed in before, shown by one of its tokens.
create function find_user(wanted text, tokens bytea[]) returns table (company_id uuid, user_id uuid, password text, known_device text)
language sql stable security definer set search_path = public, pg_temp as
  $$ select u.company_id, u.id, u.password,
       (select u.company_id || ' ' || max(s.device) from sessions s where s.token_hash = any (tokens) and s.company_id = u.company_id and s.user_id = u.id
        having count(*) > 0)
     from users u where u.username = wanted $$;
-- It notes at most once an hour that a session is in use.
create function find_session(wanted bytea, at timestamptz) returns table (company_id uuid, user_id uuid, device integer)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  found sessions;
begin
  select * into found from sessions s where s.token_hash = wanted and s.ended_at is null
    and s.seen_at > at - interval '30 days' and s.started_at > at - interval '180 days';
  if found.token_hash is null then
    return;
  end if;
  if found.seen_at < at - interval '1 hour' then
    update sessions s set seen_at = at where s.token_hash = wanted;
  end if;
  return query select found.company_id, found.user_id, found.device;
end $$;
-- Finds the device of this company to which the first known token belongs, and ends all its sessions.
create function end_sessions(tokens bytea[], company uuid, at timestamptz) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  found_device integer;
begin
  select s.device into found_device from sessions s where s.token_hash = any (tokens) and s.company_id = company
    order by array_position(tokens, s.token_hash) limit 1;
  update sessions s set ended_at = at where s.company_id = company and s.device = found_device and s.ended_at is null;
  return found_device;
end $$;
revoke execute on function find_user, find_session, end_sessions from public;
grant execute on function find_user, find_session, end_sessions to mustawfi_app;

-- The server can add and read. It has no right to update or delete anything; only the two functions
-- above change a session.
grant select on companies, devices, customers, items, rates, legal_texts, bills, bill_lines, reversals, entries, entry_lines,
  wrong_clock_refusals to mustawfi_app;
grant select (company_id, id, username, name) on users to mustawfi_app;
grant insert on devices, sessions, customers, items, rates, bills, bill_lines, reversals, entries, entry_lines, wrong_clock_refusals to mustawfi_app;
