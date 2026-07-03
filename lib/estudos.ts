// Conteúdo das páginas de estudo de caso (/conceitos/[slug]) dos sistemas.
// Fonte única: página de estudo, OG por slug, sitemap e prefill do
// diagnóstico derivam daqui. O tipo amarra o prefill aos literais do motor.
// Honestidade: são estudos EXPLORATÓRIOS sobre demos funcionais, nunca
// clientes reais; todo número carrega a data em que foi medido (medidoEm).

import type { Segmento, Objetivo, Funcionalidade } from "./motor";

export type Estudo = {
  slug: string;
  tituloSeo: string;
  descricaoSeo: string;
  problema: { titulo: string; paragrafos: string[] };
  provas: { rotulo: string; texto: string }[];
  decisoes: { titulo: string; texto: string }[];
  numeros: { rotulo: string; valor: string; medidoEm: string }[];
  prefill: { segmento: Segmento; objetivo: Objetivo; func: Funcionalidade[] };
};

export const ESTUDOS: Record<string, Estudo> = {
  "iris-atendimento": {
    slug: "iris-atendimento",
    tituloSeo: "Central de atendimento com IA sob medida",
    descricaoSeo:
      "ÍRIS: estudo funcional de central de tickets com triagem automática. Intenção, confiança e resposta sugerida em modo determinístico, e IA real opcional rodando 100% no navegador. Use a demonstração.",
    problema: {
      titulo: "Toda mensagem igual, respondida do zero, por uma pessoa só.",
      paragrafos: [
        "Metade do suporte de uma PME é a mesma pergunta com outras palavras: segunda via, onde está meu pedido, como troco de plano. Cada uma respondida à mão custa minutos, e no WhatsApp a fila não espera.",
        "Triagem automática resolve a metade repetitiva: classifica a intenção da mensagem, mede a confiança e sugere a resposta pronta. Acima do limiar, o operador só confirma; abaixo, escala para humano. É assim que centrais modernas dobram a capacidade sem dobrar o time.",
      ],
    },
    provas: [
      {
        rotulo: "Triagem com intenção e confiança",
        texto:
          "Cada ticket chega classificado: intenção detectada, confiança em porcentagem e os três artigos mais próximos da base. Abaixo de 40%, escala para humano.",
      },
      {
        rotulo: "Resposta sugerida de verdade",
        texto:
          "O melhor artigo da base vira resposta pronta no composer com um clique. O envio simula a conversa e marca a primeira resposta.",
      },
      {
        rotulo: "Dois modos, rotulados com honestidade",
        texto:
          "O padrão é um ranqueador determinístico (BM25), nunca chamado de IA. O modo de IA real é opcional: baixa um modelo aberto de 23 MB que roda 100% no seu aparelho, sem enviar nada a servidor.",
      },
      {
        rotulo: "Fila de operação completa",
        texto:
          "Tickets por status, canal e prioridade, com WhatsApp dominante como no Brasil real, KPIs de primeira resposta e taxa de resolução.",
      },
      {
        rotulo: "Fallback que não te deixa na mão",
        texto:
          "Sem rede ou com o download falhando, o sistema volta em silêncio ao modo determinístico. A demonstração inteira funciona offline.",
      },
    ],
    decisoes: [
      {
        titulo: "IA como opt-in consentido",
        texto:
          "Nada baixa sem clique: o botão declara o tamanho e onde roda. É a única exceção ao padrão de zero dependência externa dos 11 sistemas, documentada no próprio código.",
      },
      {
        titulo: "Determinístico por padrão",
        texto:
          "Mesma mensagem, mesma intenção, mesma confiança, sempre. Isso torna a triagem testável por código, e honesta: ranqueamento clássico não é vendido como mágica.",
      },
      {
        titulo: "Um arquivo, dados no navegador",
        texto:
          "Single-file HTML com estado no armazenamento local, recuperação de corrupção e botão de restaurar, como os outros dez sistemas.",
      },
    ],
    numeros: [
      {
        rotulo: "tickets fictícios no seed",
        valor: "70",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "artigos na base de conhecimento",
        valor: "30",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "scripts externos sem consentimento",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "startup",
      objetivo: "sistema",
      func: ["integracoes", "admin"],
    },
  },

  "cobre-cobrancas": {
    slug: "cobre-cobrancas",
    tituloSeo: "Sistema de cobranças sob medida com PIX e boleto",
    descricaoSeo:
      "COBRE: estudo funcional de um sistema de cobranças para PME brasileira. PIX copia e cola, boleto com linha digitável, régua de recuperação e fluxo de caixa. Use a demonstração no navegador.",
    problema: {
      titulo: "Cobrar é fácil. Receber é o problema.",
      paragrafos: [
        "No Brasil, boa parte da inadimplência de uma PME não é má-fé: é boleto vencido esquecido, cartão recusado, PIX que expirou. Quem cobra por planilha e WhatsApp manual perde exatamente os dias em que a recuperação é mais provável, os primeiros.",
        "Um sistema de cobranças de verdade trabalha com régua: lembrete três dias antes, aviso no vencimento, segunda via com multa e juros em D+1, D+3 e D+7. E mostra o que a régua recuperou em reais, porque é isso que o financeiro quer ver.",
      ],
    },
    provas: [
      {
        rotulo: "PIX copia e cola com txid",
        texto:
          "Cada cobrança PIX nasce com QR e payload copia e cola, do jeito que Asaas e Cora fazem. O detalhe mostra o txid e a data de crédito D+0.",
      },
      {
        rotulo: "Boleto com linha digitável",
        texto:
          "Linha digitável formatada em cinco blocos, nosso número e multa de 2% com juros de 1% ao mês calculados sobre o atraso.",
      },
      {
        rotulo: "Régua de recuperação",
        texto:
          "Timeline de eventos por cobrança vencida (D-3, D0, D+1, D+3, D+7) e um cartão que soma quanto a régua recuperou no mês.",
      },
      {
        rotulo: "Baixa com valor líquido",
        texto:
          "Marcar como recebida grava a data de crédito e o valor líquido, descontando a tarifa por cobrança recebida, como no mercado real.",
      },
      {
        rotulo: "Fluxo de caixa 30 dias",
        texto:
          "Gráfico de área com entradas confirmadas contra valores a receber, com a linha de hoje marcada.",
      },
    ],
    decisoes: [
      {
        titulo: "Um arquivo, zero dependência",
        texto:
          "A demonstração inteira é um único HTML com CSS e JavaScript embutidos. Nenhum script externo: os gráficos são SVG desenhados à mão.",
      },
      {
        titulo: "Dados que ficam com você",
        texto:
          "Tudo roda no seu navegador. O que você criar fica no armazenamento local do seu aparelho e um botão restaura a demonstração ao estado original.",
      },
      {
        titulo: "Dados fictícios com jargão real",
        texto:
          "As 90 cobranças do seed usam o vocabulário do nicho: régua, liquidação, tarifa por cobrança recebida, negativação. É assim que se prova domínio da vertical.",
      },
    ],
    numeros: [
      {
        rotulo: "cobranças fictícias no seed",
        valor: "90",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "startup",
      objetivo: "sistema",
      func: ["integracoes", "admin"],
    },
  },

  "cume-cursos": {
    slug: "cume-cursos",
    tituloSeo: "Plataforma de cursos e área de membros sob medida",
    descricaoSeo:
      "CUME: estudo funcional de uma área de membros para quem vende curso. Progresso por aula, liberação programada, quiz, certificado com código verificador e painel do produtor. Use no navegador.",
    problema: {
      titulo: "Vender o curso é metade. A outra metade é o aluno terminar.",
      paragrafos: [
        "A taxa de conclusão típica de curso online fica entre 15% e 30%. Aluno que não conclui não indica, não recompra e pede reembolso dentro da garantia. O produtor que só olha vendas descobre tarde.",
        "Plataformas sérias atacam isso com liberação programada de módulos, progresso visível e um painel que aponta o aluno em risco, aquele sem acesso há mais de 14 dias, antes que ele desista de vez.",
      ],
    },
    provas: [
      {
        rotulo: "Progresso que recalcula ao vivo",
        texto:
          "Marcar uma aula como concluída atualiza a barra do curso na hora. A demo abre com um aluno em 68% de progresso.",
      },
      {
        rotulo: "Drip content por aluno",
        texto:
          "Módulo com cadeado e data de liberação contada a partir da matrícula de cada aluno, não uma data fixa para a turma.",
      },
      {
        rotulo: "Quiz e certificado",
        texto:
          "Prova de conclusão com nota mínima 7 libera o certificado com carga horária e código verificador, no padrão das grandes áreas de membros.",
      },
      {
        rotulo: "Painel do produtor",
        texto:
          "Tabela de matrículas com último acesso e filtro de alunos em risco, a ferramenta de retenção que Hotmart e Memberkit vendem.",
      },
      {
        rotulo: "Duas visões em um toggle",
        texto:
          "Área do aluno e painel do produtor no mesmo sistema, alternados no topo.",
      },
    ],
    decisoes: [
      {
        titulo: "Um arquivo, zero dependência",
        texto:
          "Single-file HTML com CSS e JavaScript embutidos, sem nenhum script de terceiros. Gráficos em SVG feitos à mão.",
      },
      {
        titulo: "Dados que ficam com você",
        texto:
          "O estado vive no armazenamento local do navegador, com recuperação automática se for corrompido e botão de restaurar a demonstração.",
      },
      {
        titulo: "Seed com três cursos reais de PME",
        texto:
          "80 alunos fictícios distribuídos em cursos de gestão financeira, tráfego local e confeitaria: os nichos que de fato compram curso no Brasil.",
      },
    ],
    numeros: [
      {
        rotulo: "matrículas fictícias no seed",
        valor: "80",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "startup",
      objetivo: "sistema",
      func: ["membros", "pagamentos"],
    },
  },

  "farol-logistica": {
    slug: "farol-logistica",
    tituloSeo: "Sistema de logística e rastreamento de entregas sob medida",
    descricaoSeo:
      "FAROL: estudo funcional de um painel last-mile. Rota no mapa, prova de entrega com nome e documento, regra das 3 tentativas e acerto do motorista por km. Use a demonstração no navegador.",
    problema: {
      titulo: "Entrega sem rastreio vira ligação de cliente nervoso.",
      paragrafos: [
        "Quem opera entrega própria (dark kitchen, distribuidora, e-commerce local) vive o mesmo ciclo: romaneio no papel, motorista incomunicável, cliente ligando para saber do pedido e ninguém sabendo responder.",
        "O padrão do mercado é claro: cada parada com status ao vivo, ocorrência com código quando a entrega falha (ausente, recusado, endereço não localizado), reentrega automática em até três tentativas e prova de entrega com nome e documento de quem recebeu.",
      ],
    },
    provas: [
      {
        rotulo: "Mapa com a rota do dia",
        texto:
          "Paradas numeradas sobre o mapa mudam de cor conforme o status: pendente, entregue, insucesso. A operação inteira em uma tela.",
      },
      {
        rotulo: "Prova de entrega (POD)",
        texto:
          "Marcar como entregue pede nome e documento do recebedor e registra o horário, o canhoto digital do last-mile.",
      },
      {
        rotulo: "Regra das 3 tentativas",
        texto:
          "Ocorrência de insucesso agenda reentrega; na terceira falha o pedido vira devolução ao remetente automaticamente, o padrão da Loggi.",
      },
      {
        rotulo: "Timeline de rastreio",
        texto:
          "Cada pedido tem a linha do tempo que o cliente final reconhece: saiu para entrega, tentativa, entregue, com hora.",
      },
      {
        rotulo: "Acerto do motorista",
        texto:
          "Fechamento do romaneio calcula km rodado vezes a taxa por km e mostra o valor do acerto.",
      },
    ],
    decisoes: [
      {
        titulo: "Mapa 100% vetorial",
        texto:
          "O mapa é SVG desenhado no próprio arquivo, sem tile server nem chave de API. Zero custo, zero dependência, e a rota é verificável por código.",
      },
      {
        titulo: "Um arquivo, zero dependência",
        texto:
          "Single-file HTML com estado no armazenamento local do navegador e botão de restaurar a demonstração.",
      },
      {
        titulo: "Romaneio de verdade",
        texto:
          "O seed traz o romaneio de hoje em andamento e o de ontem fechado com acerto calculado, cidades da região de Campinas e códigos de rastreio no formato nacional.",
      },
    ],
    numeros: [
      {
        rotulo: "paradas no romaneio do dia",
        valor: "18",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "servicos",
      objetivo: "sistema",
      func: ["integracoes", "admin"],
    },
  },

  "chave-os": {
    slug: "chave-os",
    tituloSeo: "Sistema de ordens de serviço sob medida para field service",
    descricaoSeo:
      "CHAVE: estudo funcional de OS digital para manutenção e serviços de campo. Checklist que trava a conclusão, assinatura do cliente na tela, peças e mão de obra, garantia de 90 dias. Use no navegador.",
    problema: {
      titulo: "OS no papel some. E com ela a prova do serviço.",
      paragrafos: [
        "Empresa de manutenção, climatização ou elétrica que roda com OS de papel enfrenta sempre o mesmo trio: técnico que esquece foto, cliente que contesta o serviço e faturamento que atrasa porque a OS ficou no bolso de alguém.",
        "O padrão dos sistemas de field service resolve na mecânica: checklist com itens obrigatórios que trava a conclusão, defeito relatado versus defeito constatado, assinatura do cliente na tela e garantia contada a partir da conclusão.",
      ],
    },
    provas: [
      {
        rotulo: "Checklist que trava a conclusão",
        texto:
          "Item obrigatório em branco impede concluir a OS, a mecânica literal do Auvo e do Produttivo. Conforme, não conforme ou N/A, por item.",
      },
      {
        rotulo: "Assinatura desenhada na tela",
        texto:
          "O cliente assina no canvas com nome e documento, e a assinatura fica gravada na OS.",
      },
      {
        rotulo: "Peças e mão de obra",
        texto:
          "Apontamento de peças com quantidade e valor mais horas de trabalho, somando o total da OS na hora.",
      },
      {
        rotulo: "Fluxo de status completo",
        texto:
          "Aberta, agendada, em execução, concluída e faturada, com check-in e check-out registrando o tempo de atendimento.",
      },
      {
        rotulo: "Agenda por técnico",
        texto:
          "A rota do dia de cada um dos quatro técnicos fictícios, agrupada e ordenada.",
      },
    ],
    decisoes: [
      {
        titulo: "Um arquivo, zero dependência",
        texto:
          "Single-file HTML, gráficos SVG à mão e assinatura em canvas nativo. Nenhum script externo.",
      },
      {
        titulo: "Dados que ficam com você",
        texto:
          "Estado no armazenamento local com recuperação automática de corrupção e botão de restaurar a demonstração.",
      },
      {
        titulo: "Garantia de 90 dias como regra",
        texto:
          "A OS concluída carrega o selo de garantia com a data, o detalhe que um gestor de manutenção procura primeiro.",
      },
    ],
    numeros: [
      {
        rotulo: "ordens de serviço no seed",
        valor: "70",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "servicos",
      objetivo: "sistema",
      func: ["agendamento", "admin"],
    },
  },

  "marco-imob": {
    slug: "marco-imob",
    tituloSeo: "Sistema de gestão de vendas para incorporadora sob medida",
    descricaoSeo:
      "MARCO: estudo funcional de espelho de vendas imobiliário. Unidades coloridas por status, reserva com validade em contagem regressiva, proposta e VGV ao vivo. Use a demonstração no navegador.",
    problema: {
      titulo: "Duas reservas na mesma unidade custam uma venda.",
      paragrafos: [
        "Lançamento imobiliário vendido por planilha compartilhada gera o pior cenário possível: dois corretores reservando a mesma unidade, reserva esquecida travando estoque e o gestor sem saber o VGV vendido de verdade.",
        "A tela que resolve isso tem nome no mercado: espelho de vendas. Andares nas linhas, finais nas colunas, célula colorida por status, reserva com validade que expira sozinha e devolve a unidade ao estoque. É a tela-assinatura do CV CRM e do Facilita.",
      ],
    },
    provas: [
      {
        rotulo: "Espelho de vendas ao vivo",
        texto:
          "96 unidades em duas torres, coloridas por status: disponível, reservada, em proposta, vendida, bloqueada e permuta.",
      },
      {
        rotulo: "Reserva que expira sozinha",
        texto:
          "Reserva com validade de 24, 48 ou 72 horas e contagem regressiva na tela. Expirou sem proposta, a unidade volta a disponível automaticamente.",
      },
      {
        rotulo: "Proposta com condição de pagamento",
        texto:
          "Sinal, mensais, balões e financiamento bancário. Aprovada, a unidade vira vendida no espelho na hora.",
      },
      {
        rotulo: "VGV e funil no topo",
        texto:
          "VGV vendido contra VGV total, contagem de disponíveis, reservadas e vendidas, e comissões a pagar com split imobiliária e corretor.",
      },
      {
        rotulo: "Complementar ao site Rivage",
        texto:
          "O portfólio tem o site de luxo que capta o comprador e este sistema que gerencia a venda: a vertical imobiliária coberta de ponta a ponta.",
      },
    ],
    decisoes: [
      {
        titulo: "Um arquivo, zero dependência",
        texto:
          "Single-file HTML com o espelho renderizado por código e gráficos SVG à mão. Nenhum script externo.",
      },
      {
        titulo: "Dados que ficam com você",
        texto:
          "Estado no armazenamento local do navegador, com recuperação de corrupção e botão de restaurar a demonstração.",
      },
      {
        titulo: "Empreendimento fictício verossímil",
        texto:
          "Tabela de preços por andar e tipologia, corretores com CRECI e ranking, e regras de negócio reais: fila de reserva, comissão por marco.",
      },
    ],
    numeros: [
      { rotulo: "unidades no espelho", valor: "96", medidoEm: "2026-07-02" },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: { segmento: "imobiliario", objetivo: "sistema", func: ["admin"] },
  },
  "vetor-analytics": {
    slug: "vetor-analytics",
    tituloSeo: "Painel de métricas SaaS sob medida: MRR, churn e cohort",
    descricaoSeo:
      "VETOR: estudo funcional de analytics de receita recorrente. MRR em cascata, cohort de retenção, inadimplência recuperável com régua de cobrança e LTV/CAC. Use a demonstração no navegador.",
    problema: {
      titulo: "Crescer MRR sem saber de onde ele vem é dirigir no escuro.",
      paragrafos: [
        "Todo SaaS acompanha o MRR, mas o número sozinho esconde o que importa: o crescimento veio de cliente novo ou de expansão? O churn é cancelamento de verdade ou cartão recusado que ninguém foi atrás?",
        "No Brasil essa distinção vale dinheiro: boa parte do churn é inadimplência recuperável, boleto vencido e cartão que falhou. Um painel sério separa as duas coisas e mostra a régua de recuperação em cima dos recuperáveis.",
      ],
    },
    provas: [
      {
        rotulo: "MRR em cascata",
        texto:
          "Waterfall no padrão ChartMogul: novo, expansão, contração e churn somando o MRR do mês, com a identidade conferindo com o KPI.",
      },
      {
        rotulo: "Inadimplência recuperável",
        texto:
          "Painel com valor em reais, dias de atraso e régua D+1 PIX, D+3 e-mail, D+7 suspensão, o fluxo real de cobrança de assinatura.",
      },
      {
        rotulo: "Cohort de retenção",
        texto:
          "Safras de clientes mês a mês com células coloridas por intensidade, para ver se a safra nova retém melhor que a antiga.",
      },
      {
        rotulo: "KPIs que recalculam",
        texto:
          "MRR, variação contra o mês anterior, ARPU e LTV sobre CAC recomputados a cada assinatura criada, editada ou cancelada.",
      },
      {
        rotulo: "Doze meses de história",
        texto:
          "Linha do MRR com área, derivada do próprio estado, nunca desenhada à mão.",
      },
    ],
    decisoes: [
      {
        titulo: "Um arquivo, zero dependência",
        texto:
          "Single-file HTML com todos os gráficos em SVG gerado por código. Nenhuma biblioteca de gráfico, nenhum script externo.",
      },
      {
        titulo: "Dados que ficam com você",
        texto:
          "Estado no armazenamento local do navegador com recuperação de corrupção e botão de restaurar a demonstração.",
      },
      {
        titulo: "Seed determinístico",
        texto:
          "92 assinaturas fictícias geradas por um gerador com semente fixa: os KPIs são estáveis entre visitas, o que torna a demo verificável.",
      },
    ],
    numeros: [
      {
        rotulo: "assinaturas fictícias no seed",
        valor: "92",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "startup",
      objetivo: "sistema",
      func: ["integracoes", "admin"],
    },
  },

  "lastro-estoque": {
    slug: "lastro-estoque",
    tituloSeo: "Sistema de controle de estoque sob medida",
    descricaoSeo:
      "LASTRO: estudo funcional de gestão de estoque para PME. Curva ABC, saldo físico, reservado e disponível, ponto de pedido com fórmula e lista de compra sugerida. Use a demonstração no navegador.",
    problema: {
      titulo: "Ruptura no item A e capital parado no item C.",
      paragrafos: [
        "Quem vende em loja e marketplace ao mesmo tempo conhece o drama dos três saldos: o físico na prateleira, o reservado por pedidos ainda não faturados e o disponível de verdade. Planilha não segura isso.",
        "E a decisão de compra tem fórmula, não achismo: ponto de pedido é a venda média diária vezes o lead time do fornecedor, mais o estoque de segurança. Sistema bom mostra a conta e sugere a lista de compra sozinho.",
      ],
    },
    provas: [
      {
        rotulo: "Três saldos por SKU",
        texto:
          "Físico, reservado e disponível em colunas separadas, como Bling e Tiny fazem, porque é assim que a operação pensa.",
      },
      {
        rotulo: "Curva ABC pintada",
        texto:
          "Classificação por valor de saída direto na tabela: itens A para contagem frequente, itens C candidatos a promoção de queima.",
      },
      {
        rotulo: "Ponto de pedido com a fórmula visível",
        texto:
          "Cada item mostra o cálculo que disparou o alerta de reposição, e a lista de compra sugerida soma o investimento necessário.",
      },
      {
        rotulo: "Custo médio ponderado",
        texto:
          "Entrada de nota recalcula o custo médio; saída de venda baixa o saldo. O valor do estoque a custo é sempre derivado.",
      },
      {
        rotulo: "Alerta de ruptura",
        texto: "Disponível zerado com demanda vira alerta vermelho na lista.",
      },
    ],
    decisoes: [
      {
        titulo: "Tabela em primeiro lugar",
        texto:
          "O arquétipo é tabela densa com painel lateral de detalhe, o formato que um operador de estoque reconhece. No celular, vira cards com os três saldos.",
      },
      {
        titulo: "Um arquivo, zero dependência",
        texto: "Single-file HTML, gráficos SVG à mão, nenhum script externo.",
      },
      {
        titulo: "Seed com 30 dias de movimentação",
        texto:
          "123 SKUs fictícios com cerca de 600 movimentações geradas deterministicamente, o suficiente para giro, cobertura e ABC fazerem sentido.",
      },
    ],
    numeros: [
      {
        rotulo: "SKUs fictícios no seed",
        valor: "123",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "loja",
      objetivo: "sistema",
      func: ["admin", "integracoes"],
    },
  },

  "mare-commerce": {
    slug: "mare-commerce",
    tituloSeo: "Painel administrativo de e-commerce sob medida",
    descricaoSeo:
      "MARÉ: estudo funcional de admin de pedidos. PIX expirando em contagem regressiva, fila de expedição, rastreio no formato dos Correios e timeline por pedido. Use a demonstração no navegador.",
    problema: {
      titulo: "A manhã do lojista é uma fila de expedição.",
      paragrafos: [
        "Quem opera loja virtual vive o ciclo diário: separar o que está pago, imprimir etiqueta, marcar como enviado e avisar o cliente com o rastreio. E vigiar os PIX pendentes, porque QR não pago expira em minutos e devolve o estoque.",
        "O admin certo organiza o dia por status: aguardando pagamento, pago, em separação, enviado, entregue. E trata o ciclo de vida do PIX como ele é no Brasil: com relógio correndo.",
      ],
    },
    provas: [
      {
        rotulo: "PIX com contagem regressiva",
        texto:
          "Pedido aguardando pagamento mostra o tempo restante do QR ao vivo; expirou, vira vencido e o evento entra na timeline.",
      },
      {
        rotulo: "Fila de expedição",
        texto:
          "Aba de prontos para enviar e ação de marcar como enviado que gera rastreio no formato dos Correios e simula o aviso ao cliente.",
      },
      {
        rotulo: "Timeline por pedido",
        texto:
          "Cada mudança de status vira evento com hora: criado, pago, em separação, enviado, entregue.",
      },
      {
        rotulo: "Split-pane de operação",
        texto:
          "Lista à esquerda, detalhe completo à direita, o layout de caixa de entrada que acelera o processamento em série.",
      },
      {
        rotulo: "KPIs de loja",
        texto:
          "Vendas do mês, ticket médio, pedidos aguardando envio e participação do PIX, recalculados do estado.",
      },
    ],
    decisoes: [
      {
        titulo: "Um arquivo, zero dependência",
        texto: "Single-file HTML, gráficos SVG à mão, nenhum script externo.",
      },
      {
        titulo: "Dados que ficam com você",
        texto:
          "Estado no armazenamento local com recuperação de corrupção e botão de restaurar a demonstração.",
      },
      {
        titulo: "Seed com mix realista",
        texto:
          "80 pedidos fictícios de moda e acessórios em 30 dias, PIX dominante como no varejo brasileiro, cidades e CEPs reais.",
      },
    ],
    numeros: [
      {
        rotulo: "pedidos fictícios no seed",
        valor: "80",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "loja",
      objetivo: "vender",
      func: ["pagamentos", "admin", "integracoes"],
    },
  },

  "tracao-crm": {
    slug: "tracao-crm",
    tituloSeo: "CRM de vendas sob medida com pipeline kanban",
    descricaoSeo:
      "TRAÇÃO: estudo funcional de CRM comercial. Kanban arrastável de seis etapas, card esquecido em vermelho, motivo de perda obrigatório e WhatsApp no card. Use a demonstração no navegador.",
    problema: {
      titulo: "O pecado capital de vendas: negociação sem próximo passo.",
      paragrafos: [
        "Time comercial pequeno perde venda por esquecimento, não por concorrência. A proposta foi enviada e ninguém agendou o follow-up; o lead esfriou parado na mesma etapa por duas semanas.",
        "CRM que funciona expõe isso: o card sem tarefa agendada ou parado demais fica vermelho na frente de todo mundo. E quando a negociação morre, o motivo de perda é obrigatório, porque é dele que sai o relatório de objeções.",
      ],
    },
    provas: [
      {
        rotulo: "Kanban arrastável de verdade",
        texto:
          "Seis etapas, do sem contato ao fechamento, com arrastar e soltar nativo e botão de mover acessível por teclado.",
      },
      {
        rotulo: "Card esquecido",
        texto:
          "Oportunidade sem próxima tarefa ou parada há mais de sete dias ganha borda vermelha e etiqueta. O seed abre com 14 delas.",
      },
      {
        rotulo: "Motivo de perda obrigatório",
        texto:
          "Marcar como perdida exige escolher o motivo (preço, concorrente, sem orçamento, sumiu) e alimenta o gráfico de objeções.",
      },
      {
        rotulo: "WhatsApp no card",
        texto:
          "Botão direto para a conversa, porque no Brasil é lá que a venda acontece.",
      },
      {
        rotulo: "Funil e meta",
        texto:
          "Pipeline em reais por etapa, conversão etapa a etapa e fechadas do mês contra a meta.",
      },
    ],
    decisoes: [
      {
        titulo: "Um arquivo, zero dependência",
        texto: "Single-file HTML, gráficos SVG à mão, nenhum script externo.",
      },
      {
        titulo: "Acessibilidade no arrastar",
        texto:
          "Todo movimento de card tem alternativa por botão, então o kanban funciona por teclado e no toque.",
      },
      {
        titulo: "Seed com funil verossímil",
        texto:
          "60 oportunidades fictícias de PMEs, valores de R$ 800 a R$ 45 mil, com ganhas e perdidas no histórico para os relatórios existirem.",
      },
    ],
    numeros: [
      {
        rotulo: "oportunidades fictícias no seed",
        valor: "60",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "servicos",
      objetivo: "sistema",
      func: ["admin", "integracoes"],
    },
  },

  "amparo-clinica": {
    slug: "amparo-clinica",
    tituloSeo: "Sistema de agenda para clínicas sob medida",
    descricaoSeo:
      "AMPARO: estudo funcional de gestão de clínica. Grade semanal colorida por status, confirmação por WhatsApp, convênio e particular, retorno em 30 dias. Use a demonstração no navegador.",
    problema: {
      titulo: "No-show de 20% é um consultório vazio por dia.",
      paragrafos: [
        "Sem confirmação ativa, a taxa de falta em clínica roda entre 20% e 30%. Cada horário vazio é receita perdida que a agenda de papel não recupera.",
        "O fluxo que as clínicas usam é conhecido: véspera com mensagem de confirmação no WhatsApp, resposta vira status verde, silêncio vira vaga de encaixe. E a recepção opera pela cor: confirmado, aguardando, em atendimento, faltou.",
      ],
    },
    provas: [
      {
        rotulo: "Grade semanal colorida",
        texto:
          "Slots de 30 minutos por profissional, cada agendamento com a cor do próprio status. A recepção enxerga o dia de uma olhada.",
      },
      {
        rotulo: "Régua de confirmação",
        texto:
          "Painel de confirmações de amanhã simula o disparo de véspera: respondeu sim vira confirmado, silêncio libera encaixe.",
      },
      {
        rotulo: "Convênio e particular",
        texto:
          "Convênio pede carteirinha; particular mostra o valor. A distinção que toda secretária faz no telefone.",
      },
      {
        rotulo: "Retorno em até 30 dias",
        texto:
          "Consulta atendida gera direito a retorno sem cobrança dentro do prazo, com selo e valor zerado, a regra que toda clínica controla.",
      },
      {
        rotulo: "Fluxo do dia completo",
        texto:
          "Agendado, confirmado, chegou, em atendimento, atendido ou faltou, com KPIs de ocupação e no-show recalculando.",
      },
    ],
    decisoes: [
      {
        titulo: "Calendário em primeiro lugar",
        texto:
          "O arquétipo é a grade, não a tabela: agenda é espaço e cor. No celular vira visão de um dia por vez.",
      },
      {
        titulo: "Um arquivo, zero dependência",
        texto: "Single-file HTML, gráficos SVG à mão, nenhum script externo.",
      },
      {
        titulo: "Seed com duas semanas de agenda",
        texto:
          "103 agendamentos fictícios, três profissionais, convênios verossímeis e no-show na taxa real do mercado.",
      },
    ],
    numeros: [
      {
        rotulo: "agendamentos fictícios no seed",
        valor: "103",
        medidoEm: "2026-07-02",
      },
      { rotulo: "scripts externos", valor: "0", medidoEm: "2026-07-02" },
      {
        rotulo: "erros de console na bateria de testes",
        valor: "0",
        medidoEm: "2026-07-02",
      },
      {
        rotulo: "largura mínima sem estouro",
        valor: "375 px",
        medidoEm: "2026-07-02",
      },
    ],
    prefill: {
      segmento: "saude",
      objetivo: "sistema",
      func: ["agendamento", "admin"],
    },
  },
};
