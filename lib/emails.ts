// E-mails transacionais via Resend. HTML simples e sóbrio, tipografia do
// sistema, seguro em clientes claros e escuros. Sem RESEND_API_KEY, todo
// envio é pulado com aviso no log (degradação elegante).
// EXCEÇÃO À REGRA OKLCH: clientes de e-mail (Gmail, Outlook) não suportam
// oklch(); os hex abaixo são conversões fixas dos tokens claros da casa
// (#f4f2ee≈--bg marfim, #1c1a16≈--ink, #d9d4ca≈--line, #6b6557≈--muted,
// #8a6d2f≈--warm).

import { Resend } from "resend";
import { faixaPorExtenso, ROTULO_CAMINHO } from "@/lib/rotulos";
import type { Caminho } from "@/lib/motor";

// Remetente no domínio verificado do estúdio (Resend). As respostas do
// cliente vão para o ADMIN_EMAIL via replyTo, pois o domínio só envia.
const REMETENTE = "ANDRADE, Estúdio digital <contato@andradestudio.dev.br>";

function resend(): Resend | null {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    console.log("[emails] RESEND_API_KEY ausente: envio pulado");
    return null;
  }
  return new Resend(chave);
}

function moldura(conteudo: string): string {
  return `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:0;background:#f4f2ee;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;font-family:Georgia,'Times New Roman',serif;color:#1c1a16;">
    <p style="font-size:12px;letter-spacing:0.35em;margin:0 0 32px;color:#1c1a16;">A N D R A D E</p>
    ${conteudo}
    <hr style="border:none;border-top:1px solid #d9d4ca;margin:36px 0 16px;">
    <p style="font-size:12px;line-height:1.7;color:#6b6557;margin:0;">
      ANDRADE, Estúdio digital. Matheus de Andrade.<br>
      Sumaré, SP. Remoto para o Brasil inteiro.<br>
      <a href="https://wa.me/5519971460099" style="color:#6b6557;">WhatsApp</a> ·
      <a href="mailto:ma.fulldev@gmail.com" style="color:#6b6557;">E-mail</a>
    </p>
  </div>
</body>
</html>`;
}

const estiloTitulo =
  "font-size:22px;font-weight:normal;line-height:1.3;margin:0 0 18px;";
const estiloTexto = "font-size:15px;line-height:1.7;margin:0 0 14px;";
const estiloDestaque =
  "font-size:18px;line-height:1.5;margin:18px 0;padding:16px 18px;border:1px solid #d9d4ca;";

export type DadosEstimativa = {
  para: string;
  nome?: string | null;
  numero: number | null;
  caminho: Caminho;
  faixaMin: number;
  faixaMax: number;
  prazoEstimado: string;
  url: string | null;
};

export async function enviarEstimativaLead(d: DadosEstimativa): Promise<void> {
  const cliente = resend();
  if (!cliente) return;

  const titulo = d.numero
    ? `Sua estimativa ANDRADE Nº ${d.numero}`
    : "Sua estimativa ANDRADE";
  const saudacao = d.nome ? `Olá, ${d.nome.split(" ")[0]}.` : "Olá.";

  const html = moldura(`
    <h1 style="${estiloTitulo}">${titulo}</h1>
    <p style="${estiloTexto}">${saudacao} Obrigado por usar o Diagnóstico do estúdio. Este é o resumo do que foi recomendado para o seu projeto.</p>
    <div style="${estiloDestaque}">
      Caminho: <strong>${ROTULO_CAMINHO[d.caminho]}</strong><br>
      Investimento estimado: <strong>${faixaPorExtenso(d.faixaMin, d.faixaMax)}</strong><br>
      Prazo estimado: <strong>${d.prazoEstimado}</strong>
    </div>
    <p style="${estiloTexto}">Estimativa preliminar. O valor final é definido após análise do briefing, sem compromisso.</p>
    ${
      d.url
        ? `<p style="${estiloTexto}">Sua estimativa tem um endereço permanente: <a href="${d.url}" style="color:#8a6d2f;">${d.url}</a></p>`
        : ""
    }
    <p style="${estiloTexto}">Quando quiser avançar, basta responder este e-mail ou chamar no WhatsApp.</p>
  `);

  const { error } = await cliente.emails.send({
    from: REMETENTE,
    replyTo: process.env.ADMIN_EMAIL,
    to: d.para,
    subject: titulo,
    html,
  });
  if (error) console.log("[emails] falha na estimativa:", error.message);
}

