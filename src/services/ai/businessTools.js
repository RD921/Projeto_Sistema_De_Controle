const pool = require("../../config/db");
const recursos = require("./recursosAria");

// Declaração das ferramentas no formato que a API do Gemini espera.
const toolDeclarations = [
  {
    name: "consultar_estoque",
    description: "Consulta o estoque atual dos produtos cadastrados. Use para responder perguntas sobre estoque baixo, produtos parados, ou nível de estoque de um produto específico.",
    parameters: {
      type: "OBJECT",
      properties: {
        apenas_baixo: { type: "BOOLEAN", description: "Se true, retorna apenas produtos com estoque igual ou abaixo de 10 unidades." },
        nome_produto: { type: "STRING", description: "Filtra por nome do produto (busca parcial). Deixe vazio para listar todos." },
      },
    },
  },
  {
    name: "consultar_pedidos",
    description: "Consulta pedidos da loja, com filtro opcional por status e período. Use para responder sobre volume de vendas, pedidos pendentes, cancelados, etc.",
    parameters: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING", description: "Filtra por status: pendente, pago, cancelado, enviado, finalizado. Deixe vazio para todos." },
        dias: { type: "NUMBER", description: "Considera apenas pedidos dos últimos N dias. Deixe vazio para todo o histórico." },
      },
    },
  },
  {
    name: "consultar_financeiro",
    description: "Consulta o resumo financeiro: receita de pedidos pagos, receita manual, despesas pagas e pendentes, saldo. Use para perguntas sobre faturamento, lucro, despesas ou saúde financeira.",
    parameters: {
      type: "OBJECT",
      properties: {
        dias: { type: "NUMBER", description: "Considera apenas o período dos últimos N dias. Deixe vazio para todo o histórico." },
      },
    },
  },
  {
    name: "consultar_clientes",
    description: "Consulta a base de clientes cadastrados. Use para perguntas sobre quantidade de clientes, clientes recentes, ou buscar um cliente específico pelo nome.",
    parameters: {
      type: "OBJECT",
      properties: {
        nome: { type: "STRING", description: "Filtra por nome do cliente (busca parcial). Deixe vazio para listar todos." },
        apenas_recentes: { type: "BOOLEAN", description: "Se true, retorna apenas clientes cadastrados nos últimos 7 dias." },
      },
    },
  },
  {
    name: "consultar_produtos_mais_vendidos",
    description: "Consulta o ranking de produtos mais vendidos, com base na quantidade vendida em itens de pedido. Use para perguntas sobre quais produtos vendem mais ou menos.",
    parameters: {
      type: "OBJECT",
      properties: {
        limite: { type: "NUMBER", description: "Quantidade de produtos a retornar no ranking. Padrão: 5." },
      },
    },
  },
  {
    name: "consultar_leads",
    description: "Consulta os leads de marketing cadastrados, com filtros opcionais por status e temperatura. Use para perguntas sobre quantidade de leads, leads quentes/mornos/frios, leads qualificados, leads perdidos, etc.",
    parameters: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING", description: "Filtra por status: novo, contactado, engajado, qualificado, oportunidade, cliente, perdido, inativo. Deixe vazio para todos." },
        temperatura: { type: "STRING", description: "Filtra por temperatura: frio, morno, quente. Deixe vazio para todas." },
        limite: { type: "NUMBER", description: "Quantidade maxima de leads a retornar. Padrão: 20." },
      },
    },
  },
  {
    name: "consultar_campanhas",
    description: "Consulta as campanhas de marketing cadastradas, com filtro opcional por status. Use para perguntas sobre campanhas ativas, pausadas, ou o total de campanhas cadastradas.",
    parameters: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING", description: "Filtra por status: rascunho, agendada, ativa, pausada, finalizada, cancelada. Deixe vazio para todas." },
      },
    },
  },
  {
    name: "consultar_historico_score_lead",
    description: "Consulta o historico detalhado de pontuacao (score) de um lead especifico, mostrando cada evento que alterou o score dele e por que. Use quando o usuario perguntar por que um lead tem determinado score ou pedir o historico de um lead pelo id.",
    parameters: {
      type: "OBJECT",
      properties: {
        lead_id: { type: "NUMBER", description: "ID do lead a consultar o historico de score." },
      },
      required: ["lead_id"],
    },
  },
  {
    name: "consultar_evolucao_vendas",
    description: "Consulta a evolucao de vendas (numero de pedidos e receita) agrupada por dia, semana ou mes, dentro de um intervalo de datas especifico. Use quando o usuario perguntar como as vendas evoluiram ao longo do tempo, comparar periodos, ou pedir um relatorio de vendas com datas especificas (diferente de 'ultimos N dias').",
    parameters: {
      type: "OBJECT",
      properties: {
        data_inicio: { type: "STRING", description: "Data inicial no formato AAAA-MM-DD. Deixe vazio para usar os ultimos 30 dias." },
        data_fim: { type: "STRING", description: "Data final no formato AAAA-MM-DD. Deixe vazio para usar hoje." },
        agrupar_por: { type: "STRING", description: "Como agrupar os resultados: 'day', 'week' ou 'month'. Padrao: 'day'." },
      },
    },
  },
  {
    name: "consultar_vendas_por_canal",
    description: "Consulta as vendas separadas por canal/marketplace (loja propria, Mercado Livre, Shopee, etc), com total de pedidos, receita e ticket medio de cada canal. Use quando o usuario perguntar qual canal vende mais, comparar marketplaces, ou pedir desempenho por canal de venda.",
    parameters: {
      type: "OBJECT",
      properties: {
        dias: { type: "NUMBER", description: "Considera apenas os ultimos N dias. Deixe vazio para os ultimos 30 dias (padrao)." },
      },
    },
  },
  {
    name: "consultar_pipeline",
    description: "Consulta o pipeline ATIVO de oportunidades comerciais do modulo CRM (deals em prospeccao, qualificacao, proposta ou negociacao - exclui ganhas e perdidas). Isso e DIFERENTE de leads de marketing: pipeline de CRM sao oportunidades de venda vinculadas a um cliente, ja em negociacao comercial. Use para perguntas sobre quantas oportunidades comerciais estao em aberto, quais deals estao parados em qual estagio, ou o valor total do pipeline de vendas.",
    parameters: {
      type: "OBJECT",
      properties: {
        estagio: { type: "STRING", description: "Filtra por um estagio especifico: prospeccao, qualificacao, proposta ou negociacao. Deixe vazio para ver todos os estagios ativos." },
      },
    },
  },
  {
    name: "consultar_dashboard_crm",
    description: "Consulta o dashboard executivo do modulo CRM: taxa de conversao de OPORTUNIDADES COMERCIAIS (deals ganhos vs perdidos - diferente da taxa de conversao de leads de marketing), receita ganha em vendas fechadas, ciclo medio de venda em dias, contagem de tarefas de follow-up vencidas/pendentes/concluidas, e motivos de perda mais comuns. Use para perguntas sobre desempenho de vendas do time comercial, taxa de fechamento de negocios, ou por que oportunidades estao sendo perdidas.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "consultar_tarefas_vencidas",
    description: "Consulta as tarefas de follow-up do modulo CRM que estao vencidas (prazo passado e ainda nao concluidas), com o cliente e a oportunidade comercial vinculados a cada uma. Use quando o usuario perguntar sobre follow-ups atrasados, tarefas pendentes, agenda comercial, ou o que precisa de atencao urgente no CRM/vendas.",
    parameters: {
      type: "OBJECT",
      properties: {
        limite: { type: "NUMBER", description: "Quantidade maxima de tarefas a retornar. Padrao: 20." },
      },
    },
  },
  {
    name: "consultar_dashboard_logistica",
    description: "Consulta o dashboard geral da logistica: total de envios, taxa de entrega no prazo, quantidade de envios atrasados, frete medio e total, e envios agrupados por status. Use para perguntas sobre como esta a logistica de forma geral.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "consultar_envios",
    description: "Consulta a lista de envios logisticos, com filtro opcional por status (aguardando_separacao, em_separacao, despachado, em_transito, entregue, extraviado, etc). Use para perguntas sobre pedidos especificos em transporte, quantos envios estao em cada estagio, ou detalhes de entregas.",
    parameters: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING", description: "Filtra por um status especifico. Deixe vazio para ver todos os envios recentes." },
      },
    },
  },
  {
    name: "consultar_score_transportadoras",
    description: "Consulta o desempenho real de cada transportadora cadastrada: pontualidade, taxa de ocorrencias (extravio/devolucao/problema), frete medio real cobrado, e um score consolidado de 0 a 100. Use para perguntas sobre qual transportadora e melhor, ou desempenho comparado entre elas.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "consultar_alertas_logisticos",
    description: "Consulta os alertas criticos abertos na logistica: envios atrasados, produtos com estoque critico, e envios extraviados. Use quando o usuario perguntar o que precisa de atencao urgente na logistica, ou quais problemas existem agora.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "consultar_tickets_sac",
    description: "Consulta os tickets de atendimento (SAC) cadastrados, com filtro opcional por status e prioridade. Use para perguntas sobre quantos tickets estao abertos, quais estao pendentes, ou detalhes de um atendimento especifico.",
    parameters: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING", description: "Filtra por status: novo, em_atendimento, aguardando_cliente, aguardando_empresa, resolvido, encerrado, reaberto" },
        prioridade: { type: "STRING", description: "Filtra por prioridade: baixa, normal, alta, urgente" },
      },
    },
  },
  {
    name: "consultar_sla_sac",
    description: "Consulta indicadores de cumprimento de SLA do atendimento (SAC): quantos tickets estao dentro do prazo, proximos do vencimento, ou vencidos, e o percentual geral de cumprimento. Use para perguntas sobre a qualidade do prazo de atendimento.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "consultar_satisfacao_sac",
    description: "Consulta os indicadores de satisfacao do atendimento (SAC): nota media das avaliacoes, quantidade de clientes satisfeitos e insatisfeitos, e taxa de resposta das avaliacoes. Use para perguntas sobre a qualidade percebida do atendimento.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "consultar_motivos_atendimento_sac",
    description: "Consulta os motivos/categorias mais comuns de abertura de tickets no SAC (entrega, pagamento, troca, devolucao, etc), com contagem por categoria. Use para perguntas sobre o principal motivo de contato dos clientes, ou se ha aumento de reclamacoes sobre algum tema especifico.",
    parameters: { type: "OBJECT", properties: {} },
  },

  // --- Ferramentas de AÇÃO (propostas, nunca execução direta) ---
  {
    name: "propor_lancamento_financeiro",
    description: "Cria uma PROPOSTA de lancamento financeiro (receita ou despesa) que fica pendente de confirmacao do usuario com PIN de autorizacao. NAO executa o lancamento — apenas analisa o impacto no saldo e registra a proposta. Use quando o usuario pedir para lancar, registrar ou cadastrar uma receita ou despesa.",
    parameters: {
      type: "OBJECT",
      properties: {
        tipo: { type: "STRING", description: "'receita' ou 'despesa'." },
        descricao: { type: "STRING", description: "Descricao do lancamento." },
        valor: { type: "NUMBER", description: "Valor em reais." },
        data_vencimento: { type: "STRING", description: "Data no formato AAAA-MM-DD." },
        categoria: { type: "STRING", description: "Categoria do lancamento, se informada." },
      },
      required: ["tipo", "descricao", "valor", "data_vencimento"],
    },
  },
  {
    name: "propor_emissao_nota_fiscal",
    description: "Cria uma PROPOSTA de emissao de nota fiscal para um pedido, pendente de confirmacao do usuario com PIN. NAO emite a nota — apenas valida o pedido e registra a proposta. Use quando o usuario pedir para emitir, gerar ou tirar nota fiscal de um pedido.",
    parameters: {
      type: "OBJECT",
      properties: {
        pedido_id: { type: "NUMBER", description: "ID do pedido a faturar." },
      },
      required: ["pedido_id"],
    },
  },
  {
    name: "propor_criacao_automacao",
    description: "Cria uma PROPOSTA de automacao nova, como rascunho pausado, pendente de confirmacao do usuario com PIN. NAO ativa nada. Use quando o usuario descrever uma automacao que quer criar (ex: 'quando estoque baixar de X, me avisar').",
    parameters: {
      type: "OBJECT",
      properties: {
        nome: { type: "STRING", description: "Nome da automacao." },
        gatilho: { type: "STRING", description: "Descricao do gatilho/condicao, em linguagem natural." },
        acao_desejada: { type: "STRING", description: "Descricao da acao que a automacao deve executar, em linguagem natural." },
      },
      required: ["nome", "gatilho", "acao_desejada"],
    },
  },
  {
    name: "marketing_visao_geral",
    description: "Visao geral REAL do marketing no periodo: leads captados, qualificados, conversao, clientes adquiridos, investimento informado, CAC, receita atribuida, ROAS/ROI (cada metrica vem com tipo observado/calculado/atribuido), funil de conversao com gargalo, conversao por canal e desempenho das campanhas. Use para 'como esta meu marketing', 'por que meus leads nao convertem', 'qual canal converte mais'. Se uma metrica vier nula, explique que falta dado (ex: investimento nao informado) em vez de estimar.",
    parameters: { type: "OBJECT", properties: { dias: { type: "NUMBER", description: "Janela em dias (padrao 30)." } } },
  },
  {
    name: "marketing_leads_prioritarios",
    description: "Lista os leads em aberto com maior prioridade, com o MOTIVO de cada um (composicao da pontuacao, dias sem contato) e a proxima acao sugerida. Use para 'quais leads devo atender primeiro' e 'por que este lead e prioridade'.",
    parameters: { type: "OBJECT", properties: { limite: { type: "NUMBER", description: "Quantidade (padrao 10, maximo 50)." } } },
  },
  {
    name: "marketing_oportunidades_recuperacao",
    description: "Oportunidades de recuperacao encontradas agora pelas regras do usuario: leads sem contato, negociacoes e propostas paradas no CRM, clientes inativos, potencial de recompra (estimativa) e pedidos pendentes, com quantidade e valor em jogo.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "marketing_recomendacoes",
    description: "Recomendacoes e alertas de marketing priorizados por impacto, esforco e confianca, cada um com explicacao baseada em numeros reais. Use para 'encontre oportunidades para aumentar minhas vendas'.",
    parameters: { type: "OBJECT", properties: {} },
  },
  {
    name: "marketing_planejar_aquisicao",
    description: "Estima cenarios (conservador/base/otimista) para conquistar N novos clientes, a partir do historico real, e sugere distribuicao de orcamento e experimentos. Se nao houver dados suficientes, devolve o que falta. E uma ESTIMATIVA, nunca garantia: diga isso ao usuario.",
    parameters: { type: "OBJECT", properties: {
      meta_clientes: { type: "NUMBER", description: "Quantos novos clientes o usuario quer." },
      prazo_dias: { type: "NUMBER", description: "Prazo em dias (padrao 90)." },
      orcamento: { type: "NUMBER", description: "Orcamento disponivel em reais, se informado." },
    }, required: ["meta_clientes"] },
  },
  {
    name: "propor_estrategia_marketing",
    description: "Monta um PLANO DE AÇÃO de marketing (etapas, publico, canais, tarefas, metas, indicadores) a partir de um pedido em linguagem natural, usando os dados reais da empresa, e cria uma PROPOSTA pendente de confirmacao com PIN. NAO cria tarefas ate o PIN ser confirmado. Use para 'quero mais clientes', 'recuperar clientes inativos', 'melhorar a conversao', 'plano para conquistar 100 clientes'.",
    parameters: { type: "OBJECT", properties: { pedido: { type: "STRING", description: "O que o usuario quer, nas palavras dele." } }, required: ["pedido"] },
  },
  {
    name: "propor_criacao_campanha",
    description: "Cria uma PROPOSTA de campanha de marketing (sempre como rascunho, sem publicar nem gastar nada), pendente de confirmacao com PIN.",
    parameters: { type: "OBJECT", properties: {
      nome: { type: "STRING" }, objetivo: { type: "STRING" },
      tipo: { type: "STRING", description: "email, sms, whatsapp, push, ads, social ou outro." },
      canal: { type: "STRING" }, etapa_funil: { type: "STRING", description: "aquisicao, nutricao, conversao ou recompra." },
      orcamento: { type: "NUMBER" }, meta_leads: { type: "NUMBER" }, meta_clientes: { type: "NUMBER" }, meta_receita: { type: "NUMBER" },
      data_inicio: { type: "STRING", description: "AAAA-MM-DD" }, data_fim: { type: "STRING", description: "AAAA-MM-DD" },
      conteudo: { type: "STRING", description: "Mensagem/copy sugerida, se houver." },
    }, required: ["nome", "objetivo"] },
  },
  {
    name: "propor_incluir_registro",
    description: "Cria uma PROPOSTA para INCLUIR um registro novo em qualquer setor do sistema. Nada é gravado até o usuário confirmar com o PIN. Recursos e campos (* = obrigatório):\n" + recursos.descreverRecursos("incluir"),
    parameters: { type: "OBJECT", properties: {
      recurso: { type: "STRING", description: "Um dos recursos listados." },
      dados_json: { type: "STRING", description: "Objeto JSON com os campos do recurso. Ex: {\"nome\":\"Camiseta\",\"sku\":\"CAM-01\",\"preco\":59.9}" },
    }, required: ["recurso", "dados_json"] },
  },
  {
    name: "propor_alterar_registro",
    description: "Cria uma PROPOSTA para ALTERAR um registro existente (precisa do id; descubra com uma ferramenta consultar_*). Nada é gravado até o usuário confirmar com o PIN. Não exclui nada. Recursos e campos alteráveis:\n" + recursos.descreverRecursos("alterar"),
    parameters: { type: "OBJECT", properties: {
      recurso: { type: "STRING", description: "Um dos recursos listados." },
      id: { type: "NUMBER", description: "Número (id) do registro." },
      alteracoes_json: { type: "STRING", description: "Objeto JSON só com os campos que mudam. Ex: {\"preco\":64.9}" },
    }, required: ["recurso", "id", "alteracoes_json"] },
  },
  {
    name: "buscar_registro",
    description: "Procura registros pelo nome (ou código) para descobrir o id antes de propor uma alteração. Serve para qualquer recurso de propor_alterar_registro.",
    parameters: { type: "OBJECT", properties: {
      recurso: { type: "STRING", description: "Ex: produto, cliente, fornecedor, envio, ticket_sac, lead, negociacao_crm, tarefa_crm, transportadora, pedido (busca pelo id)." },
      busca: { type: "STRING", description: "Parte do nome/título/código. Para pedido, o número." },
    }, required: ["recurso", "busca"] },
  },
  {
    name: "propor_fechamento_caixa",
    description: "Cria uma PROPOSTA de fechamento de caixa de um mês já encerrado. Mostra totais, checklist e alertas; só fecha depois da confirmação com PIN. Depois de fechado, lançamentos financeiros daquele mês não podem mais ser alterados pela Aria.",
    parameters: { type: "OBJECT", properties: {
      competencia: { type: "STRING", description: "Mês a fechar, formato AAAA-MM." },
      observacao: { type: "STRING", description: "Observação opcional registrada no fechamento." },
    }, required: ["competencia"] },
  },
  {
    name: "consultar_fechamentos_caixa",
    description: "Lista os fechamentos de caixa já feitos (mês, saldo, pendências) e a situação de um mês específico, se informado.",
    parameters: { type: "OBJECT", properties: { competencia: { type: "STRING", description: "AAAA-MM (opcional)." } } },
  },
  {
    name: "gerar_relatorio_periodico",
    description: "Gera o relatório QUINZENAL, MENSAL ou ANUAL com vendas, financeiro, estoque, logística, SAC, CRM, comparação com o período anterior e ALERTAS DE RISCO. Use para pedidos de relatório, balanço ou resumo do período.",
    parameters: { type: "OBJECT", properties: {
      tipo: { type: "STRING", description: "quinzenal, mensal ou anual." },
      referencia: { type: "STRING", description: "Mensal/quinzenal: AAAA-MM. Anual: AAAA. Vazio = período atual." },
      quinzena: { type: "NUMBER", description: "1 (dias 1–15) ou 2 (dia 16 em diante). Só para quinzenal." },
    }, required: ["tipo"] },
  },
];

