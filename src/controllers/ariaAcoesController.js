const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const audit = require("../services/auditService");

// Propostas da Aria não expiram: ficam esperando o PIN pelo tempo que for preciso.
// (Se um dia quiser um prazo, ponha ARIA_EXPIRACAO_MINUTOS=60 no .env; 0 ou vazio = sem prazo.)
const EXPIRACAO_MINUTOS = parseInt(process.env.ARIA_EXPIRACAO_MINUTOS, 10) || 0;

async function buscarAcao(id, tenantId) {
  const [[acao]] = await pool.query("SELECT * FROM aria_acoes WHERE id = ? AND tenant_id = ?", [id, tenantId]);
  return acao;
}

exports.confirmarAcao = async (req, res) => {
  try {
    const { pin } = req.body || {};
    if (!pin) return res.status(400).json({ error: "PIN é obrigatório." });

    const acao = await buscarAcao(req.params.id, req.tenant_id);
    if (!acao) return res.status(404).json({ error: "Ação não encontrada." });
    // Propostas que já tinham sido marcadas como expiradas voltam a valer quando não há prazo.
    const reaberta = acao.status === "expirada" && !EXPIRACAO_MINUTOS;
    if (acao.status !== "pendente" && !reaberta) {
      return res.status(409).json({ error: "Esta ação já foi processada anteriormente." });
    }

    const minutosDesdeCriacao = (Date.now() - new Date(acao.created_at).getTime()) / 60000;
    if (EXPIRACAO_MINUTOS && minutosDesdeCriacao > EXPIRACAO_MINUTOS) {
      await pool.query("UPDATE aria_acoes SET status = 'expirada' WHERE id = ?", [acao.id]);
      return res.status(410).json({ error: "Esta proposta expirou. Peça para a Aria gerar a proposta novamente." });
    }

    // Quem confirma precisa ter a mesma permissão que o painel exige para aquela área (admin sempre pode)
    const parametrosPrevios = typeof acao.parametros === "string" ? JSON.parse(acao.parametros) : acao.parametros;
    let chavePermissao = null;
    if (["estrategia_marketing", "criacao_campanha"].includes(acao.tipo)) chavePermissao = "marketing.editar";
    else if (["lancamento_financeiro", "fechamento_caixa"].includes(acao.tipo)) chavePermissao = "financeiro.editar";
    else if (["registro_incluir", "registro_incluir_lote", "registro_alterar"].includes(acao.tipo)) chavePermissao = require("../services/ai/recursosAria").permissaoDe(parametrosPrevios?.recurso);
    if (chavePermissao && req.user.role !== "admin") {
      const [[perm]] = await pool.query(
        `SELECT up.user_id FROM user_permissions up JOIN permissions p ON p.id = up.permission_id WHERE up.user_id = ? AND p.chave = ?`, [req.user.id, chavePermissao]);
      if (!perm) return res.status(403).json({ error: `Você não tem permissão para confirmar esta ação (${chavePermissao}).` });
    }

    const [[usuario]] = await pool.query("SELECT id, nome, aria_pin_hash FROM users WHERE id = ? AND tenant_id = ?", [req.user.id, req.tenant_id]);
    if (!usuario?.aria_pin_hash) {
      return res.status(400).json({ error: "Você ainda não configurou um PIN de autorização. Configure em Configurações > IA." });
    }

    const pinValido = await bcrypt.compare(String(pin), usuario.aria_pin_hash);
    if (!pinValido) {
      return res.status(401).json({ error: "PIN incorreto." });
    }

    const parametros = typeof acao.parametros === "string" ? JSON.parse(acao.parametros) : acao.parametros;
    let resultado;

    switch (acao.tipo) {
      case "lancamento_financeiro":
        resultado = await executarLancamentoFinanceiro(parametros, req.tenant_id);
        break;
      case "emissao_nota_fiscal":
        resultado = await executarEmissaoNotaFiscal(parametros, req.tenant_id);
        break;
      case "criacao_automacao":
        resultado = await executarCriacaoAutomacao(parametros, req.tenant_id);
        break;
      case "estrategia_marketing":
        resultado = await executarEstrategiaMarketing(parametros, req.tenant_id, req.user.id);
        break;
      case "criacao_campanha":
        resultado = await executarCriacaoCampanha(parametros, req.tenant_id, req.user.id);
        break;
      case "registro_incluir":
        resultado = await require("../services/ai/recursosAria").executarInclusao(parametros.recurso, req.tenant_id, req.user.id, parametros.dados, parametros.itens);
        break;
      case "registro_incluir_lote": {
        const rec = require("../services/ai/recursosAria");
        let ok = 0; const falhas = [];
        if (parametros.mista) {
          // Lote misto (ex.: nota fiscal): cada registro traz o seu recurso (produto novo ou entrada de estoque).
          let novos = 0, entradas = 0;
          for (const reg of parametros.registros || []) {
            const rotulo = reg.dados?.nome || `produto #${reg.dados?.product_id}`;
            try { await rec.executarInclusao(reg.recurso, req.tenant_id, req.user.id, reg.dados, undefined); ok++; reg.recurso === "produto" ? novos++ : entradas++; }
            catch (e) { falhas.push(`${rotulo}: ${e.code === "ER_DUP_ENTRY" ? "SKU já existe" : e.message}`); }
          }
          resultado = { incluidos: ok, novos, entradas, falhas, mensagem: `${novos} produto(s) novo(s) e ${entradas} entrada(s) de estoque lançados${falhas.length ? `; ${falhas.length} falharam: ${falhas.slice(0, 5).join("; ")}` : ""}.` };
          break;
        }
        for (const reg of parametros.registros || []) {
          try { await rec.executarInclusao(parametros.recurso, req.tenant_id, req.user.id, reg, undefined); ok++; }
          catch (e) { falhas.push(`${reg.nome}: ${e.code === "ER_DUP_ENTRY" ? "SKU ou nome já existe" : e.message}`); }
        }
        resultado = { incluidos: ok, falhas, mensagem: `${ok} produto(s) incluído(s)${falhas.length ? `; ${falhas.length} falharam: ${falhas.slice(0, 5).join("; ")}` : ""}.` };
        break;
      }
      case "registro_alterar":
        resultado = await require("../services/ai/recursosAria").executarAlteracao(parametros.recurso, req.tenant_id, req.user.id, parametros.id, parametros.dados);
        break;
      case "fechamento_caixa":
        resultado = await require("../services/fechamentoCaixaService").fecharCaixa(req.tenant_id, req.user.id, parametros.competencia, parametros.observacao);
        resultado.mensagem = `Caixa de ${parametros.competencia} fechado.`;
        break;
      default:
        return res.status(400).json({ error: `Tipo de ação desconhecido: ${acao.tipo}` });
    }

    await pool.query(
      "UPDATE aria_acoes SET status = 'confirmada', resultado = ?, confirmed_at = NOW() WHERE id = ?",
      [JSON.stringify(resultado), acao.id]
    );

    try {
      await audit.registrar({
        tenantId: req.tenant_id, usuarioId: req.user.id, usuarioNome: usuario.nome,
        acao: `Confirmou ação da Aria: ${acao.resumo}`, origem: "Assistente Aria",
        valorNovo: JSON.stringify(resultado),
      });
    } catch { /* auditoria nao deve travar a execucao */ }

    res.json({ status: "confirmada", resultado });
  } catch (err) {
    console.error("[ARIA] Erro ao confirmar ação:", err);
    res.status(500).json({ error: `Erro ao confirmar ação: ${err.message}`, details: err.message });
  }
};