// entrada de usuário nunca entra crua no HTML do e-mail
function escaparHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type DadosPedido = {
  para: string;
  nome?: string | null;
  numero: number | null;
  modelo: string;
  nomeNegocio: string;
};

// Confirmação do pedido de modelo: o cliente escolheu um dos cinco modelos
// e preencheu o briefing expresso. Próximos passos honestos: confirmação no
// WhatsApp (com o PIX do sinal) e prévia em 1 dia útil após a confirmação.
export async function enviarConfirmacaoPedido(d: DadosPedido): Promise<void> {
  const cliente = resend();
  if (!cliente) return;

  const titulo = d.numero
    ? `Pedido recebido, Nº ${d.numero}: modelo ${d.modelo}`
    : `Pedido recebido: modelo ${d.modelo}`;
  const primeiroNome = d.nome ? escaparHtml(d.nome.split(" ")[0]) : null;
  const saudacao = primeiroNome ? `Olá, ${primeiroNome}.` : "Olá.";
  const negocio = escaparHtml(d.nomeNegocio);

  const html = moldura(`
    <h1 style="${estiloTitulo}">${titulo}</h1>
    <p style="${estiloTexto}">${saudacao} Seu pedido do modelo <strong>${d.modelo}</strong> para <strong>${negocio}</strong> chegou aqui no estúdio. O que acontece agora:</p>
    <div style="${estiloDestaque}">
      1. Eu te chamo no seu WhatsApp em horário comercial para confirmar os
      detalhes e enviar os dados do sinal (PIX).<br><br>
      2. Com o sinal e o conteúdo confirmados, você recebe a <strong>prévia
      navegável em até 1 dia útil</strong>.<br><br>
      3. Uma rodada de ajustes inclusa e o site é publicado, com o código e o
      domínio no seu nome.
    </div>
    <p style="${estiloTexto}">Nada é cobrado antes da nossa conversa. Se preferir adiantar, é só responder este e-mail ou chamar no WhatsApp.</p>
  `);

  const { error } = await cliente.emails.send({
    from: REMETENTE,
    replyTo: process.env.ADMIN_EMAIL,
    to: d.para,
    subject: titulo,
    html,
  });
  if (error)
    console.log("[emails] falha na confirmação de pedido:", error.message);
}

export type DadosFollowUp = {
  para: string;
  nome?: string | null;
  numero: number | null;
  url: string | null;
};

// Follow-up único de 48h: curto e educado, sem pressão. Só sai para leads
// com consentimento, e o cron carimba followup_enviado_em para nunca repetir.
export async function enviarFollowUpLead(d: DadosFollowUp): Promise<boolean> {
  const cliente = resend();
  if (!cliente) return false;

  const titulo = d.numero
    ? `Sobre a sua estimativa ANDRADE Nº ${d.numero}`
    : "Sobre a sua estimativa ANDRADE";
  const saudacao = d.nome ? `Olá, ${d.nome.split(" ")[0]}.` : "Olá.";

  const html = moldura(`
    <h1 style="${estiloTitulo}">${titulo}</h1>
    <p style="${estiloTexto}">${saudacao} Há dois dias você recebeu a estimativa do Diagnóstico do estúdio. Passando apenas para perguntar se ficou alguma dúvida sobre caminho, valores ou prazo.</p>
    ${
      d.url
        ? `<p style="${estiloTexto}">A estimativa continua disponível em: <a href="${d.url}" style="color:#8a6d2f;">${d.url}</a></p>`
        : ""
    }
    <p style="${estiloTexto}">Se quiser conversar, é só responder este e-mail ou chamar no WhatsApp. Sem compromisso.</p>
  `);

  const { error } = await cliente.emails.send({
    from: REMETENTE,
    replyTo: process.env.ADMIN_EMAIL,
    to: d.para,
    subject: titulo,
    html,
  });
  if (error) {
    console.log("[emails] falha no follow-up:", error.message);
    return false;
  }
  return true;
}

