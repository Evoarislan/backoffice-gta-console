-- BackOffice GTA schema. One seeded demo company per database.
-- Run against a Supabase Postgres database, then: npm run db:seed

create table if not exists companies (
  id text primary key,
  name text not null,
  trade text not null,
  city text not null,
  owner_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists customers (
  id text primary key,
  name text not null,
  contact_name text not null,
  email text not null,
  phone text not null,
  area text not null,
  created_at timestamptz not null default now()
);

create table if not exists invoices (
  id text primary key,
  number text not null unique,
  customer_id text not null references customers (id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0),
  issued_date date not null,
  due_date date not null,
  status text not null check (status in ('draft', 'sent', 'current', 'overdue', 'paid', 'escalated')),
  category text not null check (category in ('install', 'repair', 'maintenance', 'emergency call')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists invoices_status_idx on invoices (status);
create index if not exists invoices_due_date_idx on invoices (due_date);
create index if not exists invoices_customer_idx on invoices (customer_id);

create table if not exists payments (
  id text primary key,
  invoice_id text not null references invoices (id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0),
  paid_date date not null,
  method text not null check (method in ('e-transfer', 'cheque', 'card')),
  created_at timestamptz not null default now()
);

create index if not exists payments_invoice_idx on payments (invoice_id);
create index if not exists payments_paid_date_idx on payments (paid_date);

create table if not exists chase_events (
  id text primary key,
  invoice_id text not null references invoices (id) on delete cascade,
  rung smallint not null check (rung between 1 and 3),
  subject text not null,
  body text not null,
  status text not null check (status in ('drafted', 'approved', 'sent', 'rejected')),
  created_by text not null,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by text
);

create index if not exists chase_events_invoice_idx on chase_events (invoice_id);
create index if not exists chase_events_status_idx on chase_events (status);

create table if not exists jobs (
  id text primary key,
  customer_id text not null references customers (id) on delete cascade,
  title text not null,
  stage text not null check (stage in ('lead', 'quoted', 'scheduled', 'completed', 'invoiced')),
  value numeric(12, 2) not null check (value >= 0),
  scheduled_date date,
  created_at timestamptz not null default now()
);

create index if not exists jobs_stage_idx on jobs (stage);

create table if not exists expenses (
  id text primary key,
  category text not null check (category in ('parts', 'fuel', 'subcontractor', 'insurance', 'software')),
  amount numeric(12, 2) not null check (amount >= 0),
  spent_date date not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id text primary key,
  actor text not null,
  action text not null,
  target_type text not null,
  target_id text not null,
  detail text not null default '',
  happened_at timestamptz not null default now()
);
