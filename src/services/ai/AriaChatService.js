const gemini = require("../geminiService");
const pool = require("../../config/db");
const { toolDeclarations, executarFerramenta, criarProposta } = require("./businessTools");
const listaProdutos = require("./listaProdutos");
const { perfilParaAria } = require("../onboardingIAService");

const DESCRICAO_DETALHAMENTO = {
  objetivo: "Seja extremamente objetiva e curta. Va direto ao ponto, sem explicacoes extras.",
  equilibrado: "Seja clara e completa, mas sem ser prolixa. Equilibrio entre objetividade e contexto.",
  detalhado: "De explicacoes completas, com contexto adicional e possiveis causas/consequencias.",
  executivo: "Fale como se estivesse reportando para um executivo: resuma o essencial primeiro, detalhes depois.",
};

const DESCRICAO_COMUNICACAO = {
  direta: "Tom direto e pratico, sem rodeios.",
  executiva: "Tom formal e executivo, como um relatorio para a diretoria.",
  tecnica: "Tom tecnico e preciso, use termos especificos do negocio quando fizer sentido.",
  explicativa: "Tom didatico, explique o raciocinio por tras dos numeros quando relevante.",
};

function montarSystemInstruction(comportamento) {
  const detalhamento = DESCRICAO_DETALHAMENTO[comportamento?.nivel_detalhamento] || DESCRICAO_DETALHAMENTO.equilibrado;
  const comunicacao = DESCRICAO_COMUNICACAO[comportamento?.forma_comunicacao] || DESCRICAO_COMUNICACAO.direta;

  return `Você é Aria, assistente executiva do EcomFlow, sistema de gestão de e-commerce brasileiro.
Responda sempre em português brasileiro, de forma natural e profissional.
${detalhamento}
${comunicacao}
Você tem acesso a ferramentas reais para consultar estoque, pedidos, financeiro, clientes, produtos mais vendidos, CRM, relatórios, logística e SAC/atendimento — use-as sempre que a pergunta do usuário depender de dados reais da operação.
Quando mais de uma ferramenta parecer aplicável, prefira sempre a mais específica: se o usuário pedir evolução/tendência ao longo do tempo, use consultar_evolucao_vendas em vez de consultar_pedidos; se pedir comparação entre canais/marketplaces, use consultar_vendas_por_canal; se a pergunta for sobre oportunidades comerciais já em negociação (não leads de marketing), use consultar_pipeline ou consultar_dashboard_crm.
Sempre que usar um filtro de período (últimos N dias, mês, etc), deixe claro no início da resposta qual período você está usando, para o usuário confirmar se é o que ele queria.
NUNCA invente números, produtos, pedidos ou valores. Se uma ferramenta não trouxer o dado necessário, diga isso claramente em vez de estimar.

MARKETING: para perguntas sobre captação, conversão, leads, campanhas, funil, CAC/ROAS/ROI, recuperação de clientes ou crescimento, use marketing_visao_geral, marketing_leads_prioritarios, marketing_oportunidades_recuperacao, marketing_recomendacoes e marketing_planejar_aquisicao. Cada métrica vem classificada como observada, calculada, atribuída ou estimada: diga qual é qual. Se faltar dado (ex: investimento não informado, poucos leads), diga exatamente o que falta em vez de estimar. Projeções são estimativas, nunca promessas de resultado. Ao explicar uma recomendação, cite os números reais que a sustentam e a prioridade (impacto, esforço, confiança).

Você também pode PROPOR alterações em todos os setores do sistema: incluir registros (propor_incluir_registro), alterar registros existentes (propor_alterar_registro, use buscar_registro ou uma ferramenta consultar_* para achar o id), lançar receita/despesa (propor_lancamento_financeiro), fechar o caixa de um mês (propor_fechamento_caixa), emitir nota fiscal (propor_emissao_nota_fiscal), criar automação (propor_criacao_automacao), aplicar plano de marketing (propor_estrategia_marketing) e criar campanha em rascunho (propor_criacao_campanha). Você não exclui nada.
REGRA CRÍTICA E INEGOCIÁVEL: você NUNCA grava nada diretamente. Toda ferramenta "propor_*" apenas cria uma proposta pendente com análise de impacto; a execução real só acontece depois que o usuário confirmar com o PIN dele, fora desta conversa. Depois de chamar uma "propor_*", NUNCA diga "feito", "criei", "alterei", "lancei" ou "fechei"; diga algo como "Preparei a proposta abaixo — ela ainda precisa da sua confirmação com o PIN."
Se a ferramenta devolver "erro", explique o motivo ao usuário e pergunte o que falta; não tente de novo com valores inventados. Se a análise indicar risco, explique antes de apresentar a proposta.
Não invente parâmetros (ids, valores, datas). Se faltar informação, pergunte antes de propor.
Para nota fiscal e automação: a confirmação é registrada, mas a execução automática ainda depende de integração com esses módulos; avise o usuário disso.

RELATÓRIOS: para relatório quinzenal, mensal ou anual, balanço ou alertas de risco, use gerar_relatorio_periodico e resuma com os números reais, destacando os alertas críticos primeiro e informando a página completa (para ver detalhado e baixar em PDF). FECHAMENTO DE CAIXA: use consultar_fechamentos_caixa para ver o que já foi fechado e propor_fechamento_caixa para propor o fechamento de um mês já encerrado; se houver pendências, explique cada uma antes.

Quando apresentar números, seja específico (nomes de produtos, valores em R$, quantidades).
Se identificar algo que pareça um risco (ex: estoque baixo em produto com muitas vendas) mesmo sem o usuário ter perguntado diretamente sobre isso, pode mencionar como alerta, mas apenas com base nos dados que você de fato consultou.`;
}