export type DadosDigest = {
  inicio: string;
  fim: string;
  totais: { leads: number; identificados: number };
  porTemperatura: Record<string, number>;
  porSegmento: [string, number][];
  funil: { abriram?: number; iniciaram: number; concluiram: number; whatsapp: number };
  destaques: { nome: string; faixa: string; temperatura: string }[];
};

// Digest de segunda-feira para o ADMIN_EMAIL: a semana em uma tela.
export async function enviarDigestSemanal(d: DadosDigest): Promise<void> {
  const cliente = resend();
  const destino = process.env.ADMIN_EMAIL;
  if (!cliente || !destino) {
    if (!destino) console.log("[emails] ADMIN_EMAIL ausente: digest pulado");
    return;
  }

  const linhas = (pares: [string, string | number][]) =>
    pares
      .map(
        ([r, v]) =>
          `<tr><td style="padding:6px 0;color:#6b6557;font-size:13px;">${r}</td><td style="padding:6px 0;text-align:right;font-size:14px;"><strong>${v}</strong></td></tr>`,
      )
      .join("");

  const html = moldura(`
    <h1 style="${estiloTitulo}">Digest da semana</h1>
    <p style="${estiloTexto}">Período: ${d.inicio} a ${d.fim}.</p>
    <div style="${estiloDestaque}">
      <table style="width:100%;border-collapse:collapse;">
        ${linhas([
          ["Leads na semana", d.totais.leads],
          ["Identificados", d.totais.identificados],
          ["Quentes", d.porTemperatura.quente ?? 0],
          ["Mornos", d.porTemperatura.morno ?? 0],
          ["Frios", d.porTemperatura.frio ?? 0],
        ])}
      </table>
    </div>
    <p style="${estiloTexto}"><strong>Funil:</strong> ${d.funil.abriram !== undefined ? `${d.funil.abriram} abriram o diagnóstico, ` : ""}${d.funil.iniciaram} começaram a responder, ${d.funil.concluiram} concluíram, ${d.funil.whatsapp} clicaram no WhatsApp.</p>
    ${
      d.porSegmento.length
        ? `<p style="${estiloTexto}"><strong>Por nicho:</strong> ${d.porSegmento
            .map(([seg, n]) => `${seg} (${n})`)
            .join(", ")}.</p>`
        : ""
    }
    ${
      d.destaques.length
        ? `<p style="${estiloTexto}"><strong>Destaques:</strong></p>
           <table style="width:100%;border-collapse:collapse;">
           ${d.destaques
             .map(
               (l) =>
                 `<tr><td style="padding:5px 0;font-size:14px;">${l.nome}</td><td style="padding:5px 0;font-size:13px;color:#6b6557;">${l.faixa}</td><td style="padding:5px 0;text-align:right;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#8a6d2f;">${l.temperatura}</td></tr>`,
             )
             .join("")}
           </table>`
        : `<p style="${estiloTexto}">Semana sem leads novos.</p>`
    }
  `);

  const { error } = await cliente.emails.send({
    from: REMETENTE,
    to: destino,
    subject: `ANDRADE: digest da semana (${d.totais.leads} leads)`,
    html,
  });
  if (error) console.log("[emails] falha no digest:", error.message);
}