async function consultar_estoque(args, tenantId) {
  let sql = "SELECT id, nome, sku, preco, estoque FROM products WHERE tenant_id = ? AND ativo = TRUE";
  const params = [tenantId];
  if (args.nome_produto) {
    sql += " AND nome LIKE ?";
    params.push(`%${args.nome_produto}%`);
  }
  if (args.apenas_baixo) {
    sql += " AND estoque <= 10";
  }
  sql += " ORDER BY estoque ASC LIMIT 30";
  const [rows] = await pool.query(sql, params);
  return { produtos: rows, total_encontrado: rows.length };
}

async function consultar_pedidos(args, tenantId) {
  let sql = "SELECT id, status, total, created_at FROM orders WHERE tenant_id = ?";
  const params = [tenantId];
  if (args.status) {
    sql += " AND status = ?";
    params.push(args.status);
  }
  if (args.dias) {
    sql += " AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)";
    params.push(args.dias);
  }
  sql += " ORDER BY created_at DESC LIMIT 50";
  const [rows] = await pool.query(sql, params);
  const totalValor = rows.reduce((acc, o) => acc + Number(o.total || 0), 0);
  return { pedidos: rows, total_encontrado: rows.length, valor_total: totalValor.toFixed(2) };
}

async function consultar_financeiro(args, tenantId) {
  const dias = args.dias || 3650;
  const dataDe = new Date(Date.now() - dias * 86400000).toISOString().slice(0, 10);
  const dataAte = "2999-12-31";

  const [[pedidosRow]] = await pool.query(
    `SELECT COALESCE(SUM(total), 0) AS receita_pedidos, COUNT(*) AS qtd_pedidos
     FROM orders WHERE tenant_id = ? AND status = 'pago' AND DATE(created_at) BETWEEN ? AND ?`,
    [tenantId, dataDe, dataAte]
  );

  const [[manualRow]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN tipo = 'receita' AND status = 'pago' THEN valor ELSE 0 END), 0) AS receita_manual,
       COALESCE(SUM(CASE WHEN tipo = 'despesa' AND status = 'pago' THEN valor ELSE 0 END), 0) AS despesas_pagas,
       COALESCE(SUM(CASE WHEN tipo = 'despesa' AND status != 'pago' THEN valor ELSE 0 END), 0) AS despesas_pendentes
     FROM financial_entries WHERE tenant_id = ? AND data_vencimento BETWEEN ? AND ?`,
    [tenantId, dataDe, dataAte]
  );

  const receitaTotal = Number(pedidosRow.receita_pedidos) + Number(manualRow.receita_manual);
  const despesasTotal = Number(manualRow.despesas_pagas);

  return {
    receita_pedidos: Number(pedidosRow.receita_pedidos).toFixed(2),
    qtd_pedidos_pagos: pedidosRow.qtd_pedidos,
    receita_manual: Number(manualRow.receita_manual).toFixed(2),
    receita_total: receitaTotal.toFixed(2),
    despesas_pagas: despesasTotal.toFixed(2),
    despesas_pendentes: Number(manualRow.despesas_pendentes).toFixed(2),
    saldo: (receitaTotal - despesasTotal).toFixed(2),
  };
}

async function consultar_clientes(args, tenantId) {
  let sql = "SELECT id, nome, email, telefone, created_at FROM customers WHERE tenant_id = ? AND ativo = TRUE";
  const params = [tenantId];
  if (args.nome) {
    sql += " AND nome LIKE ?";
    params.push(`%${args.nome}%`);
  }
  if (args.apenas_recentes) {
    sql += " AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)";
  }
  sql += " ORDER BY created_at DESC LIMIT 30";
  const [rows] = await pool.query(sql, params);
  return { clientes: rows, total_encontrado: rows.length };
}

async function consultar_produtos_mais_vendidos(args, tenantId) {
  const limite = args.limite || 5;
  const [rows] = await pool.query(
    `SELECT p.id, p.nome, p.sku, COALESCE(SUM(oi.quantidade), 0) AS total_vendido
     FROM products p
     LEFT JOIN order_items oi ON oi.product_id = p.id
     LEFT JOIN orders o ON o.id = oi.order_id AND o.tenant_id = ?
     WHERE p.tenant_id = ?
     GROUP BY p.id, p.nome, p.sku
     ORDER BY total_vendido DESC
     LIMIT ?`,
    [tenantId, tenantId, limite]
  );
  return { ranking: rows };
}

async function consultar_leads(args, tenantId) {
  let sql = "SELECT id, nome, email, status, score, temperatura, origem, canal, created_at FROM marketing_leads WHERE tenant_id = ?";
  const params = [tenantId];
  if (args.status) {
    sql += " AND status = ?";
    params.push(args.status);
  }
  if (args.temperatura) {
    sql += " AND temperatura = ?";
    params.push(args.temperatura);
  }
  const limite = args.limite || 20;
  sql += " ORDER BY score DESC, created_at DESC LIMIT ?";
  params.push(limite);
  const [rows] = await pool.query(sql, params);
  return { leads: rows, total_encontrado: rows.length };
}

async function consultar_campanhas(args, tenantId) {
  let sql = `SELECT c.id, c.nome, c.objetivo, c.tipo, c.status, c.orcamento, c.data_inicio, c.data_fim,
                    s.nome AS segmento_nome, a.name AS automacao_nome, a.status AS automacao_status
             FROM marketing_campaigns c
             LEFT JOIN marketing_segments s ON s.id = c.segment_id
             LEFT JOIN automations a ON a.id = c.automation_id
             WHERE c.tenant_id = ?`;
  const params = [tenantId];
  if (args.status) {
    sql += " AND c.status = ?";
    params.push(args.status);
  }
  sql += " ORDER BY c.created_at DESC LIMIT 30";
  const [rows] = await pool.query(sql, params);
  return { campanhas: rows, total_encontrado: rows.length };
}

async function consultar_historico_score_lead(args, tenantId) {
  if (!args.lead_id) return { erro: "lead_id e obrigatorio" };

  const [[lead]] = await pool.query("SELECT id, nome, score, temperatura FROM marketing_leads WHERE id = ? AND tenant_id = ?", [args.lead_id, tenantId]);
  if (!lead) return { erro: `Lead ${args.lead_id} nao encontrado` };

  const [historico] = await pool.query(
    "SELECT pontos_aplicados, score_resultante, motivo, created_at FROM marketing_lead_score_history WHERE lead_id = ? ORDER BY created_at ASC",
    [args.lead_id]
  );
  return { lead, historico };
}

async function consultar_evolucao_vendas(args, tenantId) {
  const fim = args.data_fim ? new Date(args.data_fim) : new Date();
  const inicio = args.data_inicio ? new Date(args.data_inicio) : new Date(Date.now() - 30 * 86400000);
  fim.setHours(23, 59, 59, 999);

  const agrupamentosValidos = ["day", "week", "month"];
  const agruparPor = agrupamentosValidos.includes(args.agrupar_por) ? args.agrupar_por : "day";
  const groupExpr = {
    day: "DATE(created_at)",
    week: "YEARWEEK(created_at, 1)",
    month: "DATE_FORMAT(created_at, '%Y-%m')",
  }[agruparPor];

  const [rows] = await pool.query(
    `SELECT ${groupExpr} AS periodo, COUNT(*) AS total_pedidos, COALESCE(SUM(total), 0) AS receita_total
     FROM orders
     WHERE tenant_id = ? AND created_at BETWEEN ? AND ? AND status != 'cancelado'
     GROUP BY ${groupExpr}
     ORDER BY periodo`,
    [tenantId, inicio, fim]
  );

  const receitaPeriodo = rows.reduce((acc, r) => acc + Number(r.receita_total), 0);
  return { agrupado_por: agruparPor, evolucao: rows, receita_total_periodo: receitaPeriodo.toFixed(2) };
}

async function consultar_vendas_por_canal(args, tenantId) {
  const dias = args.dias || 30;
  const inicio = new Date(Date.now() - dias * 86400000);
  const fim = new Date();

  const [internos] = await pool.query(
    `SELECT 'ecomflow' AS canal, COUNT(*) AS total_pedidos, COALESCE(SUM(total), 0) AS receita_total,
            ROUND(AVG(total), 2) AS ticket_medio
     FROM orders WHERE tenant_id = ? AND created_at BETWEEN ? AND ? AND status != 'cancelado'`,
    [tenantId, inicio, fim]
  );

  const [marketplaces] = await pool.query(
    `SELECT marketplace AS canal, COUNT(*) AS total_pedidos, COALESCE(SUM(total), 0) AS receita_total,
            ROUND(AVG(total), 2) AS ticket_medio
     FROM marketplace_orders WHERE tenant_id = ? AND synced_at BETWEEN ? AND ?
     GROUP BY marketplace`,
    [tenantId, inicio, fim]
  );

  return { canais: [...internos, ...marketplaces] };
}

async function consultar_pipeline(args, tenantId) {
  const [rows] = await pool.query(
    `SELECT d.id, d.titulo, d.valor, d.estagio, d.created_at, c.nome AS customer_nome
     FROM crm_deals d
     JOIN customers c ON c.id = d.customer_id
     WHERE d.tenant_id = ? AND d.estagio NOT IN ('ganho','perdido')
     ORDER BY d.updated_at DESC`,
    [tenantId]
  );

  const estagios = ["prospeccao", "qualificacao", "proposta", "negociacao"];
  const agrupado = {};
  for (const e of estagios) agrupado[e] = [];
  for (const deal of rows) {
    if (agrupado[deal.estagio]) agrupado[deal.estagio].push(deal);
  }

  if (args.estagio && estagios.includes(args.estagio)) {
    const deals = agrupado[args.estagio];
    const valorTotal = deals.reduce((acc, d) => acc + Number(d.valor || 0), 0);
    return { estagio: args.estagio, deals, valor_total: valorTotal.toFixed(2) };
  }

  const resumoPorEstagio = estagios.map((e) => ({
    estagio: e,
    total_deals: agrupado[e].length,
    valor_total: agrupado[e].reduce((acc, d) => acc + Number(d.valor || 0), 0).toFixed(2),
  }));
  return { resumo_por_estagio: resumoPorEstagio, pipeline_completo: agrupado };
}

async function consultar_dashboard_crm(args, tenantId) {
  const [[fechados]] = await pool.query(
    `SELECT
       SUM(CASE WHEN estagio = 'ganho' THEN 1 ELSE 0 END) AS ganhos,
       SUM(CASE WHEN estagio = 'perdido' THEN 1 ELSE 0 END) AS perdidos,
       COALESCE(SUM(CASE WHEN estagio = 'ganho' THEN valor ELSE 0 END), 0) AS receita_ganha
     FROM crm_deals WHERE tenant_id = ? AND estagio IN ('ganho','perdido')`,
    [tenantId]
  );

  const totalFechados = Number(fechados.ganhos) + Number(fechados.perdidos);
  const taxaConversao = totalFechados > 0 ? Number(((fechados.ganhos / totalFechados) * 100).toFixed(1)) : null;

  const [[cicloMedio]] = await pool.query(
    `SELECT AVG(TIMESTAMPDIFF(DAY, created_at, closed_at)) AS dias_medio
     FROM crm_deals WHERE tenant_id = ? AND estagio = 'ganho' AND closed_at IS NOT NULL`,
    [tenantId]
  );

  const [[tarefasResumo]] = await pool.query(
    `SELECT
       SUM(CASE WHEN concluida = FALSE AND prazo < NOW() THEN 1 ELSE 0 END) AS vencidas,
       SUM(CASE WHEN concluida = FALSE AND prazo >= NOW() THEN 1 ELSE 0 END) AS pendentes,
       SUM(CASE WHEN concluida = TRUE THEN 1 ELSE 0 END) AS concluidas
     FROM crm_tasks WHERE tenant_id = ?`,
    [tenantId]
  );

  const [motivosPerda] = await pool.query(
    `SELECT motivo_perda, COUNT(*) AS total FROM crm_deals
     WHERE tenant_id = ? AND estagio = 'perdido' AND motivo_perda IS NOT NULL
     GROUP BY motivo_perda ORDER BY total DESC`,
    [tenantId]
  );

  return {
    fechamentos: {
      ganhos: Number(fechados.ganhos) || 0,
      perdidos: Number(fechados.perdidos) || 0,
      taxa_conversao: taxaConversao,
      receita_ganha: Number(fechados.receita_ganha).toFixed(2),
    },
    ciclo_medio_dias: cicloMedio.dias_medio != null ? Number(cicloMedio.dias_medio).toFixed(1) : null,
    tarefas: {
      vencidas: Number(tarefasResumo.vencidas) || 0,
      pendentes: Number(tarefasResumo.pendentes) || 0,
      concluidas: Number(tarefasResumo.concluidas) || 0,
    },
    motivos_perda: motivosPerda,
  };
}

async function consultar_tarefas_vencidas(args, tenantId) {
  const limite = args.limite || 20;
  const [rows] = await pool.query(
    `SELECT t.id, t.titulo, t.prazo, c.nome AS customer_nome, d.titulo AS deal_titulo
     FROM crm_tasks t
     LEFT JOIN customers c ON c.id = t.customer_id
     LEFT JOIN crm_deals d ON d.id = t.deal_id
     WHERE t.tenant_id = ? AND t.concluida = FALSE AND t.prazo < NOW()
     ORDER BY t.prazo ASC
     LIMIT ?`,
    [tenantId, limite]
  );
  return { tarefas_vencidas: rows, total_encontrado: rows.length };
}

async function consultar_dashboard_logistica(args, tenantId) {
  const [porStatus] = await pool.query(
    "SELECT status, COUNT(*) AS total FROM logistics_shipments WHERE tenant_id = ? GROUP BY status",
    [tenantId]
  );
  const [[atrasados]] = await pool.query(
    "SELECT COUNT(*) AS total FROM logistics_shipments WHERE tenant_id = ? AND data_prevista < CURDATE() AND status NOT IN ('entregue','cancelado','devolvido')",
    [tenantId]
  );
  const [[fretes]] = await pool.query(
    "SELECT COALESCE(AVG(frete_valor), 0) AS frete_medio, COALESCE(SUM(frete_valor), 0) AS frete_total FROM logistics_shipments WHERE tenant_id = ?",
    [tenantId]
  );
  const [[entregues]] = await pool.query("SELECT COUNT(*) AS total FROM logistics_shipments WHERE tenant_id = ? AND status = 'entregue'", [tenantId]);
  const [[totalEnvios]] = await pool.query("SELECT COUNT(*) AS total FROM logistics_shipments WHERE tenant_id = ?", [tenantId]);
  const taxaEntrega = totalEnvios.total > 0 ? Number(((entregues.total / totalEnvios.total) * 100).toFixed(1)) : null;

  return {
    por_status: porStatus,
    atrasados: atrasados.total,
    frete_medio: Number(fretes.frete_medio).toFixed(2),
    frete_total: Number(fretes.frete_total).toFixed(2),
    taxa_entrega: taxaEntrega,
    total_envios: totalEnvios.total,
  };
}

async function consultar_envios(args, tenantId) {
  let sql = `SELECT s.id, s.status, s.tracking_code, s.data_prevista, o.total AS pedido_total, c.nome AS customer_nome, cr.nome AS carrier_nome
             FROM logistics_shipments s
             JOIN orders o ON o.id = s.order_id
             LEFT JOIN customers c ON c.id = o.customer_id
             LEFT JOIN logistics_carriers cr ON cr.id = s.carrier_id
             WHERE s.tenant_id = ?`;
  const params = [tenantId];
  if (args.status) { sql += " AND s.status = ?"; params.push(args.status); }
  sql += " ORDER BY s.created_at DESC LIMIT 30";
  const [rows] = await pool.query(sql, params);
  return { envios: rows, total_encontrado: rows.length };
}

async function consultar_score_transportadoras(args, tenantId) {
  const [rows] = await pool.query(
    `SELECT
       cr.id, cr.nome, cr.custo_medio,
       COUNT(s.id) AS total_envios,
       SUM(CASE WHEN s.status = 'entregue' AND s.data_prevista IS NOT NULL AND DATE(s.data_entrega) <= s.data_prevista THEN 1 ELSE 0 END) AS no_prazo,
       SUM(CASE WHEN s.status IN ('extraviado','devolvido','problema_transporte') THEN 1 ELSE 0 END) AS ocorrencias,
       COALESCE(AVG(s.frete_valor), 0) AS frete_medio_real
     FROM logistics_carriers cr
     LEFT JOIN logistics_shipments s ON s.carrier_id = cr.id AND s.tenant_id = cr.tenant_id
     WHERE cr.tenant_id = ? AND cr.ativo = TRUE
     GROUP BY cr.id`,
    [tenantId]
  );

  const resultado = rows.map(r => {
    const totalEnvios = Number(r.total_envios) || 0;
    const pontualidade = totalEnvios > 0 ? (Number(r.no_prazo) / totalEnvios) * 100 : null;
    const taxaOcorrencia = totalEnvios > 0 ? (Number(r.ocorrencias) / totalEnvios) * 100 : null;
    const score = totalEnvios > 0 ? Number((((pontualidade ?? 0) + (100 - (taxaOcorrencia ?? 0))) / 2).toFixed(1)) : null;
    return {
      nome: r.nome, total_envios: totalEnvios,
      pontualidade_pct: pontualidade != null ? Number(pontualidade.toFixed(1)) : null,
      frete_medio_real: Number(r.frete_medio_real).toFixed(2),
      score,
    };
  });
  resultado.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return { transportadoras: resultado };
}

async function consultar_alertas_logisticos(args, tenantId) {
  const alertas = [];

  const [atrasados] = await pool.query(
    `SELECT s.id, s.data_prevista, c.nome AS customer_nome
     FROM logistics_shipments s
     LEFT JOIN orders o ON o.id = s.order_id
     LEFT JOIN customers c ON c.id = o.customer_id
     WHERE s.tenant_id = ? AND s.data_prevista < CURDATE() AND s.status NOT IN ('entregue','cancelado','devolvido')`,
    [tenantId]
  );
  atrasados.forEach(a => alertas.push({ severidade: "critico", tipo: "pedido_atrasado", titulo: `Envio #${a.id} atrasado`, cliente: a.customer_nome }));

  const [rupturaAlta] = await pool.query(
    "SELECT id, nome, estoque FROM products WHERE tenant_id = ? AND ativo = TRUE AND estoque <= 5",
    [tenantId]
  );
  rupturaAlta.forEach(p => alertas.push({ severidade: "critico", tipo: "estoque_critico", titulo: `${p.nome} com estoque critico`, estoque: p.estoque }));

  const [[extraviados]] = await pool.query("SELECT COUNT(*) AS total FROM logistics_shipments WHERE tenant_id = ? AND status = 'extraviado'", [tenantId]);
  if (extraviados.total > 0) alertas.push({ severidade: "critico", tipo: "extravio", titulo: `${extraviados.total} envio(s) extraviado(s)` });

  return { total: alertas.length, alertas };
}