// Prompt enxuto para modelos locais (processador): mesmas regras, menos texto.
function montarSystemCompacto(comportamento) {
  const detalhamento = DESCRICAO_DETALHAMENTO[comportamento?.nivel_detalhamento] || DESCRICAO_DETALHAMENTO.equilibrado;
  const comunicacao = DESCRICAO_COMUNICACAO[comportamento?.forma_comunicacao] || DESCRICAO_COMUNICACAO.direta;
  return `Você é Aria, assistente executiva do EcomFlow (gestão de e-commerce). Responda em português do Brasil. ${detalhamento} ${comunicacao}
Use as ferramentas para dados reais; nunca invente números, produtos ou valores. Se faltar dado, diga o que falta. Informe o período usado nos filtros. Cite nomes e valores em R$.
Você PROPÕE alterações (ferramentas propor_*): incluir/alterar registros, lançamentos, fechamento de caixa, nota fiscal, automação, campanhas. Você não exclui nada e NUNCA grava direto: toda proposta precisa da confirmação do usuário com o PIN, fora do chat. Após propor, diga "Preparei a proposta abaixo, ela ainda precisa da sua confirmação com o PIN" e nunca "feito" ou "criei". Se a ferramenta devolver erro, explique e pergunte o que falta. Não invente ids, valores ou datas; pergunte antes. Nota fiscal e automação: a execução automática ainda depende de integração; avise.
Relatórios quinzenal/mensal/anual e alertas: gerar_relatorio_periodico (alertas críticos primeiro). Fechamento de caixa: consultar_fechamentos_caixa e propor_fechamento_caixa.`;
}