export type DadosNotificacaoLead = {
  numero: number | null;
  nome?: string | null;
  contato?: string | null;
  contatoTipo?: string | null;
  segmento: string;
  objetivo: string;
  caminho: Caminho;
  faixaMin: number;
  faixaMax: number;
  temperatura: string;
  score: number;
  urlEstimativa: string | null;
};

export async function enviarNotificacaoInterna(
  d: DadosNotificacaoLead,
): Promise<void> {
  const cliente = resend();
  const destino = process.env.ADMIN_EMAIL;
  if (!cliente || !destino) {
    if (!destino)
      console.log("[emails] ADMIN_EMAIL ausente: notificação pulada");
    return;
  }

  const quem = d.nome || "Lead anônimo";
  const assunto = `Novo lead ${d.temperatura}: ${quem} (${faixaPorExtenso(d.faixaMin, d.faixaMax)})`;

  const html = moldura(`
    <h1 style="${estiloTitulo}">Novo lead no Diagnóstico${d.numero ? ` (Nº ${d.numero})` : ""}</h1>
    <div style="${estiloDestaque}">
      Nome: <strong>${quem}</strong><br>
      Contato: <strong>${d.contato ? `${d.contato} (${d.contatoTipo})` : "não informado"}</strong><br>
      Temperatura: <strong>${d.temperatura}</strong> (score ${d.score})
    </div>
    <p style="${estiloTexto}">
      Segmento: ${d.segmento}<br>
      Objetivo: ${d.objetivo}<br>
      Caminho: ${ROTULO_CAMINHO[d.caminho]}<br>
      Faixa: ${faixaPorExtenso(d.faixaMin, d.faixaMax)}
    </p>
    ${
      d.urlEstimativa
        ? `<p style="${estiloTexto}"><a href="${d.urlEstimativa}" style="color:#8a6d2f;">Abrir estimativa pública</a></p>`
        : ""
    }
  `);

  const { error } = await cliente.emails.send({
    from: REMETENTE,
    to: destino,
    subject: assunto,
    html,
  });
  if (error)
    console.log("[emails] falha na notificação interna:", error.message);
}

// ---------------------------------------------------------------------------
// Orçamento com Pix (plano completo): avisos só para o PROFISSIONAL dono da
// conta. O sistema nunca escreve para o cliente dele (sem spam, LGPD).

export type AvisoOrcamento = {
  para: string;
  tipo: "aceito" | "recusado" | "lembrete";
  numero: string;
  cliente: string | null;
  total: string;
  cobrar: string | null;
  painel: string;
  whatsappTexto?: string;
};

export async function enviarAvisoOrcamento(d: AvisoOrcamento): Promise<boolean> {
  const cliente = resend();
  if (!cliente) return false;
  const quem = d.cliente ? escaparHtml(d.cliente) : "Seu cliente";
  const titulo =
    d.tipo === "aceito"
      ? `${quem} aprovou o orçamento ${d.numero}`
      : d.tipo === "recusado"
        ? `${quem} recusou o orçamento ${d.numero}`
        : `Lembrete: orçamento ${d.numero} aprovado e ainda sem pagamento`;
  const corpo =
    d.tipo === "aceito"
      ? `O orçamento ${d.numero} (${d.total}) foi aprovado.${d.cobrar ? ` O cliente já vê o Pix de ${d.cobrar} na página do orçamento.` : ""} Quando o dinheiro cair, marque como pago no painel.`
      : d.tipo === "recusado"
        ? `O orçamento ${d.numero} (${d.total}) foi recusado pelo cliente. Talvez valha uma conversa para entender o motivo.`
        : `O orçamento ${d.numero} (${d.total}) foi aprovado há alguns dias e ainda não está marcado como pago. Se o Pix já caiu, marque no painel. Se não, mande um lembrete ao cliente.`;
  const botaoWhats = d.whatsappTexto
    ? `<p style="${estiloTexto}"><a href="https://wa.me/?text=${encodeURIComponent(d.whatsappTexto)}" style="color:#8a6d2f;">Enviar lembrete pelo WhatsApp</a></p>`
    : "";
  const html = moldura(`
    <h1 style="${estiloTitulo}">${titulo}</h1>
    <p style="${estiloTexto}">${corpo}</p>
    ${botaoWhats}
    <p style="${estiloTexto}"><a href="${d.painel}" style="color:#8a6d2f;">Abrir o painel de orçamentos</a></p>
  `);
  const assunto = titulo.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const { error } = await cliente.emails.send({ from: REMETENTE, to: d.para, subject: assunto, html });
  if (error) {
    console.log("[emails] falha no aviso de orçamento:", error.message);
    return false;
  }
  return true;
}


