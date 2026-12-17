// Gera um link novo de download para um pedido de template (reenvio manual,
// quando o link venceu ou o pagamento foi combinado fora do site).
//   npx tsx --env-file=.env.local scripts/linkDownload.ts <slug-do-template> <id-do-pedido>
// O id do pedido é o id do lead no painel (/admin). O link vale 7 dias.

import { criarTokenDownload, linkDownload, VALIDADE_DIAS } from "../lib/entregaTemplate";

const [slug, pedido] = process.argv.slice(2);
if (!slug || !pedido) {
  console.log("Uso: npx tsx --env-file=.env.local scripts/linkDownload.ts <slug-do-template> <id-do-pedido>");
  process.exit(1);
}
const token = criarTokenDownload(slug, pedido);
if (!token) {
  console.log("Não deu para gerar: confira o slug (ex.: template-brasa), o id do pedido e se SUPABASE_SERVICE_ROLE_KEY ou DOWNLOAD_SECRET está no .env.local.");
  process.exit(1);
}
const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://andradestudio.dev.br";
console.log(`Link (vale ${VALIDADE_DIAS} dias):\n${linkDownload(base, token)}`);
