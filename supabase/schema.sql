-- Run this once in Supabase -> SQL Editor
create table if not exists products        (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists orders          (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists social_posts    (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists community_posts (id text primary key, data jsonb not null, created_at timestamptz default now());
-- The site uses the service-role key on the server only, so keep Row Level Security ON with no public policies.
alter table products enable row level security;
alter table orders enable row level security;
alter table social_posts enable row level security;
alter table community_posts enable row level security;
create table if not exists subscribers     (id text primary key, data jsonb not null, created_at timestamptz default now());
alter table subscribers enable row level security;

-- Public bucket for product photos (uploaded from your phone or copied from Taobao/Pinduoduo)
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict (id) do nothing;

-- Visitor activity (views, searches, add-to-cart, traffic source) for recommendations and the dashboard
create table if not exists events (id text primary key, data jsonb not null, created_at timestamptz default now());
alter table events enable row level security;

-- Business management: cargo batches, expenses, and the log of emails sent to customers
create table if not exists shipments     (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists expenses      (id text primary key, data jsonb not null, created_at timestamptz default now());
create table if not exists notifications (id text primary key, data jsonb not null, created_at timestamptz default now());
alter table shipments enable row level security;
alter table expenses enable row level security;
alter table notifications enable row level security;