exports.negarAcao = async (req, res) => {
  try {
    const acao = await buscarAcao(req.params.id, req.tenant_id);
    if (!acao) return res.status(404).json({ error: "Ação não encontrada." });
    if (acao.status !== "pendente") {
      return res.status(409).json({ error: "Esta ação já foi processada anteriormente." });
    }
    await pool.query("UPDATE aria_acoes SET status = 'negada', confirmed_at = NOW() WHERE id = ?", [acao.id]);

    try {
      const [[usuario]] = await pool.query("SELECT nome FROM users WHERE id = ?", [req.user.id]);
      await audit.registrar({
        tenantId: req.tenant_id, usuarioId: req.user.id, usuarioNome: usuario?.nome,
        acao: `Negou ação proposta pela Aria: ${acao.resumo}`, origem: "Assistente Aria",
      });
    } catch {}

    res.json({ status: "negada" });
  } catch (err) {
    res.status(500).json({ error: "Erro ao negar ação.", details: err.message });
  }
};

exports.definirPin = async (req, res) => {
  try {
    const { senha_atual, novo_pin } = req.body || {};
    if (!novo_pin) {
      return res.status(400).json({ error: "Novo PIN é obrigatório." });
    }
    if (!/^\d{4,6}$/.test(novo_pin)) {
      return res.status(400).json({ error: "O PIN deve ter entre 4 e 6 dígitos numéricos." });
    }

    const [[usuario]] = await pool.query("SELECT id, senha, nome, aria_pin_hash FROM users WHERE id = ? AND tenant_id = ?", [req.user.id, req.tenant_id]);
    if (!usuario) return res.status(404).json({ error: "Usuário não encontrado." });

    // Se o usuário já tem um PIN configurado, isso é uma TROCA e exige a senha
    // da conta para confirmar identidade. Se ainda não tem (primeira configuração,
    // normalmente feita durante o onboarding logo após o cadastro), não exige.
    if (usuario.aria_pin_hash) {
      if (!senha_atual) {
        return res.status(400).json({ error: "Senha atual é obrigatória para trocar o PIN." });
      }
      const senhaValida = await bcrypt.compare(senha_atual, usuario.senha);
      if (!senhaValida) return res.status(401).json({ error: "Senha atual incorreta." });
    }

    const hash = await bcrypt.hash(novo_pin, 10);
    await pool.query("UPDATE users SET aria_pin_hash = ? WHERE id = ?", [hash, usuario.id]);

    try {
      await audit.registrar({
        tenantId: req.tenant_id, usuarioId: req.user.id, usuarioNome: usuario.nome,
        acao: usuario.aria_pin_hash ? "Alterou o PIN de autorização da Aria" : "Definiu o PIN de autorização da Aria",
        origem: usuario.aria_pin_hash ? "Configurações > IA" : "Onboarding",
      });
    } catch {}

    res.json({ message: "PIN definido com sucesso." });
  } catch (err) {
    res.status(500).json({ error: "Erro ao definir PIN.", details: err.message });
  }
};

