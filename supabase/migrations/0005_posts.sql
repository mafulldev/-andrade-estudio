-- Estúdio de Posts (Fase 2, produto 4), plano mensal: contas de negócios e
-- os calendários gerados. Autorizado pelo dono em 17/12/2026 ("Pode criar").
-- Só cria tabelas novas: nada em leads, eventos, atendente, orçamento ou
-- avalia é alterado.
--
-- Segurança: RLS ligado e NENHUMA política para anônimos. Toda escrita passa
-- pelo servidor (service role). O dono logado só lê a própria conta e os
-- próprios calendários.

create table public.posts_contas (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  perfil jsonb check (perfil is null or (jsonb_typeof(perfil) = 'object' and octet_length(perfil::text) <= 4000)),
  status text not null default 'teste'
    check (status in ('teste', 'ativo', 'pausado', 'cancelado')),
  assinatura_id text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.posts_calendarios (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.posts_contas (id) on delete cascade,
  mes text not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  fonte text not null check (fonte in ('ia', 'regras')),
  posts jsonb not null check (jsonb_typeof(posts) = 'array' and octet_length(posts::text) <= 120000),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index posts_calendarios_conta_idx
  on public.posts_calendarios (conta_id, criado_em desc);

-- atualizado_em automático
create or replace function public.posts_tocar_atualizado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger posts_contas_atualizado
  before update on public.posts_contas
  for each row execute function public.posts_tocar_atualizado();

create trigger posts_calendarios_atualizado
  before update on public.posts_calendarios
  for each row execute function public.posts_tocar_atualizado();

revoke all on function public.posts_tocar_atualizado() from public, anon, authenticated;

-- RLS
alter table public.posts_contas enable row level security;
alter table public.posts_calendarios enable row level security;

create policy "dono lê a própria conta"
  on public.posts_contas for select to authenticated
  using (dono_id = (select auth.uid()));

create policy "dono lê os próprios calendários"
  on public.posts_calendarios for select to authenticated
  using (exists (
    select 1 from public.posts_contas c
    where c.id = conta_id and c.dono_id = (select auth.uid())
  ));

-- Escrita só pelo servidor.
revoke insert, update, delete on public.posts_contas, public.posts_calendarios
  from anon, authenticated;
-- Visitante anônimo não tem nenhum acesso.
revoke all on public.posts_contas, public.posts_calendarios from anon;