async function consultar_tickets_sac(args, tenantId) {
  let sql = "SELECT t.id, t.assunto, t.status, t.prioridade, t.categoria, t.canal, t.created_at, c.nome AS customer_nome FROM sac_tickets t LEFT JOIN customers c ON c.id = t.customer_id WHERE t.tenant_id = ?";
  const params = [tenantId];
  if (args.status) { sql += " AND t.status = ?"; params.push(args.status); }
  if (args.prioridade) { sql += " AND t.prioridade = ?"; params.push(args.prioridade); }
  sql += " ORDER BY t.updated_at DESC LIMIT 30";
  const [rows] = await pool.query(sql, params);
  return { tickets: rows, total_encontrado: rows.length };
}

async function consultar_sla_sac(args, tenantId) {
  const [[resumo]] = await pool.query(
    `SELECT COUNT(*) AS total FROM sac_tickets WHERE tenant_id = ?`,
    [tenantId]
  );
  if (resumo.total === 0) return { mensagem: "Nao ha tickets registrados para calcular SLA." };

  const [tickets] = await pool.query(
    "SELECT id, prioridade, created_at, primeira_resposta_em, resolvido_em, encerrado_em FROM sac_tickets WHERE tenant_id = ?",
    [tenantId]
  );
  const [regras] = await pool.query("SELECT * FROM sac_sla_rules WHERE tenant_id = ?", [tenantId]);
  const mapaRegras = Object.fromEntries(regras.map(r => [r.prioridade, r]));

  let cumprido = 0, vencido = 0, dentroPrazo = 0, proximoVencimento = 0;
  const agora = new Date();
  for (const t of tickets) {
    const regra = mapaRegras[t.prioridade];
    if (!regra) continue;
    const criado = new Date(t.created_at);
    const minutosDecorridos = (agora - criado) / 60000;
    if (t.resolvido_em || t.encerrado_em) {
      const dataConclusao = new Date(t.resolvido_em || t.encerrado_em);
      const minutosAteConcluir = (dataConclusao - criado) / 60000;
      if (minutosAteConcluir <= regra.resolucao_minutos) cumprido++; else vencido++;
    } else if (minutosDecorridos > regra.resolucao_minutos) vencido++;
    else if (minutosDecorridos > regra.resolucao_minutos * 0.8) proximoVencimento++;
    else dentroPrazo++;
  }
  const totalAvaliado = cumprido + vencido + dentroPrazo + proximoVencimento;
  return {
    total_tickets: resumo.total, cumprido, vencido, dentro_prazo: dentroPrazo, proximo_vencimento: proximoVencimento,
    percentual_cumprimento: totalAvaliado > 0 ? Math.round(((cumprido + dentroPrazo) / totalAvaliado) * 100) : null,
  };
}

