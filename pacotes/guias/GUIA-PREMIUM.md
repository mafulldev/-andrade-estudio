# Guia do template {{NOME}}

Este pacote é um site de página única, com animações de alto padrão, feito
em HTML, CSS e JavaScript. Não precisa de servidor nem de mensalidade e pode
ser publicado de graça.

## O que vem no pacote

- `index.html`: o site inteiro. Os textos, as cores e as animações estão neste arquivo.
- `img/`: as fotos de exemplo.
{{IDIOMA}}
## 1. Veja funcionando

Dê dois cliques em `index.html`. O site abre no navegador. As animações usam
bibliotecas carregadas da internet (GSAP e Lenis), então abra com a internet
ligada.

## 2. Troque os textos

Abra `index.html` num editor de texto. O gratuito **Visual Studio Code**
(code.visualstudio.com) é o mais fácil. Use Ctrl+F para achar cada texto e
digite o seu no lugar. Mexa só no texto entre as tags, por exemplo
`<h1>Seu texto aqui</h1>`. Troque também o e-mail e o telefone de contato,
que são de exemplo.

## 3. Troque as fotos

Coloque as suas fotos na pasta `img/` **com o mesmo nome** das fotos de
exemplo e o site passa a mostrar as suas. Para usar outro nome, troque também
o nome no `index.html`. Prefira fotos com até 400 KB (o site squoosh.app
reduz de graça).

## 4. Troque as cores

As cores ficam no começo do `index.html`, dentro de `<style>`, nas linhas que
começam com `--`. Troque o valor de cada cor e salve. Recarregue o navegador
para ver.

## 5. Publique de graça

Qualquer serviço de site estático serve. Dois com plano gratuito:

- **Netlify Drop** (app.netlify.com/drop): crie uma conta e arraste a pasta do
  site para a página. Em segundos o site ganha um endereço.
- **Cloudflare Pages** (pages.cloudflare.com): crie um projeto, escolha
  "enviar arquivos" e envie a pasta.

Depois, ligue o seu domínio (por exemplo, `seunegocio.com.br`) nas
configurações do serviço.

## Precisa de ajuda?

Se preferir que o estúdio personalize e publique para você, responda o
e-mail da compra.
