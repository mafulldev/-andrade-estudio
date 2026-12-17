# Guia do template {{NOME}}

Este pacote é um site em Next.js (React). Você edita no computador e publica
como site estático, de graça, sem servidor e sem mensalidade.

## O que vem no pacote

- `app/page.tsx` e `app/layout.tsx`: título da aba, descrição e fontes.
- `components/{{COMPONENTE}}`: todos os textos e seções do site.
- `app/{{SLUG}}.module.css`: cores, fontes e espaçamentos.
- `public/demos/{{SLUG}}/`: as fotos de exemplo.

## 1. Prepare o computador (uma vez só)

1. Instale o **Node.js** versão LTS (nodejs.org).
2. Instale o **Visual Studio Code** (code.visualstudio.com).
3. Descompacte este pacote numa pasta, abra a pasta no VS Code e, no menu
   Terminal > Novo terminal, rode:

```
npm install
npm run dev
```

4. Abra http://localhost:3000 no navegador. Cada arquivo que você salvar
   aparece na hora.

## 2. Troque os textos

Abra `components/{{COMPONENTE}}`. Use Ctrl+F para achar cada texto e digite o
seu no lugar, sem apagar as aspas e as tags ao redor. O título da aba e a
descrição para o Google ficam em `app/page.tsx`.

## 3. Troque as fotos

Coloque as suas fotos em `public/demos/{{SLUG}}/` **com o mesmo nome** das
fotos de exemplo. Prefira fotos com até 300 KB (o site squoosh.app reduz e
converte para .avif de graça).

## 4. Troque as cores

As cores ficam no começo de `app/{{SLUG}}.module.css`, nas linhas que começam
com `--`. Troque o valor e salve.

## 5. Gere o site e publique de graça

No terminal, rode:

```
npm run build
```

O site pronto fica na pasta `out/`. Publique essa pasta num serviço de site
estático com plano gratuito:

- **Netlify Drop** (app.netlify.com/drop): crie uma conta e arraste a pasta
  `out/` para a página.
- **Cloudflare Pages** (pages.cloudflare.com): crie um projeto, escolha
  "enviar arquivos" e envie a pasta `out/`.

Para usar um domínio próprio (seunegocio.com.br), registre o nome no
registro.br e siga a opção "domínio personalizado" do serviço. Confira os
termos do plano gratuito antes de publicar.

## Formulários

O formulário do site mostra a confirmação na tela, mas não envia mensagens
para ninguém. Para receber os contatos, troque o envio por um link de WhatsApp
ou por um serviço de formulário (Formspree e Netlify Forms têm planos
gratuitos).

Os endereços, telefones e nomes do exemplo são fictícios: troque todos antes
de publicar.
