-- Run this once in Supabase: SQL Editor > New query > paste > Run

create table admins (user_id uuid primary key references auth.users on delete cascade);
create table books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  category text not null,
  file_path text not null,
  created_at timestamptz default now()
);

alter table admins enable row level security;
alter table books enable row level security;

create policy "admin reads own row" on admins for select using (auth.uid() = user_id);
create policy "public read books" on books for select using (true);
create policy "admin insert books" on books for insert
  with check (exists (select 1 from admins where user_id = auth.uid()));
create policy "admin delete books" on books for delete
  using (exists (select 1 from admins where user_id = auth.uid()));

insert into storage.buckets (id, name, public) values ('books', 'books', true)
  on conflict (id) do nothing;

create policy "public read files" on storage.objects for select using (bucket_id = 'books');
create policy "admin upload files" on storage.objects for insert
  with check (bucket_id = 'books' and exists (select 1 from admins where user_id = auth.uid()));
create policy "admin delete files" on storage.objects for delete
  using (bucket_id = 'books' and exists (select 1 from admins where user_id = auth.uid()));

-- AFTER you create your admin user (Authentication > Users > Add user),
-- run this with YOUR email:
-- insert into admins (user_id) select id from auth.users where email = 'YOU@example.com';
