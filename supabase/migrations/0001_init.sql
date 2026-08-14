-- ============================================================================
-- money-tracker: initial schema, RLS, and one-time local->cloud import RPC
--
-- Run this once in the Supabase SQL editor (or via the Supabase CLI) on a
-- fresh project. Safe to re-run: every "create table"/"create policy" is
-- guarded so re-running after a partial failure won't error out on
-- already-created objects.
--
-- Design notes (see the approved migration plan for full rationale):
--   - `id` columns are `text`, not `uuid`. The app's generateId() produces
--     strings like "1786458289399-ji4srsb" - not UUIDs. Using `text` means
--     the SAME id is used locally and remotely, forever, for every record.
--     No id-remapping layer, no local-id/remote-id reconciliation, no class
--     of bugs from getting that translation wrong. The client always
--     supplies the id explicitly on insert.
--   - money columns: numeric(12,2), never float - no rounding drift.
--   - date-only fields: plain `date`, not `timestamptz` - the app already
--     manually parses YYYY-MM-DD strings to dodge timezone bugs; `date`
--     columns keep that exact, zero-conversion behavior server-side.
--   - `month` stays plain text in 'YYYY-MM' format - matches the app
--     exactly, zero mapping code needed on either side.
--   - because `id` is stable and client-supplied, `id` itself is the
--     import's idempotency key (`on conflict (id) do update`) - re-running
--     the import can never create duplicates. No separate legacy_id column
--     needed.
--   - no "transactions" table: a received income instance / paid
--     installment IS the transaction (matches the app's own principle of
--     never storing the same fact twice).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- profiles: one row per user. `migrated_at` gates the one-time import dialog.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  migrated_at timestamptz
);

alter table public.profiles enable row level security;