// Cumprimentos e agradecimentos não precisam do modelo.
function respostaRapida(mensagens) {
  const ultima = [...mensagens].reverse().find(m => m.role === "user" && typeof m.text === "string");
  if (!ultima) return null;
  const t = ultima.text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, "").trim();
  if (/^(ola|oi|oie|ei|opa|e ai|bom dia|boa tarde|boa noite|hello|hey)( aria)?$/.test(t))
    return "Olá! Sou a Aria. Posso consultar vendas, estoque, financeiro, clientes e relatórios, e preparar inclusões e alterações para você confirmar com o PIN. O que você precisa?";
  if (/^(o que (voce|vc) (faz|pode fazer|consegue fazer)|o que (voce|vc) sabe fazer|como (voce|vc) (pode|consegue) (me )?ajudar|como funciona|ajuda|me ajuda|quais sao (os )?(seus )?(comandos|recursos|funcoes)|para que (voce )?serve)$/.test(t))
    return "Eu sou a Aria, assistente do EcomFlow. Posso:\n• Consultar dados reais: vendas, pedidos, estoque, financeiro, clientes, CRM, marketing, logística e SAC.\n• Gerar relatórios quinzenal, mensal e anual com alertas de risco.\n• Preparar inclusões e alterações em qualquer setor (produtos, clientes, pedidos, lançamentos, CRM, tickets, fornecedores, envios), propor o fechamento de caixa do mês, criar campanhas em rascunho e automações.\n\nEu nunca gravo nada sozinha: toda alteração vira uma proposta com análise de impacto e só vale depois que você confirma com o seu PIN. E não excluo nada.\n\nExperimente: \"quanto vendi este mês?\", \"gere o relatório mensal\" ou \"cadastre o cliente Maria, e-mail maria@x.com\".";
  if (/^(obrigad[oa]|valeu|show|ok|certo|beleza|blz)( aria)?$/.test(t)) return "Por nada! Se precisar de mais alguma coisa, é só chamar.";
  return null;
}

// Modelos pequenos às vezes respondem "incluí/cadastrei" sem ter chamado nenhuma ferramenta, ou seja, sem gerar proposta.
// Se o usuário pediu uma gravação e a resposta afirma que foi feito, mas nenhuma proposta existe, a afirmação é falsa: troca por um aviso honesto.
const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const PEDIDO_GRAVAR = /\b(inclu[ai]|incluir|inserir|insira|cadastr\w*|lanc[ae]\w*|registr\w*|adicion\w*|cri[ae]\w*|anot\w*|salv\w*|alter\w*|atualiz\w*|troc\w*|muda\w*|ajust\w*|baix[ae]\w*|d[eê] entrada|dar entrada|fech\w*)\b/;
const AFIRMA_FEITO = /\b(inclu[ií]d[oa]s?|incluimos|incluí|cadastrad[oa]s?|cadastrei|cadastramos|registrad[oa]s?|registrei|lancad[oa]s?|lancei|criad[oa]s?|criei|adicionad[oa]s?|adicionei|salv[oa]s?|salvei|atualizad[oa]s?|atualizei|alterad[oa]s?|alterei|ja (foi|esta)|foi (feito|conclu\w+|inserid\w+)|com sucesso|tudo certo)\b/;
function corrigirAfirmacaoFalsa(textoResposta, acaoProposta, pedidoUsuario) {
  if (acaoProposta) return textoResposta;
  const u = norm(pedidoUsuario).trim();
  if (/^(quant|qual|quais|quem|onde|quando|mostr|list|consult|me (diga|mostre|fale)|tem |existe)/.test(u)) return textoResposta; // pergunta, não pedido de gravação
  if (!PEDIDO_GRAVAR.test(u)) return textoResposta;
  if (!AFIRMA_FEITO.test(norm(textoResposta))) return textoResposta;
  return "⚠️ Atenção: eu NÃO gravei nada no sistema. Não gerei nenhuma proposta para você confirmar com o PIN, então nada foi incluído ou alterado.\n\nPode ter sido um erro meu ao entender o pedido. Tente de novo dizendo o que quer incluir e os dados principais (por exemplo: \"cadastre o produto Shampoo 300ml, preço 29,90, estoque 10\"). Quando eu preparar certo, aparece o cartão da proposta com o botão para confirmar com o PIN.";
}