async function consultar_satisfacao_sac(args, tenantId) {
  const [[resumo]] = await pool.query(
    `SELECT COUNT(*) AS total_avaliacoes, AVG(nota) AS nota_media,
            SUM(CASE WHEN nota >= 4 THEN 1 ELSE 0 END) AS satisfeitos,
            SUM(CASE WHEN nota <= 2 THEN 1 ELSE 0 END) AS insatisfeitos
     FROM sac_ratings WHERE tenant_id = ?`,
    [tenantId]
  );
  if (Number(resumo.total_avaliacoes) === 0) return { mensagem: "Ainda nao ha avaliacoes de atendimento registradas." };
  return {
    total_avaliacoes: Number(resumo.total_avaliacoes),
    nota_media: resumo.nota_media != null ? Number(Number(resumo.nota_media).toFixed(1)) : null,
    satisfeitos: Number(resumo.satisfeitos),
    insatisfeitos: Number(resumo.insatisfeitos),
  };
}

async function consultar_motivos_atendimento_sac(args, tenantId) {
  const [porCategoria] = await pool.query(
    "SELECT categoria, COUNT(*) AS total FROM sac_tickets WHERE tenant_id = ? GROUP BY categoria ORDER BY total DESC",
    [tenantId]
  );
  if (porCategoria.length === 0) return { mensagem: "Ainda nao ha tickets registrados para analisar motivos." };
  return { motivos: porCategoria };
}

