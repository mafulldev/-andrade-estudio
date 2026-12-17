# Guia do template {{NOME}}

Este pacote é um site completo em HTML, CSS e JavaScript, sem servidor e sem
mensalidade. Funciona abrindo os arquivos num navegador e pode ser publicado
de graça.

## O que vem no pacote

- `index.html`: o site que os clientes veem.
- {{PAINEL}}
- `css/`: cores, fontes e espaçamentos.
- `js/`: o funcionamento (agenda, pedidos, painel).
- `js/data.js`: os dados do negócio (serviços, preços, horários, equipe).
- `img/`: as fotos de exemplo.

## 1. Veja funcionando

Dê dois cliques em `index.html`. O site abre no navegador. Teste o fluxo
principal e depois abra o painel para ver o pedido chegando.

## 2. Troque os textos

Abra `index.html` num editor de texto. O gratuito **Visual Studio Code**
(code.visualstudio.com) é o mais fácil. Use Ctrl+F para achar cada texto e
digite o seu no lugar. Mexa só no texto entre as tags, por exemplo
`<h1>Seu texto aqui</h1>`.

Os serviços, preços, horários e nomes da equipe ficam em `js/data.js`. Troque
os valores entre aspas e os números, sem apagar vírgulas e chaves.

## 3. Troque as fotos

Coloque as suas fotos na pasta `img/` **com o mesmo nome** das fotos de
exemplo e o site passa a mostrar as suas. Para usar outro nome, troque também
o nome no `index.html`. Prefira fotos com até 300 KB (o site squoosh.app
reduz de graça).

## 4. Troque as cores

As cores ficam no começo de `css/base.css`, nas linhas que começam com `--`.
Troque o valor de cada cor e salve. Recarregue o navegador para ver.

## 5. Publique de graça

Qualquer serviço de site estático serve. Dois com plano gratuito:

- **Netlify Drop** (app.netlify.com/drop): crie uma conta e arraste a pasta do
  site para a página. Em segundos o site ganha um endereço.
- **Cloudflare Pages** (pages.cloudflare.com): crie um projeto, escolha
  "enviar arquivos" e envie a pasta.

Para usar um domínio próprio (seunegocio.com.br), registre o nome no
registro.br e siga a opção "domínio personalizado" do serviço que escolheu.
Confira os termos do plano gratuito do serviço antes de publicar.

## Importante: o painel é demonstrativo

O painel guarda os dados **só no navegador de quem usa**. Um pedido feito no
celular do cliente não aparece no computador do negócio. Ele serve para mostrar
o fluxo e para uso num único aparelho. Para receber pedidos de verdade em
qualquer lugar, troque o botão final por um link de WhatsApp ou por um
formulário (Formspree e Netlify Forms têm planos gratuitos).

Os endereços, telefones e nomes do exemplo são fictícios: troque todos antes
de publicar.