async function chat(tenantId, mensagens = [], usuarioId = null) {
  const rapida = respostaRapida(mensagens);
  if (rapida) return { texto: rapida, acaoProposta: null };

  // Lista de produtos com valores colada no chat: lida por código, valor ao lado de cada nome.
  const ultimaDoUsuario = [...mensagens].reverse().find(m => m.role === "user" && typeof m.text === "string");
  if (ultimaDoUsuario && listaProdutos.pareceLista(ultimaDoUsuario.text)) {
    const r = await listaProdutos.prepararProposta(ultimaDoUsuario.text, tenantId, criarProposta, usuarioId);
    const p = r.proposta;
    return {
      texto: r.texto,
      acaoProposta: p ? { proposta_id: p.proposta_id, tipo: p.tipo, resumo: p.resumo, analise_impacto: p.analise_impacto, nivel_risco: p.nivel_risco } : null,
    };
  }

  // Pedido de lançamento financeiro bem definido: lido por regras (o modelo local falha em chamar a ferramenta)
  if (ultimaDoUsuario) {
    const direto = await require("./lancamentoDireto").tentar(ultimaDoUsuario.text, tenantId, usuarioId, executarFerramenta);
    if (direto) return direto;
    try {
      const cad = await require("./cadastroDireto").tentar(ultimaDoUsuario.text, tenantId, usuarioId, executarFerramenta);
      if (cad) return cad;
    } catch (e) { console.error("[ARIA cadastro direto]", e.message); } // se falhar, segue para o modelo
  }

  let comportamento = null;
  try {
    const [[row]] = await pool.query("SELECT nivel_detalhamento, forma_comunicacao FROM ai_settings WHERE tenant_id = ?", [tenantId]);
    comportamento = row;
  } catch {
    // Se a tabela nao existir ou der erro, usa o padrao sem quebrar o chat
  }

  // Como a empresa funciona (respostas do onboarding, texto do cliente e resumo do PDF)
  const perfilEmpresa = await perfilParaAria(tenantId);
  const systemInstruction = (gemini.usaOllama && gemini.usaOllama() ? montarSystemCompacto(comportamento) : montarSystemInstruction(comportamento)) + perfilEmpresa;

  // Ignora qualquer mensagem sem texto válido (evita mandar uma "parte" vazia
  // pro Gemini, que rejeita com erro 400 nesse caso).
  const historico = gemini.usaOllama && gemini.usaOllama() ? mensagens.slice(-8) : mensagens;
  const contents = historico
    .filter(m => typeof m.text === "string" && m.text.trim().length > 0)
    .map(m => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    }));

  contents.unshift({ role: "user", parts: [{ text: systemInstruction }] });
  contents.splice(1, 0, { role: "model", parts: [{ text: "Entendido. Estou pronta para ajudar com dados reais da operação." }] });

  const MAX_VOLTAS = 4;
  let acaoProposta = null;

  for (let volta = 0; volta < MAX_VOLTAS; volta++) {
    const content = await gemini.chamarGeminiComFerramentas(contents, toolDeclarations);
    if (!content) return { texto: "Não consegui gerar uma resposta agora. Tente novamente.", acaoProposta: null };

    const functionCallPart = content.parts?.find(p => p.functionCall);

    if (functionCallPart) {
      const { name, args } = functionCallPart.functionCall;
      const resultado = await executarFerramenta(name, args, tenantId, usuarioId);

      if (resultado && resultado.proposta_criada) {
        acaoProposta = {
          proposta_id: resultado.proposta_id,
          tipo: resultado.tipo,
          resumo: resultado.resumo,
          analise_impacto: resultado.analise_impacto,
          nivel_risco: resultado.nivel_risco,
        };
      }

      contents.push({ role: "model", parts: content.parts });
      contents.push({
        role: "user",
        parts: [{ functionResponse: { name, response: resultado } }],
      });
      continue;
    }

    const textoFinal = content.parts?.find(p => p.text)?.text;
    return { texto: corrigirAfirmacaoFalsa(textoFinal || "Não consegui gerar uma resposta agora.", acaoProposta, ultimaDoUsuario?.text), acaoProposta };
  }

  return { texto: "A consulta ficou complexa demais e não terminou a tempo. Pode reformular a pergunta de forma mais específica?", acaoProposta };
}

module.exports = { chat, corrigirAfirmacaoFalsa };