drop policy if exists "select own profile" on public.profiles;
create policy "select own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- auto-create a profile row on signup, so the migrated_at check always has
-- a row to read without any extra app-side setup step.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- recurring_incomes
-- ----------------------------------------------------------------------------
create table if not exists public.recurring_incomes (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  amount numeric(12,2) not null,
  frequency text not null check (frequency in ('monthly','selected-months')),
  selected_months int[],
  start_date date not null,
  end_date date,
  payment_window text not null check (payment_window in ('first-week','second-week','third-week','fourth-week','specific-day')),
  expected_day int,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.recurring_incomes enable row level security;
drop policy if exists "own rows only" on public.recurring_incomes;
create policy "own rows only" on public.recurring_incomes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- income_instances
-- ----------------------------------------------------------------------------
create table if not exists public.income_instances (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  -- ON DELETE SET NULL, not cascade: deleting a recurring source must NOT
  -- erase historical instances it already generated.
  recurring_income_id text references public.recurring_incomes(id) on delete set null,
  month text not null,
  name text not null,
  expected_amount numeric(12,2) not null,
  expected_date date not null,
  payment_window_label text not null,
  category text,
  status text not null check (status in ('pending','received')),
  received_date date,
  received_amount numeric(12,2),
  payment_method text,
  notes text,
  is_extra boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.income_instances enable row level security;
drop policy if exists "own rows only" on public.income_instances;
create policy "own rows only" on public.income_instances
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists income_instances_user_month_idx on public.income_instances (user_id, month);

-- ----------------------------------------------------------------------------
-- expenses
-- ----------------------------------------------------------------------------
create table if not exists public.expenses (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  category text not null,
  payment_method text not null,
  amount numeric(12,2) not null,
  date date not null,
  month text not null,
  description text,
  created_at timestamptz not null default now()
);

alter table public.expenses enable row level security;
drop policy if exists "own rows only" on public.expenses;
create policy "own rows only" on public.expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists expenses_user_month_idx on public.expenses (user_id, month);

-- ----------------------------------------------------------------------------
-- savings
-- ----------------------------------------------------------------------------
create table if not exists public.savings (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  amount numeric(12,2) not null,
  date date not null,
  month text not null,
  description text,
  created_at timestamptz not null default now()
);

alter table public.savings enable row level security;
drop policy if exists "own rows only" on public.savings;
create policy "own rows only" on public.savings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists savings_user_month_idx on public.savings (user_id, month);

-- ----------------------------------------------------------------------------
-- debts
-- ----------------------------------------------------------------------------
create table if not exists public.debts (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  total_amount numeric(12,2) not null,
  notes text,
  status text not null check (status in ('active','completed')),
  created_at timestamptz not null default now()
);

alter table public.debts enable row level security;
drop policy if exists "own rows only" on public.debts;
create policy "own rows only" on public.debts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- debt_installments
-- ----------------------------------------------------------------------------
create table if not exists public.debt_installments (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  debt_id text not null references public.debts(id) on delete cascade,
  installment_number int not null,
  month text not null,
  due_date date not null,
  amount numeric(12,2) not null,
  status text not null check (status in ('pending','partial','paid')),
  paid_amount numeric(12,2),
  paid_date date,
  payment_method text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.debt_installments enable row level security;
drop policy if exists "own rows only" on public.debt_installments;
create policy "own rows only" on public.debt_installments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists debt_installments_user_debt_idx on public.debt_installments (user_id, debt_id);

-- ============================================================================
-- import_user_data: one-time local -> cloud migration RPC.
--
-- SECURITY INVOKER (the default) - runs as the calling authenticated user,
-- so it is subject to the exact same RLS policies as any normal client
-- call. There is no privilege escalation here: this function can only ever
-- write rows the caller's own `auth.uid()` is already allowed to write.
--
-- Idempotent: every insert upserts on `id` (the app's own stable id, not a
-- server-generated one), so calling this twice with the same payload never
-- creates duplicates - safe to retry.
--
-- Atomic: Postgres functions run inside an implicit transaction. Any
-- exception (e.g. a debt_installment referencing a debtId that doesn't
-- exist, which fails the debt_id foreign key) rolls back everything this
-- call did - never a partial import.
-- ============================================================================
create or replace function public.import_user_data(payload jsonb)
returns jsonb
language plpgsql
security invoker
as $$
declare
  v_user_id uuid := auth.uid();
  rec jsonb;
  n_recurring int := 0;
  n_instances int := 0;
  n_expenses int := 0;
  n_savings int := 0;
  n_debts int := 0;
  n_installments int := 0;
begin
  if v_user_id is null then
    raise exception 'import_user_data: not authenticated';
  end if;

  -- 1. recurring_incomes (no dependencies)
  for rec in select value from jsonb_array_elements(coalesce(payload->'recurringIncomes', '[]'::jsonb))
  loop
    insert into public.recurring_incomes (
      id, user_id, name, amount, frequency, selected_months,
      start_date, end_date, payment_window, expected_day, active, notes, created_at
    ) values (
      rec->>'id',
      v_user_id,
      rec->>'name',
      (rec->>'amount')::numeric,
      rec->>'frequency',
      case when jsonb_typeof(rec->'selectedMonths') = 'array'
        then (select array_agg(x::int) from jsonb_array_elements_text(rec->'selectedMonths') x)
        else null end,
      (rec->>'startDate')::date,
      nullif(rec->>'endDate', '')::date,
      rec->>'paymentWindow',
      nullif(rec->>'expectedDay', '')::int,
      coalesce((rec->>'active')::boolean, true),
      rec->>'notes',
      coalesce(nullif(rec->>'createdAt','')::timestamptz, now())
    )
    on conflict (id) do update set
      name = excluded.name, amount = excluded.amount, frequency = excluded.frequency,
      selected_months = excluded.selected_months, start_date = excluded.start_date,
      end_date = excluded.end_date, payment_window = excluded.payment_window,
      expected_day = excluded.expected_day, active = excluded.active, notes = excluded.notes;
    n_recurring := n_recurring + 1;
  end loop;

  -- 2. debts (no dependencies)
  for rec in select value from jsonb_array_elements(coalesce(payload->'debts', '[]'::jsonb))
  loop
    insert into public.debts (id, user_id, name, total_amount, notes, status, created_at)
    values (
      rec->>'id', v_user_id, rec->>'name', (rec->>'totalAmount')::numeric,
      rec->>'notes', rec->>'status', coalesce(nullif(rec->>'createdAt','')::timestamptz, now())
    )
    on conflict (id) do update set
      name = excluded.name, total_amount = excluded.total_amount,
      notes = excluded.notes, status = excluded.status;
    n_debts := n_debts + 1;
  end loop;

  -- 3. expenses (no dependencies)
  for rec in select value from jsonb_array_elements(coalesce(payload->'expenses', '[]'::jsonb))
  loop
    insert into public.expenses (id, user_id, category, payment_method, amount, date, month, description)
    values (
      rec->>'id', v_user_id, rec->>'category', rec->>'paymentMethod',
      (rec->>'amount')::numeric, (rec->>'date')::date, rec->>'month', rec->>'description'
    )
    on conflict (id) do update set
      category = excluded.category, payment_method = excluded.payment_method,
      amount = excluded.amount, date = excluded.date, month = excluded.month,
      description = excluded.description;
    n_expenses := n_expenses + 1;
  end loop;

  -- 4. savings (no dependencies)
  for rec in select value from jsonb_array_elements(coalesce(payload->'savings', '[]'::jsonb))
  loop
    insert into public.savings (id, user_id, amount, date, month, description)
    values (rec->>'id', v_user_id, (rec->>'amount')::numeric, (rec->>'date')::date, rec->>'month', rec->>'description')
    on conflict (id) do update set
      amount = excluded.amount, date = excluded.date, month = excluded.month,
      description = excluded.description;
    n_savings := n_savings + 1;
  end loop;

  -- 5. income_instances (recurringIncomeId, if present, is already a valid
  --    id from step 1 - no lookup/remapping needed)
  for rec in select value from jsonb_array_elements(coalesce(payload->'incomeInstances', '[]'::jsonb))
  loop
    insert into public.income_instances (
      id, user_id, recurring_income_id, month, name, expected_amount,
      expected_date, payment_window_label, category, status, received_date,
      received_amount, payment_method, notes, is_extra
    ) values (
      rec->>'id',
      v_user_id,
      nullif(rec->>'recurringIncomeId', ''),
      rec->>'month',
      rec->>'name',
      (rec->>'expectedAmount')::numeric,
      (rec->>'expectedDate')::date,
      rec->>'paymentWindowLabel',
      rec->>'category',
      rec->>'status',
      nullif(rec->>'receivedDate', '')::date,
      nullif(rec->>'receivedAmount', '')::numeric,
      rec->>'paymentMethod',
      rec->>'notes',
      coalesce((rec->>'isExtra')::boolean, false)
    )
    on conflict (id) do update set
      recurring_income_id = excluded.recurring_income_id, month = excluded.month,
      name = excluded.name, expected_amount = excluded.expected_amount,
      expected_date = excluded.expected_date, payment_window_label = excluded.payment_window_label,
      category = excluded.category, status = excluded.status, received_date = excluded.received_date,
      received_amount = excluded.received_amount, payment_method = excluded.payment_method,
      notes = excluded.notes, is_extra = excluded.is_extra;
    n_instances := n_instances + 1;
  end loop;

  -- 6. debt_installments (debtId is already a valid id from step 2 - NOT
  --    NULL + FK, so a bad/missing debtId fails the insert and rolls back
  --    the whole import)
  for rec in select value from jsonb_array_elements(coalesce(payload->'installments', '[]'::jsonb))
  loop
    insert into public.debt_installments (
      id, user_id, debt_id, installment_number, month, due_date, amount,
      status, paid_amount, paid_date, payment_method, notes, created_at, updated_at
    ) values (
      rec->>'id',
      v_user_id,
      rec->>'debtId',
      (rec->>'installmentNumber')::int,
      rec->>'month',
      (rec->>'dueDate')::date,
      (rec->>'amount')::numeric,
      rec->>'status',
      nullif(rec->>'paidAmount', '')::numeric,
      nullif(rec->>'paidDate', '')::date,
      rec->>'paymentMethod',
      rec->>'notes',
      coalesce(nullif(rec->>'createdAt','')::timestamptz, now()),
      coalesce(nullif(rec->>'updatedAt','')::timestamptz, now())
    )
    on conflict (id) do update set
      debt_id = excluded.debt_id, installment_number = excluded.installment_number,
      month = excluded.month, due_date = excluded.due_date, amount = excluded.amount,
      status = excluded.status, paid_amount = excluded.paid_amount, paid_date = excluded.paid_date,
      payment_method = excluded.payment_method, notes = excluded.notes, updated_at = excluded.updated_at;
    n_installments := n_installments + 1;
  end loop;

  update public.profiles set migrated_at = now() where id = v_user_id;

  return jsonb_build_object(
    'recurringIncomes', n_recurring,
    'incomeInstances', n_instances,
    'expenses', n_expenses,
    'savings', n_savings,
    'debts', n_debts,
    'installments', n_installments
  );
end;
$$;