// --- Ferramentas de AÇÃO: criam uma proposta pendente, nunca executam nada sozinhas ---

async function propor_lancamento_financeiro(args, tenantId, usuarioId) {
  const { tipo, descricao, valor, data_vencimento, categoria } = args;
  if (!tipo || !["receita", "despesa"].includes(tipo)) return { erro: "tipo deve ser 'receita' ou 'despesa'." };
  if (!descricao) return { erro: "descricao e obrigatoria." };
  if (!valor || Number(valor) <= 0) return { erro: "valor deve ser um numero maior que zero." };
  if (!data_vencimento) return { erro: "data_vencimento e obrigatoria (formato AAAA-MM-DD)." };

  const financeiroAtual = await consultar_financeiro({}, tenantId);
  const saldoAtual = Number(financeiroAtual.saldo);
  const impacto = tipo === "despesa" ? -Number(valor) : Number(valor);
  const saldoProjetado = saldoAtual + impacto;

  let nivelRisco = "baixo";
  const alertas = [];
  if (tipo === "despesa" && saldoProjetado < 0) {
    nivelRisco = "alto";
    alertas.push(`Essa despesa deixaria o saldo projetado negativo (R$ ${saldoProjetado.toFixed(2)}).`);
  } else if (tipo === "despesa" && saldoAtual > 0 && saldoProjetado < saldoAtual * 0.2) {
    nivelRisco = "medio";
    alertas.push("Essa despesa consome uma parte significativa do saldo atual.");
  }

  const analise = `Saldo atual: R$ ${saldoAtual.toFixed(2)}. Saldo projetado apos o lancamento: R$ ${saldoProjetado.toFixed(2)}.` +
    (alertas.length ? " Alertas: " + alertas.join(" ") : " Nenhum risco identificado com base nos dados disponiveis.");

  const resumo = `${tipo === "receita" ? "Lancar receita" : "Lancar despesa"} de R$ ${Number(valor).toFixed(2)} — ${descricao}${categoria ? ` (${categoria})` : ""}, vencimento em ${data_vencimento}.`;

  const [result] = await pool.query(
    `INSERT INTO aria_acoes (tenant_id, usuario_id, tipo, parametros, resumo, analise_impacto, nivel_risco, status)
     VALUES (?, ?, 'lancamento_financeiro', ?, ?, ?, ?, 'pendente')`,
    [tenantId, usuarioId, JSON.stringify({ tipo, descricao, valor, data_vencimento, categoria: categoria || null }), resumo, analise, nivelRisco]
  );

  return {
    proposta_criada: true,
    proposta_id: result.insertId,
    tipo: "lancamento_financeiro",
    resumo,
    analise_impacto: analise,
    nivel_risco: nivelRisco,
    instrucao_para_aria: "Apresente esta proposta ao usuario de forma clara e diga que ela precisa ser confirmada com o PIN de autorizacao antes de ser executada. NUNCA diga que ja foi executada.",
  };
}

