-- Avalia Aqui (Fase 2, produto 5), plano completo: contas de negócios e as
-- respostas dos clientes (nota, escolha e recado privado opcional).
-- Autorizado pelo dono em 17/12/2026. Só cria tabelas novas: nada em leads,
-- eventos, atendente ou orçamento é alterado.
--
-- Regra do Google (Confirmado 17/12): todo cliente recebe o mesmo convite
-- para o Google, qualquer que seja a nota. O recado privado é opcional.
--
-- Segurança: RLS ligado e NENHUMA política para anônimos. Toda escrita passa
-- pelo servidor (service role). A página pública do negócio (/a/<slug>) é
-- servida pelo servidor. O dono logado só lê a própria conta e as próprias
-- respostas.

create table public.avalia_contas (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  nome text check (char_length(nome) <= 60),
  slug text unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  link_google text check (char_length(link_google) <= 500 and link_google ~ '^https://'),
  status text not null default 'teste'
    check (status in ('teste', 'ativo', 'pausado', 'cancelado')),
  assinatura_id text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.avalia_respostas (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.avalia_contas (id) on delete cascade,
  nota smallint not null check (nota between 1 and 5),
  foi_ao_google boolean not null default false,
  recado text check (char_length(recado) between 1 and 500),
  contato text check (char_length(contato) <= 120),
  lido boolean not null default false,
  avisado_em timestamptz,
  criado_em timestamptz not null default now()
);

create index avalia_respostas_conta_idx
  on public.avalia_respostas (conta_id, criado_em desc);

-- atualizado_em automático
create or replace function public.avalia_tocar_atualizado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger avalia_contas_atualizado
  before update on public.avalia_contas
  for each row execute function public.avalia_tocar_atualizado();

revoke all on function public.avalia_tocar_atualizado() from public, anon, authenticated;

-- RLS
alter table public.avalia_contas enable row level security;
alter table public.avalia_respostas enable row level security;

create policy "dono lê a própria conta"
  on public.avalia_contas for select to authenticated
  using (dono_id = (select auth.uid()));

create policy "dono lê as próprias respostas"
  on public.avalia_respostas for select to authenticated
  using (exists (
    select 1 from public.avalia_contas c
    where c.id = conta_id and c.dono_id = (select auth.uid())
  ));

-- Escrita só pelo servidor.
revoke insert, update, delete on public.avalia_contas, public.avalia_respostas
  from anon, authenticated;
-- Visitante anônimo não tem nenhum acesso.
revoke all on public.avalia_contas, public.avalia_respostas from anon;
