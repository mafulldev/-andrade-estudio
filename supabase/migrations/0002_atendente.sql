-- Atendente com IA (Fase 2, produto 2): negócios assinantes, contatos que o
-- atendente captura e uso mensal para limitar custo de IA por plano.
-- Autorizado pelo dono em 16/12/2026. Só cria tabelas novas: nada em leads
-- ou eventos é alterado.
--
-- Segurança: RLS ligado em tudo e NENHUMA política para anônimos. O servidor
-- usa a service role (lib/supabase.ts). O dono logado (Supabase Auth) só lê
-- o próprio negócio, os próprios contatos e o próprio uso.

create table public.atendente_negocios (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  dono_id uuid references auth.users (id) on delete set null,
  dono_email text not null check (position('@' in dono_email) > 1),
  nome text not null check (char_length(nome) between 2 and 60),
  perfil jsonb not null default '{}'::jsonb,
  status text not null default 'teste'
    check (status in ('teste', 'ativo', 'pausado', 'cancelado')),
  limite_ia_mes integer not null default 1500 check (limite_ia_mes >= 0),
  dominios text[] not null default '{}',
  whatsapp_aviso text,
  assinatura_id text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index atendente_negocios_dono_idx on public.atendente_negocios (dono_id);

create table public.atendente_contatos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.atendente_negocios (id) on delete cascade,
  nome text check (char_length(nome) <= 80),
  contato text not null check (char_length(contato) between 5 and 120),
  contato_tipo text not null check (contato_tipo in ('whatsapp', 'email')),
  interesse text check (char_length(interesse) <= 300),
  conversa jsonb,
  status text not null default 'novo'
    check (status in ('novo', 'respondido', 'arquivado')),
  criado_em timestamptz not null default now()
);

create index atendente_contatos_negocio_idx
  on public.atendente_contatos (negocio_id, criado_em desc);

create table public.atendente_uso (
  negocio_id uuid not null references public.atendente_negocios (id) on delete cascade,
  mes date not null,
  mensagens integer not null default 0,
  mensagens_ia integer not null default 0,
  tokens_entrada bigint not null default 0,
  tokens_saida bigint not null default 0,
  primary key (negocio_id, mes)
);

-- atualizado_em automático
create or replace function public.atendente_tocar_atualizado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger atendente_negocios_atualizado
  before update on public.atendente_negocios
  for each row execute function public.atendente_tocar_atualizado();

-- Soma de uso atômica (uma linha por negócio e mês). Só o servidor chama.
create or replace function public.atendente_registrar_uso(
  p_negocio uuid,
  p_ia boolean,
  p_entrada integer,
  p_saida integer
)
returns integer
language sql
set search_path = ''
as $$
  insert into public.atendente_uso as u
    (negocio_id, mes, mensagens, mensagens_ia, tokens_entrada, tokens_saida)
  values (
    p_negocio,
    date_trunc('month', now())::date,
    1,
    case when p_ia then 1 else 0 end,
    greatest(p_entrada, 0),
    greatest(p_saida, 0)
  )
  on conflict (negocio_id, mes) do update set
    mensagens = u.mensagens + 1,
    mensagens_ia = u.mensagens_ia + excluded.mensagens_ia,
    tokens_entrada = u.tokens_entrada + excluded.tokens_entrada,
    tokens_saida = u.tokens_saida + excluded.tokens_saida
  returning mensagens_ia;
$$;

revoke all on function public.atendente_registrar_uso(uuid, boolean, integer, integer)
  from public, anon, authenticated;
revoke all on function public.atendente_tocar_atualizado() from public, anon, authenticated;

-- RLS
alter table public.atendente_negocios enable row level security;
alter table public.atendente_contatos enable row level security;
alter table public.atendente_uso enable row level security;

create policy "dono lê o próprio negócio"
  on public.atendente_negocios for select to authenticated
  using (dono_id = (select auth.uid()));

create policy "dono lê os próprios contatos"
  on public.atendente_contatos for select to authenticated
  using (exists (
    select 1 from public.atendente_negocios n
    where n.id = negocio_id and n.dono_id = (select auth.uid())
  ));

create policy "dono marca os próprios contatos"
  on public.atendente_contatos for update to authenticated
  using (exists (
    select 1 from public.atendente_negocios n
    where n.id = negocio_id and n.dono_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.atendente_negocios n
    where n.id = negocio_id and n.dono_id = (select auth.uid())
  ));

create policy "dono lê o próprio uso"
  on public.atendente_uso for select to authenticated
  using (exists (
    select 1 from public.atendente_negocios n
    where n.id = negocio_id and n.dono_id = (select auth.uid())
  ));

-- O dono só pode mudar o status do contato, nada mais.
revoke update on public.atendente_contatos from authenticated;
grant update (status) on public.atendente_contatos to authenticated;
revoke insert, delete on public.atendente_negocios, public.atendente_contatos, public.atendente_uso
  from anon, authenticated;
revoke update on public.atendente_negocios, public.atendente_uso from anon, authenticated;

-- Defesa extra: visitante anônimo não tem nenhum acesso às tabelas do atendente.
revoke all on public.atendente_negocios, public.atendente_contatos, public.atendente_uso from anon;
