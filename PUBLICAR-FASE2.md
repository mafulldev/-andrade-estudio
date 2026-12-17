# Publicar a Fase 2 (5 produtos), roteiro

Situação em 17/12/2026:
- Código local pronto; autoteste, tsc e build passam.
- Repositório: `github.com/mafulldev/-andrade-estudio`, ramo `main`, igual ao GitHub. As mudanças da Fase 2 ainda não têm commit: 27 arquivos alterados e 372 novos.
- O site no ar (`www.andradestudio.dev.br`) roda na Vercel, numa conta que o conector daqui não enxerga. As variáveis de ambiente de lá precisam ser conferidas por você.
- Banco (Supabase "My Portifolio"): as tabelas do Atendente, Orçamento, Avalia e Posts já existem em produção.
- Verificação de segurança: nenhuma chave nos arquivos; `.env.local` e `/pacotes/fonte/` ficam fora do Git; o maior arquivo novo tem 3,3 MB (zips dos templates, 13 MB no total).

## Ordem segura

1. **Ramo de teste (prévia).** Commit + envio para um ramo novo, por exemplo `fase2-produtos`. A Vercel cria um link de prévia; o site no ar não muda. *(Eu faço, com a sua autorização.)*
2. **Chaves na Vercel** (Settings › Environment Variables), primeiro no ambiente *Preview*, com credenciais de TESTE:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `ANTHROPIC_API_KEY`
   - `MERCADOPAGO_ACCESS_TOKEN` (de teste), `MERCADOPAGO_WEBHOOK_SECRET`
   - `RESEND_API_KEY`, `ADMIN_EMAIL`
   - `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`
   - opcionais: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TURNSTILE_SECRET_KEY`, `DOWNLOAD_SECRET`
3. **Supabase › Authentication › URL Configuration:** acrescentar nas Redirect URLs `https://www.andradestudio.dev.br/orcamento/painel`, `/avalia/painel`, `/posts/painel` (e `/painel` do Atendente, se ainda não estiver), mais o domínio da prévia com `/**`.
4. **Teste na prévia, de ponta a ponta** (cartão e Pix de teste do Mercado Pago):
   - Loja: comprar um template → e-mail com link → download do .zip.
   - Orçamento, Posts, Avalia: entrar por e-mail → usar → assinar → cancelar.
   - Atendente: cadastrar um negócio no `/admin/atendente` → conversar no chat.
5. **Mercado Pago (produção):** webhooks para `https://www.andradestudio.dev.br/api/loja/webhook` e `/api/atendente/webhook`; trocar o token de teste pelo de produção no ambiente *Production* da Vercel.
6. **Vercel Pro** (US$ 20/mês): o plano gratuito não permite uso comercial.
7. **Juntar no `main`** (merge do ramo de teste). A Vercel publica no domínio. *(Só com a sua autorização.)*
8. **Depois de publicar:** abrir as 5 páginas no celular, fazer 1 compra real de valor baixo e estornar, conferir os crons do dia seguinte (lembretes e resumo).

## Desfazer
Se algo der errado depois do passo 7: Vercel › Deployments › escolher o deploy anterior › "Promote to Production" (volta em segundos). O banco não precisa mudar: as tabelas novas não afetam o site antigo.

## Feito em 17/12/2026
- Passo 1 concluído: ramo `fase2-produtos` no GitHub; a prévia da Vercel foi gerada com sucesso.
- Prévia (exige login na Vercel): `https://andrade-estudio-git-fase2-produtos-mafulldev-4783s-projects.vercel.app`
- O site no ar não mudou.
- Atenção: o Git deste computador está configurado como "Seu Nome <seu@email.com>". A Vercel recusa deploys com esse autor. O commit foi corrigido para o mesmo autor dos commits anteriores; para os próximos, configure o seu nome e e-mail no Git.

## Publicação (17/12/2026)
- `main` no GitHub agora contém a Fase 2 (commit `f385b03`).
- A Vercel gerou esse deploy como **Preview**, não como Production: o projeto não promove o `main` sozinho. O último deploy de produção é de 05/07/2026 (`6b26e40`). **Atualização:** depois da promoção manual, os envios seguintes ao `main` passaram a ir direto para Production; não é mais preciso promover.
- Para pôr no ar: abrir https://vercel.com/mafulldev-4783s-projects/andrade-estudio/9Kv5X5YowqTVvPEUY4zteaHX43Bx › menu "…" › **Promote to Production**. Conferir também Settings › Environments › Production › Branch Tracking (deve ser `main`).
