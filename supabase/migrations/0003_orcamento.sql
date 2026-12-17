-- Orçamento e Cobrança com Pix (Fase 2, produto 3), plano completo:
-- contas de profissionais e orçamentos com link público de aceite.
-- Autorizado pelo dono em 16/12/2026. Só cria tabelas novas: nada em leads,
-- eventos ou nas tabelas do atendente é alterado.
--
-- Segurança: RLS ligado e NENHUMA política para anônimos. Toda escrita passa
-- pelo servidor (service role, lib/supabase.ts). O link público do cliente
-- (/o/<token>) também é lido pelo servidor, que confere o token. O
-- profissional logado só lê a própria conta e os próprios orçamentos.

create table public.orcamento_contas (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  nome text check (char_length(nome) <= 60),
  cidade text check (char_length(cidade) <= 40),
  chave_pix text check (char_length(chave_pix) <= 80),
  whatsapp text check (char_length(whatsapp) <= 20),
  status text not null default 'teste'
    check (status in ('teste', 'ativo', 'pausado', 'cancelado')),
  assinatura_id text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.orcamento_documentos (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.orcamento_contas (id) on delete cascade,
  numero text not null check (numero ~ '^ORC-[0-9]{4}-[0-9A-F]{4}$'),
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{22,64}$'),
  cliente_nome text check (char_length(cliente_nome) <= 60),
  cliente_contato text check (char_length(cliente_contato) <= 120),
  itens jsonb not null default '[]'::jsonb,
  desconto_centavos integer not null default 0 check (desconto_centavos >= 0),
  total_centavos integer not null check (total_centavos >= 0),
  cobrar_percentual integer not null default 100 check (cobrar_percentual between 0 and 100),
  condicoes text check (char_length(condicoes) <= 400),
  validade date not null,
  vencimento date,
  status text not null default 'enviado'
    check (status in ('enviado', 'aceito', 'recusado', 'pago', 'cancelado')),
  aceito_em timestamptz,
  aceito_nome text check (char_length(aceito_nome) <= 60),
  lembrete_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (conta_id, numero)
);

create index orcamento_documentos_conta_idx
  on public.orcamento_documentos (conta_id, criado_em desc);
create index orcamento_documentos_vencimento_idx
  on public.orcamento_documentos (vencimento)
  where status = 'aceito' and lembrete_em is null;

-- atualizado_em automático
create or replace function public.orcamento_tocar_atualizado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger orcamento_contas_atualizado
  before update on public.orcamento_contas
  for each row execute function public.orcamento_tocar_atualizado();
create trigger orcamento_documentos_atualizado
  before update on public.orcamento_documentos
  for each row execute function public.orcamento_tocar_atualizado();

revoke all on function public.orcamento_tocar_atualizado() from public, anon, authenticated;

-- RLS
alter table public.orcamento_contas enable row level security;
alter table public.orcamento_documentos enable row level security;

create policy "profissional lê a própria conta"
  on public.orcamento_contas for select to authenticated
  using (dono_id = (select auth.uid()));

create policy "profissional lê os próprios orçamentos"
  on public.orcamento_documentos for select to authenticated
  using (exists (
    select 1 from public.orcamento_contas c
    where c.id = conta_id and c.dono_id = (select auth.uid())
  ));

-- Escrita só pelo servidor.
revoke insert, update, delete on public.orcamento_contas, public.orcamento_documentos
  from anon, authenticated;
-- Visitante anônimo não tem nenhum acesso.
revoke all on public.orcamento_contas, public.orcamento_documentos from anon;
