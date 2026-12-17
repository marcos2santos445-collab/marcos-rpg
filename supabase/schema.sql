-- MARCOS RPG — tabela do save na nuvem (17/12/2026).
-- Colar no SQL Editor do projeto marcos-rpg e clicar em Run. Pode rodar de novo sem problema.
--
-- Uma linha por pessoa, com o save inteiro (o mesmo JSON do aparelho).
-- Trava (RLS): cada pessoa só lê e grava a própria linha; quem não entrou não vê nada.

create table if not exists public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  version    integer not null,
  updated_at timestamptz not null default now(),
  device     text,
  -- Limite de tamanho (1 MB) para ninguém encher o banco.
  constraint saves_data_size check (pg_column_size(data) < 1000000)
);

-- A hora da última gravação é sempre a do servidor (os aparelhos comparam por ela).
create or replace function public.saves_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before insert or update on public.saves
  for each row execute function public.saves_touch();

alter table public.saves enable row level security;

-- Só quem entrou na conta acessa, e só a tabela do save.
revoke all on public.saves from anon;
grant select, insert, update, delete on public.saves to authenticated;

drop policy if exists "ler o proprio save" on public.saves;
create policy "ler o proprio save" on public.saves
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "criar o proprio save" on public.saves;
create policy "criar o proprio save" on public.saves
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "atualizar o proprio save" on public.saves;
create policy "atualizar o proprio save" on public.saves
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "apagar o proprio save" on public.saves;
create policy "apagar o proprio save" on public.saves
  for delete to authenticated using ((select auth.uid()) = user_id);