// --- Execução real das ações confirmadas ---
// Estes três blocos são o ponto de integração com os módulos que já existem
// (Financeiro, Fiscal e Automações). Ainda não tenho os services reais deles
// nesta conversa, então marquei com TODO onde a função de cada módulo entra,
// para eu não arriscar quebrar uma tabela com colunas que não conheço.

async function executarLancamentoFinanceiro(parametros, tenantId) {
  const { tipo, descricao, valor, data_vencimento, categoria, cost_center_id, entidade_nome } = parametros;

  // Mesmo cadastro que o Financeiro exige: todo lançamento precisa de um centro de custo.
  // Usa o informado (se for desta empresa), senão o primeiro ativo, senão cria o "Geral".
  let centroId = null;
  if (cost_center_id) {
    const [[c]] = await pool.query("SELECT id FROM cost_centers WHERE id = ? AND tenant_id = ?", [cost_center_id, tenantId]);
    if (c) centroId = c.id;
  }
  if (!centroId) {
    const [[c]] = await pool.query("SELECT id FROM cost_centers WHERE tenant_id = ? AND ativo = TRUE ORDER BY id LIMIT 1", [tenantId]);
    if (c) centroId = c.id;
  }
  if (!centroId) {
    const [r] = await pool.query(
      "INSERT INTO cost_centers (tenant_id, codigo, nome, descricao) VALUES (?, 'GERAL', 'Geral', 'Centro de custo padrão para lançamentos não classificados')",
      [tenantId]
    );
    centroId = r.insertId;
  }

  const [result] = await pool.query(
    `INSERT INTO financial_entries
      (tenant_id, tipo, categoria, cost_center_id, descricao, entidade_nome, valor, data_vencimento,
       parcela_atual, total_parcelas, status, aprovacao_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 'pendente', 'nao_requer')`,
    [tenantId, tipo, categoria || "outros", centroId, descricao, entidade_nome || null, valor, data_vencimento]
  );

  // Roda o mesmo motor de regras que o lançamento manual usa (não bloqueia se falhar)
  try { await require("../services/automacaoFinanceiraService").avaliarLancamento(tenantId, result.insertId); } catch { /* regras não podem travar o lançamento */ }

  return { financial_entry_id: result.insertId, cost_center_id: centroId, mensagem: "Lançamento criado em Financeiro (centro de custo: o primeiro ativo ou \"Geral\"). Ajuste o centro de custo ali se precisar." };
}

async function executarEmissaoNotaFiscal(parametros, tenantId) {
  const { pedido_id } = parametros;
  // TODO: plugar aqui a função real de emissão do módulo Fiscal.
  const [[pedido]] = await pool.query("SELECT id, status FROM orders WHERE id = ? AND tenant_id = ?", [pedido_id, tenantId]);
  if (!pedido) throw new Error(`Pedido ${pedido_id} não encontrado no momento da confirmação.`);
  return {
    pedido_id: pedido.id,
    status: "aguardando_integracao_fiscal",
    mensagem: "Confirmação registrada. A emissão automática ainda depende de conectar esta ação ao módulo Fiscal — por enquanto, emita manualmente em Financeiro > Notas Fiscais.",
  };
}

async function executarCriacaoAutomacao(parametros, tenantId) {
  const { nome, gatilho, acao_desejada } = parametros;
  // TODO: plugar aqui a função real de criação de automação (tabela `automations`
  // existe, mas não conheço a estrutura de gatilho/ação em JSON ainda).
  return {
    status: "aguardando_integracao_automacoes",
    nome, gatilho, acao_desejada,
    mensagem: "Confirmação registrada. A criação automática ainda depende de conectar esta ação ao motor de Automações — por enquanto, crie manualmente em Automações > Minhas Automações usando esses dados como referência.",
  };
}

async function executarEstrategiaMarketing(parametros, tenantId, usuarioId) {
  const aria = require("../services/marketing/ariaMarketingService");
  const r = await aria.aplicarEstrategia(tenantId, parametros.strategy_id, { userId: usuarioId });
  if (!r) throw new Error("Plano de marketing não encontrado no momento da confirmação.");
  return { ...r, mensagem: `${r.tarefas_criadas} tarefa(s) criada(s) em Marketing > Tarefas${r.aguardando_aprovacao ? `; ${r.aguardando_aprovacao} aguardam sua aprovação antes de serem executadas` : ""}.` };
}

async function executarCriacaoCampanha(parametros, tenantId, usuarioId) {
  const campanhas = require("./marketingCampaignsController");
  const c = await campanhas.criarRascunho(tenantId, parametros, usuarioId);
  return { campaign_id: c.id, mensagem: `Campanha "${c.nome}" criada como rascunho. Ative e informe o investimento em Marketing > Leads & Campanhas.` };
}