async function propor_emissao_nota_fiscal(args, tenantId, usuarioId) {
  const { pedido_id } = args;
  if (!pedido_id) return { erro: "pedido_id e obrigatorio." };

  const [[pedido]] = await pool.query(
    "SELECT id, status, total FROM orders WHERE id = ? AND tenant_id = ?",
    [pedido_id, tenantId]
  );
  if (!pedido) return { erro: `Pedido ${pedido_id} nao encontrado.` };

  let nivelRisco = "baixo";
  let analise = `Pedido #${pedido.id} encontrado, status atual: ${pedido.status}, valor R$ ${Number(pedido.total).toFixed(2)}.`;
  if (pedido.status !== "pago") {
    nivelRisco = "alto";
    analise += " Atencao: o pedido nao esta marcado como pago — emitir nota fiscal para um pedido nao pago pode gerar inconsistencia fiscal.";
  }

  const resumo = `Emitir nota fiscal referente ao pedido #${pedido.id} (R$ ${Number(pedido.total).toFixed(2)}).`;

  const [result] = await pool.query(
    `INSERT INTO aria_acoes (tenant_id, usuario_id, tipo, parametros, resumo, analise_impacto, nivel_risco, status)
     VALUES (?, ?, 'emissao_nota_fiscal', ?, ?, ?, ?, 'pendente')`,
    [tenantId, usuarioId, JSON.stringify({ pedido_id }), resumo, analise, nivelRisco]
  );

  return {
    proposta_criada: true,
    proposta_id: result.insertId,
    tipo: "emissao_nota_fiscal",
    resumo,
    analise_impacto: analise,
    nivel_risco: nivelRisco,
    instrucao_para_aria: "Apresente esta proposta ao usuario e explique que a emissao so ocorre apos confirmacao com o PIN. NUNCA diga que a nota ja foi emitida.",
  };
}