// ---------------------------------------------------------------------------
// Avalia Aqui: aviso ao DONO quando um cliente deixa recado privado.

export type AvisoRecado = {
  para: string;
  negocio: string;
  nota: number;
  recado: string;
  contato: string | null;
  painel: string;
};

export async function enviarRecadoAvalia(d: AvisoRecado): Promise<boolean> {
  const cliente = resend();
  if (!cliente) return false;
  const titulo = `Novo recado de cliente (nota ${d.nota}) · ${d.negocio}`;
  const html = moldura(`
    <h1 style="${estiloTitulo}">Um cliente deixou um recado para você</h1>
    <p style="${estiloTexto}">Nota: <strong>${d.nota} de 5</strong></p>
    <p style="${estiloDestaque}">${escaparHtml(d.recado)}</p>
    ${d.contato ? `<p style="${estiloTexto}">Contato deixado pelo cliente: ${escaparHtml(d.contato)}</p>` : `<p style="${estiloTexto}">O cliente não deixou contato.</p>`}
    <p style="${estiloTexto}"><a href="${d.painel}" style="color:#8a6d2f;">Abrir o painel do Avalia Aqui</a></p>
  `);
  const { error } = await cliente.emails.send({ from: REMETENTE, to: d.para, subject: titulo, html });
  if (error) {
    console.log("[emails] falha no aviso de recado:", error.message);
    return false;
  }
  return true;
}

// Loja: entrega do template comprado. Vai só para o e-mail que o próprio
// comprador informou no pedido, depois do pagamento aprovado.

export type EntregaTemplate = {
  para: string;
  nome: string | null;
  produto: string;
  link: string;
  validadeDias: number;
};

export async function enviarEntregaTemplate(d: EntregaTemplate): Promise<boolean> {
  const cliente = resend();
  if (!cliente) return false;
  const titulo = `Seu template ${d.produto} está pronto para baixar`;
  const primeiroNome = d.nome ? escaparHtml(d.nome.split(" ")[0]) : null;
  const html = moldura(`
    <h1 style="${estiloTitulo}">${escaparHtml(titulo)}</h1>
    <p style="${estiloTexto}">${primeiroNome ? `Olá, ${primeiroNome}.` : "Olá."} O pagamento foi aprovado. Obrigado pela compra!</p>
    <p style="${estiloTexto}"><a href="${d.link}" style="color:#8a6d2f;font-weight:600;">Baixar o template ${escaparHtml(d.produto)} (.zip)</a></p>
    <div style="${estiloDestaque}">
      O link vale por <strong>${d.validadeDias} dias</strong>. Baixe e guarde o arquivo no seu computador.<br><br>
      Dentro do pacote está o <strong>GUIA.md</strong>, com o passo a passo para trocar textos, fotos e cores e publicar de graça.
    </div>
    <p style="${estiloTexto}">O link venceu ou deu algum problema? É só responder este e-mail.</p>
  `);
  const { error } = await cliente.emails.send({
    from: REMETENTE,
    replyTo: process.env.ADMIN_EMAIL,
    to: d.para,
    subject: titulo,
    html,
  });
  if (error) {
    console.log("[emails] falha na entrega do template:", error.message);
    return false;
  }
  return true;
}
