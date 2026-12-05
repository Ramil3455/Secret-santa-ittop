create table public.participants (
  id bigint generated always as identity primary key,
  name text not null,
  wishlist text default '',
  created_at timestamptz default now()
);

alter table public.participants enable row level security;

create policy "anyone can join"
on public.participants
for insert
to anon
with check (true);

create policy "anyone can see participants"
on public.participants
for select
to anon
using (true);

create policy "admin can delete participants"
on public.participants
for delete
to anon
using (true);