async function propor_criacao_automacao(args, tenantId, usuarioId) {
  const { nome, gatilho, acao_desejada } = args;
  if (!nome || !gatilho || !acao_desejada) return { erro: "nome, gatilho e acao_desejada sao obrigatorios." };

  const analise = `Nova automacao sera criada como RASCUNHO (nao ativa). Gatilho: "${gatilho}". Acao: "${acao_desejada}". Nenhuma automacao existente sera alterada.`;
  const resumo = `Criar automacao "${nome}" — quando "${gatilho}", entao "${acao_desejada}".`;

  const [result] = await pool.query(
    `INSERT INTO aria_acoes (tenant_id, usuario_id, tipo, parametros, resumo, analise_impacto, nivel_risco, status)
     VALUES (?, ?, 'criacao_automacao', ?, ?, ?, 'baixo', 'pendente')`,
    [tenantId, usuarioId, JSON.stringify({ nome, gatilho, acao_desejada }), resumo, analise]
  );

  return {
    proposta_criada: true,
    proposta_id: result.insertId,
    tipo: "criacao_automacao",
    resumo,
    analise_impacto: analise,
    nivel_risco: "baixo",
    instrucao_para_aria: "Apresente esta proposta ao usuario e explique que a automacao sera criada como rascunho, pausada, e so passa a valer apos confirmacao com o PIN. NUNCA diga que ja foi criada.",
  };
}

// ---------- Marketing ----------
async function marketing_visao_geral(args, tenantId) {
  const analytics = require("./../marketing/analyticsService");
  const r = await analytics.resumo(tenantId, { dias: Number(args.dias) || 30 });
  return { periodo: r.periodo, kpis: r.kpis, funil: r.funil, canais: r.canais, campanhas: r.campanhas.slice(0, 10), dados: r.dados, regra_atribuicao: r.regra_atribuicao };
}

async function marketing_leads_prioritarios(args, tenantId) {
  const { leadsPrioritarios } = require("../marketing/analyticsService");
  return { leads: await leadsPrioritarios(tenantId, Number(args.limite) || 10) };
}

async function marketing_oportunidades_recuperacao(args, tenantId) {
  const rec = require("../marketing/recoveryService");
  return { grupos: await rec.oportunidades(tenantId, { detalhes: false }) };
}

async function marketing_recomendacoes(args, tenantId) {
  const aria = require("../marketing/ariaMarketingService");
  await aria.gerarRecomendacoes(tenantId);
  const lista = await aria.listarRecomendacoes(tenantId);
  return { recomendacoes: lista.slice(0, 8) };
}

async function marketing_planejar_aquisicao(args, tenantId) {
  const aria = require("../marketing/ariaMarketingService");
  return await aria.planejarAquisicao(tenantId, { meta_clientes: args.meta_clientes, prazo_dias: args.prazo_dias, orcamento: args.orcamento ?? null });
}

async function propor_estrategia_marketing(args, tenantId, usuarioId) {
  const aria = require("../marketing/ariaMarketingService");
  const e = await aria.gerarEstrategia(tenantId, args.pedido, { userId: usuarioId });
  const tarefas = e.plano.etapas.reduce((a, et) => a + et.tarefas.length, 0);
  const externas = e.plano.etapas.reduce((a, et) => a + et.tarefas.filter(t => t.externo).length, 0);
  const resumo = `Aplicar o plano de marketing "${e.plano.titulo}": ${e.plano.etapas.length} etapa(s) e ${tarefas} tarefa(s).`;
  const analise = `${e.plano.resumo} Ao confirmar, serao criadas ${tarefas} tarefa(s) em Marketing > Tarefas (${externas} aguardando aprovacao por envolver publicacao, envio ou investimento). Nada e publicado, enviado ou gasto automaticamente.` +
    (e.dados_suficientes ? "" : ` Atencao: ${e.plano.lacunas.join(" ")}`);
  const [result] = await pool.query(
    `INSERT INTO aria_acoes (tenant_id, usuario_id, tipo, parametros, resumo, analise_impacto, nivel_risco, status)
     VALUES (?, ?, 'estrategia_marketing', ?, ?, ?, 'baixo', 'pendente')`,
    [tenantId, usuarioId, JSON.stringify({ strategy_id: e.id }), resumo, analise]);
  return {
    proposta_criada: true, proposta_id: result.insertId, tipo: "estrategia_marketing", resumo, analise_impacto: analise, nivel_risco: "baixo",
    plano: e.plano, origem_do_plano: e.origem, dados_suficientes: e.dados_suficientes,
    instrucao_para_aria: "Apresente o plano (etapas, publico, canais, metas, indicadores) e explique as decisoes com base nos numeros reais. Se dados_suficientes for falso, diga claramente o que falta. Informe que as tarefas so serao criadas apos a confirmacao com o PIN. NUNCA diga que ja foram criadas.",
  };
}

async function propor_criacao_campanha(args, tenantId, usuarioId) {
  if (!args.nome || !args.objetivo) return { erro: "nome e objetivo sao obrigatorios." };
  const parametros = {};
  for (const k of ["nome", "objetivo", "tipo", "canal", "etapa_funil", "orcamento", "meta_leads", "meta_clientes", "meta_receita", "data_inicio", "data_fim", "conteudo"]) {
    if (args[k] !== undefined && args[k] !== null && args[k] !== "") parametros[k] = args[k];
  }
  const resumo = `Criar campanha "${args.nome}" (rascunho) — objetivo: ${args.objetivo}${args.orcamento ? `, orcamento R$ ${Number(args.orcamento).toFixed(2)}` : ""}.`;
  const analise = "A campanha sera criada como RASCUNHO: nao e publicada, nao envia mensagens e nao registra gasto. Voce ativa e informa o investimento depois, em Marketing > Leads & Campanhas.";
  const [result] = await pool.query(
    `INSERT INTO aria_acoes (tenant_id, usuario_id, tipo, parametros, resumo, analise_impacto, nivel_risco, status)
     VALUES (?, ?, 'criacao_campanha', ?, ?, ?, 'baixo', 'pendente')`,
    [tenantId, usuarioId, JSON.stringify(parametros), resumo, analise]);
  return {
    proposta_criada: true, proposta_id: result.insertId, tipo: "criacao_campanha", resumo, analise_impacto: analise, nivel_risco: "baixo",
    instrucao_para_aria: "Apresente a campanha proposta e diga que ela so sera criada (como rascunho) apos confirmacao com o PIN. NUNCA diga que ja foi criada.",
  };
}

// --- Escrita genérica em todos os setores (sempre via proposta + PIN) ---

function lerJSON(v, nome) {
  if (v && typeof v === "object") return { ok: v };
  try { const o = JSON.parse(String(v)); return typeof o === "object" && o && !Array.isArray(o) ? { ok: o } : { erro: `${nome} precisa ser um objeto JSON.` }; }
  catch { return { erro: `${nome} não é um JSON válido.` }; }
}

async function criarProposta(tenantId, usuarioId, tipo, parametros, resumo, analise, risco) {
  const [r] = await pool.query(
    `INSERT INTO aria_acoes (tenant_id, usuario_id, tipo, parametros, resumo, analise_impacto, nivel_risco, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pendente')`,
    [tenantId, usuarioId, tipo, JSON.stringify(parametros), resumo, analise, risco]);
  // Registro de auditoria: a cadeia fica completa (propôs -> confirmou/negou). Nunca trava a proposta.
  try {
    const [[u]] = await pool.query("SELECT nome FROM users WHERE id = ?", [usuarioId]);
    await require("../auditService").registrar({
      tenantId, usuarioId, usuarioNome: u?.nome,
      acao: `Aria propôs (aguardando PIN): ${String(resumo).split("\n")[0].slice(0, 200)}`, origem: "Assistente Aria",
      valorNovo: `proposta #${r.insertId} · risco ${risco}`,
    });
  } catch { /* auditoria não deve travar */ }
  return {
    proposta_criada: true, proposta_id: r.insertId, tipo, resumo, analise_impacto: analise, nivel_risco: risco,
    instrucao_para_aria: "Apresente a proposta ao usuario e diga que ela so sera executada depois da confirmacao com o PIN. NUNCA diga que ja foi feita.",
  };
}

