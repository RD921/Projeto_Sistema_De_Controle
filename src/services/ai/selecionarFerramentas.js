// src/services/ai/selecionarFerramentas.js
//
// IA local (principalmente em computador sem placa de vídeo) fica muito lenta quando
// recebe as 31 ferramentas da ARIA a cada pergunta (~5.500 tokens só nelas).
// Este módulo escolhe, pela conversa, só as ferramentas que fazem sentido e manda
// essas ao modelo. Só é usado com o Ollama; o Gemini continua recebendo todas.
//
// Para desligar e enviar sempre todas:  OLLAMA_TODAS_FERRAMENTAS=true  (no .env)

const GRUPOS = [
  { re: /estoque|reposi|\bsku\b|\bfalta(m|ndo)?\b|acabando|produto/,
    ferramentas: ["consultar_estoque"] },
  { re: /mais vendid|menos vendid|ranking|campea|best ?seller|giro/,
    ferramentas: ["consultar_produtos_mais_vendidos", "consultar_estoque"] },
  { re: /pedido|venda|vend(i|eu|emos|er)\b|faturamento|faturei|receita|ticket medio|evolu|semana|\bmes\b|hoje|ontem/,
    ferramentas: ["consultar_pedidos", "consultar_evolucao_vendas", "consultar_vendas_por_canal"] },
  { re: /\bcanal\b|canais|marketplace|mercado ?livre|shopee|amazon|loja propria/,
    ferramentas: ["consultar_vendas_por_canal"] },
  { re: /financ|despesa|receita|saldo|lucro|caixa|pagar|receber|lancar|lancamento|\bconta\b|custo|gasto|fatura/,
    ferramentas: ["consultar_financeiro", "propor_lancamento_financeiro"] },
  { re: /cliente|comprador|cadastr/,
    ferramentas: ["consultar_clientes"] },
  { re: /\bcrm\b|oportunidade|negocia|pipeline|\bdeals?\b|follow|tarefa|fechamento/,
    ferramentas: ["consultar_pipeline", "consultar_dashboard_crm", "consultar_tarefas_vencidas"] },
  { re: /marketing|\blead|campanha|anuncio|\broas\b|\bcac\b|\broi\b|captac|conversao|funil|aquisic|recuper|investimento|\bscore\b/,
    ferramentas: ["consultar_leads", "consultar_campanhas", "consultar_historico_score_lead", "marketing_visao_geral",
      "marketing_leads_prioritarios", "marketing_oportunidades_recuperacao", "marketing_recomendacoes",
      "marketing_planejar_aquisicao", "propor_estrategia_marketing", "propor_criacao_campanha"] },
  { re: /logistic|envio|entrega|transportadora|frete|rastre|atras|extravi|devolu|despach/,
    ferramentas: ["consultar_dashboard_logistica", "consultar_envios", "consultar_score_transportadoras", "consultar_alertas_logisticos"] },
  { re: /\bsac\b|atendimento|ticket|chamado|reclama|\bsla\b|satisfac|suporte|\bnps\b/,
    ferramentas: ["consultar_tickets_sac", "consultar_sla_sac", "consultar_satisfacao_sac", "consultar_motivos_atendimento_sac"] },
  { re: /nota fiscal|\bnf-?e?\b|emitir nota|emissao/,
    ferramentas: ["propor_emissao_nota_fiscal", "consultar_pedidos"] },
  { re: /automa/,
    ferramentas: ["propor_criacao_automacao"] },
  // Escrever em qualquer setor (a Aria só propõe; o PIN confirma)
  { re: /inclu|cadastr|\bcri(e|ar|a)\b|adicion|registr|\bnov[oa]s?\b|alter|atualiz|\bmud(e|ar|a)\b|edit|troc|corrij|corrig|ajust|\bmarc(ar|e)\b|cancel|reajust|\babr(a|ir)\b/,
    ferramentas: ["propor_incluir_registro", "propor_alterar_registro", "buscar_registro"] },
  { re: /relatorio|quinzen|mensal|anual|balanco|balanc|resumo do (mes|ano)|alertas? de risco/,
    ferramentas: ["gerar_relatorio_periodico"] },
  { re: /\bfech(e|ar|a|amentos?)\b|\bencerr(e|ar|a)\b/,
    ferramentas: ["propor_fechamento_caixa", "consultar_fechamentos_caixa", "consultar_financeiro"] },
];

// Quando a pergunta não bate com nada (ex: "como está meu negócio?"):
const PADRAO = ["consultar_estoque", "consultar_pedidos", "consultar_financeiro", "consultar_clientes",
  "consultar_produtos_mais_vendidos", "consultar_vendas_por_canal"];

function normalizar(texto) {
  return String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function selecionarFerramentas(declaracoes = [], contents = []) {
  if (String(process.env.OLLAMA_TODAS_FERRAMENTAS || "").toLowerCase() === "true") return declaracoes;

  const textos = [];
  const jaUsadas = new Set();
  for (const c of contents) {
    for (const p of c.parts || []) {
      if (p.functionCall?.name) jaUsadas.add(p.functionCall.name);
      // ignora o texto longo das instruções do sistema; só importa o que o usuário escreveu
      if (c.role === "user" && typeof p.text === "string" && p.text.length < 1500 && !/^\s*Você é Aria/.test(p.text)) textos.push(p.text);
    }
  }
  const conversa = normalizar(textos.slice(-3).join(" "));

  const escolhidas = new Set(jaUsadas); // numa conversa com continuação, mantém as já usadas
  let achou = false;
  for (const g of GRUPOS) {
    if (g.re.test(conversa)) { achou = true; g.ferramentas.forEach(f => escolhidas.add(f)); }
  }
  if (!achou && escolhidas.size === 0) PADRAO.forEach(f => escolhidas.add(f));

  const filtradas = declaracoes.filter(d => escolhidas.has(d.name));
  return filtradas.length ? filtradas : declaracoes;
}

module.exports = { selecionarFerramentas };