async function propor_incluir_registro(args, tenantId, usuarioId) {
  const j = lerJSON(args.dados_json ?? args.dados, "dados_json");
  if (j.erro) return { erro: j.erro };
  const v = await recursos.validar(args.recurso, "incluir", j.ok, tenantId);
  if (v.erro) return { erro: v.erro };
  const p = await recursos.preverInclusao(args.recurso, tenantId, v.dados, v.itens);
  if (p.erro) return { erro: p.erro };
  const analise = p.alertas.length ? "Alertas: " + p.alertas.join(" ") : "Nenhum risco identificado com base nos dados disponiveis.";
  return criarProposta(tenantId, usuarioId, "registro_incluir", { recurso: args.recurso, dados: v.dados, itens: v.itens }, p.resumo, analise, p.risco);
}

async function propor_alterar_registro(args, tenantId, usuarioId) {
  const id = Number(args.id);
  if (!Number.isInteger(id) || id <= 0) return { erro: "id do registro é obrigatório." };
  const j = lerJSON(args.alteracoes_json ?? args.alteracoes, "alteracoes_json");
  if (j.erro) return { erro: j.erro };
  const v = await recursos.validar(args.recurso, "alterar", j.ok, tenantId);
  if (v.erro) return { erro: v.erro };
  const p = await recursos.preverAlteracao(args.recurso, tenantId, id, v.dados);
  if (p.erro) return { erro: p.erro };
  const analise = p.alertas.length ? "Alertas: " + p.alertas.join(" ") : "Nenhum risco identificado com base nos dados disponiveis.";
  return criarProposta(tenantId, usuarioId, "registro_alterar", { recurso: args.recurso, id, dados: v.dados }, p.resumo, analise, p.risco);
}

async function propor_fechamento_caixa(args, tenantId, usuarioId) {
  const fc = require("../fechamentoCaixaService");
  const prep = await fc.prepararFechamento(tenantId, args.competencia);
  if (prep.bloqueio) return { erro: prep.bloqueio };
  const r = prep.resumo;
  const resumo = `Fechar o caixa de ${prep.competencia}: receitas R$ ${r.receita_total.toFixed(2)}, despesas pagas R$ ${r.despesas_pagas.toFixed(2)}, saldo R$ ${r.saldo.toFixed(2)}.`;
  const analise = `Pedidos pagos: ${r.qtd_pedidos}. Despesas em aberto: R$ ${r.despesas_abertas.toFixed(2)}. A receber em aberto: R$ ${r.receber_aberto.toFixed(2)}.` +
    (prep.checklist ? ` Checklist: ${prep.checklist.percentual_pronto}% pronto.` : "") +
    (prep.alertas.length ? " Alertas: " + prep.alertas.join(" ") : " Nenhuma pendência encontrada.") +
    " Depois de fechado, lançamentos financeiros deste mês não poderão mais ser alterados pela Aria.";
  return criarProposta(tenantId, usuarioId, "fechamento_caixa", { competencia: prep.competencia, observacao: args.observacao || null }, resumo, analise, prep.risco);
}

async function consultar_fechamentos_caixa(args, tenantId) {
  const fc = require("../fechamentoCaixaService");
  if (args.competencia) { fc.validarCompetencia(args.competencia); return { competencia: args.competencia, fechamento: await fc.situacao(tenantId, args.competencia) || "ainda não fechado" }; }
  return { fechamentos: await fc.listarFechamentos(tenantId) };
}

async function gerar_relatorio_periodico(args, tenantId) {
  const rp = require("../relatorioPeriodicoService");
  const d = await rp.gerar(tenantId, { tipo: String(args.tipo || "").toLowerCase(), ref: args.referencia, quinzena: args.quinzena });
  const p = d.periodo;
  const ref = p.tipo === "anual" ? p.inicio.slice(0, 4) : p.inicio.slice(0, 7);
  return {
    periodo: p.titulo, de: p.inicio, ate: p.fim, nivel_risco: d.nivel_risco, resumo: d.resumo,
    vendas: d.vendas, financeiro: d.financeiro, comparativo_com_periodo_anterior: d.comparativo,
    top_produtos: d.top_produtos, estoque: d.estoque, logistica: d.logistica, sac: d.sac, crm: d.crm, fechamento: d.fechamento,
    alertas: d.alertas.slice(0, 12).map(a => ({ severidade: a.severidade, area: a.area, titulo: a.titulo, detalhe: a.detalhe, acao: a.acao_sugerida })),
    secoes_indisponiveis: d.indisponiveis,
    pagina_completa: `/relatorios-periodicos/${p.tipo}?ref=${ref}${p.quinzena ? `&quinzena=${p.quinzena}` : ""}`,
    instrucao_para_aria: "Resuma o relatorio com os numeros reais, destaque os alertas criticos primeiro e cite a pagina_completa para ver o relatorio detalhado e baixar em PDF. Nao invente dados que nao estejam aqui.",
  };
}

async function buscar_registro(args, tenantId) {
  const r = recursos.RECURSOS[args.recurso];
  if (!r) return { erro: `Recurso '${args.recurso}' não existe. Use: ${Object.keys(recursos.RECURSOS).join(", ")}.` };
  const busca = String(args.busca || "").trim();
  if (!busca) return { erro: "Informe o que procurar." };
  if (args.recurso === "pedido") {
    const [rows] = await pool.query("SELECT id, status, total, created_at FROM orders WHERE tenant_id = ? AND id = ?", [tenantId, Number(busca) || 0]);
    return { encontrados: rows };
  }
  if (!r.nome) return { erro: "Este recurso não tem busca por nome; informe o id." };
  const [rows] = await pool.query(`SELECT * FROM ${r.tabela} WHERE tenant_id = ? AND ${r.nome} LIKE ? ORDER BY id DESC LIMIT 10`, [tenantId, `%${busca}%`]);
  const campos = ["id", r.nome, "status", "sku", "preco", "estoque", "email", "valor", "estagio"].filter((c, i, a) => a.indexOf(c) === i);
  return { encontrados: rows.map(x => Object.fromEntries(campos.filter(c => c in x).map(c => [c, x[c]]))) };
}

const executores = {
  consultar_estoque,
  consultar_pedidos,
  consultar_financeiro,
  consultar_clientes,
  consultar_produtos_mais_vendidos,
  consultar_leads,
  consultar_campanhas,
  consultar_historico_score_lead,
  consultar_evolucao_vendas,
  consultar_vendas_por_canal,
  consultar_pipeline,
  consultar_dashboard_crm,
  consultar_tarefas_vencidas,
  consultar_dashboard_logistica,
  consultar_envios,
  consultar_score_transportadoras,
  consultar_alertas_logisticos,
  consultar_tickets_sac,
  consultar_sla_sac,
  consultar_satisfacao_sac,
  consultar_motivos_atendimento_sac,
  propor_lancamento_financeiro,
  propor_emissao_nota_fiscal,
  propor_criacao_automacao,
  marketing_visao_geral,
  marketing_leads_prioritarios,
  marketing_oportunidades_recuperacao,
  marketing_recomendacoes,
  marketing_planejar_aquisicao,
  propor_estrategia_marketing,
  propor_criacao_campanha,
  propor_incluir_registro,
  propor_alterar_registro,
  propor_fechamento_caixa,
  consultar_fechamentos_caixa,
  gerar_relatorio_periodico,
  buscar_registro,
};

async function executarFerramenta(nome, args, tenantId, usuarioId) {
  const fn = executores[nome];
  if (!fn) return { erro: `Ferramenta '${nome}' não existe.` };
  try {
    return await fn(args || {}, tenantId, usuarioId);
  } catch (err) {
    return { erro: `Falha ao processar: ${err.message}` };
  }
}

module.exports = { toolDeclarations, executarFerramenta, criarProposta };
